import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Pricing } from '@/themes/landing/components/Pricing'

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

const mockSiteConfig = jest.fn((key, defaultVal, extendConfig) => {
  const actual = jest.requireActual('@/lib/config')
  return actual.siteConfig(key, defaultVal, extendConfig)
})
jest.mock('@/lib/config', () => ({
  ...jest.requireActual('@/lib/config'),
  siteConfig: (...args) => mockSiteConfig(...args)
}))

jest.mock('@/themes/landing/components/ClipperPayModal', () => {
  const actual = jest.requireActual('@/themes/landing/components/ClipperPayModal')
  return {
    __esModule: true,
    default: jest.fn(props => (
      props.visible ? (
        <div
          data-testid="mock-pay-modal"
          data-initial-plan={props.initialPlan}
          data-initial-channel={props.initialChannel}>
          Mock ClipperPayModal
        </div>
      ) : null
    )),
    deriveUserCode: jest.fn(() => 'ONE-GUEST0'),
    isGuestUserCode: jest.fn((...args) => actual.isGuestUserCode(...args)),
    GUEST_USER_CODE: actual.GUEST_USER_CODE
  }
})

describe('themes/landing/components/Pricing - Region-First & Side-by-Side Dual Cards', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
    mockSiteConfig.mockImplementation((key, defaultVal, extendConfig) => {
      const actual = jest.requireActual('@/lib/config')
      return actual.siteConfig(key, defaultVal, extendConfig)
    })
    mockUseRouter.mockReturnValue({
      asPath: '/',
      push: jest.fn()
    })
  })

  describe('1. Default Rendering in China Region (/)', () => {
    it('renders Region Switcher defaulting to China region (CNY / 微信)', () => {
      render(<Pricing />)

      const cnRegionBtn = screen.getByRole('button', { name: /中国/i })
      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })

      expect(cnRegionBtn).toBeInTheDocument()
      expect(globalRegionBtn).toBeInTheDocument()

      // Side-by-side: Card 1 shows ¥29 and Card 2 shows ¥269 simultaneously
      expect(screen.getByText('¥29')).toBeInTheDocument()
      expect(screen.getByText('¥269')).toBeInTheDocument()
      expect(screen.queryByText('$129')).not.toBeInTheDocument()
      expect(screen.queryByText('$9.9')).not.toBeInTheDocument()
    })

    it('displays 拥有所有功能 in cards by default', () => {
      render(<Pricing />)

      const featureItems = screen.getAllByText('拥有所有功能')
      expect(featureItems.length).toBeGreaterThanOrEqual(1)
    })

    it('renders China card action buttons as pure buttons without enclosing <a> tags when custom URLs are null', () => {
      render(<Pricing />)

      const monthBtn = screen.getByRole('button', { name: /月度/i })
      const proBtn = screen.getByRole('button', { name: /永久/i })

      expect(monthBtn).toBeInTheDocument()
      expect(proBtn).toBeInTheDocument()
      expect(monthBtn.closest('a')).toBeNull()
      expect(proBtn.closest('a')).toBeNull()
    })
  })

  describe('2. Region Switching Interaction (CN ⇄ Global)', () => {
    it('switches to Global region on click, updating prices to $9.9 and $129 simultaneously', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)

      // Shows $9.9 and $129 simultaneously
      expect(screen.getByText('$9.9')).toBeInTheDocument()
      expect(screen.getByText('$129')).toBeInTheDocument()
      expect(screen.queryByText('¥29')).not.toBeInTheDocument()
      expect(screen.queryByText('¥269')).not.toBeInTheDocument()
    })

    it('switches back to China region on clicking CN region button', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)
      expect(screen.getByText('$9.9')).toBeInTheDocument()

      const cnRegionBtn = screen.getByRole('button', { name: /中国/i })
      fireEvent.click(cnRegionBtn)
      expect(screen.getByText('¥29')).toBeInTheDocument()
      expect(screen.getByText('¥269')).toBeInTheDocument()
    })
  })

  describe('3. Global Pass Pre-Checkout Modal Interception & Pure Buttons (Anti-Bypass)', () => {
    it('renders pure buttons without enclosing links to prevent right-click / middle-click bypass', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)

      // No direct checkout links should be present on Global cards
      const links = screen.queryAllByRole('link')
      const creemLink = links.find(l => (l.getAttribute('href') || '').includes('creem.io'))
      expect(creemLink).toBeUndefined()

      // The action buttons must exist as pure interactive buttons without enclosing <a>
      const monthBtn = screen.getByRole('button', { name: /开通月度版/i })
      const proBtn = screen.getByRole('button', { name: /立即永久买断|Buy Lifetime|Global Pass/i })
      expect(monthBtn).toBeInTheDocument()
      expect(proBtn).toBeInTheDocument()
      expect(monthBtn.closest('a')).toBeNull()
      expect(proBtn.closest('a')).toBeNull()
    })

    it('renders Cards / Apple Pay badge on Global cards', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)

      expect(screen.getByText('Cards / Apple Pay')).toBeInTheDocument()
    })
  })

  describe('4. Modal Integration & Props', () => {
    it('passes initialPlan=month and initialChannel=wechat when clicking China month button', () => {
      render(<Pricing />)

      const monthBtn = screen.getByRole('button', { name: /月度/i })
      fireEvent.click(monthBtn)

      const modal = screen.getByTestId('mock-pay-modal')
      expect(modal).toBeInTheDocument()
      expect(modal.getAttribute('data-initial-plan')).toBe('month')
      expect(modal.getAttribute('data-initial-channel')).toBe('wechat')
    })

    it('passes initialPlan=pro and initialChannel=wechat when clicking China pro button', () => {
      render(<Pricing />)

      const proBtn = screen.getByRole('button', { name: /永久/i })
      fireEvent.click(proBtn)

      const modal = screen.getByTestId('mock-pay-modal')
      expect(modal).toBeInTheDocument()
      expect(modal.getAttribute('data-initial-plan')).toBe('pro')
      expect(modal.getAttribute('data-initial-channel')).toBe('wechat')
    })

    it('passes initialPlan=month and initialChannel=creem when clicking Global month button', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)

      const monthBtn = screen.getByRole('button', { name: /开通月度版/i })
      fireEvent.click(monthBtn)

      const modal = screen.getByTestId('mock-pay-modal')
      expect(modal).toBeInTheDocument()
      expect(modal.getAttribute('data-initial-plan')).toBe('month')
      expect(modal.getAttribute('data-initial-channel')).toBe('creem')
    })

    it('passes initialPlan=pro and initialChannel=creem when clicking Global pro button', () => {
      render(<Pricing />)

      const globalRegionBtn = screen.getByRole('button', { name: /国际/i })
      fireEvent.click(globalRegionBtn)

      const proBtn = screen.getByRole('button', { name: /立即永久买断|Buy Lifetime|Global Pass/i })
      fireEvent.click(proBtn)

      const modal = screen.getByTestId('mock-pay-modal')
      expect(modal).toBeInTheDocument()
      expect(modal.getAttribute('data-initial-plan')).toBe('pro')
      expect(modal.getAttribute('data-initial-channel')).toBe('creem')
    })
  })

  describe('5. English Route Localization (/en)', () => {
    it('defaults to Global region and renders English copies when route is /en', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        push: jest.fn()
      })

      render(<Pricing />)

      expect(screen.getByText('$9.9')).toBeInTheDocument()
      expect(screen.getByText('$129')).toBeInTheDocument()
      expect(screen.queryByText('¥29')).not.toBeInTheDocument()
      expect(screen.queryByText('¥269')).not.toBeInTheDocument()
    })
  })

  describe('6. Non-EN Localization & Button Differentiation (/ja)', () => {
    it('renders distinct button labels for monthly vs lifetime in Japanese without homogenization', () => {
      mockUseRouter.mockReturnValue({
        asPath: '/ja',
        push: jest.fn()
      })

      render(<Pricing />)

      // In Japanese, monthly button must say 月額プランを開始 and lifetime button must say 永久ライセンスを購入
      expect(screen.getByRole('button', { name: '月額プランを開始' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '永久ライセンスを購入' })).toBeInTheDocument()
    })
  })

  describe('7. Permanent Member Duplicate Payment Protection', () => {
    it('shows permanent active button and opens modal instead of Creem when permanent user clicks Global card', () => {
      localStorage.setItem('we2n_status', 'permanent_pro')
      mockUseRouter.mockReturnValue({
        asPath: '/en',
        push: jest.fn()
      })

      render(<Pricing />)

      const activeBtns = screen.getAllByRole('button', { name: /✓ Lifetime Pass Active/i })
      expect(activeBtns.length).toBe(2)

      // Clicking Global Lifetime button should trigger modal instead of external navigation
      fireEvent.click(activeBtns[1])
      const modal = screen.getByTestId('mock-pay-modal')
      expect(modal).toBeInTheDocument()
      expect(modal.getAttribute('data-initial-plan')).toBe('pro')
      expect(modal.getAttribute('data-initial-channel')).toBe('creem')
    })
  })

  describe('8. Dynamic Pricing Synchronization from /api/license/config', () => {
    it('updates displayed prices to dynamic values returned by /api/license/config', async () => {
      const originalFetch = global.fetch
      global.fetch = jest.fn((url) => {
        if (url === '/api/license/config') {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({
              ok: true,
              pricing: {
                cny: 0.1,
                month_cny: 0.05,
                usd: 0.1,
                month_usd: 0.05
              }
            })
          })
        }
        return Promise.reject(new Error(`Unknown url: ${url}`))
      })

      try {
        render(<Pricing />)

        // After fetch completes, pricing should update from ¥269 to ¥0.1, and monthly to ¥0.05
        expect(await screen.findByText('¥0.1')).toBeInTheDocument()
        expect(await screen.findByText('¥0.05')).toBeInTheDocument()
        expect(screen.queryByText('¥269')).not.toBeInTheDocument()
        expect(screen.queryByText('¥29')).not.toBeInTheDocument()
      } finally {
        global.fetch = originalFetch
      }
    })
  })

  describe('9. Header Dark Mode Contrast & Accessibility (WCAG 2.1)', () => {
    it('applies high-contrast dark mode classes to pricing header elements', () => {
      render(<Pricing />)

      const heading = screen.getByRole('heading', { level: 2, name: /one2notion 会员计划/i })
      expect(heading).toBeInTheDocument()
      // Main heading must have dark:text-white for high contrast against dark background
      expect(heading.className).toContain('dark:text-white')

      // Badge must have dark mode styling
      const badge = screen.getByText('买断授权 · 终身更新')
      expect(badge.className).toContain('dark:text-blue-300')
      expect(badge.className).toContain('dark:bg-blue-950/60')

      // Subtitle paragraph must have dark mode text color
      const subtitle = screen.getByText(/一次购买 · 纯净无广告 · 终身使用与持续更新/i)
      expect(subtitle.className).toContain('dark:text-gray-400')
    })
  })
})

