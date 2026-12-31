/**
 * POST /api/pay/verify-ref
 * 邀请码存在性与折扣预核验接口
 *
 * 规格：
 * 1. 仅限 POST 请求，否则 405 Method Not Allowed
 * 2. 校验 referralCode 参数存在性与格式（^ONE-[A-Z0-9]{8}$）
 * 3. 拦截自荐（referralCode === buyerCode || referralCode === deriveUserCode(buyerUid)），返回 400
 * 4. 存在性核验：优先查询 Redis 缓存 (clipper:code:ONE-XXXXXX, TTL 300s)，未命中则查询 Central Notion 数据库
 * 5. 状态码与响应：
 *    - 存在且有效：200 { valid: true, discountPercent, originalPrice: 139, discountPrice }
 *    - 邀请码不存在：200 { valid: false, error: '邀请码不存在，无优惠' }
 *    - 自荐/参数格式非法：400 { valid: false, error: '...' }
 *    - 异常错误：500 { valid: false, error: '核验异常，请稍后重试' }
 */

import { deriveUserCode, isValidUserCode, lookupUserByCodeInNotion, getLedgerConfig } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ valid: false, error: 'Method Not Allowed' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch (_) {
      return res.status(400).json({ valid: false, error: '请求数据格式错误' })
    }
  }

  const { referralCode, buyerCode, buyerUid } = body || {}
  if (!referralCode || typeof referralCode !== 'string') {
    return res.status(400).json({ valid: false, error: '缺少邀请码参数' })
  }

  const cleanRef = referralCode.trim().toUpperCase()
  if (!isValidUserCode(cleanRef)) {
    return res.status(400).json({ valid: false, error: '邀请码格式不正确' })
  }

  const cleanBuyerCode = (typeof buyerCode === 'string' ? buyerCode.trim().toUpperCase() : '')
  const cleanBuyerUid = (typeof buyerUid === 'string' ? buyerUid.trim() : '')
  if (
    (cleanBuyerCode && cleanRef === cleanBuyerCode) ||
    (cleanBuyerUid && cleanRef === deriveUserCode(cleanBuyerUid))
  ) {
    return res.status(400).json({ valid: false, error: '无法使用自己的专属码（不享优惠）' })
  }

  try {
    let inviterRecord = null
    const cacheKey = `clipper:code:${cleanRef}`
    if (redisClient && typeof redisClient.get === 'function') {
      try {
        const cached = await redisClient.get(cacheKey)
        if (cached) {
          inviterRecord = typeof cached === 'string' ? JSON.parse(cached) : cached
        }
      } catch (err) {
        console.warn('[verify-ref] Redis get warning:', err)
      }
    }

    if (!inviterRecord) {
      inviterRecord = await lookupUserByCodeInNotion(cleanRef)
      if (inviterRecord && redisClient && typeof redisClient.set === 'function') {
        try {
          await redisClient.set(cacheKey, JSON.stringify(inviterRecord), 'EX', 300)
        } catch (err) {
          console.warn('[verify-ref] Redis set warning:', err)
        }
      }
    }

    if (!inviterRecord) {
      return res.status(200).json({ valid: false, error: '邀请码不存在，无优惠' })
    }

    const config = getLedgerConfig()
    const discountPercent = parseFloat(process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT || '10') || 10
    const originalPrice = config.priceCny || 139.0
    const discountPrice = Math.round(originalPrice * (1 - discountPercent / 100) * 100) / 100

    return res.status(200).json({
      valid: true,
      discountPercent,
      originalPrice,
      discountPrice
    })
  } catch (err) {
    console.error('[verify-ref] error:', err)
    return res.status(500).json({ valid: false, error: '核验异常，请稍后重试' })
  }
}
