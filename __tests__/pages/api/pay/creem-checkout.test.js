import handler from '@/pages/api/pay/creem-checkout'
import { lookupUserByCodeInNotion } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  deriveUserCode: jest.fn((uid) => {
    if (!uid) return 'ONE-GUEST0'
    const cleanId = uid.replace(/-/g, '').toLowerCase().trim()
    if (cleanId.length < 16) return 'ONE-GUEST0'
    if (uid === '27dd872b-594c-81c3-af22-000219f4599f') return 'ONE-2BB66A74'
    return `ONE-${cleanId.slice(0, 8).toUpperCase()}`
  }),
  isValidUserCode: jest.fn((code) => {
    if (!code || typeof code !== 'string') return false
    return /^ONE-[A-Z0-9]{8}$/.test(code.trim().toUpperCase()) && code.trim().toUpperCase() !== 'ONE-GUEST0'
  }),
  lookupUserByCodeInNotion: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn()
  }
}))

const ALLOWED_ORIGIN = 'https://www.one2agi.com'
const VALID_HEADERS = { origin: ALLOWED_ORIGIN }

describe('POST /api/pay/creem-checkout', () => {
  const originalEnv = process.env
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_SITE_URL: ALLOWED_ORIGIN,
      CREEM_API_KEY: 'creem_test_api_key_123',
      CREEM_REFERRAL_DISCOUNT_CODE: 'REFERRAL10',
      CLIPPER_REFERRAL_DISCOUNT_PERCENT: '10',
      CREEM_LIFETIME_PRODUCT_ID: 'prod_57pELCpWUc9alqLRpV94a1',
      CREEM_MONTHLY_PRODUCT_ID: 'prod_71HIuXXNK89gxEb0EFx8oq'
    }
    delete process.env.CREEM_TEST_MODE
    delete process.env.CREEM_TEST_API_KEY
    delete process.env.CREEM_TEST_LIFETIME_PRODUCT_ID
    delete process.env.CREEM_TEST_MONTHLY_PRODUCT_ID
    global.fetch = jest.fn()
  })

  afterAll(() => {
    process.env = originalEnv
    global.fetch = originalFetch
  })

  it('should reject non-POST requests with 405 Method Not Allowed', async () => {
    const req = { method: 'GET', headers: VALID_HEADERS }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Method Not Allowed' })
    )
  })

  it('should reject requests with invalid CSRF origin', async () => {
    const req = {
      method: 'POST',
      headers: { origin: 'https://evil-phishing.com' },
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Forbidden', code: 'CSRF_FORBIDDEN' })
    )
  })

  it('should create Creem checkout session without discount when no ref provided', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_123456',
        checkout_url: 'https://checkout.creem.io/ch_123456'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        email: 'test@example.com',
        buyerUid: 'user-uuid-123'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(global.fetch).toHaveBeenCalledTimes(1)
    const [fetchUrl, fetchOptions] = global.fetch.mock.calls[0]
    expect(fetchUrl).toContain('/v1/checkouts')
    expect(fetchOptions.headers['x-api-key']).toBe('creem_test_api_key_123')

    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.product_id).toBe('prod_57pELCpWUc9alqLRpV94a1')
    expect(sentPayload.discount_code).toBeUndefined()
    expect(sentPayload.customer).toEqual({ email: 'test@example.com' })
    expect(sentPayload.metadata.uid).toBe('user-uuid-123')
    expect(sentPayload.metadata.product_id).toBe('clipper-pro')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/ch_123456',
      hasDiscount: false,
      discountPercent: 0,
      isSelfReferral: false
    })
  })

  it('should create monthly checkout session with monthly product_id', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_month_999',
        checkout_url: 'https://checkout.creem.io/ch_month_999'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'month',
        email: 'monthly@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.product_id).toBe('prod_71HIuXXNK89gxEb0EFx8oq')
    expect(sentPayload.metadata.product_id).toBe('clipper-month')
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        checkoutUrl: 'https://checkout.creem.io/ch_month_999'
      })
    )
  })

  it('should apply discount_code when valid third-party referralCode is provided', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce({
      userCode: 'ONE-AFF88888',
      notionUserId: 'inviter-uuid-888'
    })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_disc_777',
        checkout_url: 'https://checkout.creem.io/ch_disc_777'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-AFF88888',
        buyerCode: 'ONE-BUYER01',
        email: 'buyer@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(lookupUserByCodeInNotion).toHaveBeenCalledWith('ONE-AFF88888')
    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.discount_code).toBe('REFERRAL10')
    expect(sentPayload.metadata.ref).toBe('ONE-AFF88888')
    expect(sentPayload.metadata.userCode).toBe('ONE-BUYER01')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/ch_disc_777',
      hasDiscount: true,
      discountPercent: 10,
      isSelfReferral: false
    })
  })

  it('should forbid discount when self-referral matches buyerCode', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_self_001',
        checkout_url: 'https://checkout.creem.io/ch_self_001'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-AAAAAA11',
        buyerCode: 'ONE-AAAAAA11',
        email: 'myself@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(lookupUserByCodeInNotion).not.toHaveBeenCalled()
    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.discount_code).toBeUndefined()
    expect(sentPayload.metadata.ref).toBe('')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/ch_self_001',
      hasDiscount: false,
      discountPercent: 0,
      isSelfReferral: true
    })
  })

  it('should forbid discount when self-referral matches derived user code from buyerUid', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_self_002',
        checkout_url: 'https://checkout.creem.io/ch_self_002'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-2BB66A74',
        buyerUid: '27dd872b-594c-81c3-af22-000219f4599f',
        email: 'uidowner@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(lookupUserByCodeInNotion).not.toHaveBeenCalled()
    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.discount_code).toBeUndefined()
    expect(sentPayload.metadata.ref).toBe('')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/ch_self_002',
      hasDiscount: false,
      discountPercent: 0,
      isSelfReferral: true
    })
  })

  it('should ignore discount when referral code does not exist in ledger', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce(null)

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_no_such_ref',
        checkout_url: 'https://checkout.creem.io/ch_no_such_ref'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-UNKNOWN9',
        buyerCode: 'ONE-BUYER99'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.discount_code).toBeUndefined()
    expect(sentPayload.metadata.ref).toBe('')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      checkoutUrl: 'https://checkout.creem.io/ch_no_such_ref',
      hasDiscount: false,
      discountPercent: 0,
      isSelfReferral: false
    })
  })

  it('should return 500 if CREEM_API_KEY is not configured', async () => {
    delete process.env.CREEM_API_KEY

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Creem API configuration missing' })
    )
  })

  it('should return 502 if upstream Creem API returns an error', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: 'Product not found' })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(502)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Failed to create Creem checkout session' })
    )
  })

  it('should return 502 if network fetch throws', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Network timeout'))

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(502)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Upstream Creem service unavailable' })
    )
  })

  it('should handle non-string body parameters safely without throwing TypeError', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_num_params',
        checkout_url: 'https://checkout.creem.io/ch_num_params'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 12345678,
        buyerCode: 87654321,
        buyerUid: 99999
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    const [, fetchOptions] = global.fetch.mock.calls[0]
    const sentPayload = JSON.parse(fetchOptions.body)
    expect(sentPayload.metadata.userCode).toBe('87654321')
    expect(sentPayload.metadata.user_code).toBe('87654321')
    expect(sentPayload.metadata.uid).toBe('99999')
    expect(sentPayload.metadata.notion_user_id).toBe('99999')
  })

  it('should allow localhost and 127.0.0.1 CSRF origin in non-production environment', async () => {
    process.env.NODE_ENV = 'development'

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_dev_local',
        checkout_url: 'https://checkout.creem.io/ch_dev_local'
      })
    })

    const req = {
      method: 'POST',
      headers: { origin: 'http://localhost:3000' },
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, checkoutUrl: 'https://checkout.creem.io/ch_dev_local' })
    )
  })

  it('should automatically create discount in Creem and retry checkout when discount is not found', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce({
      userCode: 'ONE-AFF88888',
      notionUserId: 'inviter-uuid-888'
    })

    // 1. 首次结账失败：Creem 提示 Discount not found
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      text: async () => JSON.stringify({ message: ['Discount not found'] })
    })

    // 2. 自愈补建折扣券成功
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'dis_auto_999',
        code: 'REFERRAL10',
        percentage: 10
      })
    })

    // 3. 重试结账成功
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_retry_ok',
        checkout_url: 'https://checkout.creem.io/ch_retry_ok'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-AFF88888',
        buyerCode: 'ONE-BUYER01',
        email: 'buyer@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    // 应调用 3 次 fetch: checkout -> create discount -> checkout retry
    expect(global.fetch).toHaveBeenCalledTimes(3)
    const [call1Url, call1Options] = global.fetch.mock.calls[0]
    const [call2Url, call2Options] = global.fetch.mock.calls[1]
    const [call3Url, call3Options] = global.fetch.mock.calls[2]

    expect(call1Url).toContain('/v1/checkouts')
    expect(call2Url).toContain('/v1/discounts')
    const discountBody = JSON.parse(call2Options.body)
    expect(discountBody.code).toBe('REFERRAL10')
    expect(discountBody.type).toBe('percentage')
    expect(discountBody.percentage).toBe(10)
    expect(discountBody.applies_to_products).toEqual(['prod_57pELCpWUc9alqLRpV94a1'])

    expect(call3Url).toContain('/v1/checkouts')
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        checkoutUrl: 'https://checkout.creem.io/ch_retry_ok',
        hasDiscount: true,
        discountPercent: 10,
        isSelfReferral: false
      })
    )
  })

  it('should fallback to dynamic checkout without discount but preserve metadata when discount creation fails', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce({
      userCode: 'ONE-AFF88888',
      notionUserId: 'inviter-uuid-888'
    })

    // 1. 首次结账失败：Creem 提示 Discount not found
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      text: async () => JSON.stringify({ message: ['Discount not found'] })
    })

    // 2. 自愈补建折扣券也失败（例如权限不足 403）
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ error: 'Permission denied' })
    })

    // 3. 降级为不传 discount_code，但必须保留 metadata 与推荐人归因
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'ch_fallback_ok',
        checkout_url: 'https://checkout.creem.io/ch_fallback_ok'
      })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: {
        plan: 'pro',
        referralCode: 'ONE-AFF88888',
        buyerCode: 'ONE-BUYER01',
        email: 'buyer@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(global.fetch).toHaveBeenCalledTimes(3)
    const [, call3Options] = global.fetch.mock.calls[2]
    const retryPayload = JSON.parse(call3Options.body)
    expect(retryPayload.discount_code).toBeUndefined()
    expect(retryPayload.metadata.ref).toBe('ONE-AFF88888')
    expect(retryPayload.metadata.userCode).toBe('ONE-BUYER01')

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        checkoutUrl: 'https://checkout.creem.io/ch_fallback_ok',
        hasDiscount: false,
        discountDegraded: true,
        discountPercent: 0,
        isSelfReferral: false
      })
    )
  })

  it('should automatically switch to test endpoint, test key, and test product IDs when CREEM_TEST_MODE is true', async () => {
    process.env.CREEM_TEST_MODE = 'true'
    process.env.CREEM_TEST_API_KEY = 'creem_test_custom_key'
    process.env.CREEM_TEST_LIFETIME_PRODUCT_ID = 'prod_test_life_custom'
    process.env.CREEM_TEST_MONTHLY_PRODUCT_ID = 'prod_test_month_custom'

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ checkout_url: 'https://creem.io/test/checkout/ok' })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { plan: 'month' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(global.fetch).toHaveBeenCalledTimes(1)
    const [callUrl, callOptions] = global.fetch.mock.calls[0]
    expect(callUrl).toContain('https://test-api.creem.io')
    expect(callOptions.headers['x-api-key']).toBe('creem_test_custom_key')
    const payload = JSON.parse(callOptions.body)
    expect(payload.product_id).toBe('prod_test_month_custom')
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('should use default sandbox product IDs when CREEM_TEST_MODE is true and test product IDs are not set in env', async () => {
    process.env.CREEM_TEST_MODE = 'true'
    // Do not set CREEM_TEST_LIFETIME_PRODUCT_ID or CREEM_TEST_MONTHLY_PRODUCT_ID
    // Even if CREEM_LIFETIME_PRODUCT_ID is set in env
    process.env.CREEM_LIFETIME_PRODUCT_ID = 'prod_57pELCpWUc9alqLRpV94a1'

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ checkout_url: 'https://creem.io/test/checkout/ok' })
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { plan: 'pro' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(global.fetch).toHaveBeenCalledTimes(1)
    const [callUrl, callOptions] = global.fetch.mock.calls[0]
    expect(callUrl).toContain('https://test-api.creem.io')
    const payload = JSON.parse(callOptions.body)
    expect(payload.product_id).toBe('prod_2zwzMvYsh82qFJaBjwJokb')
    expect(payload.product_id).not.toBe('prod_57pELCpWUc9alqLRpV94a1')
    expect(res.status).toHaveBeenCalledWith(200)
  })
})
