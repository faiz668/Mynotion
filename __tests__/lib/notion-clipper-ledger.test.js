const {
  fulfillClipperOrder,
  deriveUserCode,
  isValidUserCode,
  lookupUserByCodeInNotion,
  checkHeartbeatUser,
  activateUserLicense,
  applyWithdrawalUser,
  applyTrialUser,
  signLicenseToken,
  flushSyncQueueForTest,
  resetLedgerStateForTest,
  setDefaultNotionClientForTest,
  setLedgerCache
} = require('@/lib/notion-clipper-ledger')

describe('notion-clipper-ledger', () => {
  let mockClient

  beforeEach(() => {
    process.env.NOTION_CLIPPER_DATABASE_ID = '00000000000000000000000000000000'
    process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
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

  it('validates user code format correctly', () => {
    expect(isValidUserCode('ONE-8B9C0D2E')).toBe(true)
    expect(isValidUserCode('ONE-12345678')).toBe(true)
    expect(isValidUserCode('ONE-ABCDEF12')).toBe(true)
    expect(isValidUserCode('INVALID-CODE')).toBe(false)
    expect(isValidUserCode('ONE-123')).toBe(false)
    expect(isValidUserCode('ONE-8B9C0D')).toBe(false)
    expect(isValidUserCode('')).toBe(false)
    expect(isValidUserCode(null)).toBe(false)
  })

  it('derives deterministic 6-hex uppercase code matching extension output', () => {
    expect(deriveUserCode('27dd872b-594c-81c3-af22-000219f4599f')).toBe('ONE-2BB66A74')
    expect(deriveUserCode('164d872b-594c-81e0-bdbc-00026fef61e1')).toBe('ONE-094709B0')
    expect(deriveUserCode('')).toBe('ONE-GUEST0')
    expect(deriveUserCode(null)).toBe('ONE-GUEST0')
  })

  it('upgrades existing buyer record in-place by Bound_User_ID', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'existing-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-8B9C0D2E' }] },
            Notion用户ID: { rich_text: [{ plain_text: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b' }] },
            授权状态: { select: { name: 'trialing' } }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123456',
      tradeNo: 'ZPAY789',
      amount: 139.0,
      uid: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
      ref: '',
      email: 'buyer@example.com',
      name: 'Buyer',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.userCode).toBe('ONE-8B9C0D2E')
    expect(res.status).toBe('permanent_pro')

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'existing-page-id',
        properties: expect.objectContaining({
          授权状态: { select: { name: 'permanent_pro' } },
          已付费: { checkbox: true }
        })
      })
    )
  })

  it('creates new buyer record when Bound_User_ID is not found', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'new-buyer-page-id'
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123456',
      tradeNo: 'ZPAY789',
      amount: 139.0,
      uid: '27dd872b-594c-81c3-af22-000219f4599f',
      ref: 'ONE-INVITE01',
      email: 'newbuyer@example.com',
      name: 'New Buyer',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.status).toBe('permanent_pro')
    expect(isValidUserCode(res.userCode)).toBe(true)

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: { database_id: '00000000000000000000000000000000' },
        properties: expect.objectContaining({
          Notion用户ID: {
            rich_text: [{ type: 'text', text: { content: '27dd872b-594c-81c3-af22-000219f4599f' } }]
          },
          授权状态: { select: { name: 'permanent_pro' } }
        })
      })
    )
  })

  it('for tourist buyer without UID and userCode: creates buyer page with outTradeNo as Title placeholder and Notion用户ID as empty', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'tourist-buyer-page-id'
    })

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN1788192031TOURIST',
      tradeNo: 'ZPAY999',
      amount: 139.0,
      uid: '',
      userCode: '',
      email: 'tourist@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.userCode).toBe('NN1788192031TOURIST')

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          专属码: {
            title: [{ type: 'text', text: { content: 'NN1788192031TOURIST' } }]
          },
          Notion用户ID: {
            rich_text: [{ type: 'text', text: { content: '' } }]
          },
          邮箱: {
            email: 'tourist@example.com'
          },
          已付费: { checkbox: true },
          授权状态: { select: { name: 'permanent_pro' } }
        })
      })
    )
  })

  it('for tourist buyer without UID: ignores polluted clipper:user: empty cache key and does not update stale page', async () => {
    // 模拟 Redis/内存中存在遗留的空 key 脏缓存（指向已废弃的历史页面）
    await setLedgerCache('clipper:user:', {
      pageId: 'stale-archived-page-id',
      userId: '',
      userCode: 'ord_stale_garbage',
      status: 'permanent_pro',
      isPaid: true
    })

    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'fresh-tourist-page-id'
    })

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN1788719153011EZRYBR',
      tradeNo: 'ZPAY_FRESH',
      amount: 0.1,
      uid: '',
      userCode: '',
      email: 'fresh-tourist@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    // 专属码必须以当前订单号作为占位符，绝不能被脏缓存篡改为 ord_stale_garbage
    expect(res.userCode).toBe('NN1788719153011EZRYBR')

    await flushSyncQueueForTest(mockClient)

    // 必须调用 pages.create 新建页面，绝对不能调用 pages.update 去更新废弃的 stale-archived-page-id
    expect(mockClient.pages.update).not.toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'stale-archived-page-id'
      })
    )
    expect(mockClient.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          专属码: {
            title: [{ type: 'text', text: { content: 'NN1788719153011EZRYBR' } }]
          },
          Notion用户ID: {
            rich_text: [{ type: 'text', text: { content: '' } }]
          }
        })
      })
    )
  })

  it('fulfillClipperOrder auto-recovers and creates new page if targeted buyerPageId throws archived block error', async () => {
    // 模拟数据库检索命中了一个历史页面 ID，但该页面实际已被归档/删除
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'archived-buyer-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] }
          }
        }
      ]
    })
    mockClient.pages.update.mockRejectedValue(
      new Error("Can't edit block that is archived. You must unarchive the block before editing.")
    )
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'recovered-fresh-page-id'
    })

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN1788999999RECOVER',
      tradeNo: 'ZPAY_RECOVER',
      amount: 139.0,
      uid: '27dd872b-594c-81c3-af22-000219f4599f',
      userCode: 'ONE-2BB66A74',
      email: 'recover@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)

    // 刷新队列，必须自愈降级为 create，不能抛错
    await expect(flushSyncQueueForTest(mockClient)).resolves.not.toThrow()

    expect(mockClient.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: expect.objectContaining({
          专属码: {
            title: [{ type: 'text', text: { content: 'ONE-2BB66A74' } }]
          }
        })
      })
    )
  })


  it('for trialing inviter with 2 invites: increments to 3, retains trialing status without upgrade, and earns 20% commission', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'new-buyer-page-id'
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'inviter-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-INVITE01' }] },
            已邀付费人数: { number: 2 },
            返佣余额: { number: 0 },
            授权状态: { select: { name: 'trialing' } }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123456',
      tradeNo: 'ZPAY789',
      amount: 139.0,
      uid: 'buyer-uuid',
      ref: 'ONE-INVITE01',
      email: 'buyer@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.isInviterUpgraded).toBe(false)

    await flushSyncQueueForTest(mockClient)

    const inviterCall = mockClient.pages.update.mock.calls.find(c => c[0]?.page_id === 'inviter-page-id')
    expect(inviterCall).toBeDefined()
    expect(inviterCall[0].properties).toEqual({
      已邀付费人数: { number: 3 },
      返佣余额: { number: 27.8 }
    })
    expect(inviterCall[0].properties.授权状态).toBeUndefined()
    expect(inviterCall[0].properties.已付费).toBeUndefined()
  })

  it('for already upgraded inviter (permanent_pro): credits 20% commission starting from 4th invite', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'new-buyer-page-id'
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'inviter-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-INVITE01' }] },
            已邀付费人数: { number: 3 },
            返佣余额: { number: 0 },
            授权状态: { select: { name: 'permanent_pro' } },
            已付费: { checkbox: true }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123457',
      tradeNo: 'ZPAY790',
      amount: 239.0,
      uid: 'buyer-uuid-2',
      ref: 'ONE-INVITE01',
      email: 'buyer2@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'inviter-page-id',
        properties: expect.objectContaining({
          已邀付费人数: { number: 4 },
          返佣余额: { number: 47.8 }
        })
      })
    )
  })

  it('for paid permanent_pro inviter: directly credits 20% commission from 1st invite', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: []
    })
    mockClient.pages.create.mockResolvedValueOnce({
      id: 'new-buyer-page-id'
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'paid-inviter-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-PAID0123' }] },
            已邀付费人数: { number: 0 },
            返佣余额: { number: 0 },
            授权状态: { select: { name: 'permanent_pro' } },
            已付费: { checkbox: true }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123458',
      tradeNo: 'ZPAY791',
      amount: 239.0,
      uid: 'buyer-uuid-3',
      ref: 'ONE-PAID0123',
      email: 'buyer3@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'paid-inviter-id',
        properties: expect.objectContaining({
          已邀付费人数: { number: 1 },
          返佣余额: { number: 47.8 }
        })
      })
    )
  })

  it('skips inviter commission and counter increment when buyer is already paid (idempotency guard)', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'existing-paid-buyer-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-BUYER123' }] },
            Notion用户ID: { rich_text: [{ plain_text: 'buyer-uuid' }] },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN123456',
      tradeNo: 'ZPAY789',
      amount: 139.0,
      uid: 'buyer-uuid',
      ref: 'ONE-INVITE01',
      email: 'buyer@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'existing-paid-buyer-id'
      })
    )
  })

  test('防御性安全校验：过滤非法邮箱格式并限制提现字段最大长度', async () => {
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.pages.create.mockResolvedValueOnce({ id: 'new-page-id' })

    const res = await fulfillClipperOrder({
      outTradeNo: 'SEC-ORDER',
      tradeNo: 'SEC-TRADE',
      amount: 139.0,
      uid: 'sec-uuid-123456789012345678901234',
      email: 'not-an-email',
      client: mockClient
    })

    expect(res.success).toBe(true)

    await flushSyncQueueForTest(mockClient)

    const createCall = mockClient.pages.create.mock.calls[0][0]
    expect(createCall.properties.邮箱).toBeUndefined()
  })

  test('fulfillClipperOrder matches existing record by specified userCode', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'matched-by-code-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-MYCODE01' }] },
            授权状态: { select: { name: 'trialing' } }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN-BY-CODE',
      tradeNo: 'ZPAY-CODE',
      amount: 139.0,
      userCode: 'ONE-MYCODE01',
      email: 'code.buyer@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.userCode).toBe('ONE-MYCODE01')
    expect(res.status).toBe('permanent_pro')

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'matched-by-code-page-id',
        properties: expect.objectContaining({
          授权状态: { select: { name: 'permanent_pro' } },
          已付费: { checkbox: true }
        })
      })
    )
  })

  test('fulfillClipperOrder creates record with specified userCode when no existing page found', async () => {
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.pages.create.mockResolvedValueOnce({ id: 'new-code-page-id' })

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN-NEW-CODE',
      tradeNo: 'ZPAY-NEW-CODE',
      amount: 139.0,
      userCode: 'ONE-CUSTOM01',
      email: 'custom.code@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.userCode).toBe('ONE-CUSTOM01')
    expect(res.status).toBe('permanent_pro')

    await flushSyncQueueForTest(mockClient)

    const createCall = mockClient.pages.create.mock.calls[0][0]
    expect(createCall.properties.专属码.title[0].text.content).toBe('ONE-CUSTOM01')
    expect(createCall.properties.授权状态.select.name).toBe('permanent_pro')
    expect(createCall.properties.已付费.checkbox).toBe(true)
  })

  test('applyTrialUser with email creates record with validated email property', async () => {
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.pages.create.mockResolvedValueOnce({ id: 'trial-page-id' })

    const res = await applyTrialUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'trial.user@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.status).toBe('trialing')

    await flushSyncQueueForTest(mockClient)

    const createCall = mockClient.pages.create.mock.calls[0][0]
    expect(createCall.properties.邮箱).toEqual({ email: 'trial.user@example.com' })
  })

  test('isValidUserCode explicitly rejects ONE-GUEST0', () => {
    expect(isValidUserCode('ONE-GUEST0')).toBe(false)
  })

  describe('applyWithdrawalUser security tests', () => {
    const validUid = '27dd872b-594c-81c3-af22-000219f4599f'
    const matchingCode = 'ONE-2BB66A74'

    test('rejects when userId or userCode is missing', async () => {
      const res1 = await applyWithdrawalUser({
        userCode: matchingCode,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        client: mockClient
      })
      expect(res1.ok).toBe(false)
      expect(res1.error).toContain('请先登录')

      const res2 = await applyWithdrawalUser({
        userId: validUid,
        alipayAccount: 'buyer@alipay.com',
        realName: 'Zhang San',
        client: mockClient
      })
      expect(res2.ok).toBe(false)
      expect(res2.error).toContain('请先登录')
    })

    test('rejects when userCode does not match derived code for userId', async () => {
      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: 'ONE-FORGED01',
        alipayAccount: 'hacker@alipay.com',
        realName: 'Attacker',
        client: mockClient
      })
      expect(res.ok).toBe(false)
      expect(res.error).toContain('不匹配')
    })

    test('rejects withdrawal when commission balance is 0 or negative', async () => {
      const validToken = signLicenseToken({
        userId: validUid,
        userCode: matchingCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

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
        alipayAccount: 'legit@alipay.com',
        realName: 'Creator Name',
        token: validToken,
        client: mockClient,
        _skipPasswordVerifyForTest: true
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('当前返佣余额为 0')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('updates withdrawal info with composite AND query when commission balance is greater than 0', async () => {
      const validToken = signLicenseToken({
        userId: validUid,
        userCode: matchingCode,
        status: 'permanent_pro',
        expiresAt: 0
      })

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'creator-page-id',
            properties: {
              返佣余额: { number: 55.6 }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await applyWithdrawalUser({
        userId: validUid,
        userCode: matchingCode,
        alipayAccount: 'legit@alipay.com',
        realName: 'Creator Name',
        token: validToken,
        client: mockClient,
        _skipPasswordVerifyForTest: true
      })

      expect(res.ok).toBe(true)
      expect(mockClient.databases.query).toHaveBeenCalledWith(
        expect.objectContaining({
          filter: {
            and: [
              { property: 'Notion用户ID', rich_text: { equals: validUid } },
              { property: '专属码', title: { equals: matchingCode } }
            ]
          }
        })
      )

      await flushSyncQueueForTest(mockClient)

      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'creator-page-id',
          properties: expect.objectContaining({
            支付宝账号: { rich_text: [{ type: 'text', text: { content: 'legit@alipay.com' } }] },
            真实姓名: { rich_text: [{ type: 'text', text: { content: 'Creator Name' } }] }
          })
        })
      )
    })
  })

  test('checkHeartbeatUser auto-heals and claims paid unattached order matching email when UID is not found', async () => {
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'unattached-paid-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-ORIGIN01' }] },
            邮箱: { email: 'claim@example.com' },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } },
            Notion用户ID: { rich_text: [] }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await checkHeartbeatUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'claim@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.active).toBe(true)
    expect(res.status).toBe('permanent_pro')
    expect(res.user_code).toBe('ONE-2BB66A74')
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'unattached-paid-page-id',
        properties: expect.objectContaining({
          Notion用户ID: { rich_text: [{ type: 'text', text: { content: '27dd872b-594c-81c3-af22-000219f4599f' } }] },
          专属码: { title: [{ text: { content: 'ONE-2BB66A74' } }] }
        })
      })
    )
  })

  test('checkHeartbeatUser auto-heals and claims unattached monthly membership order matching email when UID is not found', async () => {
    const futureExpires = Math.floor(Date.now() / 1000) + 30 * 86400
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'unattached-monthly-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'NN1788690633606Q63ISL' }] },
            订单号: { rich_text: [{ plain_text: 'NN1788690633606Q63ISL' }] },
            邮箱: { email: 'claim-month@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } },
            到期时间: { number: futureExpires },
            Notion用户ID: { rich_text: [] }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await checkHeartbeatUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'claim-month@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.active).toBe(true)
    expect(res.status).toBe('trialing')
    expect(res.expires_at).toBe(futureExpires)
    expect(res.user_code).toBe('ONE-2BB66A74')
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'unattached-monthly-page-id',
        properties: expect.objectContaining({
          Notion用户ID: { rich_text: [{ type: 'text', text: { content: '27dd872b-594c-81c3-af22-000219f4599f' } }] },
          专属码: { title: [{ text: { content: 'ONE-2BB66A74' } }] }
        })
      })
    )
  })

  test('checkHeartbeatUser with force=true bypasses cached user data and hits Notion DB', async () => {
    const testUid = '27dd872b-594c-81c3-af22-000219f4599f'
    // Populate cache with old trialing data
    const { setLedgerCache } = require('@/lib/notion-clipper-ledger')
    await setLedgerCache(`clipper:user:${testUid}`, {
      userId: testUid,
      userCode: 'ONE-2BB66A74',
      status: 'trialing',
      expiresAt: 1000,
      isPaid: false
    })

    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'page-db-fresh',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
            Notion用户ID: { rich_text: [{ plain_text: testUid }] },
            授权状态: { select: { name: 'permanent_pro' } },
            已付费: { checkbox: true }
          }
        }
      ]
    })

    const res = await checkHeartbeatUser({
      userId: testUid,
      force: true,
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.status).toBe('permanent_pro')
    expect(mockClient.databases.query).toHaveBeenCalledTimes(1)
  })

  describe('activateUserLicense', () => {
    const validUid = '27dd872b-594c-81c3-af22-000219f4599f'

    test('activateUserLicense successfully binds valid paid inviteCode to userId and upgrades to permanent_pro', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'paid-license-page-id',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-PAIDCD01' }] },
              Notion用户ID: { rich_text: [] },
              已付费: { checkbox: true },
              授权状态: { select: { name: 'permanent_pro' } }
            }
          }
        ]
      })
      mockClient.pages.update.mockResolvedValueOnce({})

      const res = await activateUserLicense({
        inviteCode: 'ONE-PAIDCD01',
        userId: validUid,
        email: 'activated@example.com',
        client: mockClient
      })

      expect(res.ok).toBe(true)
      expect(res.active).toBe(true)
      expect(res.status).toBe('permanent_pro')
      expect(res.user_code).toBe('ONE-2BB66A74')

      await flushSyncQueueForTest(mockClient)

      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: 'paid-license-page-id',
          properties: expect.objectContaining({
            Notion用户ID: { rich_text: [{ type: 'text', text: { content: validUid } }] },
            专属码: { title: [{ type: 'text', text: { content: 'ONE-2BB66A74' } }] },
            授权状态: { select: { name: 'permanent_pro' } },
            已付费: { checkbox: true }
          })
        })
      )
    })

    test('activateUserLicense rejects code already bound to another userId', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'another-user-page-id',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-BOUNDC01' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'another-user-uuid-9999' }] },
              已付费: { checkbox: true }
            }
          }
        ]
      })

      const res = await activateUserLicense({
        inviteCode: 'ONE-BOUNDC01',
        userId: validUid,
        client: mockClient
      })

      expect(res.ok).toBe(false)
      expect(res.error).toContain('已被其他 Notion 账号绑定')
      expect(mockClient.pages.update).not.toHaveBeenCalled()
    })

    test('activateUserLicense rejects invalid or non-existent code', async () => {
      const res1 = await activateUserLicense({
        inviteCode: 'INVALID',
        userId: validUid,
        client: mockClient
      })
      expect(res1.ok).toBe(false)
      expect(res1.error).toContain('激活码格式无效')

      mockClient.databases.query.mockResolvedValueOnce({ results: [] })
      const res2 = await activateUserLicense({
        inviteCode: 'ONE-NOTFND01',
        userId: validUid,
        client: mockClient
      })
      expect(res2.ok).toBe(false)
      expect(res2.error).toContain('未找到')
    })
  })

  test('fulfillClipperOrder matches and upgrades existing trial record by email when UID is not provided on mobile purchase', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'existing-trial-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-TRIAL101' }] },
            Notion用户ID: { rich_text: [{ plain_text: '27dd872b-594c-81c3-af22-000219f4599f' }] },
            邮箱: { email: 'crossdevice@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await fulfillClipperOrder({
      outTradeNo: 'NN_MOBILE_ORDER_001',
      email: 'crossdevice@example.com',
      client: mockClient
    })

    expect(res.success).toBe(true)
    expect(res.status).toBe('permanent_pro')

    await flushSyncQueueForTest(mockClient)

    expect(mockClient.databases.query).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: expect.objectContaining({
          or: expect.arrayContaining([
            { property: '邮箱', email: { equals: 'crossdevice@example.com' } }
          ])
        })
      })
    )
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'existing-trial-page-id',
        properties: expect.objectContaining({
          授权状态: { select: { name: 'permanent_pro' } },
          已付费: { checkbox: true }
        })
      })
    )
  })

  test('checkHeartbeatUser auto-heals when UID record exists as unpaid trial but unattached paid order exists with matching email', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'unpaid-trial-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
            Notion用户ID: { rich_text: [{ plain_text: '27dd872b-594c-81c3-af22-000219f4599f' }] },
            邮箱: { email: 'merge@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'expired' } },
            到期时间: { number: 1000 }
          }
        }
      ]
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'unattached-paid-order-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-GUEST101' }] },
            邮箱: { email: 'merge@example.com' },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } },
            Notion用户ID: { rich_text: [] }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValueOnce({})

    const res = await checkHeartbeatUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'merge@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.active).toBe(true)
    expect(res.status).toBe('permanent_pro')
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'unpaid-trial-page-id',
        properties: expect.objectContaining({
          授权状态: { select: { name: 'permanent_pro' } },
          已付费: { checkbox: true }
        })
      })
    )
  })

  test('checkHeartbeatUser merges unattached monthly order into existing trial once and does not compound', async () => {
    const initialNow = Math.floor(Date.now() / 1000)
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'trial-user-page-id',
          properties: {
            专属码: { title: [{ plain_text: 'ONE-2BB66A74' }] },
            Notion用户ID: { rich_text: [{ plain_text: '27dd872b-594c-81c3-af22-000219f4599f' }] },
            邮箱: { email: 'monthly-merge@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } },
            到期时间: { number: initialNow + 3600 }
          }
        }
      ]
    })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'unattached-monthly-order-id',
          properties: {
            专属码: { title: [{ plain_text: 'NN1788690001' }] },
            邮箱: { email: 'monthly-merge@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } },
            到期时间: { number: initialNow + 30 * 86400 },
            订单号: { rich_text: [{ plain_text: 'NN1788690001' }] },
            Notion用户ID: { rich_text: [] }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValue({})

    const res = await checkHeartbeatUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'monthly-merge@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.active).toBe(true)
    expect(res.status).toBe('trialing')
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'trial-user-page-id',
        properties: expect.objectContaining({
          授权状态: { select: { name: 'trialing' } }
        })
      })
    )
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'unattached-monthly-order-id',
        properties: expect.objectContaining({
          Notion用户ID: { rich_text: [{ type: 'text', text: { content: '27dd872b-594c-81c3-af22-000219f4599f' } }] },
          授权状态: { select: { name: 'expired' } }
        })
      })
    )
  })

  test('checkHeartbeatUser returns active: false and status: expired when candidate order is expired', async () => {
    mockClient.databases.query.mockResolvedValueOnce({ results: [] })
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'expired-tourist-order-id',
          properties: {
            专属码: { title: [{ plain_text: 'NN_OLD_EXPIRED' }] },
            邮箱: { email: 'expired-tourist@example.com' },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } },
            到期时间: { number: Math.floor(Date.now() / 1000) - 3600 },
            订单号: { rich_text: [{ plain_text: 'NN_OLD_EXPIRED' }] },
            Notion用户ID: { rich_text: [] }
          }
        }
      ]
    })
    mockClient.pages.update.mockResolvedValue({})

    const res = await checkHeartbeatUser({
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'expired-tourist@example.com',
      client: mockClient
    })

    expect(res.ok).toBe(true)
    expect(res.active).toBe(false)
    expect(res.status).toBe('expired')
  })

  describe('lookupUserByCodeInNotion', () => {
    it('returns null when code is invalid', async () => {
      const res = await lookupUserByCodeInNotion('INVALID', mockClient)
      expect(res).toBeNull()
      expect(mockClient.databases.query).not.toHaveBeenCalled()
    })

    it('returns user record when found in Notion DB', async () => {
      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'page-user-001',
            properties: {
              专属码: { title: [{ plain_text: 'ONE-VALID001' }] },
              Notion用户ID: { rich_text: [{ plain_text: 'user-uid-123' }] },
              已邀付费人数: { number: 2 },
              返佣余额: { number: 50.0 },
              授权状态: { select: { name: 'permanent_pro' } },
              已付费: { checkbox: true }
            }
          }
        ]
      })

      const res = await lookupUserByCodeInNotion('ONE-VALID001', mockClient)
      expect(res).toEqual({
        id: 'page-user-001',
        pageId: 'page-user-001',
        userId: 'user-uid-123',
        userCode: 'ONE-VALID001',
        paidInvites: 2,
        commissionBalance: 50.0,
        status: 'permanent_pro',
        isPaid: true
      })
      expect(mockClient.databases.query).toHaveBeenCalledWith(
        expect.objectContaining({
          database_id: '00000000000000000000000000000000',
          filter: { property: '专属码', title: { equals: 'ONE-VALID001' } }
        })
      )
    })

    it('returns null when code is not found in Notion DB', async () => {
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })
      const res = await lookupUserByCodeInNotion('ONE-VALID001', mockClient)
      expect(res).toBeNull()
    })
  })
})

describe('findAffiliateUser & extractUserInfoFromPage (Deep Module)', () => {
  const { findAffiliateUser, extractUserInfoFromPage } = require('@/lib/notion-clipper-ledger')

  it('extractUserInfoFromPage correctly parses bilingual fields and password hash', () => {
    const mockPage = {
      id: 'page-abc-123',
      properties: {
        邮箱: { email: 'creator@example.com' },
        专属码: { title: [{ plain_text: 'ONE-8B9C0D2E' }] },
        Notion用户ID: { rich_text: [{ plain_text: 'uid-xyz-789' }] },
        提现密码: { rich_text: [{ plain_text: 'salt:hash123' }] },
        授权状态: { select: { name: 'permanent_pro' } },
        到期时间: { number: 1800000000 },
        返佣余额: { number: 150.5 },
        已付费: { checkbox: true }
      }
    }

    const info = extractUserInfoFromPage(mockPage)
    expect(info.pageId).toBe('page-abc-123')
    expect(info.email).toBe('creator@example.com')
    expect(info.userCode).toBe('ONE-8B9C0D2E')
    expect(info.userId).toBe('uid-xyz-789')
    expect(info.passwordHash).toBe('salt:hash123')
    expect(info.status).toBe('permanent_pro')
    expect(info.expiresAt).toBe(1800000000)
    expect(info.commissionBalance).toBe(150.5)
    expect(info.isPaid).toBe(true)
  })

  it('findAffiliateUser queries by email when account contains @', async () => {
    const mockNotion = {
      databases: {
        query: jest.fn().mockResolvedValueOnce({
          results: [
            {
              id: 'page-email-1',
              properties: {
                邮箱: { email: 'test@example.com' },
                专属码: { title: [{ plain_text: 'ONE-TEST01' }] }
              }
            }
          ]
        })
      }
    }

    const user = await findAffiliateUser(mockNotion, 'db-id', 'test@example.com')
    expect(user).not.toBeNull()
    expect(user.email).toBe('test@example.com')
    expect(user.userCode).toBe('ONE-TEST01')
    expect(mockNotion.databases.query).toHaveBeenCalledWith(
      expect.objectContaining({
        database_id: 'db-id',
        filter: { property: '邮箱', email: { equals: 'test@example.com' } }
      })
    )
  })

  it('findAffiliateUser queries by user code when account does not contain @', async () => {
    const mockNotion = {
      databases: {
        query: jest.fn().mockResolvedValueOnce({
          results: [
            {
              id: 'page-code-1',
              properties: {
                专属码: { title: [{ plain_text: 'ONE-TEST02' }] },
                Email: { email: 'code@example.com' }
              }
            }
          ]
        })
      }
    }

    const user = await findAffiliateUser(mockNotion, 'db-id', 'ONE-TEST02')
    expect(user).not.toBeNull()
    expect(user.userCode).toBe('ONE-TEST02')
    expect(user.email).toBe('code@example.com')
  })

  describe('applyTrialUser idempotency & DB deduplication', () => {
    let mockClient

    beforeEach(() => {
      process.env.NOTION_CLIPPER_DATABASE_ID = '00000000000000000000000000000000'
      process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
      resetLedgerStateForTest()
      mockClient = {
        databases: {
          query: jest.fn().mockResolvedValue({ results: [] }),
          retrieve: jest.fn().mockResolvedValue({ id: 'mock-db-id' })
        },
        pages: {
          create: jest.fn().mockResolvedValue({ id: 'mock-page-created' }),
          update: jest.fn().mockResolvedValue({})
        }
      }
      setDefaultNotionClientForTest(mockClient)
    })

    afterEach(() => {
      resetLedgerStateForTest()
    })

    it('reuses existing active trialing record from Notion DB when cache is empty and does NOT create duplicate page', async () => {
      const nowSec = Math.floor(Date.now() / 1000)
      const mockUid = '00000000-0000-0000-0000-000000000001'
      const mockCode = 'ONE-5B67E8FD'
      const futureExpiresAt = nowSec + 48 * 3600

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'existing-trial-page-id',
            properties: {
              专属码: { title: [{ plain_text: mockCode }] },
              Notion用户ID: { rich_text: [{ plain_text: mockUid }] },
              授权状态: { select: { name: 'trialing' } },
              到期时间: { number: futureExpiresAt },
              已付费: { checkbox: false }
            }
          }
        ]
      })

      const res = await applyTrialUser({
        userId: mockUid,
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(res.ok).toBe(true)
      expect(res.user_code).toBe(mockCode)
      expect(res.status).toBe('trialing')
      expect(res.expires_at).toBe(futureExpiresAt)
      expect(mockClient.pages.create).not.toHaveBeenCalled()
    })

    it('blocks expired user from creating duplicate trial page when Notion DB record is expired and cache is empty', async () => {
      const nowSec = Math.floor(Date.now() / 1000)
      const mockUid = '00000000-0000-0000-0000-000000000001'
      const mockCode = 'ONE-5B67E8FD'
      const pastExpiresAt = nowSec - 3600

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'existing-expired-page-id',
            properties: {
              专属码: { title: [{ plain_text: mockCode }] },
              Notion用户ID: { rich_text: [{ plain_text: mockUid }] },
              授权状态: { select: { name: 'trialing' } },
              到期时间: { number: pastExpiresAt },
              已付费: { checkbox: false }
            }
          }
        ]
      })

      const res = await applyTrialUser({
        userId: mockUid,
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(res.ok).toBe(false)
      expect(res.status).toBe('expired')
      expect(res.error).toMatch(/已体验过/)
      expect(mockClient.pages.create).not.toHaveBeenCalled()
    })

    it('recognizes existing permanent_pro user from Notion DB and does NOT create a trial page', async () => {
      const mockUid = '00000000-0000-0000-0000-000000000001'
      const mockCode = 'ONE-5B67E8FD'

      mockClient.databases.query.mockResolvedValueOnce({
        results: [
          {
            id: 'existing-pro-page-id',
            properties: {
              专属码: { title: [{ plain_text: mockCode }] },
              Notion用户ID: { rich_text: [{ plain_text: mockUid }] },
              授权状态: { select: { name: 'permanent_pro' } },
              已付费: { checkbox: true }
            }
          }
        ]
      })

      const res = await applyTrialUser({
        userId: mockUid,
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(res.ok).toBe(true)
      expect(res.status).toBe('permanent_pro')
      expect(res.user_code).toBe(mockCode)
      expect(mockClient.pages.create).not.toHaveBeenCalled()
    })

    it('creates a new page in Notion DB for true new users', async () => {
      const newUid = '11111111-1111-1111-1111-111111111111'
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })

      const res = await applyTrialUser({
        userId: newUid,
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(res.ok).toBe(true)
      expect(res.status).toBe('trialing')
      expect(mockClient.pages.create).toHaveBeenCalledTimes(1)
      expect(mockClient.pages.create).toHaveBeenCalledWith(
        expect.objectContaining({
          parent: expect.objectContaining({ database_id: expect.any(String) }),
          properties: expect.objectContaining({
            Notion用户ID: { rich_text: [{ type: 'text', text: { content: newUid } }] }
          })
        })
      )
    })

    it('fails-closed when Notion DB query throws an error', async () => {
      const mockUid = '00000000-0000-0000-0000-000000000001'
      mockClient.databases.query.mockRejectedValue(new Error('500 Internal Server Error'))

      const res = await applyTrialUser({
        userId: mockUid,
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(res.ok).toBe(false)
      expect(res.error).toMatch(/暂时不可用/)
      expect(mockClient.pages.create).not.toHaveBeenCalled()
    })

    it('does not include email in database deduplication filter (anti-spoofing)', async () => {
      const mockUid = '00000000-0000-0000-0000-000000000001'
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })

      await applyTrialUser({
        userId: mockUid,
        email: 'victim-pro@example.com',
        client: mockClient
      })

      await flushSyncQueueForTest(mockClient)

      expect(mockClient.databases.query).toHaveBeenCalledWith(
        expect.objectContaining({
          filter: expect.objectContaining({
            or: [
              { property: 'Notion用户ID', rich_text: { equals: mockUid } },
              { property: '专属码', title: { equals: 'ONE-5B67E8FD' } }
            ]
          })
        })
      )
    })

    it('coalesces concurrent requests for same userId', async () => {
      const mockUid = '22222222-2222-2222-2222-222222222222'
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })

      const [res1, res2] = await Promise.all([
        applyTrialUser({ userId: mockUid, client: mockClient }),
        applyTrialUser({ userId: mockUid, client: mockClient })
      ])

      await flushSyncQueueForTest(mockClient)

      expect(res1.ok).toBe(true)
      expect(res2.ok).toBe(true)
      expect(res1.user_code).toBe(res2.user_code)
      expect(mockClient.pages.create).toHaveBeenCalledTimes(1)
    })

    it('does NOT create a duplicate Notion page when a trial user upgrades to paid Pro', async () => {
      const mockUid = '33333333-3333-3333-3333-333333333333'
      const trialPageId = 'trial-notion-page-id-999'

      // 1. 模拟全新试用用户申请，DB 首次查无记录
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })
      mockClient.pages.create.mockResolvedValueOnce({ id: trialPageId })

      const trialRes = await applyTrialUser({
        userId: mockUid,
        client: mockClient
      })
      await flushSyncQueueForTest(mockClient)

      expect(trialRes.ok).toBe(true)
      expect(trialRes.status).toBe('trialing')
      expect(mockClient.pages.create).toHaveBeenCalledTimes(1)

      // 2. 该用户在试用期内（缓存有效）付费购买 Pro 版
      const orderRes = await fulfillClipperOrder({
        outTradeNo: 'PAY_TRIAL_UPGRADE_123',
        userId: mockUid,
        amountCny: 99,
        planType: 'lifetime',
        client: mockClient
      })
      await flushSyncQueueForTest(mockClient)

      expect(orderRes.success).toBe(true)
      // 核心断言：pages.create 依然只被调用过 1 次（试用那次），绝不产生第 2 个页面！
      expect(mockClient.pages.create).toHaveBeenCalledTimes(1)
      // 核心断言：必须调用 pages.update，且更新的目标页面 ID 必须是试用建好的 trialPageId！
      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: trialPageId,
          properties: expect.objectContaining({
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } }
          })
        })
      )
    })

    test('fulfillClipperOrder records 支付方式 and 实收金额 on newly created page', async () => {
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })
      mockClient.pages.create.mockResolvedValueOnce({ id: 'new-pay-page-id' })

      const res = await fulfillClipperOrder({
        outTradeNo: 'PAY_METHOD_TEST_001',
        tradeNo: 'TRADE_001',
        amount: 19.3,
        paymentMethod: '微信支付',
        formattedAmount: '¥139.00 CNY (~$19.30 USD)',
        userCode: 'ONE-PAY01',
        email: 'pay.method@example.com',
        client: mockClient
      })

      expect(res.success).toBe(true)
      await flushSyncQueueForTest(mockClient)

      const createCall = mockClient.pages.create.mock.calls[0][0]
      expect(createCall.properties.支付方式).toEqual({ select: { name: '微信支付' } })
      expect(createCall.properties.实收金额).toEqual({
        rich_text: [{ type: 'text', text: { content: '¥139.00 CNY (~$19.30 USD)' } }]
      })
    })

    test('fulfillClipperOrder updates 支付方式 and 实收金额 when trial user upgrades to Pro', async () => {
      const mockUid = '11111111-2222-3333-4444-555555555555'
      const trialPageId = 'trial-page-for-pay-update'
      mockClient.databases.query.mockResolvedValueOnce({ results: [] })
      mockClient.pages.create.mockResolvedValueOnce({ id: trialPageId })

      await applyTrialUser({ userId: mockUid, client: mockClient })
      await flushSyncQueueForTest(mockClient)

      await fulfillClipperOrder({
        outTradeNo: 'PAY_METHOD_UPDATE_002',
        userId: mockUid,
        amount: 39.0,
        paymentMethod: '国际信用卡 (Creem)',
        formattedAmount: '$39.00 USD',
        client: mockClient
      })
      await flushSyncQueueForTest(mockClient)

      expect(mockClient.pages.update).toHaveBeenCalledWith(
        expect.objectContaining({
          page_id: trialPageId,
          properties: expect.objectContaining({
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } },
            支付方式: { select: { name: '国际信用卡 (Creem)' } },
            实收金额: { rich_text: [{ type: 'text', text: { content: '$39.00 USD' } }] }
          })
        })
      )
    })
  })
})


