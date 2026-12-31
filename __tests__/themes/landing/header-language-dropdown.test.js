import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Header from '@/themes/landing/components/Header'
import MobileMenu from '@/themes/landing/components/MobileMenu'
import {
  performLanguageChange,
  SUPPORTED_LOCALES,
  LOCALE_INFO,
  LANDING_LOCALE_STORAGE_KEY
} from '@/themes/landing/utils/i18n'
import { useRouter } from 'next/router'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    toggleDarkMode: jest.fn(),
    locale: { name: 'zh-CN' }
  }),
  getGlobalSnapshot: () => ({})
}))

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

describe('Header & MobileMenu 6-Language Dropdown Suite', () => {
  let mockRouter

  beforeEach(() => {
    jest.clearAllMocks()
    if (typeof window !== 'undefined') {
      window.localStorage.clear()
    }
    mockRouter = {
      asPath: '/',
      locale: 'zh-CN',
      push: jest.fn()
    }
    useRouter.mockReturnValue(mockRouter)
  })

  describe('performLanguageChange utility', () => {
    test('switches language and calls router.push with target path and locale', () => {
      performLanguageChange(mockRouter, 'ja')
      expect(mockRouter.push).toHaveBeenCalledWith('/ja', '/ja', { locale: 'ja' })
      expect(window.localStorage.getItem(LANDING_LOCALE_STORAGE_KEY)).toBe('ja')
    })

    test('switches from prefixed path back to root zh-CN', () => {
      mockRouter.asPath = '/ja#pricing'
      mockRouter.locale = 'ja'
      performLanguageChange(mockRouter, 'zh-CN')
      expect(mockRouter.push).toHaveBeenCalledWith('/#pricing', '/#pricing', { locale: 'zh-CN' })
      expect(window.localStorage.getItem(LANDING_LOCALE_STORAGE_KEY)).toBe('zh-CN')
    })

    test('switches to all 6 supported locales properly', () => {
      for (const locale of SUPPORTED_LOCALES) {
        mockRouter.asPath = '/'
        performLanguageChange(mockRouter, locale)
        const expectedPrefix = LOCALE_INFO[locale].prefix
        const expectedPath = expectedPrefix === '' ? '/' : expectedPrefix
        expect(mockRouter.push).toHaveBeenCalledWith(expectedPath, expectedPath, { locale })
        expect(window.localStorage.getItem(LANDING_LOCALE_STORAGE_KEY)).toBe(locale)
      }
    })

    test('handles missing router gracefully without throwing', () => {
      expect(() => performLanguageChange(null, 'en')).not.toThrow()
    })
  })

  describe('Header Component - Desktop Language Dropdown', () => {
    test('renders language selector button with globe icon and current language label', () => {
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      expect(langButton).toBeInTheDocument()
      expect(langButton).toHaveTextContent('🌐')
      expect(langButton).toHaveTextContent('简体中文')
      // Dropdown menu should not be visible initially
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    test('renders active language correctly in English mode (/en)', () => {
      mockRouter.asPath = '/en'
      mockRouter.locale = 'en'
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      expect(langButton).toHaveTextContent('English')
    })

    test('renders active language correctly in Japanese mode (/ja)', () => {
      mockRouter.asPath = '/ja'
      mockRouter.locale = 'ja'
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      expect(langButton).toHaveTextContent('日本語')
    })

    test('clicking language button opens dropdown with all 6 native languages', () => {
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      fireEvent.click(langButton)

      const menu = screen.getByRole('menu')
      expect(menu).toBeInTheDocument()

      expect(screen.getByRole('menuitem', { name: /简体中文/i })).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: /繁體中文/i })).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: /English/i })).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: /日本語/i })).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: /한국어/i })).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: /Português/i })).toBeInTheDocument()
    })

    test('active language has indicator in dropdown', () => {
      mockRouter.asPath = '/ja'
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      fireEvent.click(langButton)

      const jaItem = screen.getByRole('menuitem', { name: /日本語/i })
      expect(jaItem).toHaveTextContent('✓')
    })

    test('clicking a language option triggers router.push and closes dropdown', () => {
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      fireEvent.click(langButton)

      const koItem = screen.getByRole('menuitem', { name: /한국어/i })
      fireEvent.click(koItem)

      expect(mockRouter.push).toHaveBeenCalledWith('/ko', '/ko', { locale: 'ko' })
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    test('clicking outside dropdown closes it', () => {
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      fireEvent.click(langButton)
      expect(screen.getByRole('menu')).toBeInTheDocument()

      fireEvent.click(document.body)
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    test('pressing Escape closes dropdown', () => {
      render(<Header />)
      const langButton = screen.getByRole('button', { name: /switch language/i })
      fireEvent.click(langButton)
      expect(screen.getByRole('menu')).toBeInTheDocument()

      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape', keyCode: 27 })
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    test('preserves dark mode toggle button next to language selector', () => {
      render(<Header />)
      const darkToggle = screen.getByTitle(/switch to dark mode/i)
      expect(darkToggle).toBeInTheDocument()
    })

    test('does not render User Guide button in Header', () => {
      render(<Header />)
      expect(screen.queryByText('碳基玩家指北')).not.toBeInTheDocument()
      expect(screen.queryByText('User Guide')).not.toBeInTheDocument()
    })
  })

  describe('MobileMenu Component - Multi-Language Selector', () => {
    test('renders all 6 languages in mobile navigation drawer', () => {
      render(<MobileMenu />)
      const menuButton = screen.getByRole('button', { name: /menu/i })
      fireEvent.click(menuButton)

      expect(screen.getByRole('button', { name: /简体中文/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /繁體中文/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /English/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /日本語/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /한국어/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Português/i })).toBeInTheDocument()
    })

    test('active language has indicator in mobile menu', () => {
      mockRouter.asPath = '/ko'
      render(<MobileMenu />)
      const menuButton = screen.getByRole('button', { name: /menu/i })
      fireEvent.click(menuButton)

      const koBtn = screen.getByRole('button', { name: /한국어/i })
      expect(koBtn).toHaveTextContent('✓')
    })

    test('clicking a language option triggers performLanguageChange and closes mobile nav', () => {
      render(<MobileMenu />)
      const menuButton = screen.getByRole('button', { name: /menu/i })
      fireEvent.click(menuButton)

      const ptBtn = screen.getByRole('button', { name: /Português/i })
      fireEvent.click(ptBtn)

      expect(mockRouter.push).toHaveBeenCalledWith('/pt', '/pt', { locale: 'pt' })
    })

    test('does not render User Guide or way.one2agi.com link in mobile menu drawer', () => {
      render(<MobileMenu />)
      const menuButton = screen.getByRole('button', { name: /menu/i })
      fireEvent.click(menuButton)

      expect(screen.queryByText('碳基玩家指北')).not.toBeInTheDocument()
      expect(screen.queryByText('User Guide')).not.toBeInTheDocument()
      expect(screen.queryByText('ユーザーガイド')).not.toBeInTheDocument()
      expect(screen.queryByText('사용자 가이드')).not.toBeInTheDocument()
      expect(screen.queryByText('Guia do Usuário')).not.toBeInTheDocument()
      const allLinks = screen.queryAllByRole('link')
      const hasWayLink = allLinks.some(link => (link.getAttribute('href') || '').includes('way.one2agi.com'))
      expect(hasWayLink).toBe(false)
    })
  })
})
