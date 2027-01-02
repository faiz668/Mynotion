/** @jest-environment node */
jest.mock('@/blog.config', () => ({ THEME: 'heo' }))
jest.mock('@/lib/config', () => ({ siteConfig: jest.fn(() => 'heo') }))
jest.mock('@/themes/theme', () => ({ DynamicLayout: () => null }))
jest.mock('@/lib/db/notion/getNotionAPI', () => ({}))
jest.mock('p-limit', () => () => fn => fn())
jest.mock('notion-utils', () => ({
  getBlockValue: jest.fn(entry => entry?.value?.value || entry?.value || entry)
}))
jest.mock('@/lib/db/SiteDataApi', () => ({
  fetchGlobalAllData: jest.fn(),
  getPostBlocks: jest.fn()
}))
jest.mock('@/lib/notion-resources', () => ({
  getPublishedResources: jest.fn(),
  getResourceBySlug: jest.fn()
}))
jest.mock('@/lib/cache/publicContentCache', () => ({
  getPublicContentRevalidateSeconds: jest.fn(() => 300)
}))

import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
import { getResourceBySlug } from '@/lib/notion-resources'
import { getStaticProps } from '@/pages/resources/[slug]'

describe('pages/resources/[slug] getStaticProps', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    fetchGlobalAllData.mockResolvedValue({
      NOTION_CONFIG: {},
      allPages: [{ id: 'secret-page-1', password: 'hash' }]
    })
  })

  it('passes cacheVersion, unwraps double-nested blocks, normalizes heading_1, strips deleted blocks, and prunes parent metadata', async () => {
    const resourceItem = {
      id: 'res-page-1',
      name: 'Cursor',
      slug: 'cursor',
      category: '生产力利器',
      scenes: ['编程开发'],
      url: 'https://cursor.com',
      summary: 'AI code editor',
      status: 'Published',
      order: 1,
      lastEditedDate: '2026-06-01T12:00:00.000Z'
    }
    getResourceBySlug.mockResolvedValue({ item: resourceItem, configured: true })

    getPostBlocks.mockResolvedValue({
      block: {
        'res-page-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'res-page-1',
              type: 'page',
              parent_id: 'parent-col-1',
              parent_table: 'collection',
              properties: {
                title: [['Cursor']],
                secretCol: [['should-be-stripped']]
              },
              content: ['heading-1', 'code-1', 'deleted-1', 'inline-db-1', 'secret-page-1']
            }
          }
        },
        'heading-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'heading-1',
              type: 'heading_1',
              parent_id: 'res-page-1',
              properties: { title: [['Overview']] }
            }
          }
        },
        'code-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'code-1',
              type: 'code',
              parent_id: 'res-page-1',
              properties: {
                title: [['console.log(1)']],
                language: [['JavaScript']]
              }
            }
          }
        },
        'deleted-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'deleted-1',
              type: 'text',
              alive: false,
              parent_id: 'res-page-1',
              properties: { title: [['Should be removed']] }
            }
          }
        },
        'inline-db-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'inline-db-1',
              type: 'collection_view',
              collection_id: 'inline-col-1',
              view_ids: ['inline-view-1'],
              parent_id: 'res-page-1'
            }
          }
        },
        'secret-page-1': {
          spaceId: 'space-1',
          value: {
            role: 'reader',
            value: {
              id: 'secret-page-1',
              type: 'page',
              parent_id: 'res-page-1',
              properties: { title: [['Secret']] }
            }
          }
        }
      },
      collection: {
        'parent-col-1': {
          value: { role: 'reader', value: { id: 'parent-col-1', name: [['Resources DB']] } }
        },
        'inline-col-1': {
          value: { role: 'reader', value: { id: 'inline-col-1', name: [['Inline Table']] } }
        }
      },
      collection_view: {
        'inline-view-1': { value: { id: 'inline-view-1', type: 'table' } },
        'unused-view-1': { value: { id: 'unused-view-1', type: 'table' } }
      },
      notion_user: {
        'user-1': { value: { id: 'user-1', email: 'author@example.com' } }
      }
    })

    const result = await getStaticProps({ params: { slug: 'cursor' }, locale: 'zh-CN' })

    expect(getPostBlocks).toHaveBeenCalledWith('res-page-1', 'resource-detail', {
      cacheVersion: '2026-06-01T12:00:00.000Z'
    })
    expect(result.revalidate).toBe(300)
    expect(result.props.allPages).toBeUndefined()

    const { blockMap } = result.props.resource
    expect(blockMap.block['code-1'].value.type).toBe('code')
    expect(blockMap.block['heading-1'].value.type).toBe('header')
    expect(blockMap.block['deleted-1']).toBeUndefined()
    expect(blockMap.block['secret-page-1']).toBeUndefined()
    expect(blockMap.block['res-page-1'].value.properties).toEqual({
      title: [['Cursor']]
    })
    expect(blockMap.notion_user).toBeUndefined()
    expect(blockMap.collection['parent-col-1']).toBeUndefined()
    expect(blockMap.collection['inline-col-1']).toBeDefined()
    expect(blockMap.collection_view['inline-view-1']).toBeDefined()
    expect(blockMap.collection_view['unused-view-1']).toBeUndefined()
  })

  it('degrades cleanly to blockMap: null when getPostBlocks throws', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    getResourceBySlug.mockResolvedValue({
      item: {
        id: 'res-page-2',
        name: 'Broken',
        slug: 'broken',
        lastEditedDate: ''
      },
      configured: true
    })
    getPostBlocks.mockRejectedValue(new Error('network timeout'))

    const result = await getStaticProps({ params: { slug: 'broken' }, locale: 'zh-CN' })

    expect(getPostBlocks).toHaveBeenCalledWith('res-page-2', 'resource-detail', undefined)
    expect(result.props.resource.blockMap).toBeNull()
    expect(result.revalidate).toBe(300)
    warnSpy.mockRestore()
  })

  it('returns notFound when resource slug does not exist', async () => {
    getResourceBySlug.mockResolvedValue({ item: null, configured: true })

    const result = await getStaticProps({ params: { slug: 'missing' }, locale: 'zh-CN' })

    expect(result).toEqual({ notFound: true, revalidate: 60 })
    expect(getPostBlocks).not.toHaveBeenCalled()
  })
})
