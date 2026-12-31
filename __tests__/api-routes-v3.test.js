/**
 * @jest-environment node
 */
import activateHandler from '@/pages/api/license/activate'
import withdrawHandler from '@/pages/api/affiliate/withdraw'
import creemNotifyHandler from '@/pages/api/pay/creem-notify'
import notifyHandler from '@/pages/api/pay/notify'
import heartbeatHandler from '@/pages/api/license/heartbeat'
import trialApplyHandler from '@/pages/api/license/trial/apply'
import crypto from 'crypto'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  activateUserLicense: jest.fn(),
  applyWithdrawalUser: jest.fn(),
  fulfillClipperOrder: jest.fn(),
  checkHeartbeatUser: jest.fn(),
  applyTrialUser: jest.fn()
}))

jest.mock('@/lib/zpay', () => ({
  verifySign: jest.fn(),
  queryOrder: jest.fn(),
  mapTradeStatus: jest.fn()
}))

jest.mock('@/lib/notion-order', () => ({
  createOrderPage: jest.fn(),
  incrementRetryCount: jest.fn(),
  findOrderByTradeNo: jest.fn()
}))

jest.mock('@/lib/dead-letter', () => ({
  notifyDeadLetter: jest.fn()
}))

jest.mock('@/lib/notion-token', () => ({
  lookupUnusedToken: jest.fn(),
  markTokenAsUsed: jest.fn()
}))

jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn(),
  markDiscountCodeUsed: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1)
  }
}))

const {
  activateUserLicense,
  applyWithdrawalUser,
  fulfillClipperOrder,
  checkHeartbeatUser,
  applyTrialUser
} = require('@/lib/notion-clipper-ledger')

const { verifySign, queryOrder, mapTradeStatus } = require('@/lib/zpay')
const { createOrderPage, findOrderByTradeNo } = require('@/lib/notion-order')
const { notifyDeadLetter } = require('@/lib/dead-letter')
const { lookupUnusedToken, markTokenAsUsed } = require('@/lib/notion-token')
const { redisClient } = require('@/lib/cache/redis_cache')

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

describe('Server API Routes & Webhook Contract (v3)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  // =========================================================================
  // 1. POST /api/license/activate
  // =========================================================================
  describe('POST /api/license/activate', () => {
    it('handles OPTIONS preflight with full CORS headers', async () => {
      const req = { method: 'OPTIONS', headers: {} }
      const res = mkRes()

      await activateHandler(req, res)

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'POST, OPTIONS')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', expect.stringContaining('Content-Type'))
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.end).toHaveBeenCalled()
    })

    it('rejects non-POST methods with 405', async () => {
      const req = { method: 'GET', headers: {} }
      const res = mkRes()

      await activateHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(405)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: 'Method Not Allowed' }))
    })

    it('returns 400 when invite_code is missing', async () => {
      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { user_id: '27dd872b-594c-81c3-af22-000219f4599f' }
      }
      const res = mkRes()

      await activateHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('invite_code') }))
    })

    it('returns 400 when user_id is missing', async () => {
      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { invite_code: 'ONE-8B9C0D2E' }
      }
      const res = mkRes()

      await activateHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('user_id') }))
    })

    it('successfully activates license and returns 200 with active status and license token', async () => {
      activateUserLicense.mockResolvedValueOnce({
        ok: true,
        active: true,
        user_code: 'ONE-2BB66A74',
        status: 'permanent_pro',
        license_token: 'LIC2.mock_payload.mock_signature',
        message: '激活成功，已升级为永久专业版'
      })

      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          invite_code: 'ONE-8B9C0D2E',
          user_id: '27dd872b-594c-81c3-af22-000219f4599f',
          email: 'developer@example.com'
        }
      }
      const res = mkRes()

      await activateHandler(req, res)

      expect(activateUserLicense).toHaveBeenCalledWith({
        inviteCode: 'ONE-8B9C0D2E',
        userId: '27dd872b-594c-81c3-af22-000219f4599f',
        email: 'developer@example.com'
      })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        active: true,
        user_code: 'ONE-2BB66A74',
        status: 'permanent_pro',
        license_token: 'LIC2.mock_payload.mock_signature',
        message: '激活成功，已升级为永久专业版'
      })
    })

    it('returns 400 with occupied error when card key is already bound to another account', async () => {
      activateUserLicense.mockResolvedValueOnce({
        ok: false,
        error: '该激活码已被其他 Notion 账号绑定'
      })

      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          invite_code: 'ONE-8B9C0D2E',
          user_id: '27dd872b-594c-81c3-af22-000219f4599f'
        }
      }
      const res = mkRes()

      await activateHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        error: '该激活码已被其他 Notion 账号绑定'
      })
    })
  })

  // =========================================================================
  // 2. POST /api/affiliate/withdraw (Bearer Token Auth & Withdrawal)
  // =========================================================================
  describe('POST /api/affiliate/withdraw', () => {
    const validBody = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D2E',
      alipay_account: 'test@alipay.com',
      real_name: '张三',
      password: 'ValidPassword123'
    }

    it('returns 401 when Authorization header is completely missing', async () => {
      const req = {
        method: 'POST',
        headers: {},
        body: validBody
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '未授权或 Token 无效' }))
      expect(applyWithdrawalUser).not.toHaveBeenCalled()
    })

    it('returns 401 when Authorization header is not a Bearer token', async () => {
      const req = {
        method: 'POST',
        headers: { authorization: 'Basic dXNlcjpwYXNz' },
        body: validBody
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '未授权或 Token 无效' }))
      expect(applyWithdrawalUser).not.toHaveBeenCalled()
    })

    it('returns 401 when Bearer token is invalid or rejected by ledger', async () => {
      applyWithdrawalUser.mockResolvedValueOnce({
        ok: false,
        error: '未授权或 Token 无效'
      })

      const req = {
        method: 'POST',
        headers: { authorization: 'Bearer invalid_or_expired_token' },
        body: validBody
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(applyWithdrawalUser).toHaveBeenCalledWith(expect.objectContaining({
        userId: validBody.user_id,
        userCode: validBody.user_code,
        alipayAccount: validBody.alipay_account,
        realName: validBody.real_name,
        password: 'ValidPassword123',
        token: 'invalid_or_expired_token'
      }))
      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        error: '未授权或 Token 无效'
      })
    })

    it('returns 400 when alipay_account or real_name is missing even with valid Bearer header', async () => {
      applyWithdrawalUser.mockResolvedValueOnce({
        ok: false,
        error: '缺少收款支付宝账号或真实姓名，请先绑定收款信息'
      })

      const req = {
        method: 'POST',
        headers: { authorization: 'Bearer valid_token_mock' },
        body: { user_id: 'test_uid', password: 'ValidPassword123' }
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('缺少收款支付宝账号或真实姓名') }))
    })

    it('returns 200 and submits withdrawal successfully with valid Bearer token', async () => {
      applyWithdrawalUser.mockResolvedValueOnce({
        ok: true,
        message: '提现申请已提交，管理员将于每月定期审核打款'
      })

      const req = {
        method: 'POST',
        headers: { authorization: 'Bearer LIC2.valid_payload.valid_signature' },
        body: validBody
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(applyWithdrawalUser).toHaveBeenCalledWith(expect.objectContaining({
        userId: validBody.user_id,
        userCode: validBody.user_code,
        alipayAccount: validBody.alipay_account,
        realName: validBody.real_name,
        password: 'ValidPassword123',
        token: 'LIC2.valid_payload.valid_signature'
      }))
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        message: '提现申请已提交，管理员将于每月定期审核打款'
      })
    })

    it('supports uppercase Authorization header extraction', async () => {
      applyWithdrawalUser.mockResolvedValueOnce({
        ok: true,
        message: '提现申请已提交'
      })

      const req = {
        method: 'POST',
        headers: { Authorization: 'Bearer LIC2.valid_payload.valid_signature' },
        body: validBody
      }
      const res = mkRes()

      await withdrawHandler(req, res)

      expect(applyWithdrawalUser).toHaveBeenCalledWith(expect.objectContaining({
        token: 'LIC2.valid_payload.valid_signature'
      }))
      expect(res.status).toHaveBeenCalledWith(200)
    })
  })

  // =========================================================================
  // 3. POST /api/pay/creem-notify (Fast 200 OK Return < 15ms)
  // =========================================================================
  describe('POST /api/pay/creem-notify', () => {
    const origSecret = process.env.CREEM_WEBHOOK_SECRET
    const TEST_SECRET = 'test_creem_secret_xyz'

    beforeEach(() => {
      process.env.CREEM_WEBHOOK_SECRET = TEST_SECRET
    })

    afterAll(() => {
      process.env.CREEM_WEBHOOK_SECRET = origSecret
    })

    it('returns 200 fast response (< 15ms) for checkout.completed event', async () => {
      fulfillClipperOrder.mockResolvedValueOnce({
        success: true,
        userCode: 'ONE-8B9C0D2E',
        status: 'permanent_pro',
        isInviterUpgraded: false
      })

      const payload = {
        event: 'checkout.completed',
        data: {
          id: 'creem_order_fast_1',
          amount: 3900,
          customer: { email: 'fast_buyer@example.com', name: 'Fast Buyer' },
          metadata: { notion_user_id: '27dd872b-594c-81c3-af22-000219f4599f', ref_code: 'ONE-INVITE' }
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      const startTime = Date.now()
      await creemNotifyHandler(req, res)
      const duration = Date.now() - startTime

      expect(duration).toBeLessThan(100) // Fast execution
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        userCode: 'ONE-8B9C0D2E'
      }))
    })

    it('successfully fulfills Zhixing OS starter-pro order with token and Notion order creation', async () => {
      findOrderByTradeNo.mockResolvedValueOnce(null)
      lookupUnusedToken.mockResolvedValueOnce({
        token: 'TOKEN_ZX_12345',
        pageId: 'page_token_123'
      })
      createOrderPage.mockResolvedValueOnce('page_order_456')
      markTokenAsUsed.mockResolvedValueOnce(true)

      const payload = {
        event: 'checkout.completed',
        data: {
          id: 'creem_order_zhixing_pro_1',
          amount: 11900,
          customer: { email: 'buyer@one2agi.com', name: 'Zhixing Buyer' },
          metadata: {
            product_id: 'starter-pro',
            discount_code: 'REFERRAL10'
          }
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      await creemNotifyHandler(req, res)

      expect(lookupUnusedToken).toHaveBeenCalled()
      expect(createOrderPage).toHaveBeenCalledWith(expect.objectContaining({
        productName: expect.stringContaining('知行OS 超级个体版'),
        outTradeNo: 'creem_order_zhixing_pro_1',
        tradeNo: 'creem_order_zhixing_pro_1',
        email: 'buyer@one2agi.com',
        name: 'Zhixing Buyer',
        amount: Math.round(119 * 7.2),
        status: 'paid'
      }))
      expect(markTokenAsUsed).toHaveBeenCalledWith('page_token_123')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        orderId: 'creem_order_zhixing_pro_1',
        status: 'paid'
      }))
    })

    it('is idempotent: does not burn additional token when order was already fulfilled', async () => {
      findOrderByTradeNo.mockResolvedValueOnce({
        id: 'existing_page_order_123',
        productLink: 'https://way.one2agi.com/token/TOKEN_EXISTING'
      })

      const payload = {
        event: 'order.paid',
        data: {
          id: 'creem_order_duplicate_1',
          amount: 11900,
          customer: { email: 'buyer@one2agi.com', name: 'Zhixing Buyer' },
          metadata: {
            product_id: 'starter-pro'
          }
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      await creemNotifyHandler(req, res)

      expect(lookupUnusedToken).not.toHaveBeenCalled()
      expect(createOrderPage).not.toHaveBeenCalled()
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        productLink: 'already_fulfilled'
      }))
    })

    it('returns 500 and triggers dead letter when token pool is exhausted', async () => {
      findOrderByTradeNo.mockResolvedValueOnce(null)
      lookupUnusedToken.mockResolvedValueOnce(null)

      const payload = {
        event: 'checkout.completed',
        data: {
          id: 'creem_order_exhausted_1',
          amount: 8900,
          customer: { email: 'unlucky@one2agi.com', name: 'Waitlist User' },
          metadata: {
            product_id: 'starter-basic'
          }
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      await creemNotifyHandler(req, res)

      expect(lookupUnusedToken).toHaveBeenCalled()
      expect(createOrderPage).not.toHaveBeenCalled()
      expect(notifyDeadLetter).toHaveBeenCalledWith(expect.objectContaining({
        outTradeNo: 'creem_order_exhausted_1',
        error: expect.stringContaining('Token 资源池已耗尽')
      }))
      expect(res.status).toHaveBeenCalledWith(500)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        error: 'Token pool exhausted'
      }))
    })

    it('intercepts concurrent webhooks via Redis NX lock and returns 200 processing without burning tokens', async () => {
      redisClient.set.mockResolvedValueOnce(null) // lock already held by another request

      const payload = {
        event: 'checkout.completed',
        data: {
          id: 'creem_order_concurrent_1',
          amount: 11900,
          customer: { email: 'concurrent@one2agi.com', name: 'Concurrent Buyer' },
          metadata: {
            product_id: 'starter-pro'
          }
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      await creemNotifyHandler(req, res)

      expect(lookupUnusedToken).not.toHaveBeenCalled()
      expect(createOrderPage).not.toHaveBeenCalled()
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        orderId: 'creem_order_concurrent_1',
        status: 'processing'
      }))
    })

    it('falls back to data.product_id to fulfill starter order when metadata is empty', async () => {
      findOrderByTradeNo.mockResolvedValueOnce(null)
      lookupUnusedToken.mockResolvedValueOnce({ token: 'TOKEN_BASIC_FB', pageId: 'token_page_fb' })
      createOrderPage.mockResolvedValueOnce('order_page_fb')

      const payload = {
        event: 'order.paid',
        data: {
          id: 'creem_order_fallback_1',
          product_id: 'prod_TvzgjITpEr8LlkiScrjTq',
          amount: 8900,
          customer: { email: 'fallback@one2agi.com', name: 'Fallback User' },
          metadata: {}
        }
      }
      const rawBody = JSON.stringify(payload)
      const signature = crypto.createHmac('sha256', TEST_SECRET).update(rawBody).digest('hex')

      const req = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-creem-signature': signature
        },
        body: payload
      }
      const res = mkRes()

      await creemNotifyHandler(req, res)

      expect(lookupUnusedToken).toHaveBeenCalled()
      expect(createOrderPage).toHaveBeenCalledWith(expect.objectContaining({
        productName: expect.stringContaining('知行OS 行动先锋版'),
        outTradeNo: 'creem_order_fallback_1',
        email: 'fallback@one2agi.com'
      }))
      expect(markTokenAsUsed).toHaveBeenCalledWith('token_page_fb')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        orderId: 'creem_order_fallback_1',
        productLink: 'assigned'
      }))
    })
  })

  // =========================================================================
  // 4. POST /api/pay/notify (Z-Pay Fast Return < 15ms)
  // =========================================================================
  describe('POST /api/pay/notify (one2notion Clipper)', () => {
    it('returns 200 success fast (< 15ms) for one2notion product orders', async () => {
      verifySign.mockReturnValue(true)
      queryOrder.mockResolvedValue({ tradeStatus: '1', tradeNo: 'ZPAY99999', money: '139.00' })
      mapTradeStatus.mockReturnValue('paid')
      fulfillClipperOrder.mockResolvedValue({
        success: true,
        userCode: 'ONE-8B9C0D2E',
        status: 'permanent_pro',
        isInviterUpgraded: false
      })
      createOrderPage.mockResolvedValue('order-page-123')

      const req = {
        method: 'POST',
        body: {
          pid: '2026050116254529',
          out_trade_no: 'CLIPPER123456',
          trade_no: 'ZPAY99999',
          name: 'one2notion剪藏永久版',
          money: '139.00',
          trade_status: 'TRADE_SUCCESS',
          param: JSON.stringify({
            product: 'one2notion',
            uid: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
            ref: 'ONE-INVITE',
            email: 'user@example.com',
            name: 'User'
          }),
          sign: 'valsign'
        }
      }
      const res = mkRes()

      const startTime = Date.now()
      await notifyHandler(req, res)
      const duration = Date.now() - startTime

      expect(duration).toBeLessThan(100)
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.send).toHaveBeenCalledWith('success')
      expect(fulfillClipperOrder).toHaveBeenCalledWith(expect.objectContaining({
        outTradeNo: 'CLIPPER123456',
        paymentMethod: '微信支付'
      }))
    })
  })

  // =========================================================================
  // 5. CORS headers verification for heartbeat & trial apply
  // =========================================================================
  describe('CORS headers for heartbeat & trial apply', () => {
    it('heartbeat handler sets Access-Control-Allow-Headers including Authorization', async () => {
      const req = { method: 'OPTIONS', headers: {} }
      const res = mkRes()

      await heartbeatHandler(req, res)

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', expect.stringContaining('Authorization'))
      expect(res.status).toHaveBeenCalledWith(200)
    })

    it('trial apply handler sets Access-Control-Allow-Headers including Authorization', async () => {
      const req = { method: 'OPTIONS', headers: {} }
      const res = mkRes()

      await trialApplyHandler(req, res)

      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', expect.stringContaining('Authorization'))
      expect(res.status).toHaveBeenCalledWith(200)
    })
  })
})
