import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { checkIsEnglish, getLocalizedConfig, getToggledLanguagePath } from '@/themes/landing/utils/i18n'
import Hero from '@/themes/landing/components/Hero'
import Footer from '@/themes/landing/components/Footer'
import Comparison from '@/themes/landing/components/Comparison'
import Logo from '@/themes/landing/components/Logo'
import TrustAndFAQ from '@/themes/landing/components/TrustAndFAQ'
import Features from '@/themes/landing/components/Features'
import { useRouter } from 'next/router'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    locale: { name: 'zh-CN' }
  }),
  getGlobalSnapshot: () => ({})
}))

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

describe('themes/landing bilingual i18n suite', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('themes/landing/utils/i18n unit', () => {
    describe('checkIsEnglish', () => {
      test('identifies /en route as English', () => {
        expect(checkIsEnglish({ asPath: '/en', locale: 'default' })).toBe(true)
        expect(checkIsEnglish({ asPath: '/en?ref=ONE-123', locale: 'default' })).toBe(true)
        expect(checkIsEnglish({ asPath: '/en#pricing', locale: 'default' })).toBe(true)
      })

      test('identifies en locale as English', () => {
        expect(checkIsEnglish({ asPath: '/', locale: 'en' })).toBe(true)
        expect(checkIsEnglish({ asPath: '/article', locale: 'en-US' })).toBe(true)
      })

      test('identifies root / as Chinese (non-English)', () => {
        expect(checkIsEnglish({ asPath: '/', locale: 'zh-CN' })).toBe(false)
        expect(checkIsEnglish({ asPath: '/article/test', locale: 'default' })).toBe(false)
        expect(checkIsEnglish(null)).toBe(false)
      })

      test('avoids false positives for slugs starting with en (e.g. /enterprise, /engineering)', () => {
        expect(checkIsEnglish({ asPath: '/enterprise', locale: 'zh-CN' })).toBe(false)
        expect(checkIsEnglish({ asPath: '/engineering', locale: 'default' })).toBe(false)
        expect(checkIsEnglish({ asPath: '/endspace', locale: 'default' })).toBe(false)
        expect(checkIsEnglish({ asPath: '/entry/123', locale: 'default' })).toBe(false)
      })
    })

    describe('getToggledLanguagePath', () => {
      test('toggles Chinese route to English /en', () => {
        expect(getToggledLanguagePath({ asPath: '/', locale: 'zh-CN' })).toBe('/en')
        expect(getToggledLanguagePath({ asPath: '/#pricing', locale: 'zh-CN' })).toBe('/en/#pricing')
      })

      test('toggles English /en route to Chinese /', () => {
        expect(getToggledLanguagePath({ asPath: '/en', locale: 'en' })).toBe('/')
        expect(getToggledLanguagePath({ asPath: '/en#pricing', locale: 'en' })).toBe('/#pricing')
      })
    })

    describe('getLocalizedConfig', () => {
      test('returns English config when isEn is true and avoids Chinese Notion fallback', () => {
        const res = getLocalizedConfig(
          true,
          'LANDING_HERO_TITLE_1',
          'LANDING_HERO_TITLE_1_EN',
          'Fallback Title EN',
          '默认中文标题'
        )
        expect(res).toBe('Turn Web Clutter into Clean Assets')
      })

      test('returns Chinese config when isEn is false', () => {
        const res = getLocalizedConfig(
          false,
          'LANDING_HERO_TITLE_1',
          'LANDING_HERO_TITLE_1_EN',
          'Fallback Title EN',
          '默认中文标题'
        )
        expect(res).toBe('将网页杂乱信息')
      })

      test('falls back to fallbackEn when neither Notion nor CONFIG has the keyEn', () => {
        const res = getLocalizedConfig(
          true,
          'NON_EXISTENT_KEY',
          'NON_EXISTENT_KEY_EN',
          'Fallback Title EN',
          '默认中文标题'
        )
        expect(res).toBe('Fallback Title EN')
      })

      test('falls back to fallbackZh when neither Notion nor CONFIG has the key in Chinese mode', () => {
        const res = getLocalizedConfig(
          false,
          'NON_EXISTENT_KEY',
          'NON_EXISTENT_KEY_EN',
          'Fallback Title EN',
          '默认中文标题'
        )
        expect(res).toBe('默认中文标题')
      })
    })
  })

  describe('Component Rendering in English (/en)', () => {
    beforeEach(() => {
      useRouter.mockReturnValue({
        asPath: '/en',
        locale: 'en',
        push: jest.fn()
      })
    })

    test('Hero renders English headlines and dual CTAs', () => {
      render(<Hero />)
      expect(screen.getByText('Turn Web Clutter into Clean Assets')).toBeInTheDocument()
      expect(screen.getByText('Pure Notion Capture by one2notion')).toBeInTheDocument()
      expect(screen.getByText('Add to Chrome — Free')).toBeInTheDocument()
      expect(screen.getByText('Lifetime Pass')).toBeInTheDocument()
    })

    test('Comparison renders Official Clipper header in English', () => {
      render(<Comparison />)
      expect(screen.getByText('Official Clipper')).toBeInTheDocument()
      expect(screen.getByText('Next-Gen')).toBeInTheDocument()
      expect(screen.getByText('Save without Waiting (Custom Shortcuts)')).toBeInTheDocument()
    })

    test('Comparison renders clean text without emoji prefixes and has vector icon containers in English', () => {
      const { container } = render(<Comparison />)
      expect(screen.getByText('Multi-Turn Email Thread')).toBeInTheDocument()
      expect(screen.getByText('Pricing & Cost')).toBeInTheDocument()
      const iconContainers = container.querySelectorAll('tbody tr td svg')
      expect(iconContainers.length).toBeGreaterThanOrEqual(12)
    })

    test('Features renders high-value English titles for micro-anchor, 5-scenario routing, and multi-part tracking', () => {
      render(<Features />)
      expect(screen.getByText('Distraction-Free Micro-Anchor Highlights & Inline Comments')).toBeInTheDocument()
      expect(screen.getByText('Smart 5-Scenario Auto-Routing · Zero-Switch Database Archival')).toBeInTheDocument()
      expect(screen.getByText(/Multi-Part Episode Tracking/)).toBeInTheDocument()
    })

    test('TrustAndFAQ renders customizable keyboard shortcut Q&A in English', () => {
      render(<TrustAndFAQ />)
      const qBtn = screen.getByText('Which keyboard shortcuts are supported? Can they be customized?')
      expect(qBtn).toBeInTheDocument()
      fireEvent.click(qBtn)
      expect(screen.getByText(/Fully keyboard-driven and completely customizable via browser extension settings/)).toBeInTheDocument()
    })

    test('Footer renders English navigation links and tagline', () => {
      render(<Footer />)
      expect(screen.getByText('Help & Docs')).toBeInTheDocument()
      expect(screen.getByText('Privacy Policy')).toBeInTheDocument()
      expect(screen.getByText('Terms of Service')).toBeInTheDocument()
      expect(screen.getByText(/Redefining the input stream/)).toBeInTheDocument()
    })

    test('Logo points to /en in English mode', () => {
      render(<Logo />)
      const link = screen.getByRole('link', { name: /one2notion clipper/i })
      expect(link).toHaveAttribute('href', '/en')
    })
  })

  describe('Component Rendering in Chinese (/)', () => {
    beforeEach(() => {
      useRouter.mockReturnValue({
        asPath: '/',
        locale: 'zh-CN',
        push: jest.fn()
      })
    })

    test('Hero renders Chinese headlines and dual CTAs', () => {
      render(<Hero />)
      expect(screen.getByText('将网页杂乱信息')).toBeInTheDocument()
      expect(screen.getByText('炼成整齐的 Notion 数字资产')).toBeInTheDocument()
      expect(screen.getByText('免费安装 Chrome 扩展')).toBeInTheDocument()
      expect(screen.getByText('查看买断方案')).toBeInTheDocument()
    })

    test('Comparison renders Notion 官方 header in Chinese', () => {
      render(<Comparison />)
      expect(screen.getByText('Notion 官方')).toBeInTheDocument()
      expect(screen.getByText('新一代原生')).toBeInTheDocument()
      expect(screen.getByText('保存无需等待（可自定义快捷键）')).toBeInTheDocument()
    })

    test('Comparison renders clean text without emoji prefixes and has vector icon containers in Chinese', () => {
      const { container } = render(<Comparison />)
      expect(screen.getByText('邮件多轮回复按人折叠')).toBeInTheDocument()
      expect(screen.getByText('费用与开销')).toBeInTheDocument()
      const iconContainers = container.querySelectorAll('tbody tr td svg')
      expect(iconContainers.length).toBeGreaterThanOrEqual(12)
    })

    test('Features renders high-value Chinese titles for micro-anchor, 5-scenario routing, and multi-part tracking', () => {
      render(<Features />)
      expect(screen.getByText('独创微锚点防打扰高亮 · 原位贴近原句批注')).toBeInTheDocument()
      expect(screen.getByText('5 大场景智能分流目标库 · 零手动切换省心归档')).toBeInTheDocument()
      expect(screen.getByText(/多集教程分P智能识别/)).toBeInTheDocument()
    })

    test('TrustAndFAQ renders customizable keyboard shortcut Q&A in Chinese', () => {
      render(<TrustAndFAQ />)
      const qBtn = screen.getByText('支持哪些快捷键？是否支持自定义？')
      expect(qBtn).toBeInTheDocument()
      fireEvent.click(qBtn)
      expect(screen.getByText(/全链路支持键盘快捷操作，且完全支持在浏览器扩展设置中自定义/)).toBeInTheDocument()
    })

    test('Footer renders Chinese navigation links and tagline', () => {
      render(<Footer />)
      expect(screen.getByText('使用帮助')).toBeInTheDocument()
      expect(screen.getByText('隐私政策')).toBeInTheDocument()
      expect(screen.getByText('服务条款')).toBeInTheDocument()
      expect(screen.getByText(/重新定义个人数字人生中枢/)).toBeInTheDocument()
    })

    test('Logo points to / in Chinese mode', () => {
      render(<Logo />)
      const link = screen.getByRole('link', { name: /one2notion clipper/i })
      expect(link).toHaveAttribute('href', '/')
    })
  })
})
