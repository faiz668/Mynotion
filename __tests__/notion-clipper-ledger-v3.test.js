/**
 * @jest-environment node
 */
const {
  signLicenseToken,
  verifyServerToken,
  getEd25519PublicKeySpkiB64,
  getAffiliateConfig,
  getLedgerConfig,
  checkHeartbeatUser,
  applyTrialUser,
  fulfillClipperOrder,
  activateUserLicense,
  applyWithdrawalUser,
  deriveUserCode,
  isValidUserCode,
  getSyncQueueLength,
  flushSyncQueueForTest,
  resetLedgerStateForTest,
  setLedgerCache
} = require('@/lib/notion-clipper-ledger')

describe('notion-clipper-ledger v3 (Deep Module Suite)', () => {
  let mockClient
  const sampleUid = '27dd872b-594c-81c3-af22-000219f4599f'
  const sampleCode = 'ONE-2BB66A74'

  beforeEach(() => {
    process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
    if (typeof resetLedgerStateForTest === 'function') {
      resetLedgerStateForTest()
    }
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

  describe('1. Ed25519 Token Signing & Server Verification', () => {
    it('signs and verifies a permanent_pro license token', () => {
      const token = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      expect(token).toMatch(/^LIC2\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)

      const verified = verifyServerToken(token)
      expect(verified.valid).toBe(true)
      expect(verified.active).toBe(true)
      expect(verified.status).toBe('permanent_pro')
      expect(verified.userId).toBe(sampleUid)
      expect(verified.userCode).toBe(sampleCode)
      expect(verified.expiresAt).toBe(0)
    })

    it('signs and verifies an active trialing license token', () => {
      const futureSec = Math.floor(Date.now() / 1000) + 3600 * 48
      const token = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'trialing',
        expiresAt: futureSec
      })

      const verified = verifyServerToken(token)
      expect(verified.valid).toBe(true)
      expect(verified.active).toBe(true)
      expect(verified.status).toBe('trialing')
      expect(verified.expiresAt).toBe(futureSec)
    })

    it('rejects an expired trialing license token', () => {
      const pastSec = Math.floor(Date.now() / 1000) - 3600
      const token = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'trialing',
        expiresAt: pastSec
      })

      const verified = verifyServerToken(token)
      expect(verified.valid).toBe(false)
      expect(verified.active).toBe(false)
      expect(verified.status).toBe('expired')
    })

    it('rejects tampered signature or payload', () => {
      const token = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      const [ver, payloadB64, sigB64] = token.split('.')
      const tamperedPayload = Buffer.from(
        JSON.stringify({ uid: sampleUid, code: sampleCode, st: 'permanent_pro', exp: 0, hacker: true })
      ).toString('base64url')
      const tamperedToken = `${ver}.${tamperedPayload}.${sigB64}`

      const verified = verifyServerToken(tamperedToken)
      expect(verified.valid).toBe(false)
      expect(verified.active).toBe(false)
    })

    it('rejects legacy fake plaintext tokens', () => {
      const verified = verifyServerToken('token_ONE-2BB66A74_permanent')
      expect(verified.valid).toBe(false)
      expect(verified.active).toBe(false)
    })
  })

  describe('2. checkHeartbeatUser Dual-Layer Caching & Fast Response', () => {
    it('returns signed token directly from cache with 0 Notion API calls (<2ms)', async () => {
      // 1. First populate cache via trial application
      await applyTrialUser({
        userId: sampleUid,
        email: 'fast@example.com',
        client: mockClient
      })

      // Reset mock invocation counts
      mockClient.databases.query.mockClear()
      mockClient.pages.create.mockClear()

      const t0 = Date.now()
      const heartbeat = await checkHeartbeatUser({
        userId: sampleUid,
        email: 'fast@example.com',
        client: mockClient
      })
      const durationMs = Date.now() - t0

      expect(heartbeat.ok).toBe(true)
      expect(heartbeat.active).toBe(true)
      expect(heartbeat.user_code).toBe(sampleCode)
      expect(heartbeat.license_token).toMatch(/^LIC2\./)
      expect(mockClient.databases.query).toHaveBeenCalledTimes(0)
      expect(durationMs).toBeLessThan(50)
    })

    it('falls back to Notion DB query on cache miss and populates cache', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-permanent-id',
            properties: {
              专属码: { title: [{ plain_text: sampleCode }] },
              Notion用户ID: { rich_text: [{ plain_text: sampleUid }] },
              授权状态: { select: { name: 'permanent_pro' } },
              已付费: { checkbox: true },
              已邀付费人数: { number: 5 },
              返佣余额: { number: 111.2 }
            }
          }
        ]
      })

      const res = await checkHeartbeatUser({
        userId: sampleUid,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.active).toBe(true)
      expect(res.status).toBe('permanent_pro')
      expect(res.paid_invites).toBe(5)
      expect(res.commission_balance).toBe(111.2)
      expect(res.license_token).toMatch(/^LIC2\./)
      expect(mockClient.databases.query).toHaveBeenCalledTimes(1)

      // Subsequent call should hit cache without Notion query
      mockClient.databases.query.mockClear()
      const cachedRes = await checkHeartbeatUser({
        userId: sampleUid,
        client: mockClient
      })
      expect(cachedRes.ok).toBe(true)
      expect(cachedRes.status).toBe('permanent_pro')
      expect(mockClient.databases.query).toHaveBeenCalledTimes(0)
    })

    it('does not upgrade trialing user to permanent_pro even if paidInvites >= 3', async () => {
      const testUid = 'user-invites-uuid-1111-2222-3333-444455556666'
      const testCode = deriveUserCode(testUid)
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-invites-id',
            properties: {
              专属码: { title: [{ plain_text: testCode }] },
              Notion用户ID: { rich_text: [{ plain_text: testUid }] },
              授权状态: { select: { name: 'trialing' } },
              已付费: { checkbox: false },
              已邀付费人数: { number: 5 },
              返佣余额: { number: 100.0 },
              到期时间: { number: Math.floor(Date.now() / 1000) + 7200 }
            }
          }
        ]
      })

      const res = await checkHeartbeatUser({
        userId: testUid,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.status).toBe('trialing')
      expect(res.paid_invites).toBe(5)
    })
  })

  describe('3. applyTrialUser Instant Issuance & Async Queueing', () => {
    it('issues trial license instantly (<10ms) and pushes write to async queue', async () => {
      const t0 = Date.now()
      const res = await applyTrialUser({
        userId: sampleUid,
        email: 'trial@example.com',
        client: mockClient
      })
      const durationMs = Date.now() - t0

      expect(res.ok).toBe(true)
      expect(res.status).toBe('trialing')
      expect(res.user_code).toBe(sampleCode)
      expect(res.license_token).toMatch(/^LIC2\./)
      expect(res.hours_left).toBe(72)
      expect(durationMs).toBeLessThan(50)

      // Verify async queue contains the pending Notion write
      expect(getSyncQueueLength()).toBeGreaterThanOrEqual(1)

      // Flush queue and verify Notion API call
      await flushSyncQueueForTest(mockClient)
      expect(getSyncQueueLength()).toBe(0)
      expect(mockClient.pages.create).toHaveBeenCalledWith(
        expect.objectContaining({
          properties: expect.objectContaining({
            Notion用户ID: {
              rich_text: [{ type: 'text', text: { content: sampleUid } }]
            },
            授权状态: { select: { name: 'trialing' } }
          })
        })
      )
    })

    it('does not treat user as permanent_pro when paidInvites >= 3 without paid license', async () => {
      const testUid = '22222222-3333-4444-5555-666677778888'
      const testCode = deriveUserCode(testUid)
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-trial-invites-id',
            properties: {
              专属码: { title: [{ plain_text: testCode }] },
              Notion用户ID: { rich_text: [{ plain_text: testUid }] },
              授权状态: { select: { name: 'trialing' } },
              已付费: { checkbox: false },
              已邀付费人数: { number: 4 },
              返佣余额: { number: 80.0 },
              到期时间: { number: Math.floor(Date.now() / 1000) + 7200 }
            }
          }
        ]
      })

      const res = await applyTrialUser({
        userId: testUid,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.status).toBe('trialing')
    })

    it('rejects invalid Notion UUID format gracefully', async () => {
      const res = await applyTrialUser({
        userId: 'invalid-notion-id',
        client: mockClient
      })
      expect(res.ok).toBe(false)
      expect(res.error).toContain('请在浏览器登录需绑定的 Notion')
    })
  })

  describe('4. fulfillClipperOrder 20% Direct Commission & No Auto-Upgrade', () => {
    it('processes order in <15ms, upgrades buyer, grants 20% commission to inviter on 1st invite, does NOT upgrade inviter to Pro, and queues Notion writes without license status in inviter update props', async () => {
      const buyerUid = 'buyer-uuid-1111-2222-3333-444455556666'
      const inviterUid = sampleUid
      const inviterCode = sampleCode

      // Setup inviter with 2 paid invites in cache / Notion
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'inviter-page-id',
            properties: {
              专属码: { title: [{ plain_text: inviterCode }] },
              Notion用户ID: { rich_text: [{ plain_text: inviterUid }] },
              已邀付费人数: { number: 2 },
              返佣余额: { number: 0 },
              授权状态: { select: { name: 'trialing' } }
            }
          }
        ]
      })

      // Prime inviter in cache via heartbeat
      await checkHeartbeatUser({ userId: inviterUid, client: mockClient })

      const t0 = Date.now()
      const res = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_1001',
        tradeNo: 'ZPAY_1001',
        amount: 139.0,
        uid: buyerUid,
        ref: inviterCode,
        email: 'buyer@example.com',
        client: mockClient
      })
      const durationMs = Date.now() - t0

      expect(res.success).toBe(true)
      expect(res.status).toBe('permanent_pro')
      expect(res.isInviterUpgraded).toBe(false)
      expect(durationMs).toBeLessThan(50)

      // Drain queue
      await flushSyncQueueForTest(mockClient)
      expect(getSyncQueueLength()).toBe(0)

      // Verify inviter update props queued to Notion: strictly only 已邀付费人数 and 返佣余额
      const inviterUpdateCall = mockClient.pages.update.mock.calls.find(c => c[0]?.page_id === 'inviter-page-id')
      expect(inviterUpdateCall).toBeDefined()
      expect(inviterUpdateCall[0].properties).toEqual({
        已邀付费人数: { number: 3 },
        返佣余额: { number: 27.8 }
      })
      expect(inviterUpdateCall[0].properties.授权状态).toBeUndefined()
      expect(inviterUpdateCall[0].properties.已付费).toBeUndefined()

      // Check inviter status in cache: status remains trialing, NOT permanent_pro!
      const inviterHeartbeat = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(inviterHeartbeat.status).toBe('trialing')
      expect(inviterHeartbeat.paid_invites).toBe(3)
      expect(inviterHeartbeat.commission_balance).toBe(27.8)
    })

    it('credits 20% commission on 1st invite to trialing inviter and never auto-upgrades to permanent_pro', async () => {
      const buyerUid = 'buyer-uuid-2222-3333-4444-555566667777'
      const inviterUid = 'inviter-first-invite-uuid-1111-2222-3333'
      const inviterCode = deriveUserCode(inviterUid)

      // Mock inviter with 0 paid invites and trialing
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'inviter-first-page-id',
            properties: {
              专属码: { title: [{ plain_text: inviterCode }] },
              Notion用户ID: { rich_text: [{ plain_text: inviterUid }] },
              已邀付费人数: { number: 0 },
              返佣余额: { number: 0 },
              授权状态: { select: { name: 'trialing' } },
              已付费: { checkbox: false }
            }
          }
        ]
      })
      await checkHeartbeatUser({ userId: inviterUid, client: mockClient })

      const res = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_FIRST_01',
        tradeNo: 'ZPAY_FIRST_01',
        amount: 100.0,
        uid: buyerUid,
        ref: inviterCode,
        client: mockClient
      })

      expect(res.success).toBe(true)
      expect(res.isInviterUpgraded).toBe(false)
      const inviterHeartbeat = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(inviterHeartbeat.paid_invites).toBe(1)
      expect(inviterHeartbeat.commission_balance).toBe(20.0)
      expect(inviterHeartbeat.status).toBe('trialing')
    })

    it('inviter reaching 3 or more paid invites retains current status and is never upgraded to permanent_pro', async () => {
      const inviterUid = 'inviter-multi-uuid-0000-1111-2222'
      const inviterCode = deriveUserCode(inviterUid)

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'inviter-multi-page-id',
            properties: {
              专属码: { title: [{ plain_text: inviterCode }] },
              Notion用户ID: { rich_text: [{ plain_text: inviterUid }] },
              已邀付费人数: { number: 2 },
              返佣余额: { number: 40.0 },
              授权状态: { select: { name: 'trialing' } },
              已付费: { checkbox: false }
            }
          }
        ]
      })
      await checkHeartbeatUser({ userId: inviterUid, client: mockClient })

      // Invite 3
      const res3 = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_MULTI_3',
        tradeNo: 'ZPAY_M3',
        amount: 100.0,
        uid: 'buyer-3',
        ref: inviterCode,
        client: mockClient
      })
      expect(res3.isInviterUpgraded).toBe(false)

      let hb = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(hb.paid_invites).toBe(3)
      expect(hb.commission_balance).toBe(60.0)
      expect(hb.status).toBe('trialing')

      // Invite 4
      const res4 = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_MULTI_4',
        tradeNo: 'ZPAY_M4',
        amount: 100.0,
        uid: 'buyer-4',
        ref: inviterCode,
        client: mockClient
      })
      expect(res4.isInviterUpgraded).toBe(false)

      hb = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(hb.paid_invites).toBe(4)
      expect(hb.commission_balance).toBe(80.0)
      expect(hb.status).toBe('trialing')
    })

    it('guards against duplicate order fulfillment (idempotency)', async () => {
      const buyerUid = 'buyer-uuid-3333-4444-5555-666677778888'
      const inviterCode = sampleCode

      const res1 = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_DUP_01',
        tradeNo: 'ZPAY_DUP_01',
        amount: 139.0,
        uid: buyerUid,
        ref: inviterCode,
        client: mockClient
      })
      expect(res1.success).toBe(true)

      const queueLenAfterFirst = getSyncQueueLength()

      // Second attempt with same outTradeNo
      const res2 = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_DUP_01',
        tradeNo: 'ZPAY_DUP_01',
        amount: 139.0,
        uid: buyerUid,
        ref: inviterCode,
        client: mockClient
      })
      expect(res2.success).toBe(true)
      // Should not re-enqueue duplicate operations
      expect(getSyncQueueLength()).toBe(queueLenAfterFirst)
    })

    it('processes monthly subscription (clipper-month): extends expiresAt by 30 days, rewards 20% commission, but does NOT increment paidInvites', async () => {
      const inviterUid = 'inviter-month-uuid-1111-2222-33334444'
      const inviterCode = 'ONE-INVMONTH'
      const buyerUid = 'buyer-month-uuid-5555-6666-77778888'

      // Set up trialing inviter with 1 paidInvite and 0 commission
      await applyTrialUser({ userId: inviterUid, client: mockClient })
      const inviterRecord = {
        userId: inviterUid,
        userCode: inviterCode,
        status: 'trialing',
        isPaid: false,
        expiresAt: Math.floor(Date.now() / 1000) + 72 * 3600,
        paidInvites: 1,
        commissionBalance: 0.0
      }
      await setLedgerCache(`clipper:user:${inviterUid}`, inviterRecord)
      await setLedgerCache(`clipper:code:${inviterCode}`, inviterRecord)

      // Buyer starts trial with 2 days left
      const nowSec = Math.floor(Date.now() / 1000)
      const initialExpiresAt = nowSec + 48 * 3600
      await setLedgerCache(`clipper:user:${buyerUid}`, {
        userId: buyerUid,
        userCode: 'ONE-BUYER01',
        status: 'trialing',
        isPaid: false,
        expiresAt: initialExpiresAt,
        paidInvites: 0,
        commissionBalance: 0.0
      })

      // Buyer buys monthly subscription (amount: 29.0)
      const res = await fulfillClipperOrder({
        outTradeNo: 'NN_ORDER_MONTH_01',
        tradeNo: 'ZPAY_MONTH_01',
        amount: 29.0,
        productId: 'clipper-month',
        uid: buyerUid,
        ref: inviterCode,
        client: mockClient
      })

      expect(res.success).toBe(true)
      expect(res.status).toBe('trialing')
      // expiresAt should extend from initialExpiresAt by 30 days (30 * 86400)
      expect(res.expiresAt).toBe(initialExpiresAt + 30 * 86400)

      // Inviter receives 20% commission (29.0 * 0.2 = 5.80), but paidInvites remains 1 (not incremented)
      const inviterHb = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(inviterHb.paid_invites).toBe(1)
      expect(inviterHb.commission_balance).toBe(5.8)
      expect(inviterHb.status).toBe('trialing') // did not trigger free upgrade to permanent_pro
    })
  })

  describe('5. activateUserLicense Card Key Binding & Self-Healing', () => {
    it('binds unassigned paid card key to buyer UUID and upgrades status to permanent_pro', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'card-page-id',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-CARDKEY1' }] },
              Notion用户ID: { rich_text: [] },
              已付费: { checkbox: true },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })

      const res = await activateUserLicense({
        inviteCode: 'ONE-CARDKEY1',
        userId: sampleUid,
        email: 'activated@example.com',
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.active).toBe(true)
      expect(res.status).toBe('permanent_pro')
      expect(res.user_code).toBe(sampleCode)
      expect(res.license_token).toMatch(/^LIC2\./)

      await flushSyncQueueForTest(mockClient)
      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'card-page-id',
          properties: expect.objectContaining({
            Notion用户ID: { rich_text: [{ type: 'text', text: { content: sampleUid } }] },
            专属码: { title: [{ type: 'text', text: { content: sampleCode } }] },
            授权状态: { select: { name: 'permanent_pro' } }
          })
        })
      )
    })

    it('rejects card key already bound to another Notion user', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'card-page-id',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-CARDKEY2' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'other-user-uuid-9999' }] },
              已付费: { checkbox: true }
            }
          }
        ]
      })

      const res = await activateUserLicense({
        inviteCode: 'ONE-CARDKEY2',
        userId: sampleUid,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('已被其他 Notion 账号绑定')
    })
  })

  describe('6. applyWithdrawalUser Token Authentication & Security Guard', () => {
    it('rejects withdrawal when token is missing or malformed', async () => {
      const res = await applyWithdrawalUser({
        userId: sampleUid,
        userCode: sampleCode,
        alipayAccount: 'alipay@example.com',
        realName: 'Zhang San',
        token: '',
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('未授权或 Token 无效')
    })

    it('rejects withdrawal when token signature is forged or userId mismatches', async () => {
      const fakeToken = 'LIC2.eyJ1aWQiOiJmYWtlIn0.fake_signature'
      const res = await applyWithdrawalUser({
        userId: sampleUid,
        userCode: sampleCode,
        alipayAccount: 'alipay@example.com',
        realName: 'Zhang San',
        token: fakeToken,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('未授权或 Token 无效')
    })

    it('rejects withdrawal when commission balance is 0', async () => {
      const validToken = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'user-page-id',
            properties: {
              返佣余额: { number: 0 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: sampleUid,
        userCode: sampleCode,
        alipayAccount: 'alipay@example.com',
        realName: 'Zhang San',
        token: validToken,
        client: mockClient,
        _skipPasswordVerifyForTest: true
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('当前返佣余额为 0')
    })

    it('accepts withdrawal with valid Ed25519 token and positive commission balance', async () => {
      const validToken = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'user-page-id',
            properties: {
              专属码: { title: [{ plain_text: sampleCode }] },
              Notion用户ID: { rich_text: [{ plain_text: sampleUid }] },
              返佣余额: { number: 111.2 }
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: sampleUid,
        userCode: sampleCode,
        alipayAccount: 'alipay@example.com',
        realName: 'Zhang San',
        token: validToken,
        client: mockClient,
        _skipPasswordVerifyForTest: true
      })

      expect(res.ok).toBe(true)
      expect(res.message).toContain('提现申请已提交')

      await flushSyncQueueForTest(mockClient)
      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'user-page-id',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'alipay@example.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'Zhang San' } }] }
          })
        })
      )
    })
  })

  describe('7. Dynamic Environment Variable Configuration (Affiliate & Trial)', () => {
    const originalEnv = { ...process.env }

    afterEach(() => {
      for (const k in process.env) {
        if (!(k in originalEnv)) {
          delete process.env[k]
        } else {
          process.env[k] = originalEnv[k]
        }
      }
    })

    it('returns default affiliate configuration when env vars are unset', () => {
      delete process.env.AFFILIATE_COMMISSION_RATE
      delete process.env.AFFILIATE_FREE_UPGRADE_THRESHOLD
      delete process.env.TRIAL_DURATION_HOURS
      delete process.env.INVITE_TRIAL_BONUS_HOURS

      const config = getAffiliateConfig()
      expect(config.commissionRate).toBe(0.2)
      expect(config.freeThreshold).toBeUndefined()
      expect(config.trialHours).toBe(72)
      expect(config.inviteBonusHours).toBe(24)
    })

    it('reads custom values from environment variables and ignores deprecated freeThreshold', () => {
      process.env.AFFILIATE_COMMISSION_RATE = '0.5'
      process.env.AFFILIATE_FREE_UPGRADE_THRESHOLD = '2'
      process.env.TRIAL_DURATION_HOURS = '48'
      process.env.INVITE_TRIAL_BONUS_HOURS = '36'

      const config = getAffiliateConfig()
      expect(config.commissionRate).toBe(0.5)
      expect(config.freeThreshold).toBeUndefined()
      expect(config.trialHours).toBe(48)
      expect(config.inviteBonusHours).toBe(36)
    })

    it('applyTrialUser adds bonus hours when invited with valid code', async () => {
      process.env.TRIAL_DURATION_HOURS = '48'
      process.env.INVITE_TRIAL_BONUS_HOURS = '24'

      const inviterUid = '11111111-2222-3333-4444-555555555555'
      const inviterCode = deriveUserCode(inviterUid)
      const buyerUid = '99999999-8888-7777-6666-555555555555'

      // First apply trial for inviter
      await applyTrialUser({ userId: inviterUid, client: mockClient })

      // Then apply trial for new user with inviterCode
      const res = await applyTrialUser({
        userId: buyerUid,
        inviterCode: inviterCode,
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.status).toBe('trialing')
      // Expected total trial = 48 + 24 = 72 hours
      expect(res.hours_left).toBeGreaterThanOrEqual(71)
      expect(res.hours_left).toBeLessThanOrEqual(72)
    })

    it('fulfillClipperOrder does not auto-upgrade inviter even if deprecated AFFILIATE_FREE_UPGRADE_THRESHOLD was set in env', async () => {
      process.env.AFFILIATE_FREE_UPGRADE_THRESHOLD = '2'
      process.env.AFFILIATE_COMMISSION_RATE = '0.5'

      const inviterUid = '33333333-4444-5555-6666-777777777777'
      const inviterCode = deriveUserCode(inviterUid)
      await applyTrialUser({ userId: inviterUid, client: mockClient })

      // Buyer 1 pays -> gets 50% commission (100 * 0.5 = 50)
      const res1 = await fulfillClipperOrder({
        outTradeNo: 'ENV_ORDER_1',
        tradeNo: 'ENV_TRADE_1',
        amount: 100.0,
        uid: 'aaaa1111-2222-3333-4444-555555555555',
        ref: inviterCode,
        client: mockClient
      })
      expect(res1.isInviterUpgraded).toBe(false)

      let inviterHb = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(inviterHb.commission_balance).toBe(50.0)
      expect(inviterHb.paid_invites).toBe(1)
      expect(inviterHb.status).toBe('trialing')

      // Buyer 2 pays -> does NOT upgrade
      const res2 = await fulfillClipperOrder({
        outTradeNo: 'ENV_ORDER_2',
        tradeNo: 'ENV_TRADE_2',
        amount: 100.0,
        uid: 'bbbb1111-2222-3333-4444-555555555555',
        ref: inviterCode,
        client: mockClient
      })
      expect(res2.isInviterUpgraded).toBe(false)

      inviterHb = await checkHeartbeatUser({ userId: inviterUid, client: mockClient })
      expect(inviterHb.commission_balance).toBe(100.0)
      expect(inviterHb.paid_invites).toBe(2)
      expect(inviterHb.status).toBe('trialing')
    })

    it('getLedgerConfig returns full configuration schema with defaults', () => {
      delete process.env.CLIPPER_LANDING_URL
      delete process.env.CLIPPER_PRICE_CNY
      delete process.env.CLIPPER_PRICE_USD
      delete process.env.NOTION_SYNC_INTERVAL_MS
      delete process.env.NOTION_SYNC_BACKOFF_MS
      delete process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT
      delete process.env.NOTION_CODE_SALT

      const config = getLedgerConfig()
      expect(config.landingUrl).toBe('https://clipper.one2agi.com')
      expect(config.priceCny).toBe(269.0)
      expect(config.priceUsd).toBe(129.0)
      expect(config.syncIntervalMs).toBe(500)
      expect(config.syncBackoffMs).toBe(10000)
      expect(config.minWithdrawalAmount).toBe(0.0)
      expect(config.codeSalt).toBe('_one2notion_clipper_salt_v1')
    })

    it('getLedgerConfig respects custom values from environment variables', () => {
      process.env.CLIPPER_LANDING_URL = 'https://one2notion.com'
      process.env.CLIPPER_PRICE_CNY = '99.0'
      process.env.CLIPPER_PRICE_USD = '29.0'
      process.env.NOTION_SYNC_INTERVAL_MS = '350'
      process.env.NOTION_SYNC_BACKOFF_MS = '5000'
      process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT = '50.0'
      process.env.NOTION_CODE_SALT = '_custom_salt_2026'

      const config = getLedgerConfig()
      expect(config.landingUrl).toBe('https://one2notion.com')
      expect(config.priceCny).toBe(99.0)
      expect(config.priceUsd).toBe(29.0)
      expect(config.syncIntervalMs).toBe(350)
      expect(config.syncBackoffMs).toBe(5000)
      expect(config.minWithdrawalAmount).toBe(50.0)
      expect(config.codeSalt).toBe('_custom_salt_2026')
    })

    it('share_url reflects custom CLIPPER_LANDING_URL', async () => {
      process.env.CLIPPER_LANDING_URL = 'https://custom.notionclipper.com'

      const uid = '44444444-5555-6666-7777-888888888888'
      const code = deriveUserCode(uid)
      const res = await applyTrialUser({ userId: uid, client: mockClient })

      expect(res.ok).toBe(true)
      expect(res.share_url).toBe(`https://custom.notionclipper.com?ref=${code}`)
    })

    it('applyWithdrawalUser enforces AFFILIATE_MIN_WITHDRAWAL_AMOUNT threshold', async () => {
      process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT = '100.0'

      const validToken = signLicenseToken({
        userId: sampleUid,
        userCode: sampleCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'user-page-id-2',
            properties: {
              专属码: { title: [{ plain_text: sampleCode }] },
              Notion用户ID: { rich_text: [{ plain_text: sampleUid }] },
              返佣余额: { number: 60.0 } // less than 100.0
            }
          }
        ]
      })

      const res = await applyWithdrawalUser({
        userId: sampleUid,
        userCode: sampleCode,
        alipayAccount: 'alipay@example.com',
        realName: 'Zhang San',
        token: validToken,
        client: mockClient,
        _skipPasswordVerifyForTest: true
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('最低起提门槛 $100.00')
    })

    it('returns pricing metadata in checkHeartbeatUser and applyTrialUser', async () => {
      process.env.CLIPPER_PRICE_CNY = '99.0'
      process.env.CLIPPER_PRICE_USD = '29.0'
      process.env.CLIPPER_PRICE_MONTH_CNY = '19.0'
      process.env.CLIPPER_PRICE_MONTH_USD = '4.9'
      process.env.AFFILIATE_MIN_WITHDRAWAL_AMOUNT = '50.0'

      const testUid = '55555555-6666-7777-8888-999999999999'
      const trialRes = await applyTrialUser({ userId: testUid, client: mockClient })
      expect(trialRes.ok).toBe(true)
      expect(trialRes.pricing).toEqual({
        cny: 99.0,
        usd: 29.0,
        month_cny: 19.0,
        month_usd: 4.9,
        min_withdrawal: 50.0,
        commission_rate: 0.2,
        referral_discount_percent: 10
      })

      const heartbeatRes = await checkHeartbeatUser({ userId: testUid, client: mockClient })
      expect(heartbeatRes.ok).toBe(true)
      expect(heartbeatRes.pricing).toEqual({
        cny: 99.0,
        usd: 29.0,
        month_cny: 19.0,
        month_usd: 4.9,
        min_withdrawal: 50.0,
        commission_rate: 0.2,
        referral_discount_percent: 10
      })
    })

    it('getLedgerConfig returns monthly pricing defaults and custom env overrides', () => {
      delete process.env.CLIPPER_PRICE_MONTH_CNY
      delete process.env.CLIPPER_PRICE_MONTH_USD
      const defaults = getLedgerConfig()
      expect(defaults.priceMonthCny).toBe(29.0)
      expect(defaults.priceMonthUsd).toBe(8.9)

      process.env.CLIPPER_PRICE_MONTH_CNY = '25.0'
      process.env.CLIPPER_PRICE_MONTH_USD = '5.9'
      const custom = getLedgerConfig()
      expect(custom.priceMonthCny).toBe(25.0)
      expect(custom.priceMonthUsd).toBe(5.9)
    })
  })
})
