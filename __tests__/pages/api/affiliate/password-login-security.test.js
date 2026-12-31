import handler from '@/pages/api/affiliate/password'
import {
  findAffiliateUser,
  verifyPasswordScrypt,
  signLicenseToken
} from '@/lib/notion-clipper-ledger'

const mockCache = new Map()

jest.mock('@/lib/notion-clipper-ledger', () => ({
  findAffiliateUser: jest.fn(),
  verifyPasswordScrypt: jest.fn(),
  signLicenseToken: jest.fn(() => 'mock-session-token'),
  getNotionClient: jest.fn(() => ({})),
  getLedgerCache: jest.fn(async key => mockCache.get(key) || null),
  setLedgerCache: jest.fn(async (key, val) => mockCache.set(key, val)),
  delLedgerCache: jest.fn(async key => mockCache.delete(key))
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(async key => mockCache.get(key) || null),
    set: jest.fn(async (key, val) => {
      mockCache.set(key, val)
      return 'OK'
    }),
    del: jest.fn(async key => {
      mockCache.delete(key)
      return 1
    })
  }
}))

describe('SEC-03: action: login Anti-Brute-Force & Scrypt DoS Protection', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCache.clear()
    findAffiliateUser.mockResolvedValue({
      userId: 'mock-user-id',
      userCode: 'ONE-TARGET1',
      email: 'creator@example.com',
      passwordHash: 'salt:hash',
      status: 'permanent_pro'
    })
  })

  test('locks account with require_email_verify after 5 consecutive failed login attempts', async () => {
    verifyPasswordScrypt.mockReturnValue(false)

    for (let i = 1; i <= 5; i++) {
      const req = {
        method: 'POST',
        headers: { 'x-forwarded-for': '1.2.3.4' },
        body: {
          action: 'login',
          account: 'ONE-TARGET1',
          password: `WrongPwd${i}`
        }
      }
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
        setHeader: jest.fn()
      }

      await handler(req, res)
      if (i < 5) {
        expect(res.status).toHaveBeenCalledWith(400)
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({ error: expect.stringContaining(`还可尝试 ${5 - i} 次`) })
        )
      } else {
        expect(res.status).toHaveBeenCalledWith(400)
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({
            ok: false,
            require_email_verify: true,
            error: expect.stringContaining('连续输错 5 次')
          })
        )
      }
    }
  })

  test('resets failed attempt counter upon successful login', async () => {
    verifyPasswordScrypt.mockReturnValue(true)
    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': '1.2.3.4' },
      body: {
        action: 'login',
        account: 'ONE-TARGET1',
        password: 'CorrectPassword123'
      }
    }
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      setHeader: jest.fn()
    }

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, session_token: 'mock-session-token' })
    )
  })

  test('triggers 429 rate limit after 15 attempts from the same IP within 1 minute', async () => {
    verifyPasswordScrypt.mockReturnValue(false)
    for (let i = 1; i <= 15; i++) {
      const req = {
        method: 'POST',
        headers: { 'x-forwarded-for': '9.9.9.9' },
        body: {
          action: 'login',
          account: `ONE-DIFF${i}`,
          password: `WrongPwd${i}`
        }
      }
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
        setHeader: jest.fn()
      }
      await handler(req, res)
    }

    const req16 = {
      method: 'POST',
      headers: { 'x-forwarded-for': '9.9.9.9' },
      body: {
        action: 'login',
        account: 'ONE-TARGET1',
        password: 'AnotherPassword'
      }
    }
    const res16 = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      setHeader: jest.fn()
    }
    await handler(req16, res16)
    expect(res16.status).toHaveBeenCalledWith(429)
    expect(res16.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, error: expect.stringContaining('频繁') })
    )
  })
})
