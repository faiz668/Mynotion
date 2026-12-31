// __tests__/lib/notion-token-tier.test.js

const mockUpdate = jest.fn().mockResolvedValue({ id: 'token-page-001' })
const mockQuery = jest.fn().mockResolvedValue({
  results: [
    {
      id: 'token-page-001',
      properties: {
        token: { rich_text: [{ plain_text: 'token_xyz_123' }] },
        '已使用': { checkbox: false }
      }
    }
  ]
})

jest.mock('@notionhq/client', () => ({
  Client: jest.fn().mockImplementation(() => ({
    pages: { update: mockUpdate },
    databases: { query: mockQuery }
  }))
}))

jest.mock('@/lib/notion-order', () => ({
  createOrderPage: jest.fn().mockResolvedValue('order-page-123'),
  findOrderByTradeNo: jest.fn().mockResolvedValue(null),
  incrementRetryCount: jest.fn(),
  getNotionClient: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1)
  }
}))

jest.mock('@/lib/exchange-rate', () => ({
  fetchCachedExchangeRates: jest.fn().mockResolvedValue({ USD_CNY: 7.2 })
}))

jest.mock('@/lib/dead-letter', () => ({
  notifyDeadLetter: jest.fn()
}))

const { markTokenWithTier, lookupTokenDetails, unlockTokenSyncPermission } = require('@/lib/notion-token')
const { fulfillPaidOrder } = require('@/lib/order-fulfillment')
const { createOrderPage, findOrderByTradeNo } = require('@/lib/notion-order')

describe('Notion Token 权限分级标记测试 (markTokenWithTier 单元测试)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_TOKEN_DATABASE_ID = 'test-db-id'
    process.env.STARTER_DELIVERY_LINK_BASE = 'https://notion.so/zhixing?token='
  })

  test('行动先锋版：成功写入已使用、版本及允许同步为 false', async () => {
    const customUpdate = jest.fn().mockResolvedValue({ id: 'page-123' })
    const mockClient = {
      pages: { update: customUpdate }
    }

    const result = await markTokenWithTier('page-123', {
      tier: '行动先锋版',
      syncEnabled: false
    }, mockClient)

    expect(result).toBe(true)
    expect(customUpdate).toHaveBeenCalledWith({
      page_id: 'page-123',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '行动先锋版' } },
        '允许同步': { checkbox: false }
      }
    })
  })

  test('超级个体版：markTokenWithTier 写入允许同步为 true', async () => {
    const customUpdate = jest.fn().mockResolvedValue({ id: 'page-456' })
    const mockClient = {
      pages: { update: customUpdate }
    }

    const result = await markTokenWithTier('page-456', {
      tier: '超级个体版',
      syncEnabled: true
    }, mockClient)

    expect(result).toBe(true)
    expect(customUpdate).toHaveBeenCalledWith({
      page_id: 'page-456',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('私享进化版：markTokenWithTier 写入允许同步为 true', async () => {
    const customUpdate = jest.fn().mockResolvedValue({ id: 'page-789' })
    const mockClient = {
      pages: { update: customUpdate }
    }

    const result = await markTokenWithTier('page-789', {
      tier: '私享进化版',
      syncEnabled: true
    }, mockClient)

    expect(result).toBe(true)
    expect(customUpdate).toHaveBeenCalledWith({
      page_id: 'page-789',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '私享进化版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('默认值容错：未传入 tier 时回退为超级个体版，syncEnabled 强制转为 boolean', async () => {
    const customUpdate = jest.fn().mockResolvedValue({ id: 'page-default' })
    const mockClient = {
      pages: { update: customUpdate }
    }

    const result = await markTokenWithTier('page-default', {}, mockClient)

    expect(result).toBe(true)
    expect(customUpdate).toHaveBeenCalledWith({
      page_id: 'page-default',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '允许同步': { checkbox: false }
      }
    })
  })

  test('API 异常时不抛错，内部捕获并返回 false', async () => {
    const customUpdate = jest.fn().mockRejectedValue(new Error('Notion API error'))
    const mockClient = {
      pages: { update: customUpdate }
    }

    const result = await markTokenWithTier('page-err', {
      tier: '行动先锋版',
      syncEnabled: false
    }, mockClient)

    expect(result).toBe(false)
  })
})

describe('知行OS 订单履约规格分层打标集成测试 (fulfillPaidOrder -> markTokenWithTier)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_TOKEN_DATABASE_ID = 'test-db-id'
    process.env.STARTER_DELIVERY_LINK_BASE = 'https://notion.so/zhixing?token='
    mockUpdate.mockResolvedValue({ id: 'token-page-001' })
    mockQuery.mockResolvedValue({
      results: [
        {
          id: 'token-page-001',
          properties: {
            token: { rich_text: [{ plain_text: 'token_xyz_123' }] },
            '已使用': { checkbox: false }
          }
        }
      ]
    })
  })

  test('先锋版 productId = starter-basic：打标行动先锋版且 syncEnabled = false', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PIONEER_01',
      productId: 'starter-basic',
      customerEmail: 'pioneer@example.com',
      currency: 'cny',
      rawAmount: 279
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '行动先锋版' } },
        '允许同步': { checkbox: false }
      }
    })
  })

  test('先锋版 productId = 1：打标行动先锋版且 syncEnabled = false', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PIONEER_NUM_1',
      productId: '1',
      customerEmail: 'pioneer1@example.com',
      currency: 'cny',
      rawAmount: 279
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '行动先锋版' } },
        '允许同步': { checkbox: false }
      }
    })
  })

  test('先锋版 productName 含“行动先锋”：打标行动先锋版且 syncEnabled = false', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PIONEER_NAME',
      productId: 'custom-id',
      productName: '知行OS 行动先锋版（早鸟特别款）',
      customerEmail: 'pioneer_name@example.com',
      currency: 'cny',
      rawAmount: 279
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '行动先锋版' } },
        '允许同步': { checkbox: false }
      }
    })
  })

  test('进阶版 productId = starter-premium：打标私享进化版且 syncEnabled = true', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PREMIUM_01',
      productId: 'starter-premium',
      customerEmail: 'premium@example.com',
      currency: 'cny',
      rawAmount: 369
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '私享进化版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('进阶版 productId = 3：打标私享进化版且 syncEnabled = true', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PREMIUM_NUM_3',
      productId: '3',
      customerEmail: 'premium3@example.com',
      currency: 'cny',
      rawAmount: 369
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '私享进化版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('进阶版 productName 含“私享进化”：打标私享进化版且 syncEnabled = true', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PREMIUM_NAME',
      productId: 'custom-prem',
      productName: '知行OS 私享进化版（特邀专属）',
      customerEmail: 'premium_name@example.com',
      currency: 'cny',
      rawAmount: 369
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '私享进化版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('默认/超级个体版 productId = starter-pro：打标超级个体版且 syncEnabled = true', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PRO_01',
      productId: 'starter-pro',
      customerEmail: 'pro@example.com',
      currency: 'cny',
      rawAmount: 319
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('默认/超级个体版 productId = 2：打标超级个体版且 syncEnabled = true', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'ORDER_PRO_NUM_2',
      productId: '2',
      customerEmail: 'pro2@example.com',
      currency: 'cny',
      rawAmount: 319
    })

    expect(res.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('数字类型入参兼容：productId 为数字 1 和 3 时正确识别档位', async () => {
    const res1 = await fulfillPaidOrder({
      orderId: 'ORDER_NUMERIC_1',
      productId: 1,
      customerEmail: 'num1@example.com',
      currency: 'cny',
      rawAmount: 279
    })
    expect(res1.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '行动先锋版' } },
        '允许同步': { checkbox: false }
      }
    })

    mockUpdate.mockClear()
    const res3 = await fulfillPaidOrder({
      orderId: 'ORDER_NUMERIC_3',
      productId: 3,
      customerEmail: 'num3@example.com',
      currency: 'cny',
      rawAmount: 369
    })
    expect(res3.success).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true },
        '版本': { select: { name: '私享进化版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('降级防重发保证：当 markTokenWithTier 失败（返回 false）时，降级调用 markTokenAsUsed 确保已使用标记成功', async () => {
    // 模拟 Notion 表缺失“版本”字段或网络异常导致 markTokenWithTier 失败，但 markTokenAsUsed 降级成功
    mockUpdate.mockImplementation(({ properties }) => {
      if (properties && properties['版本']) {
        return Promise.reject(new Error('Property "版本" does not exist'))
      }
      return Promise.resolve({ id: 'token-page-001' })
    })

    const res = await fulfillPaidOrder({
      orderId: 'ORDER_FALLBACK_TEST',
      productId: 'starter-basic',
      customerEmail: 'fallback@example.com',
      currency: 'cny',
      rawAmount: 279
    })

    expect(res.success).toBe(true)
    // 验证最终降级调用了 markTokenAsUsed（只包含 '已使用' 属性）
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '已使用': { checkbox: true }
      }
    })
  })
})

describe('Token 详情查询与权限解锁测试 (lookupTokenDetails & unlockTokenSyncPermission)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_TOKEN_DATABASE_ID = 'test-db-id'
  })

  test('lookupTokenDetails 成功查询并返回 Token 详细属性', async () => {
    const mockQueryLocal = jest.fn().mockResolvedValue({
      results: [
        {
          id: 'page-tok-lookup',
          properties: {
            token: { rich_text: [{ plain_text: 'NXT-LOOKUP-123' }] },
            '已使用': { checkbox: true },
            '版本': { select: { name: '行动先锋版' } },
            '允许同步': { checkbox: false }
          }
        }
      ]
    })
    const client = { databases: { query: mockQueryLocal } }

    const res = await lookupTokenDetails('  NXT-LOOKUP-123  ', client)

    expect(res).toEqual({
      pageId: 'page-tok-lookup',
      token: 'NXT-LOOKUP-123',
      used: true,
      tier: '行动先锋版',
      syncEnabled: false
    })
    expect(mockQueryLocal).toHaveBeenCalledWith({
      database_id: 'test-db-id',
      filter: {
        property: 'token',
        rich_text: { equals: 'NXT-LOOKUP-123' }
      },
      page_size: 1
    })
  })

  test('lookupTokenDetails 未找到 Token 时返回 null', async () => {
    const mockQueryLocal = jest.fn().mockResolvedValue({ results: [] })
    const client = { databases: { query: mockQueryLocal } }

    const res = await lookupTokenDetails('NON_EXIST_TOKEN', client)
    expect(res).toBeNull()
  })

  test('unlockTokenSyncPermission 成功更新允许同步为 true、版本为超级个体版并记录升级订单号', async () => {
    const mockQueryLocal = jest.fn().mockResolvedValue({
      results: [
        {
          id: 'page-tok-unlock',
          properties: {
            '已使用': { checkbox: true }
          }
        }
      ]
    })
    const mockUpdateLocal = jest.fn().mockResolvedValue({ id: 'page-tok-unlock' })
    const client = {
      databases: { query: mockQueryLocal },
      pages: { update: mockUpdateLocal }
    }

    const res = await unlockTokenSyncPermission('NXT-UPGRADE-TOKEN', 'UPG20261015ABCD', client)

    expect(res).toBe(true)
    expect(mockUpdateLocal).toHaveBeenCalledWith({
      page_id: 'page-tok-unlock',
      properties: {
        '允许同步': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '升级订单号': { rich_text: [{ text: { content: 'UPG20261015ABCD' } }] }
      }
    })
  })

  test('unlockTokenSyncPermission 拦截已使用=false的闲置Token，拒绝开通同步', async () => {
    const mockQueryLocal = jest.fn().mockResolvedValue({
      results: [
        {
          id: 'page-tok-idle',
          properties: {
            '已使用': { checkbox: false }
          }
        }
      ]
    })
    const mockUpdateLocal = jest.fn()
    const client = {
      databases: { query: mockQueryLocal },
      pages: { update: mockUpdateLocal }
    }

    const res = await unlockTokenSyncPermission('NXT-IDLE-TOKEN', 'UPG20261015ABCD', client)

    expect(res).toBe(false)
    expect(mockUpdateLocal).not.toHaveBeenCalled()
  })

  test('unlockTokenSyncPermission 遇到异常时不抛错并返回 false', async () => {
    const mockQueryLocal = jest.fn().mockRejectedValue(new Error('Network error'))
    const client = { databases: { query: mockQueryLocal } }

    const res = await unlockTokenSyncPermission('NXT-UPGRADE-ERR', 'UPG-ERR', client)
    expect(res).toBe(false)
  })
})

describe('知行OS 补差价升级订单履约 (fulfillPaidOrder starter-upgrade-pro)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_TOKEN_DATABASE_ID = 'test-db-id'
    mockUpdate.mockResolvedValue({ id: 'token-page-001' })
    mockQuery.mockResolvedValue({
      results: [
        {
          id: 'token-page-001',
          properties: {
            token: { rich_text: [{ plain_text: 'NXT-PIONEER-UPGRADE' }] },
            '已使用': { checkbox: true }
          }
        }
      ]
    })
    findOrderByTradeNo.mockResolvedValue(null)
    createOrderPage.mockResolvedValue('order-upgrade-page-999')
  })

  test('收到 starter-upgrade-pro 订单时：原子解锁 Token 权限并写入 70 元差价订单主表', async () => {
    const res = await fulfillPaidOrder({
      orderId: 'UPG_ORD_001',
      tradeNo: 'wx_upg_gateway_001',
      productId: 'starter-upgrade-pro',
      currency: 'cny',
      rawAmount: 70,
      customerEmail: 'buyer_upgrade@example.com',
      customerName: '先锋版老用户',
      metadata: {
        token: 'NXT-PIONEER-UPGRADE'
      }
    })

    expect(res.success).toBe(true)
    expect(res.status).toBe('paid')
    expect(res.token).toBe('NXT-PIONEER-UPGRADE')

    // 验证原子解锁 Token
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'token-page-001',
      properties: {
        '允许同步': { checkbox: true },
        '版本': { select: { name: '超级个体版' } },
        '升级订单号': { rich_text: [{ text: { content: 'UPG_ORD_001' } }] }
      }
    })

    // 验证写入 70 元差价订单，且带备注与已发送状态
    expect(createOrderPage).toHaveBeenCalledWith(
      expect.objectContaining({
        productName: '知行OS·先锋版升级超级个体版差价',
        outTradeNo: 'UPG_ORD_001',
        tradeNo: 'wx_upg_gateway_001',
        amount: 70,
        status: '已发送',
        email: 'buyer_upgrade@example.com',
        notes: '原Token: NXT-PIONEER-UPGRADE · 站内自主补差价升级'
      })
    )
  })

  test('补差价升级订单幂等命中：已存在订单时直接放行，返回 already_fulfilled', async () => {
    findOrderByTradeNo.mockResolvedValueOnce({
      id: 'order-existing-page-888',
      productLink: ''
    })

    const res = await fulfillPaidOrder({
      orderId: 'UPG_ORD_IDEMPOTENT',
      productId: 'starter-upgrade-pro',
      customerEmail: 'buyer@example.com',
      metadata: { token: 'NXT-PIONEER-UPGRADE' }
    })

    expect(res.success).toBe(true)
    expect(res.status).toBe('already_fulfilled')
    expect(createOrderPage).not.toHaveBeenCalled()
  })

  test('补差价解锁失败时坚决 fail-closed：返回 success: false 供网关重试，严禁写入订单主表', async () => {
    // 模拟 Notion Token 查询为空（未找到该 Token），unlockTokenSyncPermission 返回 false
    mockQuery.mockResolvedValueOnce({ results: [] })

    const res = await fulfillPaidOrder({
      orderId: 'UPG_ORD_FAIL_CLOSED',
      productId: 'starter-upgrade-pro',
      customerEmail: 'buyer_fail@example.com',
      metadata: { token: 'NON_EXISTENT_TOKEN' }
    })

    expect(res.success).toBe(false)
    expect(res.status).toBe('failed')
    expect(res.error).toBe('Failed to unlock token sync permission in Notion')
    // 严禁记账发货
    expect(createOrderPage).not.toHaveBeenCalled()
  })
})



