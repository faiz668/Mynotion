// __tests__/scripts/migrate-tokens-tier.test.js

const { migrateTokensTierLogic, runMigration } = require('@/scripts/migrate-tokens-tier')

describe('存量 Token 回填迁移逻辑 (migrateTokensTierLogic)', () => {
  test('1. 未使用的 Token (used: false) 直接跳过，不生成更新', () => {
    const tokens = [
      { id: 't-unused-1', token: 'TOKEN-IDLE-01', used: false, tier: null, syncEnabled: null },
      { id: 't-unused-2', token: 'TOKEN-IDLE-02', used: false, tier: null, syncEnabled: false }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=TOKEN-IDLE-01', productName: '知行OS 行动先锋版' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([])
  })

  test('2. 已使用的 Token 匹配到“行动先锋版”订单：生成先锋版且允许同步为 false', () => {
    const tokens = [
      { id: 't-pioneer', token: 'TOKEN-PIONEER-99', used: true, tier: null, syncEnabled: null }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=TOKEN-PIONEER-99', productName: '知行OS 行动先锋版（早鸟特别款）' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([
      { pageId: 't-pioneer', tier: '行动先锋版', syncEnabled: false }
    ])
  })

  test('2.1 Token 带有首尾空格时自动 trim 并精准匹配订单', () => {
    const tokens = [
      { id: 't-space', token: '   TOKEN-TRIM-ME   ', used: true, tier: null, syncEnabled: null }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=TOKEN-TRIM-ME', productName: '知行OS 行动先锋版' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([
      { pageId: 't-space', tier: '行动先锋版', syncEnabled: false }
    ])
  })


  test('3. 已使用的 Token 匹配到“超级个体版”或“私享进化版”订单：生成对应版本且允许同步为 true', () => {
    const tokens = [
      { id: 't-pro', token: 'TOKEN-PRO-88', used: true, tier: null, syncEnabled: null },
      { id: 't-prem', token: 'TOKEN-PREMIUM-77', used: true, tier: null, syncEnabled: null }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=TOKEN-PRO-88', productName: '知行OS 超级个体版' },
      { productLink: 'https://notion.so/?token=TOKEN-PREMIUM-77', productName: '知行OS 私享进化版' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([
      { pageId: 't-pro', tier: '超级个体版', syncEnabled: true },
      { pageId: 't-prem', tier: '私享进化版', syncEnabled: true }
    ])
  })

  test('4. 已使用但未在订单表匹配到的孤儿 Token：按超级个体版安全兜底且允许同步为 true', () => {
    const tokens = [
      { id: 't-orphan-1', token: 'TOKEN-EARLY-TEST-01', used: true, tier: null, syncEnabled: null },
      { id: 't-orphan-2', token: 'TOKEN-LEGACY-02', used: true, tier: null, syncEnabled: null }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=OTHER-TOKEN', productName: '知行OS' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([
      { pageId: 't-orphan-1', tier: '超级个体版', syncEnabled: true },
      { pageId: 't-orphan-2', tier: '超级个体版', syncEnabled: true }
    ])
  })

  test('5. 幂等性：已经带有正确版本和允许同步的 Token 直接跳过，不重复生成更新', () => {
    const tokens = [
      // 已经正确标记为行动先锋版
      { id: 't-pioneer-ok', token: 'TOKEN-PIONEER-OK', used: true, tier: '行动先锋版', syncEnabled: false },
      // 已经正确标记为超级个体版
      { id: 't-pro-ok', token: 'TOKEN-PRO-OK', used: true, tier: '超级个体版', syncEnabled: true },
      // 已经正确标记为私享进化版
      { id: 't-prem-ok', token: 'TOKEN-PREM-OK', used: true, tier: '私享进化版', syncEnabled: true },
      // 尚未标记的孤儿 Token
      { id: 't-orphan-pending', token: 'TOKEN-PENDING', used: true, tier: null, syncEnabled: null }
    ]
    const orders = [
      { productLink: 'https://notion.so/?token=TOKEN-PIONEER-OK', productName: '知行OS 行动先锋版' },
      { productLink: 'https://notion.so/?token=TOKEN-PRO-OK', productName: '知行OS 超级个体版' },
      { productLink: 'https://notion.so/?token=TOKEN-PREM-OK', productName: '知行OS 私享进化版' }
    ]

    const updates = migrateTokensTierLogic(tokens, orders)
    expect(updates).toEqual([
      { pageId: 't-orphan-pending', tier: '超级个体版', syncEnabled: true }
    ])
  })
})

describe('runMigration 执行器测试 (dryRun 与真实写入模式)', () => {
  const mockTokenQuery = jest.fn()
  const mockOrderQuery = jest.fn()
  const mockPageUpdate = jest.fn()

  const mockClient = {
    databases: {
      query: jest.fn(params => {
        if (params.database_id === 'mock-token-db') {
          return mockTokenQuery(params)
        }
        return mockOrderQuery(params)
      })
    },
    pages: {
      update: mockPageUpdate
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NOTION_TOKEN_DATABASE_ID = 'mock-token-db'
    process.env.NOTION_ORDER_DATABASE_ID = 'mock-order-db'
  })

  test('dryRun = true: 只扫描和计算 updates，绝不调用 pages.update', async () => {
    mockTokenQuery.mockResolvedValueOnce({
      results: [
        {
          id: 'page-t-1',
          properties: {
            token: { rich_text: [{ plain_text: 'TOK_1' }] },
            '已使用': { checkbox: true },
            '版本': { select: null },
            '允许同步': { checkbox: false }
          }
        }
      ]
    })
    mockOrderQuery.mockResolvedValueOnce({
      results: [
        {
          id: 'page-ord-1',
          properties: {
            '发送产品链接': { rich_text: [{ plain_text: 'https://notion.so/?token=TOK_1' }] },
            '商品名称': { title: [{ plain_text: '知行OS 行动先锋版' }] }
          }
        }
      ]
    })

    const result = await runMigration({ dryRun: true, client: mockClient })

    expect(result.dryRun).toBe(true)
    expect(result.count).toBe(1)
    expect(result.updates).toEqual([
      { pageId: 'page-t-1', tier: '行动先锋版', syncEnabled: false }
    ])
    expect(mockPageUpdate).not.toHaveBeenCalled()
  })

  test('dryRun = false: 调用 pages.update 逐条更新 Notion Page', async () => {
    mockTokenQuery.mockResolvedValueOnce({
      results: [
        {
          id: 'page-t-1',
          properties: {
            token: { rich_text: [{ plain_text: 'TOK_PRO' }] },
            '已使用': { checkbox: true },
            '版本': { select: null },
            '允许同步': { checkbox: false }
          }
        }
      ]
    })
    mockOrderQuery.mockResolvedValueOnce({
      results: [
        {
          id: 'page-ord-1',
          properties: {
            '发送产品链接': { rich_text: [{ plain_text: 'https://notion.so/?token=TOK_PRO' }] },
            '商品名称': { title: [{ plain_text: '知行OS 超级个体版' }] }
          }
        }
      ]
    })
    mockPageUpdate.mockResolvedValue({ id: 'page-t-1' })

    const result = await runMigration({ dryRun: false, client: mockClient })

    expect(result.dryRun).toBe(false)
    expect(result.count).toBe(1)
    expect(result.updatedCount).toBe(1)
    expect(mockPageUpdate).toHaveBeenCalledWith({
      page_id: 'page-t-1',
      properties: {
        '版本': { select: { name: '超级个体版' } },
        '允许同步': { checkbox: true }
      }
    })
  })

  test('缺少 NOTION_TOKEN 时抛出友好错误提示', async () => {
    const originalEnv = process.env.NOTION_TOKEN
    delete process.env.NOTION_TOKEN
    try {
      await expect(runMigration({ client: null })).rejects.toThrow('Missing NOTION_TOKEN')
    } finally {
      process.env.NOTION_TOKEN = originalEnv
    }
  })
})

