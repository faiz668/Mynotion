const mockNotionClient = {
  databases: {
    query: jest.fn()
  },
  pages: {
    update: jest.fn().mockResolvedValue({})
  }
}

jest.mock('@notionhq/client', () => ({
  Client: jest.fn().mockImplementation(() => mockNotionClient)
}))

import handler from '@/pages/api/affiliate/withdraw'
import { applyWithdrawalUser, verifyServerToken } from '@/lib/notion-clipper-ledger'

jest.mock('@/lib/notion-clipper-ledger', () => ({
  applyWithdrawalUser: jest.fn(),
  verifyServerToken: jest.fn()
}))

describe('POST /api/affiliate/withdraw', () => {
  let req, res

  beforeEach(() => {
    req = {
      method: 'POST',
      headers: {
        authorization: 'Bearer LIC2.mock.signature'
      },
      body: {
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        user_code: 'ONE-8B9C0D',
        alipay_account: '13800138000',
        real_name: '张三',
        amount: 100,
        password: 'ValidPassword123'
      }
    }
    res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    }
    jest.clearAllMocks()
  })

  it('handles OPTIONS request with CORS headers', async () => {
    req.method = 'OPTIONS'
    await handler(req, res)
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'POST, OPTIONS')
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.end).toHaveBeenCalled()
  })

  it('rejects non-POST methods with 405', async () => {
    req.method = 'GET'
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.json).toHaveBeenCalledWith({ ok: false, error: 'Method Not Allowed' })
  })

  it('rejects missing Authorization header with 401', async () => {
    req.headers = {}
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false, error: '未授权或 Token 无效' }))
  })

  it('submits Alipay withdrawal successfully with default payout_type', async () => {
    applyWithdrawalUser.mockResolvedValueOnce({
      ok: true,
      message: '提现申请已提交，预计 5 个工作日内审核打款',
      withdraw_amount: 100
    })

    await handler(req, res)
    expect(applyWithdrawalUser).toHaveBeenCalledWith({
      userId: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      userCode: 'ONE-8B9C0D',
      payoutType: 'alipay',
      alipayAccount: '13800138000',
      realName: '张三',
      wiseInfo: undefined,
      amount: 100,
      token: 'LIC2.mock.signature',
      password: 'ValidPassword123'
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        message: expect.stringContaining('5 个工作日内审核打款')
      })
    )
  })

  it('rejects with 400 when password is missing or empty', async () => {
    delete req.body.password
    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, error: '请输入提现安全密码' })
    )
    expect(applyWithdrawalUser).not.toHaveBeenCalled()
  })

  it('submits Wise withdrawal successfully with wise_info and payout_type=wise', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D',
      payout_type: 'wise',
      wise_info: {
        recipient_email: 'alex@example.com',
        account_holder_name: 'Alex Mercer',
        currency: 'USD'
      },
      amount: 200,
      password: 'ValidPassword123'
    }

    applyWithdrawalUser.mockResolvedValueOnce({
      ok: true,
      message: '提现申请已提交，预计 5 个工作日内审核打款',
      withdraw_amount: 200
    })

    await handler(req, res)
    expect(applyWithdrawalUser).toHaveBeenCalledWith({
      userId: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      userCode: 'ONE-8B9C0D',
      payoutType: 'wise',
      alipayAccount: undefined,
      realName: undefined,
      wiseInfo: {
        recipient_email: 'alex@example.com',
        account_holder_name: 'Alex Mercer',
        currency: 'USD'
      },
      amount: 200,
      token: 'LIC2.mock.signature',
      password: 'ValidPassword123'
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        message: expect.stringContaining('5 个工作日内审核打款')
      })
    )
  })

  it('submits Wise email payout successfully without any bank code requirements', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D',
      payout_type: 'wise',
      wise_info: {
        mode: 'email',
        recipient_name: 'John Doe',
        recipient_email: 'john@example.com'
      },
      amount: 150,
      password: 'ValidPassword123'
    }

    applyWithdrawalUser.mockResolvedValueOnce({
      ok: true,
      message: '提现申请已提交，预计 5 个工作日内审核打款',
      withdraw_amount: 150
    })

    await handler(req, res)

    expect(applyWithdrawalUser).toHaveBeenCalledWith({
      userId: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      userCode: 'ONE-8B9C0D',
      payoutType: 'wise',
      alipayAccount: undefined,
      realName: undefined,
      wiseInfo: {
        mode: 'email',
        recipient_name: 'John Doe',
        recipient_email: 'john@example.com'
      },
      amount: 150,
      token: 'LIC2.mock.signature',
      password: 'ValidPassword123'
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        withdraw_amount: 150
      })
    )
  })

  it('rejects Wise email payout with 400 when recipient_name is missing', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D',
      payout_type: 'wise',
      wise_info: {
        mode: 'email',
        recipient_name: '',
        recipient_email: 'john@example.com'
      },
      amount: 150,
      password: 'ValidPassword123'
    }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: expect.stringContaining('收款人姓名')
      })
    )
    expect(applyWithdrawalUser).not.toHaveBeenCalled()
  })

  it('rejects Wise email payout with 400 when recipient_email is missing or empty', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D',
      payout_type: 'wise',
      wise_info: {
        mode: 'email',
        recipient_name: 'John Doe',
        recipient_email: ''
      },
      amount: 150,
      password: 'ValidPassword123'
    }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: expect.stringContaining('邮箱')
      })
    )
    expect(applyWithdrawalUser).not.toHaveBeenCalled()
  })

  it('rejects Wise email payout with 400 when recipient_email does not contain @', async () => {
    req.body = {
      user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      user_code: 'ONE-8B9C0D',
      payout_type: 'wise',
      wise_info: {
        mode: 'email',
        recipient_name: 'John Doe',
        recipient_email: 'invalid-email-format'
      },
      amount: 150,
      password: 'ValidPassword123'
    }

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: expect.stringContaining('邮箱')
      })
    )
    expect(applyWithdrawalUser).not.toHaveBeenCalled()
  })

  it('extracts userId and userCode from token when omitted from request body', async () => {
    verifyServerToken.mockReturnValueOnce({
      valid: true,
      userId: 'auto-derived-uid-999',
      userCode: 'ONE-AUTO99'
    })

    req.body = {
      alipay_account: '13999999999',
      real_name: '李四',
      amount: 80,
      password: 'ValidPassword123'
    }

    applyWithdrawalUser.mockResolvedValueOnce({
      ok: true,
      withdraw_amount: 80
    })

    await handler(req, res)

    expect(applyWithdrawalUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'auto-derived-uid-999',
        userCode: 'ONE-AUTO99',
        alipayAccount: '13999999999',
        realName: '李四',
        amount: 80
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('supports nested alipay_info object in request body', async () => {
    req.body = {
      user_id: 'user_123',
      user_code: 'ONE-123456',
      alipay_info: {
        alipay_account: 'nested@alipay.com',
        real_name: '王五'
      },
      amount: 150,
      password: 'ValidPassword123'
    }

    applyWithdrawalUser.mockResolvedValueOnce({
      ok: true,
      withdraw_amount: 150
    })

    await handler(req, res)

    expect(applyWithdrawalUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user_123',
        userCode: 'ONE-123456',
        alipayAccount: 'nested@alipay.com',
        realName: '王五',
        amount: 150
      })
    )
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('handles mutex status error when a pending withdrawal exists', async () => {
    applyWithdrawalUser.mockResolvedValueOnce({
      ok: false,
      error: '当前已有提现申请正在处理中，打款完成后方可发起下一笔'
    })

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: '当前已有提现申请正在处理中，打款完成后方可发起下一笔'
      })
    )
  })

  it('handles business errors from applyWithdrawalUser', async () => {
    applyWithdrawalUser.mockResolvedValueOnce({
      ok: false,
      error: '提现金额 (50 元) 未达到最低起提门槛 100 元'
    })

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: expect.stringContaining('未达到最低起提门槛')
      })
    )
  })

  it('handles unauthorized error from applyWithdrawalUser with 401', async () => {
    applyWithdrawalUser.mockResolvedValueOnce({
      ok: false,
      error: '未授权或 Token 无效'
    })

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: false,
        error: '未授权或 Token 无效'
      })
    )
  })

  it('handles server exceptions with 500', async () => {
    applyWithdrawalUser.mockRejectedValueOnce(new Error('Database error'))

    await handler(req, res)
    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: 'Database error'
    })
  })

  describe('atomic mutex lock concurrency (提现申请正在处理中)', () => {
    const actualLedger = jest.requireActual('@/lib/notion-clipper-ledger')
    const testUid = '27dd872b-594c-81c3-af22-000219f4599f'
    const testCode = actualLedger.deriveUserCode(testUid)
    const validToken = actualLedger.signLicenseToken({
      userId: testUid,
      userCode: testCode,
      status: 'permanent_pro',
      expiresAt: 0
    })

    afterEach(() => {
      if (typeof actualLedger.resetLedgerStateForTest === 'function') {
        actualLedger.resetLedgerStateForTest()
      }
    })

    it('rejects with 400 when Redis NX atomic lock is already held by concurrent request (正在处理中)', async () => {
      const mockRedis = {
        set: jest.fn().mockResolvedValue(null),
        del: jest.fn().mockResolvedValue(1),
        get: jest.fn().mockResolvedValue(null)
      }

      if (typeof actualLedger.setRedisClientForTest === 'function') {
        actualLedger.setRedisClientForTest(mockRedis)
      }

      applyWithdrawalUser.mockImplementation(actualLedger.applyWithdrawalUser)

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: '13800138000',
        real_name: '张三',
        amount: 100,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(mockRedis.set).toHaveBeenCalledWith(
        `lock:withdraw:${testUid}`,
        '1',
        'EX',
        30,
        'NX'
      )
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          error: expect.stringContaining('正在处理中')
        })
      )
    })

    it('releases Redis atomic lock on completion in finally block via del', async () => {
      const mockRedis = {
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1),
        get: jest.fn().mockResolvedValue(null)
      }

      if (typeof actualLedger.setRedisClientForTest === 'function') {
        actualLedger.setRedisClientForTest(mockRedis)
      }

      applyWithdrawalUser.mockImplementation(actualLedger.applyWithdrawalUser)

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: '13800138000',
        real_name: '张三',
        amount: 100,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(mockRedis.del).toHaveBeenCalledWith(`lock:withdraw:${testUid}`)
    })

    it('rejects with 400 when memoryCache lock is already held in fallback mode (正在处理中)', async () => {
      if (typeof actualLedger.setRedisClientForTest === 'function') {
        actualLedger.setRedisClientForTest(null)
      }

      const lockKey = `lock:withdraw:${testUid}`
      if (actualLedger.getMemoryCacheForTest) {
        actualLedger.getMemoryCacheForTest().set(lockKey, { val: '1', exp: Date.now() + 30000 })
      }

      applyWithdrawalUser.mockImplementation(actualLedger.applyWithdrawalUser)

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: '13800138000',
        real_name: '张三',
        amount: 100,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          error: expect.stringContaining('正在处理中')
        })
      )
    })
  })

  describe('bound alipay account security lock during withdrawal', () => {
    const actualLedger = jest.requireActual('@/lib/notion-clipper-ledger')
    const testUid = '27dd872b-594c-81c3-af22-000219f4599f'
    const testCode = actualLedger.deriveUserCode(testUid)
    const validToken = actualLedger.signLicenseToken({
      userId: testUid,
      userCode: testCode,
      status: 'permanent_pro',
      expiresAt: 0
    })
    const validPwdHash = actualLedger.hashPasswordScrypt('ValidPassword123')

    beforeEach(() => {
      process.env.NOTION_CLIPPER_DATABASE_ID = '00000000000000000000000000000000'
      process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
      mockNotionClient.databases.query.mockReset()
      mockNotionClient.pages.update.mockReset()
      mockNotionClient.pages.update.mockResolvedValue({})
      applyWithdrawalUser.mockImplementation(actualLedger.applyWithdrawalUser)
      verifyServerToken.mockImplementation(actualLedger.verifyServerToken)
      if (typeof actualLedger.resetLedgerStateForTest === 'function') {
        actualLedger.resetLedgerStateForTest()
      }
      if (typeof actualLedger.setRedisClientForTest === 'function') {
        actualLedger.setRedisClientForTest(null)
      }
    })

    it('Case A: rejects with require_verify_code when user has bound alipay and inputs a different plaintext account without verify_code', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'attacker@alipay.com',
        real_name: 'Attacker Name',
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          require_verify_code: true,
          is_account_changed: true,
          error: expect.stringContaining('检测到收款账号变动')
        })
      )
      expect(mockNotionClient.pages.update).not.toHaveBeenCalled()
    })

    it('Case A2: allows withdrawal and updates bound alipay when valid verify_code is provided for changed alipay account', async () => {
      const crypto = require('crypto')
      const otpCode = '123456'
      const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex')
      const mockRedis = {
        get: jest.fn().mockImplementation((key) => {
          if (key === `clipper:otp:${testUid}`) {
            return Promise.resolve(JSON.stringify({ hash: otpHash, attempts: 0 }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'new@alipay.com',
        real_name: 'New Name',
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '123456'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_bound_001',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'new@alipay.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'New Name' } }] }
          })
        })
      )
      expect(mockRedis.del).toHaveBeenCalledWith(`clipper:otp:${testUid}`)
    })

    it('Case A3: rejects with 400 when wrong verify_code is provided for changed account', async () => {
      const crypto = require('crypto')
      const otpCode = '123456'
      const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex')
      const mockRedis = {
        get: jest.fn().mockImplementation((key) => {
          if (key === `clipper:otp:${testUid}`) {
            return Promise.resolve(JSON.stringify({ hash: otpHash, attempts: 0 }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'new@alipay.com',
        real_name: 'New Name',
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '999999'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          error: expect.stringContaining('验证码错误')
        })
      )
      expect(mockNotionClient.pages.update).not.toHaveBeenCalled()
    })

    it('Case A4: rejects with 400 when verify_code is expired or not sent for changed account', async () => {
      const mockRedis = {
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'new@alipay.com',
        real_name: 'New Name',
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '123456'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          error: expect.stringContaining('验证码已过期或未发送')
        })
      )
      expect(mockNotionClient.pages.update).not.toHaveBeenCalled()
    })

    it('Case A5: rejects with 400 when verify_code was issued for password reset rather than withdraw (Cross-Scene Protection)', async () => {
      const crypto = require('crypto')
      const otpCode = '123456'
      const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex')
      const mockRedis = {
        get: jest.fn().mockImplementation((key) => {
          if (key === `clipper:otp:${testUid}`) {
            return Promise.resolve(JSON.stringify({ hash: otpHash, scene: 'password', attempts: 0, createdAt: Date.now() }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'hacker@alipay.com',
        real_name: 'Hacker Name',
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '123456'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          error: '验证码业务用途不符，请重新获取'
        })
      )
      expect(mockNotionClient.pages.update).not.toHaveBeenCalled()
    })

    it('Case Wise 1: allows first-time Wise withdrawal and sets bound Wise without verify_code', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_wise_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              Wise收款信息: { rich_text: [] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'First Wise User',
          recipient_email: 'firstwise@example.com'
        },
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_wise_001',
          properties: expect.objectContaining({
            Wise收款信息: {
              rich_text: [
                {
                  type: 'text',
                  text: {
                    content: expect.stringContaining('firstwise@example.com')
                  }
                }
              ]
            }
          })
        })
      )
    })

    it('Case Wise 2: allows repeat Wise withdrawal when info matches existing bound Wise without verify_code', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_wise_002',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              Wise收款信息: {
                rich_text: [
                  {
                    plain_text: JSON.stringify({
                      mode: 'email',
                      recipient_name: 'Existing Wise User',
                      recipient_email: 'existingwise@example.com'
                    })
                  }
                ]
              }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'Existing Wise User',
          recipient_email: 'existingwise@example.com'
        },
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
    })

    it('Case Wise 3: rejects with require_verify_code when Wise recipient changes without verify_code', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_wise_003',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              Wise收款信息: {
                rich_text: [
                  {
                    plain_text: JSON.stringify({
                      mode: 'email',
                      recipient_name: 'Existing Wise User',
                      recipient_email: 'existingwise@example.com'
                    })
                  }
                ]
              }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'Attacker Wise',
          recipient_email: 'attacker@wise.com'
        },
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          require_verify_code: true,
          is_account_changed: true,
          error: expect.stringContaining('检测到收款账号变动')
        })
      )
      expect(mockNotionClient.pages.update).not.toHaveBeenCalled()
    })

    it('Case Wise 4: allows withdrawal and updates Wise info when valid verify_code is provided for changed Wise recipient', async () => {
      const crypto = require('crypto')
      const otpCode = '654321'
      const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex')
      const mockRedis = {
        get: jest.fn().mockImplementation((key) => {
          if (key === `clipper:otp:${testUid}`) {
            return Promise.resolve(JSON.stringify({ hash: otpHash, attempts: 0 }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_wise_004',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              Wise收款信息: {
                rich_text: [
                  {
                    plain_text: JSON.stringify({
                      mode: 'email',
                      recipient_name: 'Existing Wise User',
                      recipient_email: 'existingwise@example.com'
                    })
                  }
                ]
              }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'New Valid Wise User',
          recipient_email: 'newwise@example.com'
        },
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '654321'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_wise_004',
          properties: expect.objectContaining({
            Wise收款信息: {
              rich_text: [
                {
                  type: 'text',
                  text: {
                    content: expect.stringContaining('newwise@example.com')
                  }
                }
              ]
            }
          })
        })
      )
      expect(mockRedis.del).toHaveBeenCalledWith(`clipper:otp:${testUid}`)
    })

    it('Case B: allows withdrawal and locks bound alipay & name to existing record when input is masked or exact match', async () => {
      // B1: Masked match
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_002',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'ori***@alipay.com',
        real_name: 'New Name Attempt',
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_bound_002',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'original@alipay.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'Original Name' } }] }
          })
        })
      )

      // B2: Exact match
      jest.clearAllMocks()
      if (typeof actualLedger.resetLedgerStateForTest === 'function') {
        actualLedger.resetLedgerStateForTest()
      }
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_bound_003',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'original@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Original Name' }] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'original@alipay.com',
        real_name: 'New Name Attempt',
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }))
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_bound_003',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'original@alipay.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'Original Name' } }] }
          })
        })
      )
    })

    it('Case C: allows withdrawal and sets bound alipay & name for first-time withdrawal when !existingAlipay', async () => {
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_first_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [] },
              真实姓名: { rich_text: [] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        alipay_account: 'first@alipay.com',
        real_name: 'First User',
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          withdraw_amount: 50
        })
      )
      expect(mockNotionClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'page_user_first_001',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'first@alipay.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'First User' } }] }
          })
        })
      )
    })

    it('Case Cross-Channel 1: user with bound Alipay attempting new Wise withdrawal requires verify_code', async () => {
      // Rejects without verify_code
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_cross_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'existing@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Existing Name' }] },
              Wise收款信息: { rich_text: [] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'John Doe',
          recipient_email: 'john@example.com'
        },
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          require_verify_code: true
        })
      )

      // Succeeds with valid verify_code
      jest.clearAllMocks()
      if (typeof actualLedger.resetLedgerStateForTest === 'function') {
        actualLedger.resetLedgerStateForTest()
      }
      const crypto = require('crypto')
      const otpHash1 = crypto.createHash('sha256').update('654321').digest('hex')
      const mockRedis1 = {
        get: jest.fn().mockImplementation((k) => {
          if (k.includes('otp')) {
            return Promise.resolve(JSON.stringify({ hash: otpHash1, attempts: 0 }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis1)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_cross_001',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [{ plain_text: 'existing@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Existing Name' }] },
              Wise收款信息: { rich_text: [] }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'wise',
        wise_info: {
          mode: 'email',
          recipient_name: 'John Doe',
          recipient_email: 'john@example.com'
        },
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '654321'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          withdraw_amount: 50
        })
      )
    })

    it('Case Cross-Channel 2: user with bound Wise attempting new Alipay withdrawal requires verify_code', async () => {
      // Rejects without verify_code
      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_cross_002',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [] },
              真实姓名: { rich_text: [] },
              Wise收款信息: {
                rich_text: [{ plain_text: JSON.stringify({ mode: 'email', recipient_email: 'existing@example.com' }) }]
              }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'alipay',
        alipay_account: 'new@alipay.com',
        real_name: 'New Name',
        amount: 50,
        password: 'ValidPassword123'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: false,
          require_verify_code: true
        })
      )

      // Succeeds with valid verify_code
      jest.clearAllMocks()
      if (typeof actualLedger.resetLedgerStateForTest === 'function') {
        actualLedger.resetLedgerStateForTest()
      }
      const crypto2 = require('crypto')
      const otpHash2 = crypto2.createHash('sha256').update('789012').digest('hex')
      const mockRedis2 = {
        get: jest.fn().mockImplementation((k) => {
          if (k.includes('otp')) {
            return Promise.resolve(JSON.stringify({ hash: otpHash2, attempts: 0 }))
          }
          return Promise.resolve(null)
        }),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1)
      }
      actualLedger.setRedisClientForTest(mockRedis2)

      mockNotionClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page_user_cross_002',
            properties: {
              返佣余额: { number: 100 },
              提现密码: { rich_text: [{ plain_text: validPwdHash }] },
              支付宝账号: { rich_text: [] },
              真实姓名: { rich_text: [] },
              Wise收款信息: {
                rich_text: [{ plain_text: JSON.stringify({ mode: 'email', recipient_email: 'existing@example.com' }) }]
              }
            }
          }
        ]
      })

      req.headers.authorization = `Bearer ${validToken}`
      req.body = {
        user_id: testUid,
        user_code: testCode,
        payout_type: 'alipay',
        alipay_account: 'new@alipay.com',
        real_name: 'New Name',
        amount: 50,
        password: 'ValidPassword123',
        verify_code: '789012'
      }

      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          withdraw_amount: 50
        })
      )
    })
  })
})


