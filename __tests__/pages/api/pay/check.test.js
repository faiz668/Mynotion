/**
 * @jest-environment node
 */

import handler from '@/pages/api/pay/check'

jest.mock('@/lib/zpay', () => {
  const actual = jest.requireActual('@/lib/zpay')
  return {
    ...actual,
    queryOrder: jest.fn()
  }
})

const { queryOrder } = require('@/lib/zpay')

function mkRes() {
  const json = jest.fn()
  const status = jest.fn(() => ({ json }))
  const setHeader = jest.fn()
  const result = { status, json, setHeader }
  status.mockReturnThis()
  return result
}

describe('GET /api/pay/check (Compatibility Alias for query-order)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('查询待支付订单使用 out_trade_no 参数返回 pending', async () => {
    queryOrder.mockResolvedValue({
      tradeStatus: '0',
      tradeNo: 'ZPAY123',
      money: '39.90'
    })

    const req = { method: 'GET', query: { out_trade_no: 'TEST_SNAKE' } }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    const jsonData = res.json.mock.calls[0][0]
    expect(jsonData.success).toBe(true)
    expect(jsonData.data.status).toBe('pending')
    expect(jsonData.data.outTradeNo).toBe('TEST_SNAKE')
  })

  test('查询已支付订单使用 outTradeNo 驼峰参数返回 paid', async () => {
    queryOrder.mockResolvedValue({
      tradeStatus: '1',
      tradeNo: 'ZPAY123',
      money: '39.90',
      endtime: '2026-06-21 08:06:06'
    })

    const req = { method: 'GET', query: { outTradeNo: 'TEST_CAMEL' } }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    const jsonData = res.json.mock.calls[0][0]
    expect(jsonData.success).toBe(true)
    expect(jsonData.data.status).toBe('paid')
    expect(jsonData.data.paidAt).toBe('2026-06-21T08:06:06.000Z')
  })

  test('缺少订单号参数（既无 outTradeNo 也无 out_trade_no）返回 400', async () => {
    const req = { method: 'GET', query: {} }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    const jsonData = res.json.mock.calls[0][0]
    expect(jsonData.success).toBe(false)
    expect(jsonData.error).toContain('缺少订单号参数')
  })

  test('非 GET 请求返回 405 Method Not Allowed', async () => {
    const req = { method: 'POST', query: { out_trade_no: 'TEST123' } }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    const jsonData = res.json.mock.calls[0][0]
    expect(jsonData.success).toBe(false)
  })
})
