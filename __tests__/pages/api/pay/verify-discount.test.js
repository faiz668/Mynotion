// __tests__/pages/api/pay/verify-discount.test.js
/**
 * @jest-environment node
 */

import handler from '@/pages/api/pay/verify-discount'

// Mock dependencies
jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn()
}))
jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    incr: jest.fn(),
    expire: jest.fn()
  },
  getCache: jest.fn(),
  setCache: jest.fn()
}))

const { lookupDiscountCode } = require('@/lib/notion-discount')
const { redisClient, getCache, setCache } = require('@/lib/cache/redis_cache')

const ALLOWED_ORIGIN = 'https://www.one2agi.com'
process.env.NEXT_PUBLIC_SITE_URL = ALLOWED_ORIGIN

function mkRes() {
  const json = jest.fn()
  const status = jest.fn(() => ({ json }))
  const result = { status, json }
  status.mockReturnThis()
  return result
}

const VALID_HEADERS = {
  origin: ALLOWED_ORIGIN,
  'x-forwarded-for': '1.2.3.4'
}

describe('POST /api/pay/verify-discount', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    redisClient.incr.mockResolvedValue(1)
    redisClient.expire.mockResolvedValue(1)
    getCache.mockResolvedValue(null)
    setCache.mockResolvedValue()
  })

  test('非 POST 请求返回 405 Method Not Allowed', async () => {
    const req = { method: 'GET' }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Method not allowed' })
    )
  })

  test('CSRF 拦截：Origin 不匹配返回 403 Forbidden', async () => {
    const req = {
      method: 'POST',
      headers: { origin: 'https://evil-site.com' },
      body: { code: 'SLD6OR' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, code: 'CSRF_FORBIDDEN' })
    )
  })

  test('空优惠码返回 400 EMPTY_CODE', async () => {
    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: '' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, valid: false, code: 'EMPTY_CODE' })
    )
  })

  test('非法格式（超长或含非法字符）返回 200 INVALID_FORMAT', async () => {
    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'THIS_CODE_IS_WAY_TOO_LONG_AND_EXCEEDS_THIRTY_CHARACTERS' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, valid: false, code: 'INVALID_FORMAT' })
    )
  })

  test('有效永久码：从 Notion 查询成功，返回金额并写入 Redis 缓存 60s', async () => {
    lookupDiscountCode.mockResolvedValue({
      amount: 30,
      name: 'SLD6OR',
      code: 'SLD6OR',
      isOneTime: false,
      used: false
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'sld6or' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(lookupDiscountCode).toHaveBeenCalledWith('SLD6OR')
    expect(setCache).toHaveBeenCalledWith(
      'notionnext:discount:verify:SLD6OR',
      expect.objectContaining({ valid: true, amount: 30, code: 'SLD6OR' }),
      60
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        valid: true,
        amount: 30,
        code: 'SLD6OR',
        isOneTime: false
      })
    )
  })

  test('有效一次性码（未使用）：返回金额且不写入 Redis 缓存', async () => {
    lookupDiscountCode.mockResolvedValue({
      amount: 80,
      name: 'STU_CODE_1',
      code: 'STU123',
      isOneTime: true,
      used: false
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'STU123' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(setCache).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        valid: true,
        amount: 80,
        code: 'STU123',
        isOneTime: true
      })
    )
  })

  test('已使用的一次性码：返回 valid: false 与 ALREADY_USED 提示', async () => {
    lookupDiscountCode.mockResolvedValue({
      amount: 80,
      name: 'STU_CODE_1',
      code: 'STU123',
      isOneTime: true,
      used: true
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'STU123' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        valid: false,
        code: 'ALREADY_USED',
        error: '该一次性优惠码已被使用'
      })
    )
  })

  test('不存在的券码：返回 NOT_FOUND 并在 Redis 缓存 10s', async () => {
    lookupDiscountCode.mockResolvedValue(null)

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'FAKE_CODE' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(setCache).toHaveBeenCalledWith(
      'notionnext:discount:verify:FAKE_CODE',
      expect.objectContaining({ valid: false, code: 'NOT_FOUND' }),
      10
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        valid: false,
        code: 'NOT_FOUND'
      })
    )
  })

  test('命中 Redis 缓存时直接秒级返回，不请求 Notion API', async () => {
    getCache.mockResolvedValue({
      valid: true,
      amount: 30,
      code: 'SLD6OR',
      name: 'SLD6OR',
      isOneTime: false
    })

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'SLD6OR' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(lookupDiscountCode).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        valid: true,
        amount: 30
      })
    )
  })

  test('频控拦截：单 IP 请求超限返回 429 RATE_LIMITED', async () => {
    redisClient.incr.mockResolvedValue(16) // 超出 15 次

    const req = {
      method: 'POST',
      headers: VALID_HEADERS,
      body: { code: 'SLD6OR' }
    }
    const res = mkRes()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(429)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        valid: false,
        code: 'RATE_LIMITED'
      })
    )
  })
})
