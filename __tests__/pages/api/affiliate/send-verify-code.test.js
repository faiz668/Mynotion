import handler from '@/pages/api/affiliate/send-verify-code'
import { verifyServerToken, getNotionClient } from '@/lib/notion-clipper-ledger'
import { getResendClient } from '@/lib/resend'
import { redisClient } from '@/lib/cache/redis_cache'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  ...jest.requireActual('@/lib/notion-clipper-ledger'),
  verifyServerToken: jest.fn(),
  getNotionClient: jest.fn()
}))

jest.mock('@/lib/resend', () => ({
  getResendClient: jest.fn()
}))

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    incr: jest.fn(),
    expire: jest.fn()
  }
}))

describe('POST /api/affiliate/send-verify-code', () => {
  let req, res, mockSend, mockNotionClient

  beforeEach(() => {
    jest.clearAllMocks()
    mockSend = jest.fn().mockResolvedValue({ id: 'mock_msg_123' })
    getResendClient.mockReturnValue({
      emails: { send: mockSend }
    })

    mockNotionClient = {
      databases: {
        query: jest.fn().mockResolvedValue({
          results: [
            {
              id: 'page_user_1',
              properties: {
                邮箱: { email: 'user@example.com' },
                Notion用户ID: { rich_text: [{ plain_text: 'test-user-uid' }] }
              }
            }
          ]
        })
      }
    }
    getNotionClient.mockReturnValue(mockNotionClient)

    req = {
      method: 'POST',
      headers: {
        authorization: 'Bearer VALID_TOKEN_123'
      },
      body: {
        user_id: 'test-user-uid',
        user_code: 'ONE-2BB66A74'
      }
    }

    res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }
  })

  it('should handle OPTIONS request for CORS', async () => {
    req.method = 'OPTIONS'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('should reject non-POST request with 405', async () => {
    req.method = 'GET'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: 'Method Not Allowed' }))
  })

  it('should reject missing or invalid Bearer token with 401', async () => {
    req.headers = {}
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '未授权或 Token 无效' }))
  })

  it('should reject expired or unverified token with 401', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: false })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '未授权或 Token 无效' }))
  })

  it('should reject token with mismatched userId with 401', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'another-uid' })
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '身份不匹配' }))
  })

  it('should reject when user is in 60s cooldown with 429', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'test-user-uid' })
    redisClient.get.mockResolvedValueOnce('1') // cooldown active

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(429)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, error: expect.stringContaining('过于频繁') })
    )
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('should reject when user exceeds daily limit of 5 requests with 429', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'test-user-uid' })
    redisClient.get
      .mockResolvedValueOnce(null) // cooldown check: not in cooldown
      .mockResolvedValueOnce('5') // daily count check: already 5

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(429)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, error: expect.stringContaining('上限') })
    )
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('should send 6-digit OTP to Notion user email via Resend and save to Redis', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'test-user-uid' })
    redisClient.get
      .mockResolvedValueOnce(null) // cooldown: false
      .mockResolvedValueOnce('2') // daily count: 2 (< 5)

    await handler(req, res)

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.com',
        subject: expect.stringContaining('换绑验证码')
      })
    )
    expect(redisClient.set).toHaveBeenCalledWith(
      'clipper:otp:test-user-uid',
      expect.any(String),
      'EX',
      300
    )
    expect(redisClient.set).toHaveBeenCalledWith(
      'clipper:otp:cooldown:test-user-uid',
      '1',
      'EX',
      60
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, message: expect.stringContaining('验证码已发送') })
    )
  })

  it('should use email from verified token if present without querying Notion', async () => {
    verifyServerToken.mockReturnValueOnce({
      valid: true,
      active: true,
      userId: 'test-user-uid',
      email: 'direct@domain.com'
    })
    redisClient.get.mockResolvedValueOnce(null).mockResolvedValueOnce(null)

    await handler(req, res)

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'direct@domain.com'
      })
    )
    expect(mockNotionClient.databases.query).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('should send password reset OTP with customized subject and body when scene is change_password', async () => {
    verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'test-user-uid' })
    redisClient.get.mockResolvedValueOnce(null).mockResolvedValueOnce('1')
    req.body.scene = 'change_password'

    await handler(req, res)

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.com',
        subject: '【one2notion】提现安全密码重置验证码',
        html: expect.stringContaining('您好，您正在申请重置提现安全密码，本次操作的邮箱验证码为：')
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, message: expect.stringContaining('验证码已发送') })
    )
  })

  describe('Unauthenticated reset_password scene (P0)', () => {
    function createMocks({ method = 'POST', headers = {}, body = {} } = {}) {
      let statusCode = 200
      let responseData = null
      const res = {
        setHeader: jest.fn(),
        status: jest.fn(code => {
          statusCode = code
          return res
        }),
        json: jest.fn(data => {
          responseData = data
          return res
        }),
        end: jest.fn().mockReturnThis(),
        _getStatusCode: () => statusCode,
        _getData: () => (typeof responseData === 'object' ? JSON.stringify(responseData) : responseData)
      }
      const req = { method, headers, body }
      return { req, res }
    }

    it('should allow unauthenticated request when scene is reset_password with valid account', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          account: 'creator@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(200)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(true)
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: '【one2notion】提现安全密码重置验证码'
        })
      )
      expect(redisClient.set).toHaveBeenCalledWith(
        'clipper:otp:cooldown:creator@example.com',
        '1',
        'EX',
        60
      )
    })

    it('should return 200 and set 60s cooldown without sending email when account does not exist (anti-enumeration)', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      mockNotionClient.databases.query.mockResolvedValueOnce({ results: [] })
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          account: 'nonexistent@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(200)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(true)
      expect(data.message).toBe('若该账号存在，验证码已发送至您的 Notion 注册邮箱')
      expect(mockSend).not.toHaveBeenCalled()
      expect(redisClient.set).toHaveBeenCalledWith(
        'clipper:otp:cooldown:nonexistent@example.com',
        '1',
        'EX',
        60
      )
    })

    it('should reject second request within 60s for nonexistent account with 429 and block Notion penetration', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      // 模拟 Redis 命中 60s 冷却标记
      redisClient.get.mockResolvedValueOnce('1')
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          account: 'nonexistent@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(429)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(false)
      expect(data.error).toContain('过于频繁')
      // 关键防穿透断言：Notion 查询未被调用
      expect(mockNotionClient.databases.query).not.toHaveBeenCalled()
      expect(mockSend).not.toHaveBeenCalled()
    })

    it('should allow unauthenticated request with user_code in reset_password scene', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          user_code: 'ONE-2BB66A74',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(200)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(true)
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: '【one2notion】提现安全密码重置验证码'
        })
      )
    })

    it('should reject empty account in reset_password scene with 400', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(400)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(false)
      expect(data.error).toBe('请输入邮箱或专属码')
    })

    it('should enforce 60s cooldown in reset_password scene', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      redisClient.get.mockResolvedValueOnce('1')
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          account: 'creator@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(429)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(false)
      expect(data.error).toContain('过于频繁')
      expect(mockSend).not.toHaveBeenCalled()
    })

    it('should enforce daily limit of 5 requests in reset_password scene', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      redisClient.get
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce('5')
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          account: 'creator@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(429)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(false)
      expect(data.error).toContain('上限')
      expect(mockSend).not.toHaveBeenCalled()
    })

    it('should enforce IP rate limit of 15 requests/hour in reset_password scene', async () => {
      process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-database-id'
      redisClient.get
        .mockResolvedValueOnce(null) // public cooldown check
        .mockResolvedValueOnce('15') // IP rate limit check
      const { req, res } = createMocks({
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.195' },
        body: {
          account: 'creator@example.com',
          scene: 'reset_password'
        }
      })
      await handler(req, res)
      expect(res._getStatusCode()).toBe(429)
      const data = JSON.parse(res._getData())
      expect(data.ok).toBe(false)
      expect(data.error).toContain('频繁')
      expect(mockSend).not.toHaveBeenCalled()
    })
  })
})

