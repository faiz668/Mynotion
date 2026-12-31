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

import { LOCALES } from '@/themes/landing/utils/locales'
import { getSiteInfo } from '@/lib/db/SiteDataApi'
import { generateClipperSoftwareSchema } from '@/components/SEO'

describe('Landing comparison table and SEO marketing copy (no 3-paid free upgrade)', () => {
  const supportedLocales = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'pt']

  test('all 6 locales have pricing comparison row updated without 3-paid / free upgrade', () => {
    supportedLocales.forEach(localeKey => {
      const localeData = LOCALES[localeKey]
      expect(localeData).toBeDefined()
      const compRows = localeData.comparison?.rows || []
      const pricingRow = compRows.find(item => item.isText === true)
      expect(pricingRow).toBeDefined()

      // Ensure no 3-paid / free upgrade residuals in any language
      expect(pricingRow.desc).not.toMatch(/3\s*人/)
      expect(pricingRow.desc).not.toMatch(/免[单單]/)
      expect(pricingRow.desc).not.toMatch(/3-invite/)
      expect(pricingRow.desc).not.toMatch(/3명/)
      expect(pricingRow.desc).not.toMatch(/3 indicações/)

      expect(pricingRow.one2notion).not.toMatch(/3\s*人/)
      expect(pricingRow.one2notion).not.toMatch(/免[单單]/)
      expect(pricingRow.one2notion).not.toMatch(/3-invite/)
      expect(pricingRow.one2notion).not.toMatch(/3명/)
      expect(pricingRow.one2notion).not.toMatch(/3 Convites/)
    })
  })

  test('zh-CN comparison pricing row highlights 20% affiliate cashback and permanent license', () => {
    const zhRows = LOCALES['zh-CN'].comparison.rows
    const pricingRow = zhRows.find(item => item.isText === true)
    expect(pricingRow.desc).toContain('20% 推广返现')
    expect(pricingRow.desc).toContain('终身买断')
    expect(pricingRow.one2notion).toBe('一次买断 / 终身永久')
  })

  test('zh-TW comparison pricing row highlights 20% affiliate cashback and permanent license', () => {
    const twRows = LOCALES['zh-TW'].comparison.rows
    const pricingRow = twRows.find(item => item.isText === true)
    expect(pricingRow.desc).toContain('20% 推廣返現')
    expect(pricingRow.desc).toContain('終身買斷')
    expect(pricingRow.one2notion).toBe('一次買斷 / 終身永久')
  })

  test('en comparison pricing row highlights 20% affiliate cashback and permanent license', () => {
    const enRows = LOCALES['en'].comparison.rows
    const pricingRow = enRows.find(item => item.isText === true)
    expect(pricingRow.desc).toContain('20% affiliate cashback')
    expect(pricingRow.one2notion).toBe('One-time Lifetime / Permanent')
  })

  test('SiteDataApi clipper fallbackDescription does not contain 免单 and contains 推广返现', () => {
    const origRole = process.env.NEXT_PUBLIC_SITE_ROLE
    const origDesc = process.env.NEXT_PUBLIC_DESCRIPTION
    try {
      process.env.NEXT_PUBLIC_SITE_ROLE = 'clipper'
      delete process.env.NEXT_PUBLIC_DESCRIPTION
      const info = getSiteInfo({ collection: null, block: null, NOTION_CONFIG: {} })
      expect(info.description).not.toContain('免单')
      expect(info.description).toContain('推广返现')
    } finally {
      if (origRole !== undefined) process.env.NEXT_PUBLIC_SITE_ROLE = origRole
      else delete process.env.NEXT_PUBLIC_SITE_ROLE
      if (origDesc !== undefined) process.env.NEXT_PUBLIC_DESCRIPTION = origDesc
      else delete process.env.NEXT_PUBLIC_DESCRIPTION
    }
  })

  test('SEO generateClipperSoftwareSchema does not contain 免单 and contains 推广返现', () => {
    const schema = generateClipperSoftwareSchema({}, 'https://clipper.one2agi.com')
    expect(schema.description).not.toContain('免单')
    expect(schema.description).toContain('推广返现')
  })
})
