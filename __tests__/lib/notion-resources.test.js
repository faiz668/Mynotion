import {
  RESOURCE_CATEGORIES,
  isSafeHttpUrl,
  normalizeDatabaseId,
  mapResourcePage,
  getPublishedResources,
  getResourceBySlug
} from '@/lib/notion-resources'

describe('lib/notion-resources', () => {
  it('defines the 4 expected resource categories', () => {
    expect(RESOURCE_CATEGORIES).toEqual([
      '生产力利器评测',
      '精选开源项目',
      '技能与提示词库',
      '聚合资源站点'
    ])
  })

  it('allows only http and https URLs', () => {
    expect(isSafeHttpUrl('https://www.notion.so')).toBe(true)
    expect(isSafeHttpUrl('http://example.com/tool')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false)
    expect(isSafeHttpUrl('')).toBe(false)
  })

  it('normalizes 32-char Notion database IDs into dashed UUID format', () => {
    expect(normalizeDatabaseId('4484f4cfc8e281a4a388c05cd695783d')).toBe(
      '4484f4cf-c8e2-81a4-a388-c05cd695783d'
    )
  })

  it('maps Notion resource page properties and sanitizes unsafe URLs', () => {
    const mapped = mapResourcePage({
      id: 'page-1',
      properties: {
        名称: { title: [{ plain_text: 'TestTool' }] },
        slug: { rich_text: [{ plain_text: 'test-tool' }] },
        分类: { select: { name: '精选开源项目' } },
        直达链接: { url: 'javascript:alert(1)' },
        一句话简介: { rich_text: [{ plain_text: 'desc' }] },
        状态: { select: { name: 'Published' } },
        排序: { number: 3 }
      }
    })
    expect(mapped).toEqual({
      id: 'page-1',
      name: 'TestTool',
      slug: 'test-tool',
      category: '精选开源项目',
      url: '',
      summary: 'desc',
      status: 'Published',
      order: 3
    })
  })

  it('degrades gracefully when env vars are missing', async () => {
    const origId = process.env.NOTION_RESOURCES_DATABASE_ID
    const origToken = process.env.NOTION_TOKEN
    delete process.env.NOTION_RESOURCES_DATABASE_ID
    delete process.env.NOTION_TOKEN
    try {
      const res = await getPublishedResources()
      expect(res).toEqual({ items: [], configured: false })
    } finally {
      if (origId !== undefined) process.env.NOTION_RESOURCES_DATABASE_ID = origId
      if (origToken !== undefined) process.env.NOTION_TOKEN = origToken
    }
  })

  it('queries published items sorted by order and fetches detail blocks', async () => {
    const mockClient = {
      databases: {
        query: jest.fn().mockResolvedValue({
          has_more: false,
          results: [
            {
              id: 'p2',
              properties: {
                名称: { title: [{ plain_text: 'GitHub' }] },
                slug: { rich_text: [{ plain_text: 'github' }] },
                分类: { select: { name: '精选开源项目' } },
                直达链接: { url: 'https://github.com' },
                一句话简介: { rich_text: [{ plain_text: 'Code' }] },
                状态: { select: { name: 'Published' } },
                排序: { number: 2 }
              }
            },
            {
              id: 'p1',
              properties: {
                名称: { title: [{ plain_text: 'Notion' }] },
                slug: { rich_text: [{ plain_text: 'notion' }] },
                分类: { select: { name: '生产力利器评测' } },
                直达链接: { url: 'https://www.notion.so' },
                一句话简介: { rich_text: [{ plain_text: 'Docs' }] },
                状态: { select: { name: 'Published' } },
                排序: { number: 1 }
              }
            }
          ]
        })
      },
      blocks: {
        children: {
          list: jest.fn().mockResolvedValue({
            has_more: false,
            results: [{ id: 'b1', type: 'paragraph', has_children: false, paragraph: { rich_text: [{ plain_text: 'Hello' }] } }]
          })
        }
      }
    }

    const list = await getPublishedResources({
      databaseId: '4484f4cfc8e281a4a388c05cd695783d',
      client: mockClient
    })
    expect(list.configured).toBe(true)
    expect(list.items.map(i => i.slug)).toEqual(['notion', 'github'])

    const detail = await getResourceBySlug('notion', {
      databaseId: '4484f4cfc8e281a4a388c05cd695783d',
      client: mockClient
    })
    expect(detail.item.name).toBe('Notion')
    expect(detail.item.blocks).toHaveLength(1)
  })
})
