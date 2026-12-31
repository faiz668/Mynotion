import { applyTrialUser } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

// Memory cache fallback for rate limiting
const memoryRateLimit = new Map()

async function checkTrialRateLimit(clientIp) {
  if (!clientIp || clientIp === 'unknown') return { allowed: true }
  const key = `ratelimit:trial:apply:ip:${clientIp}`
  let count = 0

  if (redisClient && typeof redisClient.get === 'function') {
    try {
      const raw = await redisClient.get(key)
      if (raw) count = parseInt(raw, 10) || 0
      if (count >= 10) return { allowed: false }
      await redisClient.set(key, String(count + 1), 'EX', 3600)
      return { allowed: true }
    } catch (_) {}
  }

  // Memory fallback
  const now = Date.now()
  const entry = memoryRateLimit.get(key)
  if (entry && entry.resetAt > now) {
    if (entry.count >= 10) return { allowed: false }
    entry.count += 1
  } else {
    memoryRateLimit.set(key, { count: 1, resetAt: now + 3600 * 1000 })
  }
  return { allowed: true }
}

/**
 * 申请 3 天全功能免费体验接口
 * POST /api/license/trial/apply
 */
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

  const clientIp = (
    req.headers?.['x-forwarded-for']?.split(',')[0] ||
    req.headers?.['x-real-ip'] ||
    req.socket?.remoteAddress ||
    'unknown'
  ).trim()

  const limitCheck = await checkTrialRateLimit(clientIp)
  if (!limitCheck.allowed) {
    return res.status(429).json({ ok: false, error: '申请体验过于频繁，请稍后再试' })
  }

  const { user_id, inviter_code, email } = req.body || {}

  if (!user_id) {
    return res.status(400).json({ ok: false, error: '缺少 user_id 参数' })
  }

  try {
    const result = await applyTrialUser({
      userId: user_id,
      inviterCode: inviter_code,
      email
    })

    if (!result.ok) {
      return res.status(400).json(result)
    }

    return res.status(200).json(result)
  } catch (err) {
    console.error('[apply-trial] 接口异常', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  }
}

