const { activateUserLicense, resetLedgerStateForTest, flushSyncQueueForTest } = require('@/lib/notion-clipper-ledger')
import activateHandler from '@/pages/api/license/activate'

describe('activateUserLicense with Order IDs & Magic Link', () => {
  let mockClient

  beforeEach(() => {
    process.env.NOTION_CLIPPER_DATABASE_ID = '00000000000000000000000000000000'
    process.env.NOTION_TOKEN_DATABASE_ID = '00000000000000000000000000000000'
    resetLedgerStateForTest()
    mockClient = {
      databases: {
        query: jest.fn()
      },
      pages: {
        create: jest.fn().mockResolvedValue({ id: 'mock-page-id' }),
        update: jest.fn().mockResolvedValue({})
      }
    }
  })

  test('成功通过 Creem 订单号 (creem_ord_xxx) 激活未绑定的已付费记录', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'page_creem_order_1',
          properties: {
            订单号: { rich_text: [{ plain_text: 'creem_ord_999888' }] },
            专属码: { title: [{ plain_text: 'creem_ord_999888' }] },
            Notion用户ID: { rich_text: [] },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } }
          }
        }
      ]
    })

    const result = await activateUserLicense({
      inviteCode: 'creem_ord_999888',
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'work@company.com',
      client: mockClient
    })

    expect(result.ok).toBe(true)
    expect(result.active).toBe(true)
    expect(result.status).toBe('permanent_pro')
    expect(result.user_code).toBe('ONE-2BB66A74')
    expect(result.license_token).toBeDefined()

    await flushSyncQueueForTest(mockClient)
    expect(mockClient.pages.update).toHaveBeenCalledWith(
      expect.objectContaining({
        page_id: 'page_creem_order_1',
        properties: expect.objectContaining({
          Notion用户ID: { rich_text: [{ type: 'text', text: { content: '27dd872b-594c-81c3-af22-000219f4599f' } }] },
          专属码: { title: [{ type: 'text', text: { content: 'ONE-2BB66A74' } }] },
          授权状态: { select: { name: 'permanent_pro' } },
          已付费: { checkbox: true }
        })
      })
    )
  })

  test('通过微信订单号 (NN...) 激活未绑定的已付费记录', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'page_wx_order_1',
          properties: {
            订单号: { rich_text: [{ plain_text: 'NN1789201928301' }] },
            专属码: { title: [{ plain_text: 'NN1789201928301' }] },
            Notion用户ID: { rich_text: [] },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } }
          }
        }
      ]
    })

    const result = await activateUserLicense({
      inviteCode: 'NN1789201928301',
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      email: 'work@company.com',
      client: mockClient
    })

    expect(result.ok).toBe(true)
    expect(result.active).toBe(true)
    expect(result.status).toBe('permanent_pro')
  })

  test('已被其他 Notion UID 绑定的订单号拒绝激活 (400 占用)', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'page_creem_order_2',
          properties: {
            订单号: { rich_text: [{ plain_text: 'creem_ord_occupied' }] },
            Notion用户ID: { rich_text: [{ plain_text: 'other-user-uuid-1111' }] },
            已付费: { checkbox: true },
            授权状态: { select: { name: 'permanent_pro' } }
          }
        }
      ]
    })

    const result = await activateUserLicense({
      inviteCode: 'creem_ord_occupied',
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      client: mockClient
    })

    expect(result.ok).toBe(false)
    expect(result.error).toContain('已被其他 Notion 账号绑定')
  })

  test('未付费的无效订单号拒绝激活', async () => {
    mockClient.databases.query.mockResolvedValueOnce({
      results: [
        {
          id: 'page_unpaid_order',
          properties: {
            订单号: { rich_text: [{ plain_text: 'creem_ord_unpaid' }] },
            Notion用户ID: { rich_text: [] },
            已付费: { checkbox: false },
            授权状态: { select: { name: 'trialing' } }
          }
        }
      ]
    })

    const result = await activateUserLicense({
      inviteCode: 'creem_ord_unpaid',
      userId: '27dd872b-594c-81c3-af22-000219f4599f',
      client: mockClient
    })

    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/未找到|未支付|无效/i)
  })
})
