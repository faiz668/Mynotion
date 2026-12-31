/**
 * POST /api/affiliate/password
 * 推广与提现中心密码服务端点
 *
 * 支持操作：
 * 1. action: 'init' - 首次设置提现安全密码（从 Chrome 插件外跳携带 Token 引导设置）
 * 2. action: 'login' - 多设备登录校验（邮箱 + 专属码 + 提现密码，下发 Session Token）
 * 3. action: 'change_with_old' - 常规原密码改密（最多输错 5 次，满 5 次触发邮箱验证保护）
 * 4. action: 'reset_with_code' - 渐进式邮箱 6 位验证码重置密码（输错 3 次作废，验证成功立即消费）
 */

import crypto from 'crypto'
import {
  verifyServerToken,
  getNotionClient,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  signLicenseToken,
  getLedgerCache,
  setLedgerCache,
  delLedgerCache,
  findAffiliateUser,
  extractUserInfoFromPage
} from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

function extractBearerToken(req, bodyToken) {
  if (bodyToken && typeof bodyToken === 'string' && bodyToken.trim()) {
    return bodyToken.trim()
  }
  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (match && match[1]) {
      return match[1].trim()
    }
  }
  return ''
}

async function getCacheValue(key) {
  if (redisClient && typeof redisClient.get === 'function') {
    try {
      const val = await redisClient.get(key)
      if (val !== null && val !== undefined) return val
    } catch (_) {}
  }
  if (typeof getLedgerCache === 'function') {
    try {
      const mem = await getLedgerCache(key)
      if (mem !== null && mem !== undefined) {
        return typeof mem === 'object' ? JSON.stringify(mem) : String(mem)
      }
    } catch (_) {}
  }
  return null
}

async function setCacheValue(key, val, ttlSec = 86400) {
  const strVal = typeof val === 'object' ? JSON.stringify(val) : String(val)
  if (redisClient && typeof redisClient.set === 'function') {
    try {
      await redisClient.set(key, strVal, 'EX', ttlSec)
    } catch (_) {}
  }
  if (typeof setLedgerCache === 'function') {
    try {
      await setLedgerCache(key, val, ttlSec)
    } catch (_) {}
  }
}

async function delCacheValue(key) {
  if (redisClient && typeof redisClient.del === 'function') {
    try {
      await redisClient.del(key)
    } catch (_) {}
  }
  if (typeof delLedgerCache === 'function') {
    try {
      await delLedgerCache(key)
    } catch (_) {}
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  }

  const { action } = req.body || {}
  const validActions = ['init', 'login', 'change_with_old', 'reset_with_code']

  if (!action || !validActions.includes(action)) {
    return res.status(400).json({ ok: false, error: '无效的操作指令' })
  }

  try {
    const notion = getNotionClient()
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
    if (!databaseId) {
      return res.status(500).json({ ok: false, error: '数据库配置异常' })
    }

    // ==========================================
    // 1. action: 'init' (首次设置提现安全密码)
    // ==========================================
    if (action === 'init') {
      const token = extractBearerToken(req, req.body?.token)
      if (!token) {
        return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
      }

      const verified = verifyServerToken(token)
      if (!verified || !verified.valid || !verified.active) {
        return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
      }

      const { password, confirm_password } = req.body || {}
      if (!password || !confirm_password) {
        return res.status(400).json({ ok: false, error: '请输入密码和确认密码' })
      }
      if (password !== confirm_password) {
        return res.status(400).json({ ok: false, error: '两次输入的密码不一致' })
      }
      if (typeof password !== 'string' || password.length < 6 || password.length > 32) {
        return res.status(400).json({ ok: false, error: '密码长度需在 6~32 位之间' })
      }

      let filter = null
      if (verified.userId) {
        filter = { property: 'Notion用户ID', rich_text: { equals: verified.userId } }
      } else if (verified.userCode) {
        filter = { property: '专属码', title: { equals: verified.userCode } }
      }

      const queryRes = await notion.databases.query({
        database_id: databaseId,
        filter,
        page_size: 1
      })

      if (!queryRes.results || queryRes.results.length === 0) {
        return res.status(400).json({ ok: false, error: '未找到对应用户记录' })
      }

      const page = queryRes.results[0]
      const existingHash =
        page.properties?.提现密码?.rich_text?.[0]?.plain_text ||
        page.properties?.提现密码?.rich_text?.[0]?.text?.content ||
        ''

      if (existingHash && existingHash.trim()) {
        return res.status(400).json({ ok: false, error: '安全密码已设置过，无需重复初始化' })
      }

      const hash = hashPasswordScrypt(password)
      await notion.pages.update({
        page_id: page.id,
        properties: {
          提现密码: { rich_text: [{ type: 'text', text: { content: hash } }] }
        }
      })

      if (verified.userId) {
        await delCacheValue(`clipper:user:${verified.userId}`)
      }

      return res.status(200).json({ ok: true, message: '提现安全密码设置成功' })
    }

    // ==========================================
    // 2. action: 'login' (多设备提现中心登录)
    // ==========================================
    if (action === 'login') {
      const clientIp = (
        req.headers?.['x-forwarded-for']?.split(',')[0] ||
        req.headers?.['x-real-ip'] ||
        req.socket?.remoteAddress ||
        'unknown'
      ).trim()

      const ipKey = `ratelimit:login:ip:${clientIp}`
      let ipCount = 0
      if (clientIp && clientIp !== 'unknown') {
        const rawIpCount = await getCacheValue(ipKey)
        if (rawIpCount) {
          ipCount = parseInt(rawIpCount, 10) || 0
        }
        if (ipCount >= 15) {
          return res.status(429).json({ ok: false, error: '登录请求过于频繁，请稍后再试' })
        }
        await setCacheValue(ipKey, ipCount + 1, 60)
      }

      const { account, email, user_code, password } = req.body || {}
      const rawAccount = (account || email || user_code || '').trim()
      const cleanPassword = (password || '')

      if (!rawAccount || !cleanPassword) {
        return res.status(400).json({ ok: false, error: '请输入邮箱/专属码和提现密码' })
      }

      const user = await findAffiliateUser(notion, databaseId, rawAccount)
      if (!user) {
        return res.status(400).json({ ok: false, error: '用户不存在或信息不匹配' })
      }

      if (email && user.email && user.email.toLowerCase().trim() !== email.toLowerCase().trim()) {
        return res.status(400).json({ ok: false, error: '邮箱与专属码不匹配' })
      }
      if (user_code && user.userCode && user.userCode.toUpperCase().trim() !== user_code.toUpperCase().trim()) {
        return res.status(400).json({ ok: false, error: '邮箱与专属码不匹配' })
      }

      if (!user.passwordHash) {
        return res.status(400).json({ ok: false, error: '该账号尚未设置提现密码，请先通过插件外跳设置' })
      }

      const effectiveCode = (
        user.userCode ||
        (user_code || '').trim().toUpperCase() ||
        (!rawAccount.includes('@') ? rawAccount.toUpperCase() : '')
      ).trim()

      const errKey = effectiveCode ? `cache:pwd_err:${effectiveCode}` : null
      let errCount = 0
      if (errKey) {
        const rawCount = await getCacheValue(errKey)
        if (rawCount) {
          errCount = parseInt(rawCount, 10) || 0
        }

        if (errCount >= 5) {
          return res.status(400).json({
            ok: false,
            require_email_verify: true,
            error: '提现密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
          })
        }
      }

      const isPasswordValid = verifyPasswordScrypt(cleanPassword, user.passwordHash)
      if (!isPasswordValid) {
        if (errKey) {
          const newErrCount = errCount + 1
          await setCacheValue(errKey, newErrCount, 86400)

          if (newErrCount >= 5) {
            return res.status(400).json({
              ok: false,
              require_email_verify: true,
              error: '提现密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
            })
          }

          const remaining = 5 - newErrCount
          return res.status(400).json({
            ok: false,
            error: `提现密码错误，还可尝试 ${remaining} 次`
          })
        }
        return res.status(400).json({ ok: false, error: '提现密码错误' })
      }

      if (errKey) {
        await delCacheValue(errKey)
      }

      const finalUserCode =
        user.userCode ||
        (user_code || '').trim().toUpperCase() ||
        (!rawAccount.includes('@') ? rawAccount.toUpperCase() : '')

      const sessionToken = signLicenseToken({
        userId: user.userId,
        userCode: finalUserCode,
        status: user.status,
        expiresAt: user.expiresAt || (Math.floor(Date.now() / 1000) + 7200)
      })

      return res.status(200).json({
        ok: true,
        session_token: sessionToken,
        user_code: finalUserCode,
        message: '登录成功'
      })
    }

    // ==========================================
    // 3. action: 'change_with_old' (常规原密码改密)
    // ==========================================
    if (action === 'change_with_old') {
      const {
        old_password,
        new_password,
        confirm_password,
        user_code,
        email,
        token: bodyToken
      } = req.body || {}

      if (!old_password) {
        return res.status(400).json({ ok: false, error: '请输入原密码' })
      }
      if (!new_password || !confirm_password) {
        return res.status(400).json({ ok: false, error: '请输入新密码和确认密码' })
      }
      if (new_password !== confirm_password) {
        return res.status(400).json({ ok: false, error: '两次输入的新密码不一致' })
      }
      if (typeof new_password !== 'string' || new_password.length < 6 || new_password.length > 32) {
        return res.status(400).json({ ok: false, error: '新密码长度需在 6~32 位之间' })
      }

      const token = extractBearerToken(req, bodyToken)
      let verified = null
      if (token) {
        verified = verifyServerToken(token)
      }

      const cleanCode = (user_code || verified?.userCode || '').trim().toUpperCase()
      const userId = verified?.userId || ''

      if (!cleanCode && !userId) {
        return res.status(401).json({ ok: false, error: '未授权或身份标识缺失' })
      }

      let filter = null
      if (cleanCode) {
        filter = { property: '专属码', title: { equals: cleanCode } }
      } else if (userId) {
        filter = { property: 'Notion用户ID', rich_text: { equals: userId } }
      }

      const queryRes = await notion.databases.query({
        database_id: databaseId,
        filter,
        page_size: 1
      })

      if (!queryRes.results || queryRes.results.length === 0) {
        return res.status(400).json({ ok: false, error: '未找到对应用户记录' })
      }

      const page = queryRes.results[0]
      const actualCode =
        page.properties?.专属码?.title?.[0]?.plain_text ||
        cleanCode

      const errKey = `cache:pwd_err:${actualCode}`
      let errCount = 0
      const rawCount = await getCacheValue(errKey)
      if (rawCount) {
        errCount = parseInt(rawCount, 10) || 0
      }

      if (errCount >= 5) {
        return res.status(400).json({
          ok: false,
          require_email_verify: true,
          error: '原密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
        })
      }

      const storedHash =
        page.properties?.提现密码?.rich_text?.[0]?.plain_text ||
        page.properties?.提现密码?.rich_text?.[0]?.text?.content ||
        ''

      if (!storedHash || !storedHash.trim()) {
        return res.status(400).json({ ok: false, error: '尚未设置提现密码' })
      }

      const isOldPasswordCorrect = verifyPasswordScrypt(old_password, storedHash)
      if (!isOldPasswordCorrect) {
        const newErrCount = errCount + 1
        await setCacheValue(errKey, newErrCount, 86400)

        if (newErrCount >= 5) {
          return res.status(400).json({
            ok: false,
            require_email_verify: true,
            error: '原密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
          })
        }

        const remaining = 5 - newErrCount
        return res.status(400).json({
          ok: false,
          error: `原密码错误，还可尝试 ${remaining} 次`
        })
      }

      // 原密码校验通过，重置输错计数器
      await delCacheValue(errKey)

      const newHash = hashPasswordScrypt(new_password)
      await notion.pages.update({
        page_id: page.id,
        properties: {
          提现密码: { rich_text: [{ type: 'text', text: { content: newHash } }] }
        }
      })

      return res.status(200).json({ ok: true, message: '密码修改成功' })
    }

    // ==========================================
    // 4. action: 'reset_with_code' (渐进式邮箱验证码重置)
    // ==========================================
    if (action === 'reset_with_code') {
      const {
        account,
        email,
        user_code,
        verify_code,
        code,
        otp_code,
        new_password,
        confirm_password
      } = req.body || {}

      const rawAccount = (account || email || user_code || '').trim()
      const cleanVerifyCode = (verify_code || code || otp_code || '').trim()
      const cleanEmail = (email || (rawAccount.includes('@') ? rawAccount : '')).trim()
      const cleanCode = (user_code || (!rawAccount.includes('@') ? rawAccount : '')).trim().toUpperCase()

      if (!rawAccount || !cleanVerifyCode) {
        return res.status(400).json({ ok: false, error: '请输入邮箱/专属码和验证码' })
      }
      if (!new_password) {
        return res.status(400).json({ ok: false, error: '请输入新密码' })
      }
      if (confirm_password && new_password !== confirm_password) {
        return res.status(400).json({ ok: false, error: '两次输入的新密码不一致' })
      }
      if (typeof new_password !== 'string' || new_password.length < 6 || new_password.length > 32) {
        return res.status(400).json({ ok: false, error: '新密码长度需在 6~32 位之间' })
      }

      const user = await findAffiliateUser(notion, databaseId, rawAccount)
      if (!user) {
        return res.status(400).json({ ok: false, error: '未找到对应用户记录' })
      }

      if (cleanEmail && user.email && user.email.toLowerCase().trim() !== cleanEmail.toLowerCase()) {
        return res.status(400).json({ ok: false, error: '邮箱与专属码不匹配' })
      }
      if (cleanCode && user.userCode && user.userCode.toUpperCase().trim() !== cleanCode.toUpperCase()) {
        return res.status(400).json({ ok: false, error: '邮箱与专属码不匹配' })
      }

      const userId = user.userId
      const effectiveEmail = (user.email || cleanEmail).toLowerCase().trim()
      const effectiveCode = (user.userCode || cleanCode).toUpperCase().trim()

      const candidateOtpKeys = [
        effectiveEmail ? `cache:verify_code:${effectiveEmail}` : null,
        effectiveEmail ? `clipper:otp:${effectiveEmail}` : null,
        userId ? `clipper:otp:${userId}` : null,
        effectiveCode ? `cache:verify_code:${effectiveCode}` : null,
        effectiveCode ? `clipper:otp:${effectiveCode}` : null
      ].filter(Boolean)

      let foundKey = null
      let otpData = null

      for (const k of candidateOtpKeys) {
        const raw = await getCacheValue(k)
        if (raw) {
          foundKey = k
          try {
            otpData = JSON.parse(raw)
          } catch (_) {
            otpData = { code: raw, attempts: 0 }
          }
          break
        }
      }

      if (!otpData) {
        return res.status(400).json({ ok: false, error: '验证码已过期或未发送，请重新获取' })
      }

      if (otpData.scene && otpData.scene !== 'password') {
        return res.status(400).json({ ok: false, error: '验证码业务用途不符，请重新获取' })
      }

      let attempts = otpData.attempts || 0
      let matched = false
      const inputHash = crypto.createHash('sha256').update(cleanVerifyCode).digest('hex')

      if (otpData.hash && typeof otpData.hash === 'string') {
        matched = otpData.hash === inputHash || otpData.hash === cleanVerifyCode
      } else if (otpData.code !== undefined) {
        matched = String(otpData.code).trim() === cleanVerifyCode
      }

      if (!matched) {
        attempts += 1
        if (attempts >= 3) {
          // 输错满 3 次立即自爆删除所有别名 Key，防横向绕过
          for (const k of candidateOtpKeys) {
            await delCacheValue(k)
          }
          return res.status(400).json({ ok: false, error: '验证码错误次数过多已作废，请重新获取' })
        }

        const updatedData = typeof otpData === 'object' ? { ...otpData, attempts } : { code: otpData, attempts }
        const remainingTtl = Math.max(1, Math.floor(((otpData.createdAt || Date.now()) + 300000 - Date.now()) / 1000))
        // 联动更新所有别名 Key 的失败次数
        for (const k of candidateOtpKeys) {
          await setCacheValue(k, updatedData, remainingTtl)
        }
        return res.status(400).json({ ok: false, error: '验证码错误，请重新输入' })
      }

      // 验证码校验成功，全量别名 Key 立即销毁，杜绝重放攻击
      for (const k of candidateOtpKeys) {
        await delCacheValue(k)
      }

      // 清空原密码输错锁定计数
      if (effectiveCode) {
        await delCacheValue(`cache:pwd_err:${effectiveCode}`)
      }

      const newHash = hashPasswordScrypt(new_password)
      await notion.pages.update({
        page_id: user.pageId,
        properties: {
          提现密码: { rich_text: [{ type: 'text', text: { content: newHash } }] }
        }
      })

      const sessionToken = signLicenseToken({
        userId,
        userCode: effectiveCode,
        status: user.status,
        expiresAt: user.expiresAt || (Math.floor(Date.now() / 1000) + 7200)
      })

      return res.status(200).json({
        ok: true,
        session_token: sessionToken,
        user_code: effectiveCode,
        message: '密码重置成功'
      })
    }
  } catch (err) {
    console.error('[password] 接口异常:', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  }
}
