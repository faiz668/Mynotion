/**
 * POST /api/affiliate/send-verify-code
 * 发送更换收款支付宝账号或重置提现密码的邮箱验证码 (Resend API)
 *
 * 安全风控：
 * 1. Bearer Token 身份鉴权 (verifyServerToken)，当 scene === 'reset_password' 时放宽免登录
 * 2. 同一 UID / 邮箱 60 秒冷却时间防刷
 * 3. 单用户单日最多发送 5 次验证码
 * 4. 6 位数字验证码 SHA-256 哈希缓存 (TTL 300s)
 * 5. reset_password 场景防邮箱枚举保护：查无用户依然返回无差别成功文案
 */

import crypto from 'crypto'
import {
  verifyServerToken,
  getNotionClient,
  findAffiliateUser,
  extractUserInfoFromPage
} from '@/lib/notion-clipper-ledger'
import { getResendClient } from '@/lib/resend'
import { redisClient } from '@/lib/cache/redis_cache'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

  const { user_id, email, account, user_code, scene = 'bind_alipay' } = req.body || {}
  const isPublicReset = scene === 'reset_password'

  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  let token = ''
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (match && match[1]) {
      token = match[1].trim()
    }
  }

  let verified = null
  if (token) {
    verified = verifyServerToken(token)
  }

  // 若非未登录重置密码场景，强制校验 Bearer Token
  if (!isPublicReset) {
    if (!token) {
      return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
    }
    if (!verified || !verified.valid || !verified.active) {
      return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
    }
    if (user_id && verified.userId && user_id !== verified.userId) {
      return res.status(401).json({ ok: false, error: '身份不匹配' })
    }
  }

  try {
    let targetEmail = ''
    let targetUserId = ''
    let targetCode = ''
    let normalizedAccount = ''
    let publicCooldownKey = ''
    let clientIp = ''
    let ipKey = ''
    let ipCount = 0

    if (isPublicReset) {
      // 未登录态找回密码场景
      normalizedAccount = (account || email || user_code || user_id || '').toLowerCase().trim()
      if (!normalizedAccount) {
        return res.status(400).json({ ok: false, error: '请输入邮箱或专属码' })
      }

      publicCooldownKey = `clipper:otp:cooldown:${normalizedAccount}`

      // 防 Notion API 穿透：在查询 Notion 数据库前，优先检查该 normalizedAccount 是否处于 60s 冷却中
      let isCoolingDown = false
      if (redisClient && typeof redisClient.get === 'function') {
        try {
          const cdVal = await redisClient.get(publicCooldownKey)
          if (cdVal) isCoolingDown = true
        } catch (_) {}
      }

      if (isCoolingDown) {
        return res.status(429).json({ ok: false, error: '发送验证码过于频繁，请稍后再试' })
      }

      // IP 级风控防线：防止恶意攻击者遍历不同账号发动邮件风暴 (单 IP 每小时最多 15 次)
      clientIp = (
        req.headers['x-forwarded-for']?.split(',')[0] ||
        req.headers['x-real-ip'] ||
        req.socket?.remoteAddress ||
        'unknown'
      ).trim()
      ipKey = `clipper:otp:ip:${clientIp}`
      if (clientIp && clientIp !== 'unknown' && redisClient && typeof redisClient.get === 'function') {
        try {
          const ipVal = await redisClient.get(ipKey)
          if (ipVal) ipCount = parseInt(ipVal, 10) || 0
        } catch (_) {}
      }
      if (ipCount >= 15) {
        return res.status(429).json({ ok: false, error: '当前网络请求过于频繁，请稍后再试' })
      }

      const notion = getNotionClient()
      const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
      if (!databaseId) {
        return res.status(500).json({ ok: false, error: '数据库配置异常' })
      }

      const user = await findAffiliateUser(notion, databaseId, normalizedAccount)

      // 防邮箱枚举攻击与 Notion API 穿透：
      // 无论账号在 Notion 中是否存在，均必须在 Redis 中为该 normalizedAccount 写入 60s 冷却标记！
      if (!user) {
        if (redisClient && typeof redisClient.set === 'function') {
          try {
            await redisClient.set(publicCooldownKey, '1', 'EX', 60)
          } catch (_) {}
        }
        return res.status(200).json({
          ok: true,
          message: '若该账号存在，验证码已发送至您的 Notion 注册邮箱'
        })
      }

      targetEmail = user.email
      targetUserId = user.userId
      targetCode = user.userCode

      if (!targetEmail || !EMAIL_RE.test(targetEmail)) {
        // 防枚举攻击：无有效邮箱时同样写入 60s 冷却并返回模糊提示
        if (redisClient && typeof redisClient.set === 'function') {
          try {
            await redisClient.set(publicCooldownKey, '1', 'EX', 60)
          } catch (_) {}
        }
        return res.status(200).json({
          ok: true,
          message: '若该账号存在，验证码已发送至您的 Notion 注册邮箱'
        })
      }
    } else {
      // 已登录态常规场景 (bind_alipay / change_password)
      targetUserId = verified?.userId || user_id
      if (!targetUserId) {
        return res.status(400).json({ ok: false, error: '缺少用户身份标识' })
      }

      targetEmail = verified?.email || ''
      if (!targetEmail || !EMAIL_RE.test(targetEmail)) {
        const notion = getNotionClient()
        const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
        if (databaseId) {
          const queryRes = await notion.databases.query({
            database_id: databaseId,
            filter: {
              property: 'Notion用户ID',
              rich_text: { equals: targetUserId }
            },
            page_size: 1
          })
          if (queryRes?.results?.length > 0) {
            const userInfo = extractUserInfoFromPage(queryRes.results[0])
            targetEmail = userInfo.email
            if (!targetCode) {
              targetCode = userInfo.userCode
            }
          }
        }
      }

      if (!targetEmail || !EMAIL_RE.test(targetEmail)) {
        return res.status(400).json({ ok: false, error: '未找到该用户绑定的 Notion 注册邮箱' })
      }
    }

    const cleanEmail = targetEmail.toLowerCase().trim()
    const rateLimitId = targetUserId || cleanEmail

    // 2. 频控风控检查：60 秒冷却 (仅在已登录态场景执行，未登录态在查询 Notion 前已完成校验)
    const cooldownKey = `clipper:otp:cooldown:${rateLimitId}`
    if (!isPublicReset) {
      let isCoolingDown = false
      if (redisClient && typeof redisClient.get === 'function') {
        try {
          const cdVal = await redisClient.get(cooldownKey)
          if (cdVal) isCoolingDown = true
        } catch (_) {}
      }

      if (isCoolingDown) {
        return res.status(429).json({ ok: false, error: '发送验证码过于频繁，请稍后再试' })
      }
    }

    // 3. 单日上限检查：单日最多 5 次
    const dailyKey = `clipper:otp:daily:${rateLimitId}`
    let dailyCount = 0
    if (redisClient && typeof redisClient.get === 'function') {
      try {
        const dVal = await redisClient.get(dailyKey)
        if (dVal) dailyCount = parseInt(dVal, 10) || 0
      } catch (_) {}
    }

    if (dailyCount >= 5) {
      return res.status(429).json({ ok: false, error: '今日验证码发送次数已达上限（5次），请明日再试' })
    }

    // 4. 生成 6 位随机数字验证码并存入缓存 (TTL 300s)
    const otpCode = crypto.randomInt(100000, 1000000).toString()
    const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex')
    const isPasswordScene = scene === 'password' || scene === 'reset_password' || scene === 'change_password'
    const otpPayload = JSON.stringify({
      hash: otpHash,
      scene: isPasswordScene ? 'password' : 'withdraw',
      attempts: 0,
      createdAt: Date.now()
    })

    if (redisClient && typeof redisClient.set === 'function') {
      try {
        if (targetUserId) {
          await redisClient.set(`clipper:otp:${targetUserId}`, otpPayload, 'EX', 300)
        }
        if (cleanEmail) {
          await redisClient.set(`clipper:otp:${cleanEmail}`, otpPayload, 'EX', 300)
        }
        if (targetCode) {
          await redisClient.set(`clipper:otp:${targetCode.toUpperCase()}`, otpPayload, 'EX', 300)
        }
        await redisClient.set(cooldownKey, '1', 'EX', 60)
        if (isPublicReset && publicCooldownKey && publicCooldownKey !== cooldownKey) {
          await redisClient.set(publicCooldownKey, '1', 'EX', 60)
        }
        await redisClient.set(dailyKey, String(dailyCount + 1), 'EX', 86400)
        if (isPublicReset && clientIp && clientIp !== 'unknown') {
          await redisClient.set(ipKey, String(ipCount + 1), 'EX', 3600)
        }
      } catch (err) {
        console.warn('[send-verify-code] Redis set error:', err)
      }
    }

    // 5. 通过 Resend 发送邮件
    const resend = getResendClient()
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@one2agi.com'
    const isPwdReset = scene === 'change_password' || scene === 'reset_password'
    const isWise = scene === 'bind_wise'
    const subject = isPwdReset
      ? '【one2notion】提现安全密码重置验证码'
      : isWise
        ? '【one2notion】Wise 跨国收款账户换绑验证码'
        : '【one2notion】收款账户换绑验证码'
    const desc = isPwdReset
      ? '您好，您正在申请重置提现安全密码，本次操作的邮箱验证码为：'
      : isWise
        ? '您好，您正在申请修改/换绑 Wise 跨国收款账户，本次操作的邮箱验证码为：'
        : '您好，您正在申请更换收款支付宝账号，本次操作的邮箱验证码为：'
    const html = `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px;">
        <h2 style="color: #111827; margin-bottom: 16px;">one2notion 安全中心</h2>
        <p style="color: #374151; font-size: 14px; line-height: 1.5;">${desc}</p>
        <div style="text-align: center; margin: 24px 0;">
          <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #2563eb; background: #eff6ff; padding: 12px 24px; border-radius: 6px;">${otpCode}</span>
        </div>
        <p style="color: #6b7280; font-size: 12px;">验证码有效期为 5 分钟。如非本人操作，请忽略此邮件，切勿将验证码泄露给他人。</p>
      </div>
    `

    await resend.emails.send({
      from: fromEmail,
      to: targetEmail,
      subject,
      html
    })

    const successMsg = isPublicReset
      ? '若该账号存在，验证码已发送至您的 Notion 注册邮箱'
      : '验证码已发送至您的 Notion 注册邮箱'

    return res.status(200).json({ ok: true, message: successMsg })
  } catch (err) {
    console.error('[send-verify-code] 异常:', err)
    return res.status(500).json({ ok: false, error: '发送验证码服务繁忙，请稍后重试' })
  }
}

