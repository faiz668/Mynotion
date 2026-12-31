import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Comparison from '@/themes/landing/components/Comparison'
import FloatingCta from '@/themes/landing/components/FloatingCta'
import Header from '@/themes/landing/components/Header'

const mockUseRouter = jest.fn()
jest.mock('next/router', () => ({
  useRouter: () => mockUseRouter()
}))

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    toggleDarkMode: jest.fn()
  }),
  getGlobalSnapshot: () => ({})
}))

jest.mock('@/themes/landing/components/Logo', () => {
  return function MockLogo() {
    return <div data-testid="mock-logo">Logo</div>
  }
})

jest.mock('@/themes/landing/components/MobileMenu', () => {
  return function MockMobileMenu() {
    return <div data-testid="mock-mobile-menu">MobileMenu</div>
  }
})

describe('themes/landing - Comparison & FloatingCta Localization and Interactions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseRouter.mockReturnValue({
      asPath: '/',
      push: jest.fn()
    })
  })

  describe('Comparison Component', () => {
    it('renders Chinese title and subtitle in default route', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/',
        push: jest.fn()
      })

      render(<Comparison />)
      expect(screen.getByText('剪藏产品对比')).toBeInTheDocument()
      expect(
        screen.getByText('告别排版错乱、图片失效与昂贵订阅，一目了然看清各款工具的体验与能力差异。')
      ).toBeInTheDocument()
    })

    it('renders English title and subtitle when path starts with /en', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        push: jest.fn()
      })

      render(<Comparison />)
      expect(screen.getByText('Web Clipper Comparison')).toBeInTheDocument()
      expect(
        screen.getByText('Say goodbye to broken formatting, dead image links, and expensive subscriptions. Compare real-world features at a glance.')
      ).toBeInTheDocument()
    })
  })

  describe('FloatingCta Component', () => {
    it('renders 立即获取 in Chinese mode and handles click to scroll to #pricing', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/',
        push: jest.fn()
      })

      const scrollIntoViewMock = jest.fn()
      const pricingElement = document.createElement('div')
      pricingElement.id = 'pricing'
      pricingElement.scrollIntoView = scrollIntoViewMock
      document.body.appendChild(pricingElement)

      render(<FloatingCta />)
      const ctaBtn = screen.getByTestId('floating-cta-button')
      expect(ctaBtn).toBeInTheDocument()
      expect(screen.getByText('立即获取')).toBeInTheDocument()
      expect(ctaBtn.getAttribute('href')).toBe('#pricing')

      fireEvent.click(ctaBtn)
      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'start'
      })

      document.body.removeChild(pricingElement)
    })

    it('renders Get Started in English mode when path starts with /en', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        push: jest.fn()
      })

      render(<FloatingCta />)
      expect(screen.getByText('Get Started')).toBeInTheDocument()
    })
  })

  describe('Header Component', () => {
    it('renders clean navigation without duplicate pricing button and supports localization', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/',
        push: jest.fn()
      })

      render(<Header />)
      expect(screen.queryByText('碳基玩家指北')).not.toBeInTheDocument()
      expect(screen.queryByText('价格方案')).not.toBeInTheDocument()
      expect(screen.getByText('one2notion')).toBeInTheDocument()
      expect(screen.getByText('clipper')).toBeInTheDocument()
    })

    it('renders branding in English mode', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        push: jest.fn()
      })

      render(<Header />)
      expect(screen.getByText('one2notion')).toBeInTheDocument()
      expect(screen.getByText('clipper')).toBeInTheDocument()
    })

    it('toggles language between Chinese and English with explicit locale options', () => {
      const mockPush = jest.fn()
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        locale: 'en',
        push: mockPush
      })

      render(<Header />)
      const langBtn = screen.getByTitle('Switch Language / 切换语言')
      fireEvent.click(langBtn)
      const zhOption = screen.getByRole('menuitem', { name: /简体中文/i })
      fireEvent.click(zhOption)

      expect(mockPush).toHaveBeenCalledWith('/', '/', { locale: 'zh-CN' })
    })
  })
})
