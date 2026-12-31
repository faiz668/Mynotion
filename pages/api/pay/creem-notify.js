import crypto from 'crypto'
import { fulfillPaidOrder } from '@/lib/order-fulfillment'

export const config = {
  api: {
    bodyParser: false
  }
}

async function getRawBody(req) {
  if (Buffer.isBuffer(req.body)) {
    return req.body.toString('utf8')
  }
  if (typeof req.body === 'string') {
    return req.body
  }
  if (req.body && typeof req.body === 'object') {
    return JSON.stringify(req.body)
  }
  if (typeof req[Symbol.asyncIterator] === 'function' || typeof req.on === 'function') {
    const chunks = []
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    }
    return Buffer.concat(chunks).toString('utf8')
  }
  return ''
}

/**
 * 校验 Creem Webhook 签名
 * 完整兼容 Creem 官方双规范：
 * 1. Standard Webhook (Svix 标准规范): webhook-id, webhook-timestamp, webhook-signature (v1,base64)
 * 2. Legacy Webhook (旧版规范): creem-signature / x-creem-signature (sha256=hex 或 hex)
 */
export function verifyCreemWebhookSignature(rawBody, headers, candidateSecrets, toleranceInSeconds = 300) {
  if (!candidateSecrets || candidateSecrets.length === 0) return false

  const normalizedHeaders = {}
  for (const [key, value] of Object.entries(headers || {})) {
    normalizedHeaders[key.toLowerCase()] = Array.isArray(value) ? value[0] : value
  }

  // 1. Standard / Svix Webhook 校验
  const id = normalizedHeaders['webhook-id'] || normalizedHeaders['svix-id']
  const timestampHeader = normalizedHeaders['webhook-timestamp'] || normalizedHeaders['svix-timestamp']
  const signatureHeader = normalizedHeaders['webhook-signature'] || normalizedHeaders['svix-signature']

  if (id && timestampHeader && signatureHeader) {
    const timestamp = parseInt(timestampHeader, 10)
    if (!Number.isNaN(timestamp)) {
      const now = Math.floor(Date.now() / 1000)
      if (Math.abs(now - timestamp) <= toleranceInSeconds) {
        for (const secret of candidateSecrets) {
          try {
            const rawSecret = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret
            const secretBytes = Buffer.from(rawSecret, 'base64')
            const signPayload = `${id}.${timestamp}.${rawBody}`
            const expectedBase64 = crypto
              .createHmac('sha256', secretBytes)
              .update(signPayload, 'utf8')
              .digest('base64')

            for (const versionedSignature of signatureHeader.trim().split(/\s+/)) {
              const [version, sig] = versionedSignature.split(',')
              const cleanSig = sig?.trim()
              if (version === 'v1' && cleanSig) {
                const sigBuf = Buffer.from(cleanSig, 'utf8')
                const expBuf = Buffer.from(expectedBase64, 'utf8')
                if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
                  return true
                }
              }
            }
          } catch (_) {}
        }
      }
    }
  }

  // 2. Legacy Webhook 校验
  const legacySigRaw = normalizedHeaders['creem-signature'] || normalizedHeaders['x-creem-signature']
  if (legacySigRaw) {
    const rawClean = String(legacySigRaw).trim()
    const cleanSig = rawClean.startsWith('sha256=')
      ? rawClean.slice('sha256='.length).trim().toLowerCase()
      : rawClean.toLowerCase()

    for (const secret of candidateSecrets) {
      try {
        const expectedHex = crypto
          .createHmac('sha256', secret)
          .update(rawBody, 'utf8')
          .digest('hex')
          .toLowerCase()

        const sigBuf = Buffer.from(cleanSig, 'utf8')
        const expBuf = Buffer.from(expectedHex, 'utf8')
        if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
          return true
        }

        // 若 secret 携带 whsec_ 前缀，兼容剥离前缀比对
        if (secret.startsWith('whsec_')) {
          const stripped = secret.slice(6)
          const strippedHex = crypto.createHmac('sha256', stripped).update(rawBody, 'utf8').digest('hex').toLowerCase()
          const strippedBuf = Buffer.from(strippedHex, 'utf8')
          if (sigBuf.length === strippedBuf.length && crypto.timingSafeEqual(sigBuf, strippedBuf)) {
            return true
          }
          try {
            const b64Buf = Buffer.from(stripped, 'base64')
            const b64Hex = crypto.createHmac('sha256', b64Buf).update(rawBody, 'utf8').digest('hex').toLowerCase()
            const b64SigBuf = Buffer.from(b64Hex, 'utf8')
            if (sigBuf.length === b64SigBuf.length && crypto.timingSafeEqual(sigBuf, b64SigBuf)) {
              return true
            }
          } catch (_) {}
        }
      } catch (_) {}
    }
  }

  return false
}

/**
 * POST /api/pay/creem-notify
 * Creem Global Checkout Webhook 回调通知处理
 * 负责海外用户美金支付 ($39 / Lifetime) 的自动开通与裂变返佣记账
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' })
  }

  const isTestMode = process.env.CREEM_TEST_MODE === 'true'
  // 严格环境单向隔离：
  // 测试模式下允许优先尝试 CREEM_TEST_WEBHOOK_SECRET，并兼容 CREEM_WEBHOOK_SECRET；
  // 正式生产模式下严禁放行测试密钥，仅允许 CREEM_WEBHOOK_SECRET，彻底杜绝测试订单在生产环境越权开通
  const candidateSecrets = isTestMode
    ? [process.env.CREEM_TEST_WEBHOOK_SECRET, process.env.CREEM_WEBHOOK_SECRET].filter(Boolean)
    : [process.env.CREEM_WEBHOOK_SECRET].filter(Boolean)

  if (candidateSecrets.length === 0) {
    console.error('[creem-notify] 500: CREEM_WEBHOOK_SECRET 未配置，拒绝未鉴权请求')
    return res.status(500).json({ success: false, error: 'Webhook configuration error' })
  }

  const normalizedHeaders = {}
  for (const [key, value] of Object.entries(req.headers || {})) {
    normalizedHeaders[key.toLowerCase()] = Array.isArray(value) ? value[0] : value
  }

  const hasStandardSig = Boolean(normalizedHeaders['webhook-signature'] || normalizedHeaders['svix-signature'])
  const hasLegacySig = Boolean(normalizedHeaders['creem-signature'] || normalizedHeaders['x-creem-signature'])
  if (!hasStandardSig && !hasLegacySig) {
    console.warn('[creem-notify] 签名丢失: 请求头中未找到 webhook-signature/svix-signature 或 creem-signature', Object.keys(req.headers))
    return res.status(401).json({ success: false, error: 'Invalid signature' })
  }

  const rawBody = await getRawBody(req)

  // 1. 安全 Fail-Fast：在反序列化 JSON 之前优先校验签名，防止未授权恶意 payload 消耗解析性能或探测报错
  const isSignatureValid = verifyCreemWebhookSignature(rawBody, normalizedHeaders, candidateSecrets)
  if (!isSignatureValid) {
    console.warn('[creem-notify] 签名校验未通过:', {
      hasStandardSig,
      hasLegacySig,
      candidateCount: candidateSecrets.length,
      rawBodyLength: rawBody?.length || 0,
      isTestMode
    })
    return res.status(401).json({ success: false, error: 'Invalid signature' })
  }

  // 2. 验签通过后，安全解析业务数据（排除 Buffer 误判为 object 的情况与 null 攻击）
  let payload = {}
  try {
    const parsed = typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)
      ? req.body
      : JSON.parse(rawBody || '{}')
    payload = (parsed && typeof parsed === 'object') ? parsed : {}
  } catch (err) {
    console.error('[creem-notify] JSON parse error:', err.message)
    return res.status(400).json({ success: false, error: 'Malformed JSON' })
  }

  try {
    const event = payload.eventType || payload.event || payload.type

    // 仅处理支付完成、结算与续订事件 (checkout.completed / order.paid / subscription.paid)
    const VALID_PAYMENT_EVENTS = ['checkout.completed', 'order.paid', 'subscription.paid']
    if (!VALID_PAYMENT_EVENTS.includes(event)) {
      return res.status(200).json({ success: true, ignored: true })
    }

    const data = payload.object || payload.data || {}
    const order = data.order || data
    // 交易号自适应：订阅自动扣款优先取唯一扣费流水号 last_transaction_id，防止 sub_xxx 触发跨月幂等锁
    const orderId = data.last_transaction_id || order.id || data.order_id || data.id || `creem_${Date.now()}`

    // 金额自适应：分换算为元 (优先 order.amount、data.amount 或 subscription 的 product.price)
    let rawAmount = event === 'subscription.paid' ? 9.9 : 129.0
    if (typeof order.amount === 'number') {
      rawAmount = order.amount / 100
    } else if (typeof data.amount === 'number') {
      rawAmount = data.amount / 100
    } else if (data.product && typeof data.product.price === 'number') {
      rawAmount = data.product.price / 100
    }

    const customer = data.customer || payload.customer || {}
    const email = customer.email || data.customer_email || order.customer_email || ''
    const name = customer.name || data.customer_name || order.customer_name || 'Global Customer'

    const metadata = data.metadata || order.metadata || payload.metadata || {}
    const userCode = metadata.user_code || metadata.userCode || metadata.code || ''
    const uid = metadata.notion_user_id || metadata.uid || ''
    const ref = metadata.ref_code || metadata.ref || ''

    // 映射 Creem 商品 ID 到 starter 商品代号，防止 metadata 丢失或被过滤时误判
    const creemProductId = data.product_id || data.product?.id || ''
    const creemToStarterMap = {
      [process.env.CREEM_ZHIXING_BASIC_PRODUCT_ID || 'prod_TvzgjITpEr8LlkiScrjTq']: 'starter-basic',
      [process.env.CREEM_ZHIXING_PRO_PRODUCT_ID || 'prod_7QxSyBkFJoBPwoZAw5QfqB']: 'starter-pro',
      [process.env.CREEM_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_4RDeBT4zYOHuCUVRT0IR0k']: 'starter-premium',
      [process.env.CREEM_TEST_ZHIXING_BASIC_PRODUCT_ID || 'prod_AZKM2lspCK1hOS0XT1ejV']: 'starter-basic',
      [process.env.CREEM_TEST_ZHIXING_PRO_PRODUCT_ID || 'prod_77OUHxImDUntPEoit79Dr5']: 'starter-pro',
      [process.env.CREEM_TEST_ZHIXING_PREMIUM_PRODUCT_ID || 'prod_5PGIbcZViw1AC2uzfajbzc']: 'starter-premium'
    }

    const explicitStarterId = creemToStarterMap[creemProductId] || ''
    let productId = metadata.product_id || metadata.productId || explicitStarterId
    if (!productId) {
      productId = event === 'subscription.paid'
        ? 'clipper-month'
        : (rawAmount < 15 ? 'clipper-month' : 'clipper-pro')
    }

    const isStarterProduct =
      productId.startsWith('starter-') ||
      productId === '1' ||
      productId === '2' ||
      productId === '3' ||
      Boolean(explicitStarterId)

    const normalizedStarterId = isStarterProduct
      ? (explicitStarterId ||
          (productId === '1'
            ? 'starter-basic'
            : productId === '2'
              ? 'starter-pro'
              : productId === '3'
                ? 'starter-premium'
                : productId))
      : productId

    const fulfillmentResult = await fulfillPaidOrder({
      orderId,
      tradeNo: orderId,
      currency: 'usd',
      rawAmount,
      customerEmail: email,
      customerName: name,
      productId: normalizedStarterId,
      discountCode: metadata.discount_code || metadata.ref_code || '',
      paymentChannel: 'creem',
      metadata: {
        ...metadata,
        userCode,
        uid,
        ref,
        buyer_code: userCode
      }
    })

    if (!fulfillmentResult.success) {
      return res.status(500).json({
        success: false,
        error: fulfillmentResult.error || 'Fulfillment failed',
        orderId
      })
    }

    if (fulfillmentResult.status === 'processing') {
      return res.status(200).json({
        success: true,
        orderId,
        status: 'processing'
      })
    }

    // 保障 Creem Webhook 响应协议向后兼容
    return res.status(200).json({
      ...fulfillmentResult,
      status: 'paid',
      productLink:
        fulfillmentResult.productLink === 'already_fulfilled'
          ? 'already_fulfilled'
          : 'assigned'
    })
  } catch (err) {
    console.error('[creem-notify] Webhook 处理异常:', err)
    return res.status(500).json({ success: false, error: err.message || 'Internal server error' })
  }
}
