import handler, { fetchCachedExchangeRates, resetExchangeRatesCacheForTest } from '@/pages/api/affiliate/info'
import { verifyServerToken, getNotionClient, getLedgerCache, setLedgerCache } from '@/lib/notion-clipper-ledger'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  verifyServerToken: jest.fn(),
  getNotionClient: jest.fn(),
  getLedgerCache: jest.fn(),
  setLedgerCache: jest.fn().mockResolvedValue(),
  deriveUserCode: jest.fn((uid) => 'ONE-DERIVED1')
}))

describe('GET /api/affiliate/info', () => {
  let req, res, mockNotionClient
  const originalEnv = process.env
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = { ...originalEnv, NOTION_CLIPPER_DATABASE_ID: 'mock-db-id' }
    resetExchangeRatesCacheForTest()

    mockNotionClient = {
      databases: {
        query: jest.fn()
      }
    }
    getNotionClient.mockReturnValue(mockNotionClient)
    getLedgerCache.mockResolvedValue(null)

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        result: 'success',
        rates: {
          CNY: 7.2345,
          EUR: 0.92,
          GBP: 0.79
        }
      })
    })

    req = {
      method: 'GET',
      headers: {},
      query: {}
    }

    res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }
  })

  afterAll(() => {
    process.env = originalEnv
    global.fetch = originalFetch
  })

  describe('CORS and HTTP Methods', () => {
    it('should handle OPTIONS preflight request with 200', async () => {
      req.method = 'OPTIONS'
      await handler(req, res)
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.end).toHaveBeenCalled()
    })

    it('should reject unsupported methods with 405', async () => {
      req.method = 'DELETE'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(405)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: 'Method Not Allowed' }))
    })

    it('should return 400 when neither token nor code is provided', async () => {
      req.headers = {}
      req.query = {}
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ ok: false, error: expect.stringContaining('缺少') })
      )
    })
  })

  describe('Public Card Mode (code query, no token)', () => {
    it('should return public card data when code exists in Notion DB', async () => {
      req.query = { code: 'ONE-8B9C0D' }
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              返佣余额: { number: 999 },
              支付宝账号: { rich_text: [{ plain_text: '13812345678' }] }
            }
          }
        ]
      })

      await handler(req, res)

      expect(mockNotionClient.databases.query).toHaveBeenCalledWith(
        expect.objectContaining({
          database_id: 'mock-db-id',
          filter: {
            property: '专属码',
            title: { equals: 'ONE-8B9C0D' }
          }
        })
      )
      expect(res.status).toHaveBeenCalledWith(200)
      const data = res.json.mock.calls[0][0]
      expect(data).toEqual({
        ok: true,
        is_authenticated: false,
        user_code: 'ONE-8B9C0D',
        exists: true,
        exchange_rates: expect.objectContaining({
          USD_CNY: 7.2345
        })
      })
      // Ensure private fields are NOT exposed
      expect(data.commission_balance).toBeUndefined()
      expect(data.bound_alipay).toBeUndefined()
      expect(data.bound_wise).toBeUndefined()
    })

    it('should return 404/error when code does not exist in Notion DB', async () => {
      req.query = { code: 'ONE-NONEXIST' }
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: []
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(404)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        error: '专属码不存在'
      })
    })
  })

  describe('Authenticated Mode (Bearer token or Query token)', () => {
    it('should reject invalid or expired token with 401', async () => {
      req.headers = { authorization: 'Bearer INVALID_TOKEN' }
      verifyServerToken.mockReturnValueOnce({ valid: false, active: false })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '未授权或 Token 无效' })
    })

    it('should return complete affiliate data for valid token with unlocked state', async () => {
      req.headers = { authorization: 'Bearer LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-user-123',
        userCode: 'ONE-2BB66A74'
      })

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-user-1',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'uid-user-123' }] },
              返佣余额: { number: 188.5 },
              申请提现金额: { number: 0 },
              提现状态: { select: { name: '已打款' } },
              提现密码: { rich_text: [{ plain_text: 'salt:derivedhash123' }] },
              支付宝账号: { rich_text: [{ plain_text: '13812345678' }] },
              真实姓名: { rich_text: [{ plain_text: '张三丰' }] },
              Wise收款信息: {
                rich_text: [
                  {
                    plain_text: JSON.stringify({
                      recipient_name: 'John Doe',
                      country: 'US',
                      currency: 'USD',
                      details: { routing_number: '021000021', account_number: '1234567890' }
                    })
                  }
                ]
              }
            }
          }
        ]
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-2BB66A74',
        user_id: 'uid-user-123',
        email: '',
        commission_balance: 188.5,
        pending_withdraw_amount: 0,
        withdraw_status: '已打款',
        is_locked: false,
        has_password: true,
        bound_alipay: '138****5678',
        bound_real_name: '张*丰',
        bound_wise: {
          recipient_name: 'John Doe',
          country: 'US',
          currency: 'USD',
          details: { routing_number: '021000021', account_number: '1234567890' }
        },
        exchange_rates: expect.objectContaining({
          USD_CNY: 7.2345
        })
      })
    })

    it('should correctly indicate is_locked: true when withdraw_status is 待打款', async () => {
      req.query = { token: 'LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-user-123',
        userCode: 'ONE-2BB66A74'
      })

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-user-1',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'uid-user-123' }] },
              返佣余额: { number: 88.5 },
              申请提现金额: { number: 100.0 },
              提现状态: { select: { name: '待打款' } },
              提现密码: { rich_text: [] },
              支付宝账号: { rich_text: [] },
              真实姓名: { rich_text: [] }
            }
          }
        ]
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          is_authenticated: true,
          is_locked: true,
          withdraw_status: '待打款',
          pending_withdraw_amount: 100.0,
          has_password: false,
          bound_alipay: '',
          bound_real_name: '',
          bound_wise: null
        })
      )
    })

    it('should include user email in authenticated response', async () => {
      req.headers = { authorization: 'Bearer LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-user-123',
        userCode: 'ONE-2BB66A74'
      })

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-user-1',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'uid-user-123' }] },
              邮箱: { email: 'affiliate-partner@example.com' }
            }
          }
        ]
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      const data = res.json.mock.calls[0][0]
      expect(data).toHaveProperty('email', 'affiliate-partner@example.com')
    })

    it('should extract email from either 邮箱 or Email, supporting email or rich_text type', async () => {
      req.headers = { authorization: 'Bearer LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-user-456',
        userCode: 'ONE-2BB66A74'
      })

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-user-2',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'uid-user-456' }] },
              Email: { rich_text: [{ plain_text: 'richtext-user@example.com' }] }
            }
          }
        ]
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      const data = res.json.mock.calls[0][0]
      expect(data).toHaveProperty('email', 'richtext-user@example.com')
    })

    it('should return 400 if authenticated user has no record in DB', async () => {
      req.headers = { authorization: 'Bearer LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-non-exist',
        userCode: 'ONE-NONEXIST'
      })
      mockNotionClient.databases.query.mockResolvedValueOnce({ results: [] })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ ok: false, error: '未找到对应用户记录' })
      )
    })
  })

  describe('Exchange Rate Caching and Fallback', () => {
    it('should fetch and cache rates for 6 hours', async () => {
      const rates1 = await fetchCachedExchangeRates()
      expect(rates1.USD_CNY).toBe(7.2345)
      expect(global.fetch).toHaveBeenCalledTimes(1)
      expect(setLedgerCache).toHaveBeenCalledWith(
        'cache:exchange_rates:USD',
        expect.objectContaining({ USD_CNY: 7.2345 }),
        21600
      )

      // Subsequent call uses in-memory cache
      const rates2 = await fetchCachedExchangeRates()
      expect(rates2.USD_CNY).toBe(7.2345)
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    it('should use Redis cached rates if in-memory cache is empty', async () => {
      resetExchangeRatesCacheForTest()
      getLedgerCache.mockResolvedValueOnce({
        USD_CNY: 7.18,
        rates: { CNY: 7.18 }
      })

      const rates = await fetchCachedExchangeRates()
      expect(rates.USD_CNY).toBe(7.18)
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should fallback to 7.2 on fetch failure or network timeout', async () => {
      resetExchangeRatesCacheForTest()
      global.fetch.mockRejectedValueOnce(new Error('Network connection timeout'))

      const rates = await fetchCachedExchangeRates()
      expect(rates.USD_CNY).toBe(7.2)
      expect(rates.fallback).toBe(true)
    })
  })

  describe('Database configuration error', () => {
    it('should return 500 when database ID is not configured', async () => {
      delete process.env.NOTION_CLIPPER_DATABASE_ID
      delete process.env.NOTION_TOKEN_DATABASE_ID

      req.headers = { authorization: 'Bearer LIC2.valid.sig' }
      verifyServerToken.mockReturnValueOnce({
        valid: true,
        active: true,
        userId: 'uid-user-123'
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(500)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ ok: false, error: '数据库配置异常' })
      )
    })
  })
})
