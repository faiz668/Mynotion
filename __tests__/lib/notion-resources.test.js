import {
  RESOURCE_CATEGORIES,
  RESOURCE_SCENES,
  isSafeHttpUrl,
  normalizeDatabaseId,
  mapResourcePage,
  resolveIconUrl,
  resolvePageCover,
  getPublishedResources,
  getResourceBySlug
} from '@/lib/notion-resources'

describe('lib/notion-resources', () => {
  it('defines the 5 expected resource categories and 4 resource scenes', () => {
    expect(RESOURCE_CATEGORIES).toEqual([
      '评测与榜单',
      '开源项目',
      '生产力利器',
      '技能与提示词',
      '聚合站点',
      'AI 应用',
      '权威报告'
    ])
    expect(RESOURCE_SCENES).toEqual([
      '模型测评',
      '编程开发',
      '知识管理',
      '模型与社区',
      'AI 对话',
      'AI 搜索',
      'API 聚合',
      '报告导读'
    ])
  })

  it('allows only http and https URLs', () => {
    expect(isSafeHttpUrl('https://www.notion.so')).toBe(true)
    expect(isSafeHttpUrl('http://example.com/tool')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false)
    expect(isSafeHttpUrl('')).toBe(false)
  })

  it('resolves Simple Icons for known hosts and 128px Google favicons for unknown hosts', () => {
    expect(resolveIconUrl('https://www.notion.so')).toBe(
      'https://cdn.simpleicons.org/notion'
    )
    expect(resolveIconUrl('https://example.com/tools')).toBe(
      'https://www.google.com/s2/favicons?domain=example.com&sz=128'
    )
  })

  it('resolves safe external and file Notion page covers and rejects unsafe or missing covers', () => {
    expect(
      resolvePageCover({
        cover: {
          type: 'external',
          external: { url: ' https://cdn.example.com/report-cover.jpg ' }
        }
      })
    ).toBe('https://cdn.example.com/report-cover.jpg')
    expect(
      resolvePageCover({
        cover: {
          type: 'file',
          file: { url: 'https://prod-files-secure.s3.amazonaws.com/cover.png' }
        }
      })
    ).toBe('https://prod-files-secure.s3.amazonaws.com/cover.png')
    expect(
      resolvePageCover({
        cover: {
          type: 'external',
          external: { url: 'javascript:alert(1)' }
        }
      })
    ).toBe('')
    expect(resolvePageCover({})).toBe('')
    expect(resolvePageCover(null)).toBe('')
  })

  it('normalizes 32-char Notion database IDs into dashed UUID format', () => {
    expect(normalizeDatabaseId('4484f4cfc8e281a4a388c05cd695783d')).toBe(
      '4484f4cf-c8e2-81a4-a388-c05cd695783d'
    )
  })

  it('maps Notion resource page properties, scenes multi-select, and sanitizes unsafe URLs', () => {
    const mapped = mapResourcePage({
      id: 'page-1',
      last_edited_time: '2026-01-02T03:04:05.000Z',
      properties: {
        名称: { title: [{ plain_text: 'TestTool' }] },
        slug: { rich_text: [{ plain_text: 'test-tool' }] },
        分类: { select: { name: '开源项目' } },
        场景: {
          multi_select: [
            { name: '编程开发' },
            { name: ' 模型测评 ' },
            { name: '' }
          ]
        },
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
      category: '开源项目',
      scenes: ['编程开发', '模型测评'],
      url: '',
      iconUrl: '',
      coverUrl: '',
      summary: 'desc',
      status: 'Published',
      order: 3,
      lastEditedDate: '2026-01-02T03:04:05.000Z'
    })
  })

  it('defaults category to 聚合站点 and returns empty scenes array when 场景 is missing or empty', () => {
    const missingScenes = mapResourcePage({
      id: 'page-2',
      properties: {
        名称: { title: [{ plain_text: 'PlainSite' }] },
        slug: { rich_text: [{ plain_text: 'plain-site' }] }
      }
    })
    expect(missingScenes.category).toBe('聚合站点')
    expect(missingScenes.scenes).toEqual([])
    expect(missingScenes.lastEditedDate).toBe('')

    const emptyScenes = mapResourcePage({
      id: 'page-3',
      properties: {
        名称: { title: [{ plain_text: 'EmptyScene' }] },
        slug: { rich_text: [{ plain_text: 'empty-scene' }] },
        场景: { multi_select: [] }
      }
    })
    expect(emptyScenes.scenes).toEqual([])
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

  it('queries published items sorted by order and returns detail metadata without fetching blocks', async () => {
    const blocksList = jest.fn()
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
                分类: { select: { name: '开源项目' } },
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
                分类: { select: { name: '生产力利器' } },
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
          list: blocksList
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
    expect(detail.configured).toBe(true)
    expect(detail.item).toEqual({
      id: 'p1',
      name: 'Notion',
      slug: 'notion',
      category: '生产力利器',
      scenes: [],
      url: 'https://www.notion.so',
      iconUrl: 'https://cdn.simpleicons.org/notion',
      coverUrl: '',
      summary: 'Docs',
      status: 'Published',
      order: 1,
      lastEditedDate: ''
    })
    expect(detail.item.blocks).toBeUndefined()
    expect(blocksList).not.toHaveBeenCalled()

    const missing = await getResourceBySlug('does-not-exist', {
      databaseId: '4484f4cfc8e281a4a388c05cd695783d',
      client: mockClient
    })
    expect(missing).toEqual({ item: null, configured: true })
  })
})
