/**
 * POST /api/pay/verify-discount
 * 预核验优惠码有效性与减免金额
 * - 用户主动点击【核验】触发
 * - Redis 智能双轨缓存：永久码缓存 60s 防 Notion 429 报错，一次性码零缓存直查 Notion 保证实时性，假码缓存 10s 防穿透
 * - Redis 分布式 IP 频控（单 IP 15 次/分）
 * - 只读无锁：不执行 Redis NX 锁，不占用优惠码
 */
import { lookupDiscountCode } from '@/lib/notion-discount'
import { redisClient, getCache, setCache } from '@/lib/cache/redis_cache'

// 内存 IP 频率限制器（Redis 异常时的本地兜底）
const localRateLimitMap = new Map()
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 分钟
const MAX_REQUESTS_PER_WINDOW = 15

async function checkRateLimit(ip) {
  // 优先尝试 Redis 分布式频控
  if (redisClient && typeof redisClient.incr === 'function') {
    try {
      const key = `notionnext:discount:ratelimit:${ip}`
      const current = await redisClient.incr(key)
      if (current === 1) {
        await redisClient.expire(key, 60)
      }
      return current <= MAX_REQUESTS_PER_WINDOW
    } catch (e) {
      console.warn('[verify-discount] Redis ratelimit fallback to memory:', e)
    }
  }

  // 本地内存频控兜底
  const now = Date.now()
  const record = localRateLimitMap.get(ip) || { count: 0, resetTime: now + RATE_LIMIT_WINDOW }

  if (now > record.resetTime) {
    record.count = 1
    record.resetTime = now + RATE_LIMIT_WINDOW
    localRateLimitMap.set(ip, record)
    return true
  }

  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    return false
  }

  record.count++
  localRateLimitMap.set(ip, record)
  return true
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' })
  }

  // 1. CSRF 防护：Origin / Referer 白名单
  const allowedOrigin = process.env.NEXT_PUBLIC_SITE_URL
  if (allowedOrigin) {
    const headers = req.headers || {}
    const requestOrigin = headers.origin || headers.referer
    let isMatch = false
    if (requestOrigin) {
      try {
        const reqUrl = new URL(requestOrigin)
        const reqHost = reqUrl.hostname
        let allowedOriginBase = ''
        try {
          allowedOriginBase = new URL(allowedOrigin).origin
        } catch (_) {}

        isMatch =
          (allowedOriginBase && reqUrl.origin === allowedOriginBase) ||
          reqHost === 'one2agi.com' ||
          reqHost.endsWith('.one2agi.com') ||
          reqHost === 'localhost' ||
          reqHost === '127.0.0.1'
      } catch (e) {
        isMatch = false
      }
    }
    if (!isMatch) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        code: 'CSRF_FORBIDDEN'
      })
    }
  }

  // 2. IP 频控防穷举与防刷
  const clientIp =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    '127.0.0.1'

  const isAllowed = await checkRateLimit(clientIp)
  if (!isAllowed) {
    return res.status(429).json({
      success: false,
      valid: false,
      error: '核验过于频繁，请稍后再试',
      code: 'RATE_LIMITED'
    })
  }

  try {
    const { code } = req.body || {}
    const trimmedCode = (typeof code === 'string' ? code.trim().toUpperCase() : '')

    if (!trimmedCode) {
      return res.status(400).json({
        success: false,
        valid: false,
        error: '请输入优惠码',
        code: 'EMPTY_CODE'
      })
    }

    // 参数长度与合法性校验（防注入 / 异常超长字符）
    if (trimmedCode.length > 30 || !/^[A-Za-z0-9_-]+$/.test(trimmedCode)) {
      return res.status(200).json({
        success: true,
        valid: false,
        error: '优惠码格式不正确或无效',
        code: 'INVALID_FORMAT'
      })
    }

    // 3. Redis 双轨智能缓存查询
    const cacheKey = `notionnext:discount:verify:${trimmedCode}`
    const cached = await getCache(cacheKey)
    if (cached) {
      return res.status(200).json({
        success: true,
        ...cached
      })
    }

    // 4. 直连 Notion 数据库查询
    const discount = await lookupDiscountCode(trimmedCode)

    if (!discount) {
      const notFoundResult = {
        valid: false,
        error: '优惠码不存在或已停用',
        code: 'NOT_FOUND'
      }
      // 假码/不存在的码缓存 10 秒（防黑客随机脚本轰炸穿透 Notion）
      await setCache(cacheKey, notFoundResult, 10)

      return res.status(200).json({
        success: true,
        ...notFoundResult
      })
    }

    // 5. 一次性码使用状态判定
    if (discount.isOneTime && discount.used) {
      return res.status(200).json({
        success: true,
        valid: false,
        error: '该一次性优惠码已被使用',
        code: 'ALREADY_USED'
      })
    }

    if (typeof discount.amount !== 'number' || discount.amount <= 0) {
      return res.status(200).json({
        success: true,
        valid: false,
        error: '优惠金额异常',
        code: 'INVALID_AMOUNT'
      })
    }

    // 6. 脱敏返回核验结果
    const responsePayload = {
      valid: true,
      amount: discount.amount,
      name: discount.name || trimmedCode,
      code: discount.code || trimmedCode,
      isOneTime: discount.isOneTime
    }

    // 永久码在 Redis 缓存 60 秒，高并发秒级响应且保护 Notion API；一次性码不进缓存
    if (!discount.isOneTime) {
      await setCache(cacheKey, responsePayload, 60)
    }

    return res.status(200).json({
      success: true,
      ...responsePayload
    })
  } catch (err) {
    console.error('[verify-discount] 核验出错:', err)
    return res.status(500).json({
      success: false,
      valid: false,
      error: '优惠码核验系统繁忙，请稍后重试',
      code: 'SERVER_ERROR'
    })
  }
}
