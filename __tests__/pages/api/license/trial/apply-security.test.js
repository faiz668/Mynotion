import handler from '@/pages/api/license/trial/apply'
import { applyTrialUser } from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'

const mockRedis = new Map()

jest.mock('@/lib/notion-clipper-ledger', () => ({
  applyTrialUser: jest.fn().mockResolvedValue({
    ok: true,
    user_code: 'ONE-TEST',
    status: 'trialing'
  })
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(async key => mockRedis.get(key) || null),
    set: jest.fn(async (key, val) => {
      mockRedis.set(key, String(val))
      return 'OK'
    })
  }
}))

describe('SEC-04: /api/license/trial/apply IP Rate Limiting', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockRedis.clear()
  })

  test('rate limits IP to max 10 requests per hour with 429 status', async () => {
    const clientIp = '5.6.7.8'

    for (let i = 1; i <= 10; i++) {
      const req = {
        method: 'POST',
        headers: { 'x-forwarded-for': clientIp },
        body: { user_id: `user-${i}` }
      }
      const res = {
        setHeader: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      }
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(200)
    }

    // 11th request triggers 429
    const req11 = {
      method: 'POST',
      headers: { 'x-forwarded-for': clientIp },
      body: { user_id: 'user-11' }
    }
    const res11 = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }
    await handler(req11, res11)
    expect(res11.status).toHaveBeenCalledWith(429)
    expect(res11.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, error: expect.stringContaining('频繁') })
    )
  })
})
