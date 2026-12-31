/**
 * 订单履约深模块 (Order Fulfillment Deep Module)
 * 集中管理境内（微信支付 / Z-Pay）与境外（Creem）全渠道支付成功后的发货、记账与权益开通。
 *
 * 核心架构特性：
 * 1. 深度模块封装 (Deep Module)：对外暴露极简小接口 fulfillPaidOrder(orderContext)
 * 2. 分布式互斥锁：基于 Redis NX 自动拦截并发重试，杜绝同订单并发抢占 Token
 * 3. 两级幂等保障：第一级 Redis 快速命中 + 第二级 Notion 数据库穿透核验，不烧新 Token
 * 4. 汇率自动折算：美元订单根据实时汇率折算为人民币金额落库，对齐境内外财务报表
 * 5. 死信熔断告警：Token 资源池耗尽时立即触发企业微信/邮件死信告警并返回失败供网关重试
 */

const { createOrderPage, findOrderByTradeNo, incrementRetryCount, getNotionClient } = require('@/lib/notion-order')
const { lookupUnusedToken, markTokenAsUsed, markTokenWithTier, unlockTokenSyncPermission } = require('@/lib/notion-token')
const { lookupDiscountCode, markDiscountCodeUsed } = require('@/lib/notion-discount')
const { fulfillClipperOrder } = require('@/lib/notion-clipper-ledger')
const { fetchCachedExchangeRates } = require('@/lib/exchange-rate')
const { notifyDeadLetter } = require('@/lib/dead-letter')
const { redisClient } = require('@/lib/cache/redis_cache')

async function markWebhookPushed(pageId, outTradeNo) {
  if (!pageId) return
  const notion = typeof getNotionClient === 'function' ? getNotionClient() : null
  if (!notion) return
  try {
    await notion.pages.update({
      page_id: pageId,
      properties: { webhook_pushed: { checkbox: true } }
    })
  } catch (e) {
    console.error('[order-fulfillment] 标记 webhook_pushed 失败', { outTradeNo, error: e.message })
  }
}

/**
 * 标准订单履约主函数
 * @param {Object} orderCtx
 * @param {string} orderCtx.orderId - 商户唯一订单号 / 流水号
 * @param {string} [orderCtx.tradeNo] - 支付通道凭证号（可选，默认同 orderId）
 * @param {'cny'|'usd'} orderCtx.currency - 支付币种
 * @param {number} orderCtx.rawAmount - 支付原始金额
 * @param {string} orderCtx.customerEmail - 接收发货的电子邮箱
 * @param {string} [orderCtx.customerName] - 用户姓名
 * @param {string} [orderCtx.productId] - 产品识别码 (starter-basic|pro|premium, clipper-pro|month)
 * @param {string} [orderCtx.productName] - 产品名称
 * @param {string} [orderCtx.discountCode] - 优惠券 / 邀请码
 * @param {'wechat'|'creem'|'alipay'} [orderCtx.paymentChannel] - 支付通道渠道名
 * @param {Object} [orderCtx.metadata] - 附加追踪字段 (uid, userCode, ref 等)
 * @returns {Promise<Object>}
 */
async function fulfillPaidOrder(orderCtx) {
  const {
    orderId,
    tradeNo = orderId,
    currency = 'cny',
    rawAmount = 0,
    customerEmail = '',
    customerName = 'Customer',
    productId = '',
    productName = '',
    discountCode = '',
    paymentChannel = 'wechat',
    metadata = {}
  } = orderCtx

  // 1. 判定产品归属类别 (Starter 知行OS vs Clipper 剪藏 vs 补差价升级)
  const pidStr = productId != null ? String(productId) : ''
  const isUpgrade =
    pidStr === 'starter-upgrade-pro' ||
    (productName && (productName.includes('升级超级个体版差价') || productName.includes('补差价')))

  const isClipper =
    !isUpgrade &&
    (pidStr.startsWith('clipper') ||
      pidStr === 'one2notion' ||
      productName.includes('剪藏') ||
      productName.includes('one2notion') ||
      ((Boolean(metadata.uid) || Boolean(metadata.buyer_code) || Boolean(metadata.userCode) || Boolean(metadata.user_code)) &&
        !pidStr.startsWith('starter-') &&
        !['1', '2', '3'].includes(pidStr) &&
        !productName.includes('知行OS') &&
        !productName.includes('Starter') &&
        !productName.includes('基础版') &&
        !productName.includes('超级个体') &&
        !productName.includes('私享进化')))

  const isStarter = !isUpgrade && !isClipper

  const starterNameMap = {
    'starter-basic': '知行OS 行动先锋版',
    'starter-pro': '知行OS 超级个体版',
    'starter-premium': '知行OS 私享进化版',
    1: '知行OS 行动先锋版',
    2: '知行OS 超级个体版',
    3: '知行OS 私享进化版'
  }
  const resolvedProductName =
    productName ||
    starterNameMap[productId] ||
    (isClipper ? 'Notion 剪藏助手 会员订阅' : '知行OS')

  // 2. 分布式互斥锁：基于 Redis NX 拦截并发重放
  const redisLockKey = `lock:order:fulfillment:${orderId}`
  const redisOrderKey = `order:fulfilled:${orderId}`
  let lockAcquired = false

  if (redisClient && typeof redisClient.set === 'function') {
    try {
      const lockRes = await redisClient.set(redisLockKey, '1', 'EX', 30, 'NX')
      if (!lockRes) {
        console.log('[order-fulfillment] 并发拦截：该订单正由另一请求处理中，直接返回 processing:', orderId)
        return {
          success: true,
          orderId,
          status: 'processing'
        }
      }
      lockAcquired = true
    } catch (e) {
      console.warn('[order-fulfillment] Redis 获取分布式锁异常:', e.message)
    }
  }

  try {
    // 3. 第一级幂等（Redis 缓存已发货标记）
    if (redisClient && typeof redisClient.get === 'function') {
      try {
        const cached = await redisClient.get(redisOrderKey)
        if (cached) {
          console.log('[order-fulfillment] 幂等命中 (Redis)，已完成发货，直接放行:', orderId)
          return {
            success: true,
            orderId,
            status: 'already_fulfilled',
            productName: resolvedProductName,
            productLink: 'already_fulfilled'
          }
        }
      } catch (e) {
        console.warn('[order-fulfillment] Redis 获取订单缓存异常:', e.message)
      }
    }

    // 4. 订单创建时间（Beijing 时间 'YYYY-MM-DD HH:mm:ss'，对齐运营与微信支付规范）
    const now = new Date()
    const paidAtISO = new Date(now.getTime() + 8 * 3600 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ')

    // ==========================================
    // 5. 分支 U: 知行OS 补差价升级 (starter-upgrade-pro)
    // ==========================================
    if (isUpgrade) {
      const upgradeProductName = productName || '知行OS·先锋版升级超级个体版差价'
      const targetToken = metadata.token || orderCtx.token || ''

      // 5.1 第二级幂等（Notion 订单库查重）
      if (typeof findOrderByTradeNo === 'function') {
        try {
          const existingOrder = await findOrderByTradeNo(orderId)
          if (existingOrder) {
            console.log('[order-fulfillment] 幂等命中 (Notion)，补差价升级订单已存在，直接放行:', orderId)
            if (redisClient && typeof redisClient.set === 'function') {
              await redisClient.set(redisOrderKey, JSON.stringify({ pageId: existingOrder.id, fulfilled: true, upgrade: true }), 'EX', 86400 * 30).catch(() => {})
            }
            return {
              success: true,
              orderId,
              status: 'already_fulfilled',
              productName: upgradeProductName,
              token: targetToken
            }
          }
        } catch (e) {
          console.warn('[order-fulfillment] 查询已有补差价订单异常:', e.message)
        }
      }

      // 5.2 原子解锁 Notion Token 表中的权限（优先记录商户订单号 orderId）
      let unlocked = false
      if (typeof unlockTokenSyncPermission === 'function' && targetToken) {
        unlocked = await unlockTokenSyncPermission(targetToken, orderId || tradeNo)
      }
      if (!unlocked) {
        console.error('[order-fulfillment] 致命错误: 补差价解锁 Token 同步权限失败!', {
          orderId,
          targetToken
        })
        return {
          success: false,
          orderId,
          status: 'failed',
          error: 'Failed to unlock token sync permission in Notion'
        }
      }

      // 5.3 写入订单主表记账（状态标记为'已发送'，避免重复触发发信提醒）
      const pageId = await createOrderPage({
        productName: upgradeProductName,
        outTradeNo: orderId,
        tradeNo,
        email: customerEmail,
        name: customerName,
        discountCode: '',
        amount: rawAmount || 70,
        status: '已发送',
        paidAt: paidAtISO,
        productLink: '',
        notes: `原Token: ${targetToken} · 站内自主补差价升级`
      })

      // 5.4 写入 Redis 幂等缓存 (30 天 TTL)
      if (redisClient && typeof redisClient.set === 'function') {
        try {
          await redisClient.set(redisOrderKey, JSON.stringify({ pageId, fulfilled: true, upgrade: true }), 'EX', 86400 * 30)
        } catch (e) {
          console.warn('[order-fulfillment] Redis set 补差价订单缓存异常:', e.message)
        }
      }

      return {
        success: true,
        orderId,
        status: 'paid',
        productName: upgradeProductName,
        token: targetToken
      }
    }

    // ==========================================
    // 6. 分支 A: Starter 知行OS 自动发货与记账
    // ==========================================
    if (isStarter) {
      // 5.1 第二级幂等（知行OS Notion 订单数据库查重，防重放发货）
      if (typeof findOrderByTradeNo === 'function') {
        try {
          const existingOrder = await findOrderByTradeNo(orderId)
          if (existingOrder && existingOrder.productLink) {
            console.log('[order-fulfillment] 幂等命中 (Notion)，订单已存在产品链接，直接放行:', orderId)
            if (redisClient && typeof redisClient.set === 'function') {
              await redisClient.set(redisOrderKey, JSON.stringify({ pageId: existingOrder.id, fulfilled: true }), 'EX', 86400 * 30).catch(() => {})
            }
            return {
              success: true,
              orderId,
              status: 'already_fulfilled',
              productName: resolvedProductName,
              productLink: 'already_fulfilled'
            }
          }
        } catch (e) {
          console.warn('[order-fulfillment] 查询已有订单异常:', e.message)
        }
      }

      // 5.2 财务汇率换算：美金折算为人民币元入账
      let cnyAmount = rawAmount
      if (currency === 'usd') {
        let liveRate = 7.2
        try {
          const exchangeRates = await fetchCachedExchangeRates()
          if (exchangeRates && typeof exchangeRates.USD_CNY === 'number') {
            liveRate = exchangeRates.USD_CNY
          }
        } catch (_) {}
        cnyAmount = Math.round(rawAmount * liveRate)
      } else {
        cnyAmount = rawAmount
      }

      // 6.2 规格名称格式化
      const productNameMap = {
        'starter-basic': '知行OS 行动先锋版',
        'starter-pro': '知行OS 超级个体版',
        'starter-premium': '知行OS 私享进化版',
        1: '知行OS 行动先锋版',
        2: '知行OS 超级个体版',
        3: '知行OS 私享进化版'
      }
      const baseProductName = productName || productNameMap[productId] || '知行OS'
      const formattedProductName = currency === 'usd'
        ? `${baseProductName} ($${rawAmount.toFixed(0)} USD)`
        : baseProductName

      // 6.3 从 Token 数据库取出一个未使用的 Token
      const tokenInfo = await lookupUnusedToken()
      if (!tokenInfo) {
        console.error('[order-fulfillment] 致命错误: Token 资源池已耗尽，无法自动发货!', { orderId, customerEmail, productId })

        // 针对微信支付 (Z-Pay) 通道：支持 5 次重试追踪与放弃治疗模式
        if (paymentChannel === 'wechat') {
          // 写入无链接订单至 Notion，获取 pageId 以追踪重试
          const pendingPageId = await createOrderPage({
            productName: formattedProductName,
            outTradeNo: orderId,
            tradeNo,
            email: customerEmail,
            name: customerName,
            discountCode,
            amount: cnyAmount,
            status: '待发送',
            paidAt: paidAtISO,
            productLink: ''
          })

          // 一次性码消费标记（避免因缺 Token 导致优惠码漏核销）
          if (discountCode) {
            try {
              const fresh = await lookupDiscountCode(discountCode)
              if (fresh && fresh.isOneTime && !fresh.used) {
                await markDiscountCodeUsed(fresh.pageId)
              }
            } catch (e) {
              console.error('[order-fulfillment] mark discount used failed:', e?.message)
            }
          }

          let retryCount = 1
          let webhookPushed = false
          if (pendingPageId) {
            const retryRes = await incrementRetryCount(pendingPageId, orderId)
            retryCount = retryRes?.newCount || 1
            webhookPushed = retryRes?.webhookPushed || false
          }

          if (retryCount >= 5 && !webhookPushed) {
            try {
              await notifyDeadLetter({
                timestamp: new Date().toISOString(),
                outTradeNo: orderId,
                orderData: {
                  email: customerEmail,
                  name: customerName,
                  productName: formattedProductName,
                  amount: rawAmount,
                  paidAt: paidAtISO
                },
                error: `Token 查询失败 ${retryCount} 次，请检查 Notion Token DB`,
                stack: ''
              })
              if (pendingPageId) {
                await markWebhookPushed(pendingPageId, orderId)
              }
            } catch (e) {
              console.error('[order-fulfillment] 推送死信通知失败:', e.message)
            }
          }

          const giveUp = retryCount >= 5
          return {
            success: giveUp,
            giveUp,
            orderId,
            status: giveUp ? 'gave_up' : 'failed',
            error: 'Token pool exhausted'
          }
        }

        // 海外通道 (Creem) 或通用通道：直接推死信告警并返回失败以触发 Webhook 500 重试
        try {
          await notifyDeadLetter({
            timestamp: new Date().toISOString(),
            outTradeNo: orderId,
            orderData: {
              email: customerEmail,
              name: customerName,
              productName: formattedProductName,
              amount: rawAmount,
              paidAt: paidAtISO
            },
            error: '支付成功但 Token 资源池已耗尽，请立即补充 Notion Token 数据库并手动补发！',
            stack: ''
          })
        } catch (e) {
          console.error('[order-fulfillment] 推送死信通知失败:', e.message)
        }

        return {
          success: false,
          orderId,
          status: 'failed',
          error: 'Token pool exhausted'
        }
      }

      const deliveryLinkBase = process.env.STARTER_DELIVERY_LINK_BASE || ''
      const productLink = deliveryLinkBase + tokenInfo.token

      // 6.4 写入 Notion 订单主表
      const pageId = await createOrderPage({
        productName: formattedProductName,
        outTradeNo: orderId,
        tradeNo,
        email: customerEmail,
        name: customerName,
        discountCode,
        amount: cnyAmount,
        status: '待发送',
        paidAt: paidAtISO,
        productLink
      })

      if (!pageId) {
        console.error('[order-fulfillment] 致命错误: Notion 订单记录写入失败', { orderId, customerEmail })
        return {
          success: false,
          orderId,
          status: 'failed',
          error: 'Failed to create order in Notion'
        }
      }

      // 6.5 标记 Token 已使用并打标权限分层
      const isPioneer =
        pidStr === 'starter-basic' ||
        pidStr === '1' ||
        (productName && productName.includes('行动先锋')) ||
        (formattedProductName && formattedProductName.includes('行动先锋'))

      const isPremium =
        pidStr === 'starter-premium' ||
        pidStr === '3' ||
        (productName && productName.includes('私享进化')) ||
        (formattedProductName && formattedProductName.includes('私享进化'))

      const resolvedTier = isPioneer
        ? '行动先锋版'
        : (isPremium ? '私享进化版' : '超级个体版')

      const syncEnabled = !isPioneer

      let marked = false
      if (typeof markTokenWithTier === 'function') {
        marked = await markTokenWithTier(tokenInfo.pageId, {
          tier: resolvedTier,
          syncEnabled
        })
      }
      if (!marked) {
        console.warn('[order-fulfillment] markTokenWithTier 未成功或不可用，降级调用 markTokenAsUsed 确保已使用标记', {
          tokenPageId: tokenInfo.pageId
        })
        await markTokenAsUsed(tokenInfo.pageId)
      }



      // 6.6 一次性优惠码消费标记
      if (discountCode) {
        try {
          const fresh = await lookupDiscountCode(discountCode)
          if (fresh && fresh.isOneTime && !fresh.used) {
            await markDiscountCodeUsed(fresh.pageId)
          }
        } catch (e) {
          console.error('[order-fulfillment] 标记一次性优惠券异常:', e?.message)
        }
      }

      // 6.7 写入 Redis 幂等缓存 (30 天 TTL)
      if (redisClient && typeof redisClient.set === 'function') {
        try {
          await redisClient.set(redisOrderKey, JSON.stringify({ pageId, fulfilled: true }), 'EX', 86400 * 30)
        } catch (e) {
          console.warn('[order-fulfillment] Redis set 幂等缓存异常:', e.message)
        }
      }

      return {
        success: true,
        orderId,
        status: 'paid',
        productName: baseProductName,
        productLink
      }
    }

    // ==========================================
    // 7. 分支 B: Clipper 剪藏权益开通与记账
    // ==========================================
    let usdAmount = rawAmount
    let liveRate = 7.2
    try {
      const exchangeRates = await fetchCachedExchangeRates()
      if (exchangeRates && exchangeRates.USD_CNY && exchangeRates.USD_CNY > 0) {
        liveRate = exchangeRates.USD_CNY
      }
    } catch (_) {}

    if (currency === 'cny') {
      usdAmount = Math.round((rawAmount / liveRate) * 100) / 100
    } else {
      usdAmount = rawAmount
    }

    const formattedAmount = currency === 'usd'
      ? `$${rawAmount.toFixed(2)} USD`
      : `¥${rawAmount.toFixed(2)} CNY (~$${usdAmount.toFixed(2)} USD)`

    const channelName = paymentChannel === 'creem' ? '国际信用卡 (Creem)' : '微信支付'

    const clipperResult = await fulfillClipperOrder({
      outTradeNo: orderId,
      tradeNo,
      amount: usdAmount,
      paymentMethod: channelName,
      formattedAmount,
      productId: productId || (rawAmount < 15 ? 'clipper-month' : 'clipper-pro'),
      userCode: metadata.user_code || metadata.userCode || metadata.buyer_code || metadata.code || '',
      uid: metadata.notion_user_id || metadata.uid || '',
      ref: metadata.ref_code || metadata.ref || '',
      email: customerEmail,
      name: customerName
    })

    // 履约未成功时快速失败：禁止写入 Redis 幂等缓存与核销优惠券，支持 Webhook 重试
    if (!clipperResult?.success) {
      console.error('[order-fulfillment] Clipper 剪藏履约失败:', {
        orderId,
        customerEmail,
        error: clipperResult?.error
      })
      return {
        success: false,
        orderId,
        status: 'failed',
        error: clipperResult?.error || 'Failed to fulfill Clipper order'
      }
    }

    // 彻底物理隔离：Clipper 订单严禁调用 createOrderPage 写入知行OS订单主表 (4044f4cf...)
    // 剪藏订单专属总账本为 Notion Central DB (3cd4f4cf...)，已由 fulfillClipperOrder 原子记账

    // 一次性优惠码消费标记（Clipper 订单）
    if (discountCode) {
      try {
        const fresh = await lookupDiscountCode(discountCode)
        if (fresh && fresh.isOneTime && !fresh.used) {
          await markDiscountCodeUsed(fresh.pageId)
        }
      } catch (e) {
        console.error('[order-fulfillment] mark discount used for clipper failed:', e?.message)
      }
    }

    // 写入 Redis 幂等缓存 (30 天 TTL)
    if (redisClient && typeof redisClient.set === 'function') {
      try {
        await redisClient.set(
          redisOrderKey,
          JSON.stringify({ userCode: clipperResult.userCode, fulfilled: true }),
          'EX',
          86400 * 30
        )
      } catch (e) {
        console.warn('[order-fulfillment] Redis set 幂等缓存异常:', e.message)
      }
    }

    return {
      success: true,
      orderId,
      status: 'paid',
      userCode: clipperResult.userCode,
      isInviterUpgraded: clipperResult.isInviterUpgraded
    }
  } finally {
    // 8. 释放分布式锁
    if (lockAcquired && redisClient && typeof redisClient.del === 'function') {
      try {
        await redisClient.del(redisLockKey)
      } catch (_) {}
    }
  }
}

module.exports = {
  fulfillPaidOrder
}
