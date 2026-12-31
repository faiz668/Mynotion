// __tests__/pages/api/pay/create-upgrade-order.test.js

jest.mock('@/lib/zpay', () => ({
  createNativeOrder: jest.fn()
}))

jest.mock('@/lib/notion-token', () => ({
  lookupTokenDetails: jest.fn()
}))

const { createNativeOrder } = require('@/lib/zpay')
const { lookupTokenDetails } = require('@/lib/notion-token')
const handler = require('@/pages/api/pay/create-upgrade-order').default

function createMockReqRes({ method = 'POST', body = {}, headers = {} } = {}) {
  const req = {
    method,
    body,
    headers
  }
  const res = {
    statusCode: 200,
    headers: {},
    setHeader: jest.fn((k, v) => {
      res.headers[k] = v
      return res
    }),
    status: jest.fn(code => {
      res.statusCode = code
      return res
    }),
    json: jest.fn(data => {
      res.body = data
      return res
    }),
    end: jest.fn(() => res)
  }
  return { req, res }
}

describe('POST /api/pay/create-upgrade-order 补差价下单接口', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.ZPAY_NOTIFY_URL = 'https://www.one2agi.com/api/pay/notify'
  })

  test('非 POST / OPTIONS 请求返回 405', async () => {
    const { req, res } = createMockReqRes({ method: 'GET' })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Method not allowed' })
    )
  })

  test('OPTIONS 预检请求返回 200 并携带 CORS 响应头', async () => {
    const { req, res } = createMockReqRes({ method: 'OPTIONS' })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
  })

  test('缺少 token 参数时返回 400 (MISSING_TOKEN)', async () => {
    const { req, res } = createMockReqRes({
      method: 'POST',
      body: {}
    })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        code: 'MISSING_TOKEN'
      })
    )
  })

  test('Token 在数据库中不存在时返回 404 (TOKEN_NOT_FOUND)', async () => {
    lookupTokenDetails.mockResolvedValueOnce(null)

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { token: 'NON_EXISTENT_TOKEN' }
    })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        code: 'TOKEN_NOT_FOUND'
      })
    )
  })

  test('Token 尚未激活/未售出 (used: false) 时返回 400 (TOKEN_NOT_ACTIVATED)，严禁低价激活闲置码', async () => {
    lookupTokenDetails.mockResolvedValueOnce({
      pageId: 'page-token-idle',
      token: 'IDLE_TOKEN_POOLED',
      used: false,
      tier: '行动先锋版',
      syncEnabled: false
    })

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { token: 'IDLE_TOKEN_POOLED' }
    })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        code: 'TOKEN_NOT_ACTIVATED'
      })
    )
  })

  test('Token 已经拥有同步权限时返回 400 (ALREADY_UNLOCKED)，杜绝重复购买', async () => {
    lookupTokenDetails.mockResolvedValueOnce({
      pageId: 'page-token-unlocked',
      token: 'TOKEN_ALREADY_PRO',
      used: true,
      tier: '超级个体版',
      syncEnabled: true
    })

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { token: 'TOKEN_ALREADY_PRO' }
    })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        code: 'ALREADY_UNLOCKED'
      })
    )
  })


  test('合法先锋版 Token 生成 70 元微信扫码支付预订单并返回二维码', async () => {
    lookupTokenDetails.mockResolvedValueOnce({
      pageId: 'page-token-pioneer',
      token: 'NXT-PIONEER-1234',
      used: true,
      tier: '行动先锋版',
      syncEnabled: false
    })

    createNativeOrder.mockResolvedValueOnce({
      qrcode: 'weixin://wxpay/bizpayurl?pr=mock_qrcode_70'
    })

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { token: 'NXT-PIONEER-1234' }
    })
    await handler(req, res)

    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '知行OS·先锋版升级超级个体版差价',
        money: 70,
        notifyUrl: expect.any(String),
        param: expect.stringContaining('starter-upgrade-pro')
      })
    )

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: expect.objectContaining({
        amount: 70,
        qrcode: 'weixin://wxpay/bizpayurl?pr=mock_qrcode_70',
        productName: '知行OS·先锋版升级超级个体版差价',
        token: 'NXT-PIONEER-1234'
      })
    })
  })

  test('支持自定义传入买家邮箱 (req.body.email)', async () => {
    lookupTokenDetails.mockResolvedValueOnce({
      pageId: 'page-token-pioneer',
      token: 'NXT-PIONEER-EMAIL',
      used: true,
      tier: '行动先锋版',
      syncEnabled: false
    })

    createNativeOrder.mockResolvedValueOnce({
      qrcode: 'weixin://wxpay/bizpayurl?pr=mock_qrcode_email'
    })

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: {
        token: 'NXT-PIONEER-EMAIL',
        email: 'alice@custom-domain.com'
      }
    })
    await handler(req, res)

    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        param: expect.stringContaining('alice@custom-domain.com')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })


  test('Z-Pay 网关异常时捕获并返回 500', async () => {
    lookupTokenDetails.mockResolvedValueOnce({
      pageId: 'page-token-pioneer',
      token: 'NXT-PIONEER-ERR',
      used: true,
      tier: '行动先锋版',
      syncEnabled: false
    })

    createNativeOrder.mockRejectedValueOnce(new Error('Z-Pay API timeout'))

    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { token: 'NXT-PIONEER-ERR' }
    })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        code: 'INTERNAL_ERROR'
      })
    )
  })
})
