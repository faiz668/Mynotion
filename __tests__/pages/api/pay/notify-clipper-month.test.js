/**
 * @jest-environment node
 */
import handler from '@/pages/api/pay/notify'

jest.mock('@/lib/zpay', () => {
  const actual = jest.requireActual('@/lib/zpay')
  return {
    ...actual,
    verifySign: jest.fn(),
    queryOrder: jest.fn()
  }
})
jest.mock('@/lib/notion-order', () => ({
  createOrderPage: jest.fn(),
  incrementRetryCount: jest.fn()
}))
jest.mock('@/lib/notion-token', () => ({
  lookupUnusedToken: jest.fn(),
  markTokenAsUsed: jest.fn()
}))
jest.mock('@/lib/dead-letter', () => ({
  notifyDeadLetter: jest.fn()
}))
jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn(),
  markDiscountCodeUsed: jest.fn()
}))
jest.mock('@/lib/notion-clipper-ledger', () => ({
  fulfillClipperOrder: jest.fn()
}))
jest.mock('@/pages/api/affiliate/info', () => ({
  fetchCachedExchangeRates: jest.fn().mockResolvedValue({ USD_CNY: 7.2 })
}))

const { verifySign, queryOrder } = require('@/lib/zpay')
const { createOrderPage } = require('@/lib/notion-order')
const { fulfillClipperOrder } = require('@/lib/notion-clipper-ledger')

function mkRes() {
  const send = jest.fn()
  const end = jest.fn()
  const setHeader = jest.fn()
  const status = jest.fn(() => ({ send, end, setHeader }))
  const type = jest.fn(() => ({ send, end, setHeader }))
  const result = { status, send, end, type, setHeader }
  status.mockReturnThis()
  type.mockReturnThis()
  return result
}

describe('POST /api/pay/notify - Clipper Monthly Subscription productId forwarding', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    verifySign.mockReturnValue(true)
    queryOrder.mockResolvedValue({ tradeStatus: '1', tradeNo: 'ZPAY_MONTH_123', money: '19.90' })
    fulfillClipperOrder.mockResolvedValue({
      success: true,
      userCode: 'ONE-MONTH-01',
      status: 'active',
      isInviterUpgraded: false
    })
    createOrderPage.mockResolvedValue('order-page-month-123')
  })

  test('微信支付回调透传 extra.product_id: clipper-month 至 fulfillClipperOrder', async () => {
    const req = {
      method: 'POST',
      body: {
        pid: '2026050116254529',
        out_trade_no: 'CLIPPER_M_001',
        trade_no: 'ZPAY_MONTH_123',
        name: 'one2notion剪藏月度会员',
        money: '19.90',
        trade_status: 'TRADE_SUCCESS',
        param: JSON.stringify({
          product: 'one2notion',
          product_id: 'clipper-month',
          uid: 'uuid-user-month-01',
          ref: 'ONE-INVITER',
          email: 'month_user@example.com',
          name: 'Month User'
        }),
        sign: 'mock_signature'
      }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('success')
    expect(fulfillClipperOrder).toHaveBeenCalledWith(expect.objectContaining({
      outTradeNo: 'CLIPPER_M_001',
      tradeNo: 'ZPAY_MONTH_123',
      paymentMethod: '微信支付',
      productId: 'clipper-month',
      uid: 'uuid-user-month-01',
      ref: 'ONE-INVITER',
      email: 'month_user@example.com',
      name: 'Month User'
    }))
  })

  test('微信支付回调透传 extra.productId (驼峰) 至 fulfillClipperOrder', async () => {
    const req = {
      method: 'POST',
      body: {
        pid: '2026050116254529',
        out_trade_no: 'CLIPPER_M_002',
        trade_no: 'ZPAY_MONTH_123',
        name: 'one2notion剪藏月度会员',
        money: '19.90',
        trade_status: 'TRADE_SUCCESS',
        param: JSON.stringify({
          product: 'one2notion',
          productId: 'clipper-month',
          uid: 'uuid-user-month-02',
          email: 'month2@example.com',
          name: 'Month User 2'
        }),
        sign: 'mock_signature'
      }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('success')
    expect(fulfillClipperOrder).toHaveBeenCalledWith(expect.objectContaining({
      outTradeNo: 'CLIPPER_M_002',
      productId: 'clipper-month'
    }))
  })

  test('微信支付回调未传 product_id 时兜底为 clipper-pro', async () => {
    const req = {
      method: 'POST',
      body: {
        pid: '2026050116254529',
        out_trade_no: 'CLIPPER_PRO_001',
        trade_no: 'ZPAY_MONTH_123',
        name: 'one2notion剪藏永久版',
        money: '19.90',
        trade_status: 'TRADE_SUCCESS',
        param: JSON.stringify({
          product: 'one2notion',
          uid: 'uuid-user-pro-01',
          email: 'pro@example.com',
          name: 'Pro User'
        }),
        sign: 'mock_signature'
      }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('success')
    expect(fulfillClipperOrder).toHaveBeenCalledWith(expect.objectContaining({
      outTradeNo: 'CLIPPER_PRO_001',
      productId: 'clipper-pro'
    }))
  })
})
