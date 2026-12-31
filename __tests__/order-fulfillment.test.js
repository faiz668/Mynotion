/**
 * @jest-environment node
 */

jest.mock('@/lib/notion-order', () => ({
  createOrderPage: jest.fn(),
  findOrderByTradeNo: jest.fn(),
  incrementRetryCount: jest.fn(),
  getNotionClient: jest.fn()
}))

jest.mock('@/lib/notion-token', () => ({
  lookupUnusedToken: jest.fn(),
  markTokenAsUsed: jest.fn()
}))

jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn(),
  markDiscountCodeUsed: jest.fn()
}))

jest.mock('@/lib/notion-clipper-ledger', () => ({
  fulfillClipperOrder: jest.fn()
}))

jest.mock('@/lib/exchange-rate', () => ({
  fetchCachedExchangeRates: jest.fn()
}))

jest.mock('@/lib/dead-letter', () => ({
  notifyDeadLetter: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1)
  }
}))

const { createOrderPage, findOrderByTradeNo, incrementRetryCount, getNotionClient } = require('@/lib/notion-order')
const { lookupUnusedToken, markTokenAsUsed } = require('@/lib/notion-token')
const { lookupDiscountCode, markDiscountCodeUsed } = require('@/lib/notion-discount')
const { fulfillClipperOrder } = require('@/lib/notion-clipper-ledger')
const { fetchCachedExchangeRates } = require('@/lib/exchange-rate')
const { notifyDeadLetter } = require('@/lib/dead-letter')
const { redisClient } = require('@/lib/cache/redis_cache')

// Target deep module under test
const { fulfillPaidOrder } = require('@/lib/order-fulfillment')

describe('Order Fulfillment Deep Module (lib/order-fulfillment.js)', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = {
      ...originalEnv,
      STARTER_DELIVERY_LINK_BASE: 'https://notion.so/zhixing?token='
    }
    redisClient.set.mockResolvedValue('OK')
    redisClient.get.mockResolvedValue(null)
    redisClient.del.mockResolvedValue(1)
    findOrderByTradeNo.mockResolvedValue(null)
    fetchCachedExchangeRates.mockResolvedValue({ USD_CNY: 7.25 })
  })

  afterAll(() => {
    process.env = originalEnv
  })

  test('1. Starter 知行OS 美金订单成功履约：加锁、两级幂等未命中、原子分配Token、汇率对账、写入Notion、核销Token与存入Redis', async () => {
    lookupUnusedToken.mockResolvedValueOnce({
      token: 'tok_abc123',
      pageId: 'page_token_001'
    })
    createOrderPage.mockResolvedValueOnce('page_order_999')
    markTokenAsUsed.mockResolvedValueOnce()

    const orderCtx = {
      orderId: 'ord_usd_test_001',
      tradeNo: 'tran_gateway_001',
      currency: 'usd',
      rawAmount: 129.0,
      customerEmail: 'alice@example.com',
      customerName: 'Alice',
      productId: 'starter-premium',
      productName: '知行OS 私享进化版 ($129 USD)',
      discountCode: 'DISC_10',
      paymentChannel: 'creem',
      metadata: { ref: 'partner_01' }
    }

    const result = await fulfillPaidOrder(orderCtx)

    // 1. 验证获取分布式互斥锁
    expect(redisClient.set).toHaveBeenCalledWith(
      'lock:order:fulfillment:ord_usd_test_001',
      '1',
      'EX',
      30,
      'NX'
    )

    // 2. 验证取出未使用 Token
    expect(lookupUnusedToken).toHaveBeenCalledTimes(1)

    // 3. 验证调用汇率换算与 Notion 订单写入（$129 * 7.25 = 935 元）
    expect(createOrderPage).toHaveBeenCalledWith(
      expect.objectContaining({
        productName: expect.stringContaining('知行OS 私享进化版'),
        outTradeNo: 'ord_usd_test_001',
        tradeNo: 'tran_gateway_001',
        email: 'alice@example.com',
        name: 'Alice',
        amount: 935,
        status: '待发送',
        productLink: 'https://notion.so/zhixing?token=tok_abc123'
      })
    )

    // 4. 验证标记 Token 为已使用
    expect(markTokenAsUsed).toHaveBeenCalledWith('page_token_001')

    // 5. 验证存入 Redis 30天幂等缓存
    expect(redisClient.set).toHaveBeenCalledWith(
      'order:fulfilled:ord_usd_test_001',
      expect.stringContaining('page_order_999'),
      'EX',
      86400 * 30
    )

    // 6. 验证释放锁
    expect(redisClient.del).toHaveBeenCalledWith('lock:order:fulfillment:ord_usd_test_001')

    // 7. 验证返回结果
    expect(result).toEqual({
      success: true,
      orderId: 'ord_usd_test_001',
      status: 'paid',
      productName: expect.stringContaining('知行OS 私享进化版'),
      productLink: 'https://notion.so/zhixing?token=tok_abc123'
    })
  })

  test('2. Starter 知行OS 人民币订单成功履约：直接使用人民币金额无须汇率换算', async () => {
    lookupUnusedToken.mockResolvedValueOnce({
      token: 'tok_cny_456',
      pageId: 'page_token_002'
    })
    createOrderPage.mockResolvedValueOnce('page_order_cny_1')
    markTokenAsUsed.mockResolvedValueOnce()

    const orderCtx = {
      orderId: 'NN20261005CNY',
      tradeNo: 'wx_cny_001',
      currency: 'cny',
      rawAmount: 399,
      customerEmail: 'bob@example.com',
      customerName: 'Bob',
      productId: 'starter-pro',
      paymentChannel: 'wechat'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(createOrderPage).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'NN20261005CNY',
        amount: 399,
        productLink: 'https://notion.so/zhixing?token=tok_cny_456'
      })
    )
    expect(result.success).toBe(true)
    expect(result.status).toBe('paid')
  })

  test('3. 并发拦截：同一 orderId 并发重复进入时返回 status: processing，杜绝重复发货与抢 Token', async () => {
    // 模拟 Redis NX 锁获取失败（已有其他请求正在持有锁处理）
    redisClient.set.mockResolvedValueOnce(null)

    const orderCtx = {
      orderId: 'ord_concurrent_01',
      currency: 'usd',
      rawAmount: 89.0,
      customerEmail: 'charlie@example.com',
      productId: 'starter-basic',
      paymentChannel: 'creem'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(lookupUnusedToken).not.toHaveBeenCalled()
    expect(createOrderPage).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: true,
      orderId: 'ord_concurrent_01',
      status: 'processing'
    })
  })

  test('4. 第一级幂等（Redis）：命中已发货缓存直接放行，返回 already_fulfilled 且不消耗 Token', async () => {
    redisClient.get.mockResolvedValueOnce(JSON.stringify({ pageId: 'page_cached_1', fulfilled: true }))

    const orderCtx = {
      orderId: 'ord_idempotent_redis',
      currency: 'usd',
      rawAmount: 89.0,
      customerEmail: 'dave@example.com',
      productId: 'starter-basic',
      paymentChannel: 'creem'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(lookupUnusedToken).not.toHaveBeenCalled()
    expect(createOrderPage).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: true,
      orderId: 'ord_idempotent_redis',
      status: 'already_fulfilled',
      productName: '知行OS 行动先锋版',
      productLink: 'already_fulfilled'
    })
  })

  test('5. 第二级幂等（Notion 订单库查重）：Notion 中已存在带 productLink 的订单时回填 Redis 并放行', async () => {
    findOrderByTradeNo.mockResolvedValueOnce({
      id: 'page_notion_order_existing',
      productLink: 'https://notion.so/zhixing?token=already_given'
    })

    const orderCtx = {
      orderId: 'ord_idempotent_notion',
      currency: 'usd',
      rawAmount: 89.0,
      customerEmail: 'eric@example.com',
      productId: 'starter-basic',
      paymentChannel: 'creem'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(lookupUnusedToken).not.toHaveBeenCalled()
    expect(createOrderPage).not.toHaveBeenCalled()
    // 应当回填 Redis 幂等缓存
    expect(redisClient.set).toHaveBeenCalledWith(
      'order:fulfilled:ord_idempotent_notion',
      expect.stringContaining('page_notion_order_existing'),
      'EX',
      86400 * 30
    )
    expect(result).toEqual({
      success: true,
      orderId: 'ord_idempotent_notion',
      status: 'already_fulfilled',
      productName: '知行OS 行动先锋版',
      productLink: 'already_fulfilled'
    })
  })

  test('6. Token 池耗尽防御：推送死信队列告警并返回 status: failed，供上层 HTTP 触发网关重试', async () => {
    lookupUnusedToken.mockResolvedValueOnce(null) // Token 库耗尽

    const orderCtx = {
      orderId: 'ord_exhausted_001',
      currency: 'usd',
      rawAmount: 129.0,
      customerEmail: 'frank@example.com',
      customerName: 'Frank',
      productId: 'starter-premium',
      paymentChannel: 'creem'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(notifyDeadLetter).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'ord_exhausted_001',
        error: expect.stringContaining('Token 资源池已耗尽')
      })
    )
    expect(createOrderPage).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: false,
      orderId: 'ord_exhausted_001',
      status: 'failed',
      error: 'Token pool exhausted'
    })
  })

  test('7. 一次性优惠码：核销标记正常触发', async () => {
    lookupUnusedToken.mockResolvedValueOnce({ token: 'tok_disc_1', pageId: 'page_token_disc' })
    createOrderPage.mockResolvedValueOnce('page_order_disc')
    lookupDiscountCode.mockResolvedValueOnce({ isOneTime: true, used: false, pageId: 'disc_page_001' })
    markDiscountCodeUsed.mockResolvedValueOnce()

    const orderCtx = {
      orderId: 'ord_disc_one_time',
      currency: 'cny',
      rawAmount: 250,
      customerEmail: 'grace@example.com',
      productId: 'starter-basic',
      discountCode: 'ONETIME2026',
      paymentChannel: 'wechat'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(result.success).toBe(true)
    expect(lookupDiscountCode).toHaveBeenCalledWith('ONETIME2026')
    expect(markDiscountCodeUsed).toHaveBeenCalledWith('disc_page_001')
  })

  test('8. Clipper 剪藏订单：调用 fulfillClipperOrder 记账，严格禁止写入知行OS订单主表 (createOrderPage)', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-CLIPPER99',
      status: 'permanent_pro'
    })

    const orderCtx = {
      orderId: 'ord_clipper_001',
      currency: 'cny',
      rawAmount: 139,
      customerEmail: 'helen@example.com',
      customerName: 'Helen',
      productId: 'clipper-pro',
      paymentChannel: 'wechat',
      metadata: { uid: 'user_helen_1', buyer_code: 'ONE-BUYER1', ref: 'ONE-INVITE1' }
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(fulfillClipperOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'ord_clipper_001',
        email: 'helen@example.com',
        userCode: 'ONE-BUYER1',
        uid: 'user_helen_1'
      })
    )
    expect(createOrderPage).not.toHaveBeenCalled()
    expect(redisClient.set).toHaveBeenCalledWith(
      'order:fulfilled:ord_clipper_001',
      JSON.stringify({ userCode: 'ONE-CLIPPER99', fulfilled: true }),
      'EX',
      2592000
    )
    expect(result).toEqual({
      success: true,
      orderId: 'ord_clipper_001',
      status: 'paid',
      userCode: 'ONE-CLIPPER99'
    })
  })

  test('9. Starter 知行OS 带通用 uid/userCode metadata 时绝不被 Clipper 劫持，正确走 Starter 履约', async () => {
    lookupUnusedToken.mockResolvedValueOnce({
      token: 'tok_safe_starter_99',
      pageId: 'page_token_starter_99'
    })
    createOrderPage.mockResolvedValueOnce('page_starter_safe_1')
    markTokenAsUsed.mockResolvedValueOnce()

    const orderCtx = {
      orderId: 'NN_STARTER_WITH_METADATA',
      currency: 'cny',
      rawAmount: 279,
      customerEmail: 'alice_starter@example.com',
      productId: 'starter-basic',
      paymentChannel: 'wechat',
      metadata: {
        uid: 'user_affiliate_123',
        userCode: 'ONE-PROMO88',
        buyer_code: 'ONE-BUYER99'
      }
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(fulfillClipperOrder).not.toHaveBeenCalled()
    expect(lookupUnusedToken).toHaveBeenCalled()
    expect(createOrderPage).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'NN_STARTER_WITH_METADATA',
        productLink: 'https://notion.so/zhixing?token=tok_safe_starter_99'
      })
    )
    expect(result.success).toBe(true)
    expect(result.status).toBe('paid')
  })

  test('10. WeChat 微信支付 Token 耗尽重试追踪 (< 5 次)：写入无链接订单、累加次数、不推死信、返回 status: failed / giveUp: false', async () => {
    lookupUnusedToken.mockResolvedValueOnce(null) // 资源池耗尽
    createOrderPage.mockResolvedValueOnce('page_order_pending_retry_1')
    incrementRetryCount.mockResolvedValueOnce({ newCount: 3, webhookPushed: false })

    const orderCtx = {
      orderId: 'NN_WECHAT_RETRY_2',
      currency: 'cny',
      rawAmount: 399,
      customerEmail: 'retry_user@example.com',
      productId: 'starter-pro',
      paymentChannel: 'wechat'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(createOrderPage).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'NN_WECHAT_RETRY_2',
        productLink: ''
      })
    )
    expect(incrementRetryCount).toHaveBeenCalledWith('page_order_pending_retry_1', 'NN_WECHAT_RETRY_2')
    expect(notifyDeadLetter).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: false,
      giveUp: false,
      orderId: 'NN_WECHAT_RETRY_2',
      status: 'failed',
      error: 'Token pool exhausted'
    })
  })

  test('11. WeChat 微信支付 Token 耗尽达到 5 次阈值（放弃治疗模式）：推死信告警、标 webhook_pushed、返回 status: gave_up / giveUp: true', async () => {
    lookupUnusedToken.mockResolvedValueOnce(null)
    createOrderPage.mockResolvedValueOnce('page_order_pending_gave_up')
    incrementRetryCount.mockResolvedValueOnce({ newCount: 5, webhookPushed: false })
    const mockUpdate = jest.fn().mockResolvedValue({})
    getNotionClient.mockReturnValue({ pages: { update: mockUpdate } })

    const orderCtx = {
      orderId: 'NN_WECHAT_GAVE_UP_5',
      currency: 'cny',
      rawAmount: 599,
      customerEmail: 'gave_up@example.com',
      productId: 'starter-premium',
      paymentChannel: 'wechat'
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(notifyDeadLetter).toHaveBeenCalledWith(
      expect.objectContaining({
        outTradeNo: 'NN_WECHAT_GAVE_UP_5',
        error: expect.stringContaining('Token 查询失败 5 次')
      })
    )
    expect(mockUpdate).toHaveBeenCalledWith({
      page_id: 'page_order_pending_gave_up',
      properties: { webhook_pushed: { checkbox: true } }
    })
    expect(result).toEqual({
      success: true,
      giveUp: true,
      orderId: 'NN_WECHAT_GAVE_UP_5',
      status: 'gave_up',
      error: 'Token pool exhausted'
    })
  })

  test('12. Clipper 剪藏订单使用一次性优惠码时正常核销 markDiscountCodeUsed，且绝不写入知行OS订单主表', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: true,
      userCode: 'ONE-DISC-PRO'
    })
    lookupDiscountCode.mockResolvedValueOnce({ isOneTime: true, used: false, pageId: 'page_clipper_coupon_1' })
    markDiscountCodeUsed.mockResolvedValueOnce()

    const orderCtx = {
      orderId: 'ord_clipper_disc_001',
      currency: 'usd',
      rawAmount: 19.9,
      customerEmail: 'clipper_disc@example.com',
      productId: 'clipper-pro',
      discountCode: 'CLIPPER_DISC_50',
      paymentChannel: 'creem',
      metadata: { uid: 'u_123' }
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(result.success).toBe(true)
    expect(createOrderPage).not.toHaveBeenCalled()
    expect(lookupDiscountCode).toHaveBeenCalledWith('CLIPPER_DISC_50')
    expect(markDiscountCodeUsed).toHaveBeenCalledWith('page_clipper_coupon_1')
  })

  test('13. Clipper 剪藏履约失败时快速失败，禁止写入 Redis 幂等缓存与核销优惠券，支持 Webhook 重试', async () => {
    fulfillClipperOrder.mockResolvedValueOnce({
      success: false,
      error: 'Notion API network timeout'
    })
    lookupDiscountCode.mockResolvedValueOnce({ isOneTime: true, used: false, pageId: 'page_clipper_coupon_fail' })

    const orderCtx = {
      orderId: 'ord_clipper_fail_001',
      currency: 'cny',
      rawAmount: 139,
      customerEmail: 'fail_user@example.com',
      productId: 'clipper-pro',
      discountCode: 'DISCOUNT_RETRY',
      metadata: { uid: 'u_fail' }
    }

    const result = await fulfillPaidOrder(orderCtx)

    expect(result).toEqual({
      success: false,
      orderId: 'ord_clipper_fail_001',
      status: 'failed',
      error: 'Notion API network timeout'
    })
    expect(createOrderPage).not.toHaveBeenCalled()
    // 严格禁止写入 Redis 幂等缓存（防止假幂等阻断重试）
    expect(redisClient.set).not.toHaveBeenCalledWith(
      'order:fulfilled:ord_clipper_fail_001',
      expect.anything(),
      expect.anything(),
      expect.anything()
    )
    // 严格禁止核销优惠券
    expect(markDiscountCodeUsed).not.toHaveBeenCalled()
  })
})

