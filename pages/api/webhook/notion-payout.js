/**
 * POST /api/webhook/notion-payout
 * Notion 官方 Automation Webhook Action 自动核销返佣余额端点
 *
 * 规格：
 * 1. 鉴权：使用 crypto.timingSafeEqual 比较 NOTION_PAYOUT_WEBHOOK_SECRET（防时序攻击）
 * 2. 排他锁：基于 Redis 分布式锁 (lock:payout:pageId, TTL 10s) 防重复并发触发
 * 3. 幂等核销：
 *    - 仅当 提现状态 === '已打款' 且 申请提现金额 > 0 时扣减 返佣余额 并将 申请提现金额 置为 0
 *    - 若已核销 (申请提现金额 === 0) 或 状态不符，幂等安全返回 200，不重复扣减
 * 4. 缓存同步：主动清除 Central DB 缓存，保证扩展端心跳秒级获取最新核销后余额
 */

import crypto from 'crypto'
import { getNotionClient, setLedgerCache } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

function timingSafeCheck(a, b) {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false
  const hashA = crypto.createHash('sha256').update(a).digest()
  const hashB = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  }

  // 1. 验证 Webhook Secret
  const expectedSecret = process.env.NOTION_PAYOUT_WEBHOOK_SECRET
  if (!expectedSecret) {
    return res.status(500).json({ ok: false, error: 'Webhook 服务端未配置 Secret' })
  }

  const providedSecret =
    req.query?.secret ||
    req.headers?.['x-notion-webhook-secret'] ||
    (typeof req.headers?.authorization === 'string'
      ? req.headers.authorization.replace(/^Bearer\s+/i, '').trim()
      : '')

  if (!timingSafeCheck(providedSecret, expectedSecret)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' })
  }

  // 2. 提取 Page ID
  const pageId =
    req.body?.data?.id ||
    req.body?.page_id ||
    req.body?.id ||
    req.query?.page_id ||
    req.query?.id

  if (!pageId || typeof pageId !== 'string') {
    return res.status(400).json({ ok: false, error: '缺少 pageId 参数' })
  }

  const cleanPageId = pageId.trim()
  const lockKey = `lock:payout:${cleanPageId.replace(/-/g, '')}`
  let lockAcquired = false

  try {
    // 3. 获取 Redis 分布式排他锁 (TTL 10s)
    if (redisClient && typeof redisClient.set === 'function') {
      try {
        const lockRes = await redisClient.set(lockKey, '1', 'PX', 10000, 'NX')
        if (lockRes === 'OK' || lockRes === true) {
          lockAcquired = true
        } else {
          return res.status(200).json({ ok: true, message: '该工单正在核销处理中，请勿重复触发' })
        }
      } catch (err) {
        console.warn('[notion-payout] Redis lock warning:', err)
      }
    }

    // 4. 从 Central Notion DB 读取目标页面信息
    const notion = getNotionClient()
    const page = await notion.pages.retrieve({ page_id: cleanPageId })

    const status =
      page.properties?.提现状态?.select?.name ||
      page.properties?.Status?.select?.name ||
      ''
    const requestedAmount =
      page.properties?.申请提现金额?.number ||
      page.properties?.Withdraw_Amount?.number ||
      0
    const currentBalance =
      page.properties?.返佣余额?.number ||
      page.properties?.Commission_Balance?.number ||
      0
    const userId =
      page.properties?.Notion用户ID?.rich_text?.[0]?.plain_text || ''
    const userCode =
      page.properties?.专属码?.title?.[0]?.plain_text || ''

    // 5. 校验状态机与幂等核销
    if (status === '已打款' && requestedAmount > 0) {
      // 仅清零申请提现金额，不二次扣减返佣余额（余额已在用户申请提现时即时扣减）
      await notion.pages.update({
        page_id: cleanPageId,
        properties: {
          申请提现金额: { number: 0 }
        }
      })

      // 刷新缓存
      if (typeof setLedgerCache === 'function') {
        if (userId) await setLedgerCache(`clipper:user:${userId}`, null)
        if (userCode) await setLedgerCache(`clipper:code:${userCode}`, null)
      }

      return res.status(200).json({
        ok: true,
        message: '打款完成，已清零申请提现金额',
        clearedAmount: requestedAmount,
        currentBalance
      })
    }

    // 状态为 已拒绝 或 已驳回 时：资金原路回滚退回返佣余额
    if ((status === '已拒绝' || status === '已驳回') && requestedAmount > 0) {
      const restoredBalance = Math.round((currentBalance + requestedAmount) * 100) / 100

      await notion.pages.update({
        page_id: cleanPageId,
        properties: {
          返佣余额: { number: restoredBalance },
          申请提现金额: { number: 0 }
        }
      })

      // 刷新缓存
      if (typeof setLedgerCache === 'function') {
        if (userId) await setLedgerCache(`clipper:user:${userId}`, null)
        if (userCode) await setLedgerCache(`clipper:code:${userCode}`, null)
      }

      return res.status(200).json({
        ok: true,
        message: '提现已拒绝，申请资金已原路退回返佣余额',
        restoredBalance
      })
    }

    // 幂等处理：无需扣减
    return res.status(200).json({
      ok: true,
      message: '无需核销或已处理'
    })
  } catch (err) {
    console.error('[notion-payout] 异常:', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  } finally {
    // 6. 释放 Redis 锁
    if (lockAcquired && redisClient && typeof redisClient.del === 'function') {
      try {
        await redisClient.del(lockKey)
      } catch (_) {}
    }
  }
}
