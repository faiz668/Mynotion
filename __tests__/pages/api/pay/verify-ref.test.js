import handler from '@/pages/api/pay/verify-ref'
import { lookupUserByCodeInNotion } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  deriveUserCode: jest.fn((uid) => {
    if (!uid) return 'ONE-GUEST0'
    const cleanId = uid.replace(/-/g, '').toLowerCase().trim()
    if (cleanId.length < 16) return 'ONE-GUEST0'
    // deterministic mock matching known tests
    if (uid === '27dd872b-594c-81c3-af22-000219f4599f') return 'ONE-2BB66A74'
    return `ONE-${cleanId.slice(0, 8).toUpperCase()}`
  }),
  isValidUserCode: jest.fn((code) => {
    if (!code || typeof code !== 'string') return false
    return /^ONE-[A-Z0-9]{8}$/.test(code.trim().toUpperCase()) && code.trim().toUpperCase() !== 'ONE-GUEST0'
  }),
  lookupUserByCodeInNotion: jest.fn(),
  getLedgerConfig: jest.fn(() => ({ priceCny: 139.0 }))
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn()
  }
}))

describe('POST /api/pay/verify-ref', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = { ...originalEnv }
    process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT = '10'
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('should reject non-POST request with 405 Method Not Allowed', async () => {
    const req = { method: 'GET' }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ valid: false, error: 'Method Not Allowed' })
    )
  })

  it('should reject missing referralCode with 400', async () => {
    const req = {
      method: 'POST',
      body: { buyerCode: 'ONE-BUYER01' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ valid: false, error: '缺少邀请码参数' })
    )
  })

  it('should reject invalid referralCode format with 400', async () => {
    const req = {
      method: 'POST',
      body: { referralCode: 'INVALID-CODE', buyerCode: 'ONE-BUYER01' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ valid: false, error: '邀请码格式不正确' })
    )
  })

  it('should reject self-referral matching buyerCode with 400', async () => {
    const req = {
      method: 'POST',
      body: {
        referralCode: 'ONE-AAAAAA11',
        buyerCode: 'ONE-AAAAAA11'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ valid: false, error: '无法使用自己的专属码（不享优惠）' })
    )
  })

  it('should reject self-referral matching derived buyerUid with 400', async () => {
    const req = {
      method: 'POST',
      body: {
        referralCode: 'ONE-2BB66A74',
        buyerUid: '27dd872b-594c-81c3-af22-000219f4599f'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ valid: false, error: '无法使用自己的专属码（不享优惠）' })
    )
  })

  it('should return valid=false when code does not exist in Redis or DB', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce(null)

    const req = {
      method: 'POST',
      body: { referralCode: 'ONE-NOTFOUND', buyerCode: 'ONE-BUYER001' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({ valid: false, error: '邀请码不存在，无优惠' })
    expect(lookupUserByCodeInNotion).toHaveBeenCalledWith('ONE-NOTFOUND')
  })

  it('should return valid=true with discount when code exists in Notion DB and cache in Redis', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce({
      id: 'inviter-page-id',
      userCode: 'ONE-VALID001'
    })

    const req = {
      method: 'POST',
      body: { referralCode: 'ONE-VALID001', buyerCode: 'ONE-BUYER001' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      valid: true,
      discountPercent: 10,
      originalPrice: 139,
      discountPrice: 125.10
    })
    expect(redisClient.set).toHaveBeenCalledWith(
      'clipper:code:ONE-VALID001',
      JSON.stringify({ id: 'inviter-page-id', userCode: 'ONE-VALID001' }),
      'EX',
      300
    )
  })

  it('should return valid=true using Redis cache without querying Notion', async () => {
    redisClient.get.mockResolvedValueOnce(
      JSON.stringify({ id: 'inviter-cached-id', userCode: 'ONE-CACHED01' })
    )

    const req = {
      method: 'POST',
      body: { referralCode: 'ONE-CACHED01', buyerCode: 'ONE-BUYER001' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      valid: true,
      discountPercent: 10,
      originalPrice: 139,
      discountPrice: 125.10
    })
    expect(lookupUserByCodeInNotion).not.toHaveBeenCalled()
  })

  it('should respect custom discount percentage from environment variable', async () => {
    process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT = '20'
    redisClient.get.mockResolvedValueOnce(
      JSON.stringify({ id: 'inviter-page-id', userCode: 'ONE-VALID001' })
    )

    const req = {
      method: 'POST',
      body: { referralCode: 'ONE-VALID001', buyerCode: 'ONE-BUYER001' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      valid: true,
      discountPercent: 20,
      originalPrice: 139,
      discountPrice: 111.20
    })
  })

  it('should handle JSON string bodies gracefully', async () => {
    redisClient.get.mockResolvedValueOnce(
      JSON.stringify({ id: 'inviter-page-id', userCode: 'ONE-VALID001' })
    )

    const req = {
      method: 'POST',
      body: JSON.stringify({ referralCode: 'ONE-VALID001', buyerCode: 'ONE-BUYER001' })
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      valid: true,
      discountPercent: 10,
      originalPrice: 139,
      discountPrice: 125.10
    })
  })

  it('should handle unexpected server errors with 500', async () => {
    redisClient.get.mockRejectedValueOnce(new Error('Redis crash'))
    lookupUserByCodeInNotion.mockRejectedValueOnce(new Error('Notion DB network error'))

    const req = {
      method: 'POST',
      body: { referralCode: 'ONE-VALID001', buyerCode: 'ONE-BUYER001' }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith({
      valid: false,
      error: '核验异常，请稍后重试'
    })
  })
})
