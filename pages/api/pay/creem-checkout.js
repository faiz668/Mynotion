/**
 * POST /api/pay/creem-checkout
 * Creem 动态结账会话创建接口
 *
 * 核心职责：
 * 1. 拦截自荐（禁止自己邀请自己享受折扣）：cleanRef === cleanBuyerCode || cleanRef === deriveUserCode(cleanBuyerUid)
 * 2. 校验邀请码有效性并动态绑定环境变量中的折扣码 (CREEM_REFERRAL_DISCOUNT_CODE / CLIPPER_REFERRAL_DISCOUNT_PERCENT)
 * 3. 动态调用 Creem 官方 POST /v1/checkouts 创建结账会话
 * 4. 透传 metadata 跟踪字段 (ref, uid, product_id, userCode) 以供 Webhook 自动开通与返佣
 */

import { deriveUserCode, isValidUserCode, lookupUserByCodeInNotion } from '@/lib/notion-clipper-ledger'
import { lookupDiscountCode } from '@/lib/notion-discount'
import { redisClient } from '@/lib/cache/redis_cache'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' })
  }

  // CSRF 防护：校验 Origin / Referer 白名单
  const allowedOrigin = process.env.NEXT_PUBLIC_SITE_URL
  if (allowedOrigin) {
    const headers = req.headers || {}
    const requestOrigin = headers.origin || headers.referer
    let originMatch = false
    if (requestOrigin) {
      try {
        const reqUrl = new URL(requestOrigin)
        const reqHost = reqUrl.hostname
        let allowedOriginBase = ''
        try {
          allowedOriginBase = new URL(allowedOrigin).origin
        } catch (_) {}

        originMatch =
          (allowedOriginBase && reqUrl.origin === allowedOriginBase) ||
          reqHost === 'one2agi.com' ||
          reqHost.endsWith('.one2agi.com') ||
          reqHost === 'localhost' ||
          reqHost === '127.0.0.1'
      } catch (_) {
        originMatch = false
      }
    }
    if (!originMatch) {
      console.warn('[creem-checkout] CSRF 拦截：Origin 不匹配', { requestOrigin, allowedOrigin })
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        code: 'CSRF_FORBIDDEN'
      })
    }
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch (_) {
      return res.status(400).json({ success: false, error: '请求数据格式错误' })
    }
  }

  const {
    plan,
    referralCode,
    ref,
    buyerCode,
    code,
    buyerUid,
    uid,
    email,
    name
  } = body || {}

  const isMonthly = plan === 'month'
  const cleanRef = String(referralCode || ref || '').trim().toUpperCase()
  const cleanBuyerCode = String(buyerCode || code || '').trim().toUpperCase()
  const cleanBuyerUid = String(buyerUid || uid || '').trim()

  // 1. 防自荐拦截判定
  let isSelf = false
  if (cleanRef) {
    if (cleanBuyerCode && cleanRef === cleanBuyerCode) {
      isSelf = true
    }
    if (cleanBuyerUid && cleanRef === deriveUserCode(cleanBuyerUid)) {
      isSelf = true
    }
  }

  // 2. 邀请码存在性与折扣判定
  let applyDiscount = false
  let discountPercent = 0

  if (cleanRef && !isSelf) {
    if (isValidUserCode(cleanRef)) {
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
            console.warn('[creem-checkout] Redis get warning:', err)
          }
        }

        if (!inviterRecord) {
          inviterRecord = await lookupUserByCodeInNotion(cleanRef)
          if (inviterRecord && redisClient && typeof redisClient.set === 'function') {
            try {
              await redisClient.set(cacheKey, JSON.stringify(inviterRecord), 'EX', 300)
            } catch (err) {
              console.warn('[creem-checkout] Redis set warning:', err)
            }
          }
        }

        if (inviterRecord) {
          applyDiscount = true
          discountPercent = parseFloat(process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT || '10') || 10
        }
      } catch (err) {
        console.warn('[creem-checkout] 邀请码核验异常，降级无折扣处理:', err)
      }
    } else {
      // 检查是否为 Notion 优惠码
      try {
        const discountRecord = await lookupDiscountCode(cleanRef)
        if (discountRecord && !discountRecord.used) {
          applyDiscount = true
          discountPercent = 10
        }
      } catch (err) {
        console.warn('[creem-checkout] 优惠码核验异常:', err)
      }
    }
  }

  const isTestMode = process.env.CREEM_TEST_MODE === 'true'

  // 3. 智能凭据与商品路由（根据 CREEM_TEST_MODE 自动选定，无需人工反复替换配置）
  const baseUrl = isTestMode
    ? 'https://test-api.creem.io'
    : 'https://api.creem.io'

  const apiKey = isTestMode
    ? (process.env.CREEM_TEST_API_KEY || process.env.CREEM_API_KEY)
    : process.env.CREEM_API_KEY

  if (!apiKey) {
    console.error('[creem-checkout] 500: CREEM_API_KEY 未配置')
    return res.status(500).json({ success: false, error: 'Creem API configuration missing' })
  }

  let productId = ''
  let normalizedPlanKey = plan || 'starter-pro'

  if (plan === 'starter-basic' || plan === '1') {
    normalizedPlanKey = 'starter-basic'
    productId = isTestMode
      ? (process.env.CREEM_TEST_ZHIXING_BASIC_PRODUCT_ID || 'prod_AZKM2lspCK1hOS0XT1ejV')
      : (process.env.CREEM_ZHIXING_BASIC_PRODUCT_ID || 'prod_TvzgjITpEr8LlkiScrjTq')
  } else if (plan === 'starter-premium' || plan === '3') {
    normalizedPlanKey = 'starter-premium'
    productId = isTestMode
      ? (process.env.CREEM_TEST_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_5PGIbcZViw1AC2uzfajbzc')
      : (process.env.CREEM_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_4RDeBT4zYOHuCUVRT0IR0k')
  } else if (plan === 'starter-pro' || plan === '2') {
    normalizedPlanKey = 'starter-pro'
    productId = isTestMode
      ? (process.env.CREEM_TEST_ZHIXING_PRO_PRODUCT_ID || 'prod_77OUHxImDUntPEoit79Dr5')
      : (process.env.CREEM_ZHIXING_PRO_PRODUCT_ID || 'prod_7QxSyBkFJoBPwoZAw5QfqB')
  } else if (isMonthly) {
    normalizedPlanKey = 'clipper-month'
    productId = isTestMode
      ? (process.env.CREEM_TEST_MONTHLY_PRODUCT_ID || 'prod_7kO6wHhL6TDdxReftW5tAF')
      : (process.env.CREEM_MONTHLY_PRODUCT_ID || process.env.CREEM_PRODUCT_MONTH_ID || 'prod_71HIuXXNK89gxEb0EFx8oq')
  } else {
    normalizedPlanKey = 'clipper-pro'
    productId = isTestMode
      ? (process.env.CREEM_TEST_LIFETIME_PRODUCT_ID || 'prod_2zwzMvYsh82qFJaBjwJokb')
      : (process.env.CREEM_LIFETIME_PRODUCT_ID || process.env.CREEM_PRODUCT_ID || 'prod_57pELCpWUc9alqLRpV94a1')
  }

  const creemPayload = {
    product_id: productId,
    metadata: {
      ref: applyDiscount ? cleanRef : '',
      ref_code: applyDiscount ? cleanRef : '',
      discount_code: applyDiscount ? cleanRef : '',
      uid: cleanBuyerUid,
      notion_user_id: cleanBuyerUid,
      product_id: normalizedPlanKey,
      userCode: cleanBuyerCode,
      user_code: cleanBuyerCode
    }
  }

  if (allowedOrigin) {
    const cleanOrigin = allowedOrigin.replace(/\/+$/, '')
    creemPayload.success_url = `${cleanOrigin}/?payment_success=true`
  }

  const customerObj = {}
  if (email && typeof email === 'string' && email.trim()) {
    customerObj.email = email.trim()
  }
  const cleanName = typeof name === 'string' ? name.trim() : ''
  if (cleanName) {
    customerObj.name = cleanName
  }
  if (Object.keys(customerObj).length > 0) {
    creemPayload.customer = customerObj
  }

  const isStarter =
    plan === 'starter-basic' ||
    plan === 'starter-pro' ||
    plan === 'starter-premium' ||
    productId === process.env.CREEM_ZHIXING_BASIC_PRODUCT_ID ||
    productId === process.env.CREEM_ZHIXING_PRO_PRODUCT_ID ||
    productId === process.env.CREEM_ZHIXING_PREMIUM_PRODUCT_ID ||
    productId === process.env.CREEM_TEST_ZHIXING_BASIC_PRODUCT_ID ||
    productId === process.env.CREEM_TEST_ZHIXING_PRO_PRODUCT_ID ||
    productId === process.env.CREEM_TEST_ZHIXING_PREMIUM_PRODUCT_ID

  const discountCodeToUse = isStarter
    ? (isTestMode ? 'ZX10' : (process.env.CREEM_ZHIXING_REFERRAL_DISCOUNT_CODE || 'ZHIXING10'))
    : (process.env.CREEM_REFERRAL_DISCOUNT_CODE || 'REFERRAL10')

  if (applyDiscount) {
    creemPayload.discount_code = discountCodeToUse
  }

  try {
    let response = await fetch(`${baseUrl}/v1/checkouts`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(creemPayload)
    })

    let hasDiscountResult = applyDiscount
    let discountDegraded = false

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[creem-checkout] Creem API upstream error:', response.status, errorText)

      // 判断是否因 discount 不存在引发的错误 (400 或 404，且包含 discount 相关报错)
      const isDiscountError =
        applyDiscount &&
        (response.status === 404 || response.status === 400) &&
        /discount/i.test(errorText)

      if (isDiscountError) {
        console.warn(`[creem-checkout] Creem 折扣码 ${discountCodeToUse} 未找到，尝试自愈自动创建...`)
        let discountCreated = false
        try {
          const createDiscRes = await fetch(`${baseUrl}/v1/discounts`, {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              name: `${isStarter ? 'Zhixing OS' : 'Referral'} Discount ${discountPercent}%`,
              code: discountCodeToUse,
              type: 'percentage',
              percentage: discountPercent,
              duration: 'once',
              applies_to_products: isStarter
                ? (isTestMode
                    ? [
                        process.env.CREEM_TEST_ZHIXING_BASIC_PRODUCT_ID || 'prod_AZKM2lspCK1hOS0XT1ejV',
                        process.env.CREEM_TEST_ZHIXING_PRO_PRODUCT_ID || 'prod_77OUHxImDUntPEoit79Dr5',
                        process.env.CREEM_TEST_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_5PGIbcZViw1AC2uzfajbzc'
                      ]
                    : [
                        process.env.CREEM_ZHIXING_BASIC_PRODUCT_ID || 'prod_TvzgjITpEr8LlkiScrjTq',
                        process.env.CREEM_ZHIXING_PRO_PRODUCT_ID || 'prod_7QxSyBkFJoBPwoZAw5QfqB',
                        process.env.CREEM_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_4RDeBT4zYOHuCUVRT0IR0k'
                      ])
                : [productId]
            })
          })
          if (createDiscRes.ok) {
            discountCreated = true
            console.log(`[creem-checkout] 成功在 Creem 自动创建折扣码 ${discountCodeToUse}`)
          } else {
            const discErr = await createDiscRes.text()
            console.warn('[creem-checkout] 自动创建折扣码失败:', createDiscRes.status, discErr)
          }
        } catch (discErr) {
          console.warn('[creem-checkout] 自动创建折扣码网络异常:', discErr)
        }

        if (discountCreated) {
          // 自愈补建成功，重试发起带折扣的结账会话
          response = await fetch(`${baseUrl}/v1/checkouts`, {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(creemPayload)
          })
        } else {
          // 补建失败：优雅降级，移除 discount_code 重试，但严格保留 metadata 与分销归因
          console.warn('[creem-checkout] 降级重试：移除 discount_code，保留 metadata 跟踪字段')
          const degradedPayload = { ...creemPayload }
          delete degradedPayload.discount_code
          hasDiscountResult = false
          discountDegraded = true

          response = await fetch(`${baseUrl}/v1/checkouts`, {
            method: 'POST',
            headers: {
              'x-api-key': apiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(degradedPayload)
          })
        }
      }

      if (!response.ok) {
        let finalError = errorText
        try {
          if (!response.bodyUsed) {
            finalError = await response.text()
          }
        } catch (_) {}
        console.error('[creem-checkout] Creem API upstream fatal error:', response.status, finalError)
        return res.status(502).json({ success: false, error: 'Failed to create Creem checkout session' })
      }
    }

    const data = await response.json()
    const resultJson = {
      success: true,
      checkoutUrl: data.checkout_url,
      hasDiscount: hasDiscountResult,
      discountPercent: hasDiscountResult ? discountPercent : 0,
      isSelfReferral: isSelf
    }
    if (discountDegraded) {
      resultJson.discountDegraded = true
    }
    return res.status(200).json(resultJson)
  } catch (err) {
    console.error('[creem-checkout] Network or upstream fetch exception:', err)
    return res.status(502).json({ success: false, error: 'Upstream Creem service unavailable' })
  }
}
