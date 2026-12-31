import handler from '@/pages/api/affiliate/password'
import {
  verifyServerToken,
  getNotionClient,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  signLicenseToken,
  getLedgerCache,
  setLedgerCache,
  delLedgerCache
} from '@/lib/notion-clipper-ledger'
import { redisClient } from '@/lib/cache/redis_cache'
import crypto from 'crypto'

jest.mock('@/lib/notion-clipper-ledger', () => {
  const actual = jest.requireActual('@/lib/notion-clipper-ledger')
  return {
    ...actual,
    verifyServerToken: jest.fn((...args) => actual.verifyServerToken(...args)),
    getNotionClient: jest.fn(),
    hashPasswordScrypt: jest.fn((...args) => actual.hashPasswordScrypt(...args)),
    verifyPasswordScrypt: jest.fn((...args) => actual.verifyPasswordScrypt(...args)),
    signLicenseToken: jest.fn((...args) => actual.signLicenseToken(...args)),
    getLedgerCache: jest.fn().mockResolvedValue(null),
    setLedgerCache: jest.fn().mockResolvedValue(),
    delLedgerCache: jest.fn().mockResolvedValue()
  }
})

jest.mock('@/lib/cache/redis_cache', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn()
  }
}))

describe('POST /api/affiliate/password', () => {
  let req, res, mockNotionClient

  beforeEach(() => {
    jest.clearAllMocks()

    mockNotionClient = {
      databases: {
        query: jest.fn()
      },
      pages: {
        update: jest.fn().mockResolvedValue({})
      }
    }
    getNotionClient.mockReturnValue(mockNotionClient)
    process.env.NOTION_CLIPPER_DATABASE_ID = 'mock-db-id'

    req = {
      method: 'POST',
      headers: {},
      body: {}
    }

    res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }
  })

  describe('CORS and HTTP Method Guards', () => {
    it('should handle OPTIONS preflight request for CORS', async () => {
      req.method = 'OPTIONS'
      await handler(req, res)
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'POST, OPTIONS')
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.end).toHaveBeenCalled()
    })

    it('should reject non-POST methods with 405', async () => {
      req.method = 'GET'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(405)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: 'Method Not Allowed' })
    })

    it('should reject unknown action with 400', async () => {
      req.body = { action: 'invalid_action' }
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '无效的操作指令' })
    })
  })

  describe("action: 'init' (Initial Password Setup)", () => {
    beforeEach(() => {
      req.body = {
        action: 'init',
        token: 'LIC2.valid.payload.sig',
        password: 'Password123!',
        confirm_password: 'Password123!'
      }
    })

    it('should reject missing or invalid token with 401', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: false })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '未授权或 Token 无效' })
    })

    it('should reject missing password or confirm_password with 400', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123' })
      req.body.confirm_password = ''
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('密码') }))
    })

    it('should reject mismatched passwords with 400', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123' })
      req.body.confirm_password = 'DifferentPassword123'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '两次输入的密码不一致' })
    })

    it('should reject password shorter than 6 characters with 400', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123' })
      req.body.password = '12345'
      req.body.confirm_password = '12345'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('6') }))
    })

    it('should reject if user record is not found in Notion DB', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123', userCode: 'ONE-8B9C0D' })
      mockNotionClient.databases.query.mockResolvedValueOnce({ results: [] })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '未找到对应用户记录' })
    })

    it('should reject if password has already been set', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123' })
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              提现密码: { rich_text: [{ plain_text: 'salt:existinghash' }] }
            }
          }
        ]
      })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '安全密码已设置过，无需重复初始化' })
    })

    it('should successfully hash password, update Notion DB, and return 200', async () => {
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123', userCode: 'ONE-8B9C0D' })
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              提现密码: { rich_text: [] }
            }
          }
        ]
      })
      hashPasswordScrypt.mockReturnValueOnce('salt123:hashedDerivedKeyHex')

      await handler(req, res)

      expect(hashPasswordScrypt).toHaveBeenCalledWith('Password123!')
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith({
        page_id: 'page-123',
        properties: {
          提现密码: {
            rich_text: [{ type: 'text', text: { content: 'salt123:hashedDerivedKeyHex' } }]
          }
        }
      })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ ok: true, message: '提现安全密码设置成功' })
    })

    it('should accept Bearer token in Authorization header', async () => {
      delete req.body.token
      req.headers.authorization = 'Bearer LIC2.header.token.sig'
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123' })
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              提现密码: { rich_text: [] }
            }
          }
        ]
      })
      hashPasswordScrypt.mockReturnValueOnce('salt123:hashedDerivedKeyHex')

      await handler(req, res)

      expect(verifyServerToken).toHaveBeenCalledWith('LIC2.header.token.sig')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ ok: true, message: '提现安全密码设置成功' })
    })
  })

  describe("action: 'login' (Multi-Device Password Login)", () => {
    beforeEach(() => {
      req.body = {
        action: 'login',
        email: 'user@example.com',
        user_code: 'ONE-8B9C0D',
        password: 'Password123!'
      }
    })

    it('should reject missing email, user_code, or password with 400', async () => {
      req.body.password = ''
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('请输入') }))
    })

    it('should reject if user code is not found in Notion DB', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({ results: [] })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '用户不存在或信息不匹配' })
    })

    it('should reject if email does not match Notion record', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              邮箱: { email: 'different@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:hash' }] }
            }
          }
        ]
      })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '邮箱与专属码不匹配' })
    })

    it('should reject if account has not set password yet', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              提现密码: { rich_text: [] }
            }
          }
        ]
      })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '该账号尚未设置提现密码，请先通过插件外跳设置' })
    })

    it('should reject if password does not match stored hash', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:realhash' }] }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(false)

      await handler(req, res)

      expect(verifyPasswordScrypt).toHaveBeenCalledWith('Password123!', 'salt:realhash')
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ ok: false, error: expect.stringContaining('提现密码错误') })
      )
    })

    it('should successfully verify password, sign session token, and return 200', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-abc-123' }] },
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:realhash' }] },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      signLicenseToken.mockReturnValueOnce('LIC2.new.session.token')

      await handler(req, res)

      expect(verifyPasswordScrypt).toHaveBeenCalledWith('Password123!', 'salt:realhash')
      expect(signLicenseToken).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uid-abc-123',
          userCode: 'ONE-8B9C0D'
        })
      )
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        session_token: 'LIC2.new.session.token',
        user_code: 'ONE-8B9C0D',
        message: '登录成功'
      })
    })

    it('should successfully login with email and password only (without user_code)', async () => {
      req.body = {
        action: 'login',
        email: 'pure-email@example.com',
        password: 'Password123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-email-only',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-email-only' }] },
              邮箱: { email: 'pure-email@example.com' },
              专属码: { title: [{ plain_text: 'ONE-PURE99' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:emailhash' }] },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      signLicenseToken.mockReturnValueOnce('LIC2.pure.email.session.token')

      await handler(req, res)

      expect(verifyPasswordScrypt).toHaveBeenCalledWith('Password123!', 'salt:emailhash')
      expect(signLicenseToken).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uid-email-only',
          userCode: 'ONE-PURE99'
        })
      )
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        session_token: 'LIC2.pure.email.session.token',
        user_code: 'ONE-PURE99',
        message: '登录成功'
      })
    })

    it('should successfully login with account as email and password', async () => {
      req.body = {
        action: 'login',
        account: 'account-email@example.com',
        password: 'Password123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-account-email',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-acc-email' }] },
              邮箱: { email: 'account-email@example.com' },
              专属码: { title: [{ plain_text: 'ONE-ACCPURE' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:acchash' }] },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      signLicenseToken.mockReturnValueOnce('LIC2.account.email.session.token')

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        session_token: 'LIC2.account.email.session.token',
        user_code: 'ONE-ACCPURE',
        message: '登录成功'
      })
    })

    it('should successfully login with account as user_code and password', async () => {
      req.body = {
        action: 'login',
        account: 'ONE-ACCPURE',
        password: 'Password123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-account-code',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-acc-code' }] },
              专属码: { title: [{ plain_text: 'ONE-ACCPURE' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:acchash' }] },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      signLicenseToken.mockReturnValueOnce('LIC2.account.code.session.token')

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({
        ok: true,
        session_token: 'LIC2.account.code.session.token',
        user_code: 'ONE-ACCPURE',
        message: '登录成功'
      })
    })

    it('should sign session token with trialing status and active=true when DB status is trialing', async () => {
      req.body = {
        action: 'login',
        email: 'trial@example.com',
        password: 'Password123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-trial-user',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-trial-123' }] },
              邮箱: { email: 'trial@example.com' },
              专属码: { title: [{ plain_text: 'ONE-TRIAL01' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:realhash' }] },
              授权状态: { select: { name: 'trialing' } }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      const data = res.json.mock.calls[0][0]
      expect(data.ok).toBe(true)
      expect(data.session_token).toBeDefined()

      // 验证签发参数：status 必须为 'trialing'，绝不能为非标准的 'active'
      expect(signLicenseToken).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uid-trial-123',
          userCode: 'ONE-TRIAL01',
          status: 'trialing'
        })
      )

      // 真实验签：通过 verifyServerToken 验签后 active 必须为 true，status 必须为 'trialing'
      const verified = verifyServerToken(data.session_token)
      expect(verified.valid).toBe(true)
      expect(verified.status).toBe('trialing')
      expect(verified.active).toBe(true)
    })

    it('should sign session token with trialing status and active=true when DB status is empty/unpaid', async () => {
      req.body = {
        action: 'login',
        email: 'creator-default@example.com',
        password: 'Password123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-default-user',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-default-456' }] },
              邮箱: { email: 'creator-default@example.com' },
              专属码: { title: [{ plain_text: 'ONE-DEF456' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:realhash' }] }
              // 授权状态 与 Status 均为空，已付费 亦为空
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      const data = res.json.mock.calls[0][0]
      expect(data.ok).toBe(true)
      expect(data.session_token).toBeDefined()

      expect(signLicenseToken).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'uid-default-456',
          userCode: 'ONE-DEF456',
          status: 'trialing'
        })
      )

      const verified = verifyServerToken(data.session_token)
      expect(verified.valid).toBe(true)
      expect(verified.status).toBe('trialing')
      expect(verified.active).toBe(true)
    })
  })

  describe("action: 'change_with_old' (Normal Password Change)", () => {
    beforeEach(() => {
      req.body = {
        action: 'change_with_old',
        user_code: 'ONE-8B9C0D',
        email: 'user@example.com',
        old_password: 'OldPassword123!',
        new_password: 'NewPassword123!',
        confirm_password: 'NewPassword123!'
      }
    })

    it('should reject missing new_password or confirm_password with 400', async () => {
      req.body.confirm_password = ''
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('新密码') }))
    })

    it('should reject mismatched new_password and confirm_password with 400', async () => {
      req.body.confirm_password = 'MismatchNewPassword'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '两次输入的新密码不一致' })
    })

    it('should reject new_password length < 6 with 400', async () => {
      req.body.new_password = '12345'
      req.body.confirm_password = '12345'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('6') }))
    })

    it('should reject if error count >= 5 and require email verification', async () => {
      redisClient.get.mockResolvedValueOnce('5')
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              邮箱: { email: 'user@example.com' },
              提现密码: { rich_text: [{ plain_text: 'salt:oldhash' }] }
            }
          }
        ]
      })

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        require_email_verify: true,
        error: '原密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
      })
    })

    it('should increment error count on wrong old password and return remaining attempts', async () => {
      redisClient.get.mockResolvedValueOnce('2')
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              邮箱: { email: 'user@example.com' },
              提现密码: { rich_text: [{ plain_text: 'salt:oldhash' }] }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(false)

      await handler(req, res)

      expect(redisClient.set).toHaveBeenCalledWith('cache:pwd_err:ONE-8B9C0D', '3', 'EX', 86400)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        error: '原密码错误，还可尝试 2 次'
      })
    })

    it('should trigger require_email_verify when error count reaches 5 on current attempt', async () => {
      redisClient.get.mockResolvedValueOnce('4')
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              邮箱: { email: 'user@example.com' },
              提现密码: { rich_text: [{ plain_text: 'salt:oldhash' }] }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(false)

      await handler(req, res)

      expect(redisClient.set).toHaveBeenCalledWith('cache:pwd_err:ONE-8B9C0D', '5', 'EX', 86400)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({
        ok: false,
        require_email_verify: true,
        error: '原密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码'
      })
    })

    it('should reset error count, update Notion DB with new hash on correct old password', async () => {
      redisClient.get.mockResolvedValueOnce('2')
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              邮箱: { email: 'user@example.com' },
              提现密码: { rich_text: [{ plain_text: 'salt:oldhash' }] }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      hashPasswordScrypt.mockReturnValueOnce('saltNew:newDerivedHash')

      await handler(req, res)

      expect(redisClient.del).toHaveBeenCalledWith('cache:pwd_err:ONE-8B9C0D')
      expect(hashPasswordScrypt).toHaveBeenCalledWith('NewPassword123!')
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith({
        page_id: 'page-123',
        properties: {
          提现密码: {
            rich_text: [{ type: 'text', text: { content: 'saltNew:newDerivedHash' } }]
          }
        }
      })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ ok: true, message: '密码修改成功' })
    })

    it('should support identity authentication via Bearer token', async () => {
      delete req.body.email
      delete req.body.user_code
      req.headers.authorization = 'Bearer LIC2.valid.token'
      verifyServerToken.mockReturnValueOnce({ valid: true, active: true, userId: 'uid-123', userCode: 'ONE-8B9C0D' })

      redisClient.get.mockResolvedValueOnce(null)
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'uid-123' }] },
              提现密码: { rich_text: [{ plain_text: 'salt:oldhash' }] }
            }
          }
        ]
      })
      verifyPasswordScrypt.mockReturnValueOnce(true)
      hashPasswordScrypt.mockReturnValueOnce('saltNew:newDerivedHash')

      await handler(req, res)

      expect(verifyServerToken).toHaveBeenCalledWith('LIC2.valid.token')
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ ok: true, message: '密码修改成功' })
    })
  })

  describe("action: 'reset_with_code' (Progressive OTP Password Reset)", () => {
    beforeEach(() => {
      req.body = {
        action: 'reset_with_code',
        email: 'user@example.com',
        user_code: 'ONE-8B9C0D',
        verify_code: '123456',
        new_password: 'NewResetPassword123!',
        confirm_password: 'NewResetPassword123!'
      }
    })

    it('should reject missing email, user_code, or verify_code with 400', async () => {
      req.body.verify_code = ''
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('验证码') }))
    })

    it('should reject missing or mismatched new passwords with 400', async () => {
      req.body.confirm_password = 'DifferentPassword'
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '两次输入的新密码不一致' })
    })

    it('should reject if user record is not found in Notion DB', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({ results: [] })
      await handler(req, res)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '未找到对应用户记录' })
    })

    it('should reject if verify_code is expired or not in Redis', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] }
            }
          }
        ]
      })
      redisClient.get.mockResolvedValue(null)

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: expect.stringContaining('过期') }))
    })

    it('should increment attempt count when verify_code is incorrect', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-123' }] },
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] }
            }
          }
        ]
      })

      const correctHash = crypto.createHash('sha256').update('888888').digest('hex')
      redisClient.get.mockResolvedValue(JSON.stringify({ hash: correctHash, attempts: 1 }))

      req.body.verify_code = '123456' // wrong code

      await handler(req, res)

      expect(redisClient.set).toHaveBeenCalledWith(
        expect.stringContaining('user@example.com'),
        expect.stringContaining('"attempts":2'),
        'EX',
        expect.any(Number)
      )
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '验证码错误，请重新输入' })
    })

    it('should burn verify_code when wrong attempts reach 3', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-123' }] },
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] }
            }
          }
        ]
      })

      const correctHash = crypto.createHash('sha256').update('888888').digest('hex')
      redisClient.get.mockResolvedValue(JSON.stringify({ hash: correctHash, attempts: 2 }))

      req.body.verify_code = '123456' // 3rd wrong attempt

      await handler(req, res)

      expect(redisClient.del).toHaveBeenCalled()
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ ok: false, error: '验证码错误次数过多已作废，请重新获取' })
    })

    it('should successfully reset password, clear error counter and OTP on valid code', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-123' }] },
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] }
            }
          }
        ]
      })

      const correctHash = crypto.createHash('sha256').update('123456').digest('hex')
      redisClient.get.mockResolvedValue(JSON.stringify({ hash: correctHash, attempts: 0 }))
      hashPasswordScrypt.mockReturnValueOnce('saltReset:newResetDerivedKeyHex')

      await handler(req, res)

      expect(redisClient.del).toHaveBeenCalledWith('cache:pwd_err:ONE-8B9C0D')
      expect(hashPasswordScrypt).toHaveBeenCalledWith('NewResetPassword123!')
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith({
        page_id: 'page-123',
        properties: {
          提现密码: {
            rich_text: [{ type: 'text', text: { content: 'saltReset:newResetDerivedKeyHex' } }]
          }
        }
      })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          session_token: expect.any(String),
          user_code: 'ONE-8B9C0D',
          message: '密码重置成功'
        })
      )
    })

    it('should allow reset_with_code using account as email and code without user_code or confirm_password', async () => {
      req.body = {
        action: 'reset_with_code',
        account: 'creator@example.com',
        code: '654321',
        new_password: 'BrandNewPassword123!'
      }

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-email-user',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-email-user' }] },
              邮箱: { email: 'creator@example.com' },
              专属码: { title: [{ plain_text: 'ONE-EMAIL01' }] }
            }
          }
        ]
      })

      const correctHash = crypto.createHash('sha256').update('654321').digest('hex')
      redisClient.get.mockResolvedValue(JSON.stringify({ hash: correctHash, attempts: 0 }))
      hashPasswordScrypt.mockReturnValueOnce('saltReset:newResetDerivedKeyHex')

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          session_token: expect.any(String),
          user_code: 'ONE-EMAIL01',
          message: '密码重置成功'
        })
      )
    })

    it('should delete all candidateOtpKeys on successful reset_with_code to prevent OTP replay', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-123',
            properties: {
              Notion用户ID: { rich_text: [{ plain_text: 'uid-123' }] },
              邮箱: { email: 'user@example.com' },
              专属码: { title: [{ plain_text: 'ONE-8B9C0D' }] }
            }
          }
        ]
      })

      const correctHash = crypto.createHash('sha256').update('123456').digest('hex')
      redisClient.get.mockResolvedValue(JSON.stringify({ hash: correctHash, attempts: 0 }))
      hashPasswordScrypt.mockReturnValueOnce('saltReset:newResetDerivedKeyHex')

      await handler(req, res)

      // Must delete all aliases: email, uid, and user_code
      expect(redisClient.del).toHaveBeenCalledWith('clipper:otp:user@example.com')
      expect(redisClient.del).toHaveBeenCalledWith('clipper:otp:uid-123')
      expect(redisClient.del).toHaveBeenCalledWith('clipper:otp:ONE-8B9C0D')
    })
  })
})

