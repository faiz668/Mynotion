/**
 * @jest-environment node
 */
import handler, { verifyCreemWebhookSignature } from '@/pages/api/pay/creem-notify'
import crypto from 'crypto'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  fulfillClipperOrder: jest.fn()
}))

const { fulfillClipperOrder } = require('@/lib/notion-clipper-ledger')

function mkRes() {
  const json = jest.fn()
  const send = jest.fn()
  const end = jest.fn()
  const setHeader = jest.fn()
  const status = jest.fn(() => ({ json, send, end, setHeader }))
  const result = { status, json, send, end, setHeader }
  status.mockReturnThis()
  return result
}

describe('POST /api/pay/creem-notify', () => {
  const origSecret = process.env.CREEM_WEBHOOK_SECRET
  const origTestSecret = process.env.CREEM_TEST_WEBHOOK_SECRET
  const origTestMode = process.env.CREEM_TEST_MODE
  const TEST_SECRET = 'test_creem_secret_123'

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.CREEM_WEBHOOK_SECRET = TEST_SECRET
    delete process.env.CREEM_TEST_WEBHOOK_SECRET
    delete process.env.CREEM_TEST_MODE
  })

  afterAll(() => {
    process.env.CREEM_WEBHOOK_SECRET = origSecret
    if (origTestSecret !== undefined) process.env.CREEM_TEST_WEBHOOK_SECRET = origTestSecret
    if (origTestMode !== undefined) process.env.CREEM_TEST_MODE = origTestMode
  })

  function mkSignedReq(body, secret = TEST_SECRET) {
    const rawBody = typeof body === 'string' ? body : JSON.stringify(body)
    const signature = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
    return {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-creem-signature': signature
      },
      body
    }
  }

  test('未配置 CREEM_WEBHOOK_SECRET 时返回 500 Fail-Closed', async () => {
    delete process.env.CREEM_WEBHOOK_SECRET
    const req = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { event: 'checkout.completed', data: { id: 'ord_1' } }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Webhook configuration error' }))
    expect(fulfillClipperOrder).not.toHaveBeenCalled()
  })

  test('非 POST 请求返回 405 Method Not Allowed', async () => {
    const req = { method: 'GET' }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Method not allowed' }))
  })

  test('处理 checkout.completed 事件并成功执行履约', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-8B9C0D',
      status: 'permanent_pro',
      isInviterUpgraded: false
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'creem_ord_123',
        order_id: 'creem_ord_123',
        amount: 3900,
        currency: 'USD',
        customer: {
          email: 'overseas_user@example.com',
          name: 'Alex'
        },
        metadata: {
          notion_user_id: '27dd872b-594c-81c3-af22-000219f4599f',
          ref_code: 'ONE-INVITER'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'creem_ord_123',
        tradeNo: 'creem_ord_123',
        amount: 39.0,
        productId: 'clipper-pro',
        uid: '27dd872b-594c-81c3-af22-000219f4599f',
        ref: 'ONE-INVITER',
        email: 'overseas_user@example.com',
        name: 'Alex'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        userCode: 'ONE-8B9C0D'
      })
    )
  })

  test('处理 order.paid 事件', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-A1B2C3',
      status: 'permanent_pro',
      isInviterUpgraded: true
    })

    const payload = {
      event: 'order.paid',
      data: {
        id: 'ord_paid_456',
        amount: 3900,
        customer: {
          email: 'buyer@global.com'
        },
        metadata: {
          uid: 'uid-456'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'ord_paid_456',
        productId: 'clipper-pro',
        uid: 'uid-456',
        email: 'buyer@global.com'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        userCode: 'ONE-A1B2C3'
      })
    )
  })

  test('月度订单 ($6.90 / 690 cents) 自动解析为 clipper-month 履约', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-MONTH01',
      status: 'trialing',
      expiresAt: Math.floor(Date.now() / 1000) + 30 * 86400
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'creem_month_690',
        amount: 690, // $6.90
        customer: { email: 'monthly@example.com' },
        metadata: {
          notion_user_id: 'user-month-123'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'creem_month_690',
        amount: 6.9,
        productId: 'clipper-month',
        uid: 'user-month-123',
        email: 'monthly@example.com'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('metadata 显式指定 product_id: clipper-month 时正确传递', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-MONTH02',
      status: 'trialing'
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'creem_explicit_month',
        amount: 690,
        metadata: {
          product_id: 'clipper-month',
          uid: 'user-456'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'clipper-month'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('metadata 显式指定 userCode (camelCase) 时正确传递', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-CAMEL01',
      status: 'permanent_pro'
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'creem_camel_user_code',
        amount: 12900,
        metadata: {
          userCode: 'ONE-CAMEL01',
          uid: 'user-789'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        userCode: 'ONE-CAMEL01'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('metadata 显式指定 productId (camelCase) 时正确传递', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-MONTH03',
      status: 'trialing'
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'creem_camel_month',
        amount: 690,
        metadata: {
          productId: 'clipper-month',
          uid: 'user-789'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'clipper-month'
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('配置 CREEM_WEBHOOK_SECRET 时验签失败拒绝请求 (401)', async () => {
    process.env.CREEM_WEBHOOK_SECRET = 'my_creem_secret_123'

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'creem-signature': 'invalid_signature'
      },
      body: {
        event: 'checkout.completed',
        data: { id: 'ord_1' }
      }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Invalid signature' }))
    expect(fulfillClipperOrder).not.toHaveBeenCalled()
  })

  test('配置 CREEM_WEBHOOK_SECRET 时针对签名长度不符或异常数据安全拦截 (401)', async () => {
    process.env.CREEM_WEBHOOK_SECRET = 'my_creem_secret_123'
    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-creem-signature': 'short_sig'
      },
      body: { event: 'checkout.completed', data: { id: 'ord_1' } }
    }
    const res = mkRes()
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Invalid signature' }))
    expect(fulfillClipperOrder).not.toHaveBeenCalled()
  })

  test('配置 CREEM_WEBHOOK_SECRET 时验签成功正常处理 (200)', async () => {
    process.env.CREEM_WEBHOOK_SECRET = 'my_creem_secret_123'
    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'ord_sig_ok',
        amount: 3900,
        customer: { email: 'sig@ok.com' }
      }
    }
    const rawBody = JSON.stringify(payload)
    const signature = crypto.createHmac('sha256', 'my_creem_secret_123').update(rawBody).digest('hex')

    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-SIG-OK',
      status: 'permanent_pro'
    })

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-creem-signature': signature
      },
      body: payload
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(fulfillClipperOrder).toHaveBeenCalled()
  })

  test('忽略非支付相关事件并返回 200', async () => {
    const payload = {
      event: 'subscription.created',
      data: { id: 'sub_123' }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, ignored: true }))
    expect(fulfillClipperOrder).not.toHaveBeenCalled()
  })

  test('支持 Creem 官方标准 Webhook 结构 (eventType: checkout.completed + object.order)', async () => {
    const payload = {
      id: 'evt_official_1',
      eventType: 'checkout.completed',
      created_at: 1728734325927,
      object: {
        id: 'ch_official_1',
        order: {
          id: 'ord_official_1',
          amount: 12900,
          currency: 'USD'
        },
        customer: {
          email: 'buyer@official.com',
          name: 'Global Buyer'
        },
        metadata: {
          uid: 'notion-uuid-1234',
          ref: 'ONE-REF888',
          user_code: 'ONE-USER999'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-USER999',
      status: 'permanent_pro'
    })

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }))
    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'ord_official_1',
        amount: 129.0,
        email: 'buyer@official.com',
        uid: 'notion-uuid-1234',
        ref: 'ONE-REF888',
        userCode: 'ONE-USER999',
        productId: 'clipper-pro'
      })
    )
  })

  test('支持 Creem 官方真实按月订阅续费 Webhook 结构 (eventType: subscription.paid + object.last_transaction_id + object.product.price)', async () => {
    const payload = {
      id: 'evt_sub_renewal',
      eventType: 'subscription.paid',
      created_at: 1728734325927,
      object: {
        id: 'sub_123',
        object: 'subscription',
        status: 'active',
        last_transaction_id: 'tran_renewal_990',
        product: {
          id: 'prod_71HIuXXNK89gxEb0EFx8oq',
          price: 990,
          currency: 'USD'
        },
        customer: {
          email: 'monthly@buyer.com'
        },
        metadata: {
          uid: 'notion-uuid-monthly',
          ref: 'ONE-REF888'
        }
      }
    }
    const req = mkSignedReq(payload)
    const res = mkRes()

    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-DERIVED1',
      status: 'trialing'
    })

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'tran_renewal_990',
        amount: 9.9,
        email: 'monthly@buyer.com',
        productId: 'clipper-month'
      })
    )
  })

  test('支持 CREEM_TEST_WEBHOOK_SECRET 测试环境专属 Secret 验签，实现测试模式像生产一样顺利履约入库', async () => {
    const TEST_WH_SECRET = 'whsec_test_sandbox_secret_999'
    process.env.CREEM_TEST_WEBHOOK_SECRET = TEST_WH_SECRET
    process.env.CREEM_TEST_MODE = 'true'

    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-TESTUSER',
      status: 'permanent_pro'
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'ord_76XCin3LR5sB6IC97ejIlH',
        amount: 12900,
        currency: 'USD',
        mode: 'test',
        customer: { email: 'sandbox@one2agi.com' },
        metadata: { userCode: 'ONE-TESTUSER', uid: 'test-uid-123' }
      }
    }

    // 使用测试 Secret 签名
    const req = mkSignedReq(payload, TEST_WH_SECRET)
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'ord_76XCin3LR5sB6IC97ejIlH',
        amount: 129.0,
        email: 'sandbox@one2agi.com',
        userCode: 'ONE-TESTUSER'
      })
    )

    delete process.env.CREEM_TEST_WEBHOOK_SECRET
    delete process.env.CREEM_TEST_MODE
  })

  test('双轨密钥严格单向隔离：测试模式兼容测试与生产Secret，生产模式严格拒绝测试Secret防越权', async () => {
    process.env.CREEM_WEBHOOK_SECRET = 'whsec_prod_live_111'
    process.env.CREEM_TEST_WEBHOOK_SECRET = 'whsec_test_sand_222'

    fulfillClipperOrder.mockResolvedValue({
      success: true,
      userCode: 'ONE-PRODUSER',
      status: 'permanent_pro'
    })

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'ord_prod_999',
        amount: 12900,
        currency: 'USD',
        customer: { email: 'prod@one2agi.com' }
      }
    }

    // 1. 测试模式开启时 (CREEM_TEST_MODE = true)：测试 Secret 验签通过 (200)
    process.env.CREEM_TEST_MODE = 'true'
    const reqTestInTestMode = mkSignedReq(payload, 'whsec_test_sand_222')
    const resTestInTestMode = mkRes()
    await handler(reqTestInTestMode, resTestInTestMode)
    expect(resTestInTestMode.status).toHaveBeenCalledWith(200)

    // 2. 生产模式下 (CREEM_TEST_MODE 未开启)：测试 Secret 被绝对拒绝 (401)，防范沙箱逃逸越权
    delete process.env.CREEM_TEST_MODE
    const reqTestInProdMode = mkSignedReq(payload, 'whsec_test_sand_222')
    const resTestInProdMode = mkRes()
    await handler(reqTestInProdMode, resTestInProdMode)
    expect(resTestInProdMode.status).toHaveBeenCalledWith(401)

    // 3. 生产模式下：生产 Secret 正常放行通过 (200)
    const reqProdInProdMode = mkSignedReq(payload, 'whsec_prod_live_111')
    const resProdInProdMode = mkRes()
    await handler(reqProdInProdMode, resProdInProdMode)
    expect(resProdInProdMode.status).toHaveBeenCalledWith(200)

    delete process.env.CREEM_TEST_WEBHOOK_SECRET
    delete process.env.CREEM_TEST_MODE
  })

  test('支持 Creem 官方标准 Svix 签名规范 (webhook-id / webhook-timestamp / webhook-signature)', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-SVIX123',
      status: 'permanent_pro'
    })

    const secret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = secret

    const payload = {
      event: 'checkout.completed',
      data: {
        id: 'ord_svix_001',
        amount: 3900,
        currency: 'USD',
        customer: { email: 'svix@example.com' }
      }
    }
    const rawBody = JSON.stringify(payload)
    const id = 'msg_2rR3456789'
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const secretBytes = Buffer.from(secret.slice(6), 'base64')
    const signPayload = `${id}.${timestamp}.${rawBody}`
    const expectedBase64 = crypto.createHmac('sha256', secretBytes).update(signPayload, 'utf8').digest('base64')

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'webhook-id': id,
        'webhook-timestamp': timestamp,
        'webhook-signature': `v1,${expectedBase64}`
      },
      body: payload
    }
    const res = mkRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }))
  })

  test('Svix 规范伪造或错误签名被拦截 (401)', async () => {
    const secret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = secret

    const payload = { event: 'checkout.completed', data: { id: 'ord_fake_1' } }
    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'webhook-id': 'msg_fake_1',
        'webhook-timestamp': Math.floor(Date.now() / 1000).toString(),
        'webhook-signature': 'v1,invalid_base64_signature_here='
      },
      body: payload
    }
    const res = mkRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Invalid signature' }))
  })

  test('Svix 规范时间戳超过 300 秒容差拦截防重放 (401)', async () => {
    const secret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = secret

    const payload = { event: 'checkout.completed', data: { id: 'ord_replayed_1' } }
    const rawBody = JSON.stringify(payload)
    const id = 'msg_replayed_1'
    const expiredTimestamp = (Math.floor(Date.now() / 1000) - 305).toString()
    const secretBytes = Buffer.from(secret.slice(6), 'base64')
    const signPayload = `${id}.${expiredTimestamp}.${rawBody}`
    const expectedBase64 = crypto.createHmac('sha256', secretBytes).update(signPayload, 'utf8').digest('base64')

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'webhook-id': id,
        'webhook-timestamp': expiredTimestamp,
        'webhook-signature': `v1,${expectedBase64}`
      },
      body: payload
    }
    const res = mkRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Invalid signature' }))
  })

  test('Svix 规范多签名轮转支持 (包含旧签名与新合法签名时放行 200)', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-ROTATION1',
      status: 'permanent_pro'
    })

    const secret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = secret

    const payload = {
      event: 'checkout.completed',
      data: { id: 'ord_rotation_1', amount: 3900, currency: 'USD' }
    }
    const rawBody = JSON.stringify(payload)
    const id = 'msg_rotation_1'
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const secretBytes = Buffer.from(secret.slice(6), 'base64')
    const signPayload = `${id}.${timestamp}.${rawBody}`
    const expectedBase64 = crypto.createHmac('sha256', secretBytes).update(signPayload, 'utf8').digest('base64')

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'webhook-id': id,
        'webhook-timestamp': timestamp,
        'webhook-signature': `v1,expired_sig_here== v1,${expectedBase64}`
      },
      body: payload
    }
    const res = mkRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('Fail-Fast 检验：非法签名携带畸形 JSON 优先返回 401，合法签名携带畸形 JSON 返回 400', async () => {
    const secret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = secret
    const malformedRawBody = '{ invalid json'

    // 1. 非法签名 + 畸形 JSON -> 401 Fail-Fast (不报错 400)
    const reqInvalid = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'creem-signature': 'invalid_hex_sig'
      },
      body: malformedRawBody
    }
    const resInvalid = mkRes()
    await handler(reqInvalid, resInvalid)
    expect(resInvalid.status).toHaveBeenCalledWith(401)

    // 2. 合法签名 + 畸形 JSON -> 400 Malformed JSON
    const validLegacySig = crypto.createHmac('sha256', secret).update(malformedRawBody).digest('hex')
    const reqValid = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'creem-signature': validLegacySig
      },
      body: malformedRawBody
    }
    const resValid = mkRes()
    await handler(reqValid, resValid)
    expect(resValid.status).toHaveBeenCalledWith(400)
    expect(resValid.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Malformed JSON' }))
  })

  test('verifyCreemWebhookSignature 纯函数单元测试覆盖边界条件', () => {
    expect(verifyCreemWebhookSignature('body', {}, [])).toBe(false)
    expect(verifyCreemWebhookSignature('body', null, ['secret'])).toBe(false)

    // Native Svix-* headers
    const rawSecret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    const secretBytes = Buffer.from(rawSecret.slice('whsec_'.length), 'base64')
    const now = Math.floor(Date.now() / 1000)
    const svixPayload = 'msg_svix.' + now + '.{"test":1}'
    const svixSig = crypto.createHmac('sha256', secretBytes).update(svixPayload).digest('base64')

    expect(verifyCreemWebhookSignature('{"test":1}', {
      'svix-id': 'msg_svix',
      'svix-timestamp': String(now),
      'svix-signature': `v1,${svixSig}`
    }, [rawSecret])).toBe(true)

    // Whitespace splitting in signature header
    expect(verifyCreemWebhookSignature('{"test":1}', {
      'svix-id': 'msg_svix',
      'svix-timestamp': String(now),
      'svix-signature': `v1,old_fake   v1,${svixSig}\n\tv1,another_fake`
    }, [rawSecret])).toBe(true)
  })

  test('支持原生 svix-* 头处理 webhook 请求与 "null" 异常 JSON 字符串防御', async () => {
    const rawSecret = 'whsec_MfKQ9r8GKYqrTwjNFL8NZpc980sd8vF5'
    process.env.CREEM_WEBHOOK_SECRET = rawSecret
    const secretBytes = Buffer.from(rawSecret.slice('whsec_'.length), 'base64')
    const now = Math.floor(Date.now() / 1000)
    const bodyStr = 'null'
    const signPayload = `msg_null.${now}.${bodyStr}`
    const sig = crypto.createHmac('sha256', secretBytes).update(signPayload).digest('base64')

    const req = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'svix-id': 'msg_null',
        'svix-timestamp': String(now),
        'svix-signature': `v1,${sig}`
      },
      body: bodyStr
    }
    const res = mkRes()
    await handler(req, res)

    // payload 解析为 null 被保护为 {}，因缺少 VALID_PAYMENT_EVENTS 直接安全忽略并返回 200
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, ignored: true }))
  })
})

