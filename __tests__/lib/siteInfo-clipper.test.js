jest.mock('notion-utils', () => ({ idToUuid: jest.fn(id => id) }))
jest.mock('@/lib/db/notion/getNotionPost', () => ({ fetchPageFromNotion: jest.fn() }))
jest.mock('@/lib/db/notion/getAllPageIds', () => jest.fn(() => []))
jest.mock('@/lib/db/notion/getNotionConfig', () => ({
  getConfigMapFromConfigPage: jest.fn(() => Promise.resolve({}))
}))
jest.mock('@/lib/db/notion/getPageProperties', () => ({
  __esModule: true,
  default: jest.fn(() => Promise.resolve({})),
  adjustPageProperties: jest.fn()
}))
jest.mock('@/lib/db/notion/getPostBlocks', () => ({
  fetchNotionPageBlocks: jest.fn(),
  fetchInBatches: jest.fn(() => Promise.resolve({})),
  formatNotionBlock: jest.fn(block => block)
}))

import { getSiteInfo } from '@/lib/db/SiteDataApi'

const originalRole = process.env.NEXT_PUBLIC_SITE_ROLE
const originalTitle = process.env.NEXT_PUBLIC_TITLE
const originalDesc = process.env.NEXT_PUBLIC_DESCRIPTION

describe('getSiteInfo for clipper role', () => {
  afterEach(() => {
    if (originalRole === undefined) delete process.env.NEXT_PUBLIC_SITE_ROLE
    else process.env.NEXT_PUBLIC_SITE_ROLE = originalRole

    if (originalTitle === undefined) delete process.env.NEXT_PUBLIC_TITLE
    else process.env.NEXT_PUBLIC_TITLE = originalTitle

    if (originalDesc === undefined) delete process.env.NEXT_PUBLIC_DESCRIPTION
    else process.env.NEXT_PUBLIC_DESCRIPTION = originalDesc
  })

  test('clipper role defaults to product title and description even if collection has blog name', () => {
    process.env.NEXT_PUBLIC_SITE_ROLE = 'clipper'
    delete process.env.NEXT_PUBLIC_TITLE
    delete process.env.NEXT_PUBLIC_DESCRIPTION

    const info = getSiteInfo({
      collection: {
        name: [['NotionNext BLOG']],
        description: [['这是一个由NotionNext生成的站点']]
      },
      NOTION_CONFIG: {}
    })

    expect(info.title).toBe('one2notion · Notion 智能剪藏与知识中枢')
    expect(info.description).toContain('专为 Notion 打造的沉浸式极速剪藏插件')
  })

  test('clipper role honors explicit env overrides', () => {
    process.env.NEXT_PUBLIC_SITE_ROLE = 'clipper'
    process.env.NEXT_PUBLIC_TITLE = 'Custom Clipper Title'
    process.env.NEXT_PUBLIC_DESCRIPTION = 'Custom Clipper Desc'

    const info = getSiteInfo({
      collection: { name: [['NotionNext BLOG']] },
      NOTION_CONFIG: {}
    })

    expect(info.title).toBe('Custom Clipper Title')
    expect(info.description).toBe('Custom Clipper Desc')
  })
})
