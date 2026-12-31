import handler from '@/pages/api/pay/create-order'
import { lookupUserByCodeInNotion } from '@/lib/notion-clipper-ledger'
import { createNativeOrder } from '@/lib/zpay'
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
  lookupUserByCodeInNotion: jest.fn(),
  getLedgerConfig: jest.fn(() => ({
    priceCny: 139.0,
    priceMonthCny: 29.0
  }))
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn()
  }
}))

jest.mock('@/lib/zpay', () => ({
  createNativeOrder: jest.fn().mockResolvedValue({
    qrcode: 'weixin://wxpay/bizpayurl?pr=mock'
  })
}))

jest.mock('@/lib/notion-discount', () => ({
  lookupDiscountCode: jest.fn(),
  reserveDiscountCode: jest.fn(),
  releaseDiscountReservation: jest.fn()
}))

describe('POST /api/pay/create-order Discount & Security', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    redisClient.get.mockReset()
    lookupUserByCodeInNotion.mockReset()
    createNativeOrder.mockReset()
    createNativeOrder.mockResolvedValue({
      qrcode: 'weixin://wxpay/bizpayurl?pr=mock'
    })
    process.env = { ...originalEnv }
    process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT = '10'
    delete process.env.NEXT_PUBLIC_SITE_URL
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('should ignore frontend amount: 0.01 and charge 125.10 with valid referral code for clipper-pro', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce({
      id: 'inviter-page-id',
      userCode: 'ONE-VALID001'
    })

    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        amount: 0.01, // Malicious frontend payload
        referralCode: 'ONE-VALID001',
        buyerCode: 'ONE-BUYER001',
        name: 'Test Buyer',
        email: 'buyer@example.com'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 125.10
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.success).toBe(true)
    expect(jsonResult.data.amount).toBe(125.10)
    expect(jsonResult.data.originalAmount).toBe(139)
    expect(jsonResult.data.discountAmount).toBe(13.90)
  })

  it('should NOT discount for monthly product even with valid referral code', async () => {
    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-month',
        amount: 0.01,
        referralCode: 'ONE-VALID001',
        buyerCode: 'ONE-BUYER001'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 29
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.success).toBe(true)
    expect(jsonResult.data.amount).toBe(29)
    expect(jsonResult.data.discountAmount).toBe(0)
  })

  it('should NOT discount if referral code is self-referral (buyerCode match)', async () => {
    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        referralCode: 'ONE-BUYER001',
        buyerCode: 'ONE-BUYER001'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 139
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.data.amount).toBe(139)
    expect(jsonResult.data.discountAmount).toBe(0)
  })

  it('should NOT discount if referral code is self-referral (derived buyerUid match)', async () => {
    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        referralCode: 'ONE-2BB66A74',
        buyerUid: '27dd872b-594c-81c3-af22-000219f4599f'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 139
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.data.amount).toBe(139)
    expect(jsonResult.data.discountAmount).toBe(0)
  })

  it('should NOT discount if referral code does not exist in Notion or Redis', async () => {
    redisClient.get.mockResolvedValueOnce(null)
    lookupUserByCodeInNotion.mockResolvedValueOnce(null)

    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        referralCode: 'ONE-NOTFOUND',
        buyerCode: 'ONE-BUYER001'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 139
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.data.amount).toBe(139)
    expect(jsonResult.data.discountAmount).toBe(0)
  })

  it('should respect custom CLIPPER_REFERRAL_DISCOUNT_PERCENT (e.g. 20% -> 111.20)', async () => {
    process.env.CLIPPER_REFERRAL_DISCOUNT_PERCENT = '20'
    redisClient.get.mockResolvedValueOnce(
      JSON.stringify({ id: 'inviter-page-id', userCode: 'ONE-VALID001' })
    )

    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        referralCode: 'ONE-VALID001',
        buyerCode: 'ONE-BUYER001'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        money: 111.20
      })
    )
    const jsonResult = res.json.mock.calls[0][0]
    expect(jsonResult.data.amount).toBe(111.20)
    expect(jsonResult.data.discountAmount).toBe(27.80)
  })

  it('should include correct metadata in param passed to createNativeOrder', async () => {
    redisClient.get.mockResolvedValueOnce(
      JSON.stringify({ id: 'inviter-page-id', userCode: 'ONE-VALID001' })
    )

    const req = {
      method: 'POST',
      body: {
        productId: 'clipper-pro',
        referralCode: 'ONE-VALID001',
        buyerCode: 'ONE-BUYER001',
        buyerUid: 'uid-buyer-12345678',
        email: 'buyer@example.com',
        name: 'BuyerName'
      }
    }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(createNativeOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        param: expect.stringContaining('"ref":"ONE-VALID001"')
      })
    )
    const passedParam = JSON.parse(createNativeOrder.mock.calls[0][0].param)
    expect(passedParam.ref).toBe('ONE-VALID001')
    expect(passedParam.buyer_code).toBe('ONE-BUYER001')
    expect(passedParam.uid).toBe('uid-buyer-12345678')
    expect(passedParam.product).toBe('one2notion')
  })
})
