import React from 'react'
import { render, fireEvent, screen } from '@testing-library/react'

jest.mock('lodash.throttle', () => jest.fn(fn => fn), { virtual: true })

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    toggleDarkMode: jest.fn(),
    locale: {
      NAV: { ARCHIVE: '归档', SEARCH: '搜索' },
      COMMON: { CATEGORY: '分类', TAGS: '标签' }
    }
  }),
  getGlobalSnapshot: () => ({})
}))

import { Header } from '@/themes/starter/components/Header'
import { StarterLangProvider } from '@/themes/starter/i18n'

describe('Header language switch component', () => {
  const origNavigator = global.navigator

  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
    Object.defineProperty(global, 'navigator', {
      value: { languages: ['zh-CN', 'en-US'], language: 'zh-CN' },
      writable: true,
      configurable: true
    })
  })

  afterEach(() => {
    Object.defineProperty(global, 'navigator', {
      value: origNavigator,
      writable: true,
      configurable: true
    })
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  it('renders language toggle and toggles between zh and en', () => {
    render(
      <StarterLangProvider>
        <Header />
      </StarterLangProvider>
    )

    const toggleBtn = screen.getByLabelText(/switch language/i)
    expect(toggleBtn).toBeInTheDocument()

    // Click to toggle to English
    fireEvent.click(toggleBtn)
    expect(localStorage.getItem('starter_lang')).toBe('en')

    // Click again to toggle back to Chinese
    fireEvent.click(toggleBtn)
    expect(localStorage.getItem('starter_lang')).toBe('zh')
  })

  it('updates Logo brand name dynamically between zh and en', () => {
    render(
      <StarterLangProvider>
        <Header />
      </StarterLangProvider>
    )

    // Initially Chinese mode: should show '知行OS'
    expect(screen.getByText('知行OS')).toBeInTheDocument()
    expect(screen.queryByText('LifeOS')).not.toBeInTheDocument()

    // Click language toggle to switch to English
    const toggleBtn = screen.getByLabelText(/switch language/i)
    fireEvent.click(toggleBtn)

    // Now English mode: should show 'LifeOS'
    expect(screen.getByText('LifeOS')).toBeInTheDocument()
    expect(screen.queryByText('知行OS')).not.toBeInTheDocument()
  })

  it('preserves custom Notion logo text when explicitly configured', () => {
    render(
      <StarterLangProvider>
        <Header NOTION_CONFIG={{ STARTER_LOGO_TEXT: 'SuperHuman Lab' }} />
      </StarterLangProvider>
    )

    expect(screen.getByText('SuperHuman Lab')).toBeInTheDocument()

    // Toggle language
    const toggleBtn = screen.getByLabelText(/switch language/i)
    fireEvent.click(toggleBtn)

    // Custom text should still be preserved
    expect(screen.getByText('SuperHuman Lab')).toBeInTheDocument()
  })

  it('updates blog entry button text between zh and en', () => {
    render(
      <StarterLangProvider>
        <Header />
      </StarterLangProvider>
    )

    // In Chinese mode: shows '碳基玩家指北'
    expect(screen.getAllByText('碳基玩家指北').length).toBeGreaterThan(0)

    // Switch to English
    const toggleBtn = screen.getByLabelText(/switch language/i)
    fireEvent.click(toggleBtn)

    // In English mode: shows 'Creator Guide'
    expect(screen.getAllByText('Creator Guide').length).toBeGreaterThan(0)
  })

  it('supports toggling language from mobile drawer toggle button', () => {
    render(
      <StarterLangProvider>
        <Header />
      </StarterLangProvider>
    )

    const mobileToggle = screen.getByLabelText(/移动端切换语言/i)
    expect(mobileToggle).toBeInTheDocument()

    fireEvent.click(mobileToggle)
    expect(localStorage.getItem('starter_lang')).toBe('en')

    fireEvent.click(mobileToggle)
    expect(localStorage.getItem('starter_lang')).toBe('zh')
  })
})
