import {
  SUPPORTED_LOCALES,
  LOCALE_INFO,
  resolveLandingLocale,
  getLocaleTargetPath,
  getLandingTranslations,
  checkIsEnglish,
  getLocalizedConfig
} from '@/themes/landing/utils/i18n'
import { LOCALES } from '@/themes/landing/utils/locales'

describe('themes/landing 6-language i18n suite', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    if (typeof window !== 'undefined') {
      window.localStorage.clear()
    }
  })

  describe('SUPPORTED_LOCALES & LOCALE_INFO', () => {
    test('exports exactly 6 supported locales', () => {
      expect(SUPPORTED_LOCALES).toEqual(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'pt'])
    })

    test('LOCALE_INFO contains valid metadata and prefix for each locale', () => {
      expect(LOCALE_INFO['zh-CN']).toEqual({
        code: 'zh-CN',
        label: '简体中文',
        nativeLabel: '简体中文',
        prefix: ''
      })
      expect(LOCALE_INFO['zh-TW']).toEqual({
        code: 'zh-TW',
        label: '繁體中文',
        nativeLabel: '繁體中文',
        prefix: '/zh-tw'
      })
      expect(LOCALE_INFO['en']).toEqual({
        code: 'en',
        label: 'English',
        nativeLabel: 'English',
        prefix: '/en'
      })
      expect(LOCALE_INFO['ja']).toEqual({
        code: 'ja',
        label: '日本語',
        nativeLabel: '日本語',
        prefix: '/ja'
      })
      expect(LOCALE_INFO['ko']).toEqual({
        code: 'ko',
        label: '한국어',
        nativeLabel: '한국어',
        prefix: '/ko'
      })
      expect(LOCALE_INFO['pt']).toEqual({
        code: 'pt',
        label: 'Português',
        nativeLabel: 'Português',
        prefix: '/pt'
      })
    })
  })

  describe('resolveLandingLocale', () => {
    describe('route path prefix resolution', () => {
      test('resolves zh-TW from /zh-tw path prefix (case-insensitive)', () => {
        expect(resolveLandingLocale({ asPath: '/zh-tw' })).toBe('zh-TW')
        expect(resolveLandingLocale({ asPath: '/zh-TW' })).toBe('zh-TW')
        expect(resolveLandingLocale({ asPath: '/zh-tw/docs' })).toBe('zh-TW')
        expect(resolveLandingLocale({ asPath: '/zh-tw?ref=123' })).toBe('zh-TW')
        expect(resolveLandingLocale({ asPath: '/zh-tw#pricing' })).toBe('zh-TW')
      })

      test('resolves en from /en path prefix', () => {
        expect(resolveLandingLocale({ asPath: '/en' })).toBe('en')
        expect(resolveLandingLocale({ asPath: '/en/about' })).toBe('en')
        expect(resolveLandingLocale({ asPath: '/en?ref=abc' })).toBe('en')
        expect(resolveLandingLocale({ asPath: '/en#pricing' })).toBe('en')
      })

      test('resolves ja from /ja path prefix', () => {
        expect(resolveLandingLocale({ asPath: '/ja' })).toBe('ja')
        expect(resolveLandingLocale({ asPath: '/ja/guide' })).toBe('ja')
        expect(resolveLandingLocale({ asPath: '/ja?ref=abc' })).toBe('ja')
      })

      test('resolves ko from /ko path prefix', () => {
        expect(resolveLandingLocale({ asPath: '/ko' })).toBe('ko')
        expect(resolveLandingLocale({ asPath: '/ko/faq' })).toBe('ko')
        expect(resolveLandingLocale({ asPath: '/ko#pricing' })).toBe('ko')
      })

      test('resolves pt from /pt path prefix', () => {
        expect(resolveLandingLocale({ asPath: '/pt' })).toBe('pt')
        expect(resolveLandingLocale({ asPath: '/pt/terms' })).toBe('pt')
        expect(resolveLandingLocale({ asPath: '/pt?ref=abc' })).toBe('pt')
      })

      test('avoids false positives for similar words', () => {
        expect(resolveLandingLocale({ asPath: '/enterprise' })).toBe('zh-CN')
        expect(resolveLandingLocale({ asPath: '/engineering' })).toBe('zh-CN')
        expect(resolveLandingLocale({ asPath: '/japanese' })).toBe('zh-CN')
        expect(resolveLandingLocale({ asPath: '/korean' })).toBe('zh-CN')
      })
    })

    describe('router.locale resolution', () => {
      test('resolves when router.locale is set and asPath is root', () => {
        expect(resolveLandingLocale({ asPath: '/', locale: 'en' })).toBe('en')
        expect(resolveLandingLocale({ asPath: '/', locale: 'en-US' })).toBe('en')
        expect(resolveLandingLocale({ asPath: '/', locale: 'ja' })).toBe('ja')
        expect(resolveLandingLocale({ asPath: '/', locale: 'ja-JP' })).toBe('ja')
        expect(resolveLandingLocale({ asPath: '/', locale: 'ko' })).toBe('ko')
        expect(resolveLandingLocale({ asPath: '/', locale: 'ko-KR' })).toBe('ko')
        expect(resolveLandingLocale({ asPath: '/', locale: 'pt' })).toBe('pt')
        expect(resolveLandingLocale({ asPath: '/', locale: 'pt-BR' })).toBe('pt')
        expect(resolveLandingLocale({ asPath: '/', locale: 'zh-tw' })).toBe('zh-TW')
        expect(resolveLandingLocale({ asPath: '/', locale: 'zh-hk' })).toBe('zh-TW')
      })
    })

    describe('localStorage and fallback resolution', () => {
      test('resolves from localStorage if set to a valid supported locale', () => {
        window.localStorage.setItem('clipper_landing_locale', 'ja')
        expect(resolveLandingLocale({ asPath: '/', locale: 'default' })).toBe('ja')

        window.localStorage.setItem('clipper_landing_locale', 'zh-TW')
        expect(resolveLandingLocale({ asPath: '/', locale: 'default' })).toBe('zh-TW')
      })

      test('ignores invalid locale in localStorage and falls back to zh-CN', () => {
        window.localStorage.setItem('clipper_landing_locale', 'fr')
        expect(resolveLandingLocale({ asPath: '/', locale: 'default' })).toBe('zh-CN')
      })

      test('falls back to zh-CN when router is empty, null, or root', () => {
        expect(resolveLandingLocale(null)).toBe('zh-CN')
        expect(resolveLandingLocale({})).toBe('zh-CN')
        expect(resolveLandingLocale({ asPath: '/', locale: 'zh-CN' })).toBe('zh-CN')
      })
    })
  })

  describe('getLocaleTargetPath', () => {
    test('switches root / to target locales', () => {
      expect(getLocaleTargetPath({ asPath: '/' }, 'en')).toBe('/en')
      expect(getLocaleTargetPath({ asPath: '/' }, 'zh-TW')).toBe('/zh-tw')
      expect(getLocaleTargetPath({ asPath: '/' }, 'ja')).toBe('/ja')
      expect(getLocaleTargetPath({ asPath: '/' }, 'ko')).toBe('/ko')
      expect(getLocaleTargetPath({ asPath: '/' }, 'pt')).toBe('/pt')
      expect(getLocaleTargetPath({ asPath: '/' }, 'zh-CN')).toBe('/')
    })

    test('switches prefixed paths to other locales', () => {
      expect(getLocaleTargetPath({ asPath: '/en' }, 'zh-CN')).toBe('/')
      expect(getLocaleTargetPath({ asPath: '/en' }, 'zh-TW')).toBe('/zh-tw')
      expect(getLocaleTargetPath({ asPath: '/zh-tw' }, 'ja')).toBe('/ja')
      expect(getLocaleTargetPath({ asPath: '/ja' }, 'ko')).toBe('/ko')
      expect(getLocaleTargetPath({ asPath: '/ko' }, 'pt')).toBe('/pt')
      expect(getLocaleTargetPath({ asPath: '/pt' }, 'en')).toBe('/en')
    })

    test('preserves hashes and queries across locale switches', () => {
      expect(getLocaleTargetPath({ asPath: '/en?ref=ONE-123' }, 'zh-CN')).toBe('/?ref=ONE-123')
      expect(getLocaleTargetPath({ asPath: '/zh-tw#pricing' }, 'en')).toBe('/en#pricing')
      expect(getLocaleTargetPath({ asPath: '/ja?ref=123#faq' }, 'ko')).toBe('/ko?ref=123#faq')
      expect(getLocaleTargetPath({ asPath: '/#pricing' }, 'pt')).toBe('/pt#pricing')
      expect(getLocaleTargetPath({ asPath: '/?ref=123' }, 'zh-TW')).toBe('/zh-tw?ref=123')
    })

    test('preserves subpaths across locale switches', () => {
      expect(getLocaleTargetPath({ asPath: '/en/guide' }, 'ja')).toBe('/ja/guide')
      expect(getLocaleTargetPath({ asPath: '/ja/guide?step=2' }, 'zh-CN')).toBe('/guide?step=2')
      expect(getLocaleTargetPath({ asPath: '/docs/faq' }, 'ko')).toBe('/ko/docs/faq')
    })

    test('does not mistakenly strip false positive slugs', () => {
      expect(getLocaleTargetPath({ asPath: '/enterprise' }, 'en')).toBe('/en/enterprise')
      expect(getLocaleTargetPath({ asPath: '/japanese' }, 'zh-CN')).toBe('/japanese')
      expect(getLocaleTargetPath({ asPath: '/korean' }, 'ja')).toBe('/ja/korean')
    })

    test('handles missing or null router safely', () => {
      expect(getLocaleTargetPath(null, 'en')).toBe('/en')
      expect(getLocaleTargetPath(null, 'zh-CN')).toBe('/')
    })
  })

  describe('getLandingTranslations & LOCALES dictionary structure', () => {
    test('returns full dictionary for all 6 supported locales', () => {
      for (const locale of SUPPORTED_LOCALES) {
        const dict = getLandingTranslations(locale)
        expect(dict).toBeDefined()
        expect(dict.header).toBeDefined()
        expect(dict.pricing).toBeDefined()
        expect(dict.cashier).toBeDefined()

        // header keys
        expect(typeof dict.header.guideTitle).toBe('string')
        expect(typeof dict.header.switchLang).toBe('string')

        // pricing keys
        expect(typeof dict.pricing.monthlyTab).toBe('string')
        expect(typeof dict.pricing.lifetimeTab).toBe('string')
        expect(typeof dict.pricing.cnyCardTitle).toBe('string')
        expect(typeof dict.pricing.globalPassCardTitle).toBe('string')
        expect(typeof dict.pricing.cnyPeriod).toBe('string')
        expect(typeof dict.pricing.cnyPeriodMonth).toBe('string')
        expect(typeof dict.pricing.featuresAll).toBe('string')
        expect(typeof dict.pricing.featuresDevices).toBe('string')
        expect(typeof dict.pricing.featuresUpdates).toBe('string')
        expect(typeof dict.pricing.featuresUpdatesMonth).toBe('string')
        expect(typeof dict.pricing.getStarted).toBe('string')
        expect(typeof dict.pricing.buyGlobalPass).toBe('string')

        // cashier keys
        expect(typeof dict.cashier.titleMonth).toBe('string')
        expect(typeof dict.cashier.titlePro).toBe('string')
        expect(typeof dict.cashier.badgeMonth).toBe('string')
        expect(typeof dict.cashier.badgePro).toBe('string')
        expect(typeof dict.cashier.descMonth).toBe('string')
        expect(typeof dict.cashier.descPro).toBe('string')
        expect(typeof dict.cashier.channelWechat).toBe('string')
        expect(typeof dict.cashier.channelCreem).toBe('string')
        expect(typeof dict.cashier.referralLabel).toBe('string')
        expect(typeof dict.cashier.referralApplied).toBe('string')
        expect(typeof dict.cashier.selfReferralWarning).toBe('string')
        expect(typeof dict.cashier.verifying).toBe('string')
        expect(typeof dict.cashier.submitWechat).toBe('string')
        expect(typeof dict.cashier.submitCreem).toBe('string')
        expect(typeof dict.cashier.creatingCheckout).toBe('string')
        expect(typeof dict.cashier.permanentUserBadge).toBe('string')
        expect(typeof dict.cashier.permanentUserTitle).toBe('string')
        expect(typeof dict.cashier.closeAndReturn).toBe('string')
      }
    })

    test('falls back to zh-CN for unsupported or null locale', () => {
      const fallbackNull = getLandingTranslations(null)
      const zhCnDict = getLandingTranslations('zh-CN')
      expect(fallbackNull).toBe(zhCnDict)

      const fallbackUnknown = getLandingTranslations('fr')
      expect(fallbackUnknown).toBe(zhCnDict)
    })

    test('verifies accurate translation values for specific locales', () => {
      const en = getLandingTranslations('en')
      expect(en.header.switchLang).toBe('Switch Language')
      expect(en.pricing.monthlyTab).toBe('Monthly Pass')
      expect(en.cashier.closeAndReturn).toBe('Done & Return')

      const ja = getLandingTranslations('ja')
      expect(ja.header.switchLang).toBe('言語切替')
      expect(ja.pricing.monthlyTab).toBe('月額プラン')
      expect(ja.cashier.closeAndReturn).toBe('完了して戻る')

      const ko = getLandingTranslations('ko')
      expect(ko.header.switchLang).toBe('언어 변경')
      expect(ko.pricing.monthlyTab).toBe('월간 패스')
      expect(ko.cashier.closeAndReturn).toBe('완료 후 돌아가기')

      const zhTw = getLandingTranslations('zh-TW')
      expect(zhTw.header.switchLang).toBe('切換語言')
      expect(zhTw.pricing.monthlyTab).toBe('月度體驗')
      expect(zhTw.cashier.closeAndReturn).toBe('完成並返回')

      const pt = getLandingTranslations('pt')
      expect(pt.header.switchLang).toBe('Mudar Idioma')
      expect(pt.pricing.monthlyTab).toBe('Passe Mensal')
      expect(pt.cashier.closeAndReturn).toBe('Concluir e Voltar')

      const zhCn = getLandingTranslations('zh-CN')
      expect(zhCn.header.switchLang).toBe('切换语言')
      expect(zhCn.pricing.monthlyTab).toBe('月度会员')
      expect(zhCn.cashier.closeAndReturn).toBe('完成并返回')
    })
  })

  describe('backward compatibility', () => {
    test('checkIsEnglish and getLocalizedConfig continue to operate properly', () => {
      expect(checkIsEnglish({ asPath: '/en' })).toBe(true)
      expect(checkIsEnglish({ asPath: '/' })).toBe(false)
      expect(
        getLocalizedConfig(true, 'KEY', 'KEY_EN', 'Fallback EN', 'Fallback ZH')
      ).toBe('Fallback EN')
    })
  })
})
