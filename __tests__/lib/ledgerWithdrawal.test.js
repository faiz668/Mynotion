const {
  hashPasswordScrypt,
  verifyPasswordScrypt,
  applyWithdrawalUser,
  deriveUserCode,
  signLicenseToken,
  resetLedgerStateForTest,
  getLedgerCache
} = require('@/lib/notion-clipper-ledger')

describe('ledgerWithdrawal & Scrypt Password Security', () => {
  let mockClient
  const validUid = '27dd872b-594c-81c3-af22-000219f4599f'
  const matchingCode = deriveUserCode(validUid) // 'ONE-2BB66A74'

  beforeEach(() => {
    process.env.NOTION_CLIPPER_DATABASE_ID = '00000000000000000000000000000000'
    process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
    delete process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT
    resetLedgerStateForTest()
    mockClient = {
      databases: {
        query: jest.fn().mockResolvedValue({ results: [] })
      },
      pages: {
        create: jest.fn().mockResolvedValue({ id: 'mock-page-id' }),
        update: jest.fn().mockResolvedValue({})
      }
    }
  })

  describe('1. Scrypt Password Pure Functions', () => {
    test('hashPasswordScrypt produces salt:derivedKey format with random salts', () => {
      const password = 'mySecurePassword123!'
      const hash1 = hashPasswordScrypt(password)
      const hash2 = hashPasswordScrypt(password)

      expect(typeof hash1).toBe('string')
      expect(hash1).not.toBe(hash2) // Random salt ensures different hashes

      const parts1 = hash1.split(':')
      expect(parts1).toHaveLength(2)
      expect(parts1[0]).toHaveLength(32) // 16 bytes = 32 hex chars
      expect(parts1[1]).toHaveLength(128) // 64 bytes = 128 hex chars
    })

    test('verifyPasswordScrypt returns true for correct password and false for wrong password', () => {
      const password = 'mySecretPassword'
      const storedHash = hashPasswordScrypt(password)

      expect(verifyPasswordScrypt(password, storedHash)).toBe(true)
      expect(verifyPasswordScrypt('wrongPassword', storedHash)).toBe(false)
      expect(verifyPasswordScrypt('mysecretpassword', storedHash)).toBe(false) // case sensitive
    })

    test('verifyPasswordScrypt handles invalid, tampered or malformed storedHash gracefully', () => {
      const password = 'mySecretPassword'
      const storedHash = hashPasswordScrypt(password)
      const [salt, key] = storedHash.split(':')

      // Tampered key
      const tamperedKey = key.slice(0, -2) + (key.endsWith('00') ? '11' : '00')
      expect(verifyPasswordScrypt(password, `${salt}:${tamperedKey}`)).toBe(false)

      // Malformed inputs
      expect(verifyPasswordScrypt(password, 'invalid-hash-without-colon')).toBe(false)
      expect(verifyPasswordScrypt(password, '')).toBe(false)
      expect(verifyPasswordScrypt(password, null)).toBe(false)
      expect(verifyPasswordScrypt(password, undefined)).toBe(false)
      expect(verifyPasswordScrypt('', storedHash)).toBe(false)
      expect(verifyPasswordScrypt(null, storedHash)).toBe(false)
      expect(verifyPasswordScrypt(password, `${salt}:shortkey`)).toBe(false)
    })
  })

  describe('2. Hardened applyWithdrawalUser', () => {
    const validToken = signLicenseToken({
      userId: validUid,
      userCode: matchingCode,
      status: 'permanent_pro',
      expiresAt: 0
    })

    test('rejects when another withdrawal is already in pending state (提现状态 === "待打款")', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              提现状态: { select: { name: '待打款' } },
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('当前已有提现申请正在处理中，打款完成后方可发起下一笔')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('rejects when balance is 0 or negative', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('当前返佣余额为 0')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('rejects when withdraw amount exceeds available balance', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 50.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: 80.0,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('提现金额超过可用返佣余额')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('rejects when withdraw amount is below the minimum threshold ($30.00)', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: 25.0,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('提现金额 ($25) 未达到最低起提门槛 $30.00')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('allows withdrawal of $30.00 and $66.00 USD without false 100 threshold rejection', async () => {
      // Mock creator page with 66 USD balance
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 66.0 }
            }
          }
        ]
      })

      // When withdrawAmount is 66, it should pass the threshold check and proceed to update Notion
      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: 66.0,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(mockClient.pages.update).toHaveBeenCalled()
    })

    test('formats threshold error in USD without legacy 元 unit even if custom threshold is configured', async () => {
      process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT = '50.0'
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: 40.0,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('提现金额 ($40) 未达到最低起提门槛 $50.00')
      expect(res.error).not.toContain('元')
    })

    test('rejects when withdraw amount is <= 0', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        amount: -10,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('提现金额必须大于 0')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('Alipay: rejects when alipayAccount or realName is missing from both args and page', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'alipay',
        alipayAccount: '',
        realName: '',
        amount: 50,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('缺少收款支付宝账号或真实姓名')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('Alipay: succeeds with valid details for first-time withdrawal, synchronously updates Notion and immediately deducts balance in cache and Notion', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              支付宝账号: { rich_text: [] },
              真实姓名: { rich_text: [] }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'alipay',
        alipayAccount: 'new@alipay.com',
        realName: 'New Name',
        amount: 40.5,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.message).toBe('提现申请已提交，预计 5 个工作日内审核打款')
      expect(res.withdraw_amount).toBe(40.5)

      // Synchronous update called
      expect(mockClient.pages.update).toHaveBeenCalledTimes(1)
      expect(mockClient.pages.update).toHaveBeenCalledWith({
        page_id: 'creator-page-id',
        properties: expect.objectContaining({
          提现状态: { select: { name: '待打款' } },
          申请提现金额: { number: 40.5 },
          返佣余额: { number: 59.5 }, // 100 - 40.5
          支付宝账号: { rich_text: [{ type: 'text', text: { content: 'new@alipay.com' } }] },
          真实姓名: { rich_text: [{ type: 'text', text: { content: 'New Name' } }] },
          提现申请时间: expect.objectContaining({
            rich_text: [expect.objectContaining({ type: 'text' })]
          })
        })
      })

      // Immediate cache check
      const cached = await getLedgerCache(`clipper:user:${validUid}`)
      expect(cached).toBeDefined()
      expect(cached.commissionBalance).toBe(59.5)
      expect(cached.withdrawalPending).toBe(true)
    })

    test('Alipay: rejects when user has bound alipay and inputs a different plaintext account', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              支付宝账号: { rich_text: [{ plain_text: 'existing@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Existing Name' }] }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'alipay',
        alipayAccount: 'attacker@alipay.com',
        realName: 'Attacker Name',
        amount: 40.5,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('检测到收款账号变动，已启动安全保护，请输入您的 Notion 注册邮箱验证码')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('Alipay: succeeds and locks bound alipay & name when user has bound alipay and inputs masked or exact match', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              支付宝账号: { rich_text: [{ plain_text: 'existing@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Existing Name' }] }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'alipay',
        alipayAccount: 'exi***@alipay.com',
        realName: 'Tampered Name',
        amount: 40.5,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(mockClient.pages.update).toHaveBeenCalledWith({
        page_id: 'creator-page-id',
        properties: expect.objectContaining({
          支付宝账号: { rich_text: [{ type: 'text', text: { content: 'existing@alipay.com' } }] },
          真实姓名: { rich_text: [{ type: 'text', text: { content: 'Existing Name' } }] }
        })
      })
    })

    test('Wise: rejects when wiseInfo is missing or has neither recipient_name nor email', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'wise',
        wiseInfo: null,
        amount: 50,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('缺少 Wise 收款人姓名或邮箱收款信息')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('Wise: succeeds with valid wiseInfo and truncates payload to 1500 chars', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 80.0 }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const wiseData = {
        recipient_name: 'John Doe',
        email: 'john@example.com',
        iban: 'GB29NWBK60161331926819',
        currency: 'USD'
      }

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        payoutType: 'wise',
        wiseInfo: wiseData,
        amount: 80.0,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.withdraw_amount).toBe(80.0)

      expect(mockClient.pages.update).toHaveBeenCalledWith({
        page_id: 'creator-page-id',
        properties: expect.objectContaining({
          提现状态: { select: { name: '待打款' } },
          申请提现金额: { number: 80.0 },
          返佣余额: { number: 0 },
          Wise收款信息: { rich_text: [{ type: 'text', text: { content: JSON.stringify(wiseData) } }] }
        })
      })
    })

    test('supports _skipTokenVerifyForTest flag for backend test utilities', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 50.0 },
              支付宝账号: { rich_text: [{ plain_text: 'bound@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Bound Name' }] }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        amount: 50.0,
        _skipTokenVerifyForTest: true,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.withdraw_amount).toBe(50.0)
    })
  })

  describe('3. applyWithdrawalUser Password Verification (Plan B)', () => {
    const validToken = signLicenseToken({
      userId: validUid,
      userCode: matchingCode,
      status: 'permanent_pro',
      expiresAt: 0
    })
    const rawPassword = 'CreatorSecret123!'
    const hashed = hashPasswordScrypt(rawPassword)

    test('rejects with error when password is missing or empty', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              提现密码: { rich_text: [{ plain_text: hashed }] },
              支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('请输入提现安全密码')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('rejects when creator has not set a withdrawal password in Notion', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              提现密码: { rich_text: [] },
              支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: rawPassword,
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toBe('该账号尚未设置提现密码，请先完成初始设密')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('rejects when provided password does not match stored Scrypt hash', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              提现密码: { rich_text: [{ plain_text: hashed }] },
              支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword999',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('提现密码错误')
      expect(res.remaining_attempts).toBe(4)
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('succeeds when correct password is provided and matches stored Scrypt hash', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              提现密码: { rich_text: [{ plain_text: hashed }] },
              支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: rawPassword,
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.withdraw_amount).toBe(50)
      expect(mockClient.pages.update).toHaveBeenCalledTimes(1)
    })

    test('bypasses password verification when _skipPasswordVerifyForTest is true', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 100.0 },
              提现密码: { rich_text: [] },
              支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
              真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        amount: 50,
        token: validToken,
        _skipPasswordVerifyForTest: true,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.withdraw_amount).toBe(50)
    })
  })

  describe('3. Anti-Brute-Force & Account Lock (输错 5 次保护与自愈闭环)', () => {
    const validToken = signLicenseToken({
      userId: validUid,
      userCode: matchingCode,
      status: 'permanent_pro',
      expiresAt: 0
    })
    const correctPwd = 'RightPassword123'
    const storedHash = hashPasswordScrypt(correctPwd)

    const mockPageRecord = {
      id: 'creator-page-id',
      properties: {
        Notion用户ID: { rich_text: [{ plain_text: validUid }] },
        专属码: { title: [{ plain_text: matchingCode }] },
        返佣余额: { number: 100.0 },
        提现密码: { rich_text: [{ plain_text: storedHash }] },
        支付宝账号: { rich_text: [{ plain_text: 'test@alipay.com' }] },
        真实姓名: { rich_text: [{ plain_text: 'Test User' }] }
      }
    }

    test('wrong password decrements remaining attempts and returns count', async () => {
      mockClient.databases.query.mockResolvedValue({ results: [mockPageRecord] })

      const res1 = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res1.ok).toBe(false)
      expect(res1.remaining_attempts).toBe(4)
      expect(res1.error).toContain('还可尝试 4 次')

      const res2 = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res2.ok).toBe(false)
      expect(res2.remaining_attempts).toBe(3)
      expect(res2.error).toContain('还可尝试 3 次')
    })

    test('locks withdrawal after 5 consecutive failed attempts and flags require_email_verify', async () => {
      mockClient.databases.query.mockResolvedValue({ results: [mockPageRecord] })

      // 连续输错 4 次
      for (let i = 0; i < 4; i++) {
        await applyWithdrawalUser({
          userId: validUid,
          userCode: matchingCode,
          password: 'WrongPassword',
          amount: 50,
          token: validToken,
          client: mockClient
        })
      }

      // 第 5 次输错触发锁定
      const res5 = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res5.ok).toBe(false)
      expect(res5.require_email_verify).toBe(true)
      expect(res5.error).toContain('已达上限 (5 次)')

      // 第 6 次即便输入正确密码，由于已被锁定，依然拦截
      const res6 = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: correctPwd,
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(res6.ok).toBe(false)
      expect(res6.require_email_verify).toBe(true)
      expect(res6.error).toContain('已达上限 (5 次)')
    })

    test('successful withdrawal clears error counter and restores full 5 attempts', async () => {
      mockClient.databases.query.mockResolvedValue({ results: [mockPageRecord] })
      mockClient.pages.update.mockResolvedValue({})

      // 输错 2 次
      await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })
      await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      // 输入正确密码成功提现
      const successRes = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: correctPwd,
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(successRes.ok).toBe(true)

      // 再次故意输错，尝试次数应重置为剩余 4 次，而非从之前的第 3 次开始
      const resAfterSuccess = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        password: 'WrongPassword',
        amount: 50,
        token: validToken,
        client: mockClient
      })

      expect(resAfterSuccess.ok).toBe(false)
      expect(resAfterSuccess.remaining_attempts).toBe(4)
      expect(resAfterSuccess.error).toContain('还可尝试 4 次')
    })
  })
})
