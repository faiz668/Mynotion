const { extractLangPrefix, extractLangId } = require('../../lib/utils/pageId')

describe('Multi-language Database Routing & Locale Resolution', () => {
  const CHINESE_DB_ID = '86f4f4cfc8e28204962a81fbd8aa8916'
  const ENGLISH_DB_ID = '3ce4f4cfc8e2806781efda0f6662539d'
  const MULTI_LANG_PAGE_ID = `${CHINESE_DB_ID},en:${ENGLISH_DB_ID}`

  describe('1. Notion Page ID Parsing', () => {
    test('extracts language prefix and clean database ID from prefixed entry', () => {
      expect(extractLangPrefix(`en:${ENGLISH_DB_ID}`)).toBe('en')
      expect(extractLangId(`en:${ENGLISH_DB_ID}`)).toBe(ENGLISH_DB_ID)
    })

    test('handles unprefixed default Chinese database ID', () => {
      expect(extractLangPrefix(CHINESE_DB_ID)).toBe('')
      expect(extractLangId(CHINESE_DB_ID)).toBe(CHINESE_DB_ID)
    })
  })

  describe('2. next.config.js Locales Generation Logic', () => {
    function computeLocales(notionPageId, defaultLang = 'zh-CN') {
      const langs = [defaultLang]
      if (notionPageId && notionPageId.indexOf(',') > 0) {
        const siteIds = notionPageId.split(',')
        for (const siteId of siteIds) {
          const prefix = extractLangPrefix(siteId)
          if (prefix && !langs.includes(prefix)) {
            langs.push(prefix)
          }
        }
      }
      return langs
    }

    test('single-database configuration produces only default locale (causing 404 on /en)', () => {
      const singleDbConfig = CHINESE_DB_ID
      const locales = computeLocales(singleDbConfig)
      expect(locales).toEqual(['zh-CN'])
      expect(locales.includes('en')).toBe(false)
    })

    test('multi-database configuration correctly registers en locale', () => {
      const locales = computeLocales(MULTI_LANG_PAGE_ID)
      expect(locales).toContain('zh-CN')
      expect(locales).toContain('en')
      expect(locales).toEqual(['zh-CN', 'en'])
    })
  })

  describe('3. Multi-database Resolution in SiteDataApi', () => {
    test('routes to English database ID when locale is en', () => {
      const configuredSites = MULTI_LANG_PAGE_ID.split(',')
      const targetLocale = 'en'

      let selectedDbId = null
      for (let index = 0; index < configuredSites.length; index++) {
        const siteId = configuredSites[index]
        const id = extractLangId(siteId)
        const prefix = extractLangPrefix(siteId)

        if (index === 0 || targetLocale === prefix) {
          selectedDbId = id
        }
      }

      expect(selectedDbId).toBe(ENGLISH_DB_ID)
    })

    test('routes to default Chinese database ID when locale is zh-CN or empty', () => {
      const configuredSites = MULTI_LANG_PAGE_ID.split(',')
      const targetLocale = 'zh-CN'

      let selectedDbId = null
      for (let index = 0; index < configuredSites.length; index++) {
        const siteId = configuredSites[index]
        const id = extractLangId(siteId)
        const prefix = extractLangPrefix(siteId)

        if (index === 0 || targetLocale === prefix) {
          selectedDbId = id
        }
      }

      expect(selectedDbId).toBe(CHINESE_DB_ID)
    })
  })

  describe('4. Production Environment Configuration Invariant (TDD RED Guard)', () => {
    test('production NOTION_PAGE_ID must include both Chinese and English database IDs', () => {
      const fs = require('fs')
      const path = require('path')
      const envPath = path.resolve(__dirname, '../../.env.production')
      const envContent = fs.readFileSync(envPath, 'utf8')
      const match = envContent.match(/^NOTION_PAGE_ID=(.+)$/m)
      const currentConfig = match ? match[1].trim().replace(/^["']|["']$/g, '') : ''

      // Must be configured with both databases
      expect(currentConfig).toBe(MULTI_LANG_PAGE_ID)
    })
  })
})
