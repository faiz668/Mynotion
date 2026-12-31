import { renderToStaticMarkup } from 'react-dom/server.node'
import { FloatingBuyButton } from '@/themes/starter/components/FloatingBuyButton'
import { starterConfig } from '@/themes/starter/config'

jest.mock('@/themes/starter/config', () => ({
  starterConfig: jest.fn()
}))

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    push: jest.fn()
  })
}))

describe('starter FloatingBuyButton', () => {
  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders both preview and buy buttons with default configurations', () => {
    starterConfig.mockImplementation((key, defaultValue) => {
      if (key === 'STARTER_FLOATING_BUY_BUTTON_ENABLE') return true
      if (key === 'STARTER_FLOATING_BUY_BUTTON_TEXT') return '立即获取'
      if (key === 'STARTER_FLOATING_BUY_BUTTON_URL') return '#pricing'
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_ENABLE') return true
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_TEXT') return "预览'知行OS'"
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_URL') {
        return 'https://one2agi.notion.site/OS-0cf4f4cfc8e283768ebf81f1d7caec40?source=copy_link'
      }
      return defaultValue
    })

    const html = renderToStaticMarkup(<FloatingBuyButton />)

    // Buy button assertions
    expect(html).toContain('href="#pricing"')
    expect(html).toContain('立即获取')
    expect(html).toContain('floating-buy-btn')
    expect(html).toContain('right-4')

    // Preview button assertions
    expect(html).toContain('https://one2agi.notion.site/OS-0cf4f4cfc8e283768ebf81f1d7caec40?source=copy_link')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain('预览&#x27;知行OS&#x27;')
  })

  it('supports custom text and custom target url for buy button', () => {
    starterConfig.mockImplementation((key, defaultValue) => {
      if (key === 'STARTER_FLOATING_BUY_BUTTON_ENABLE') return true
      if (key === 'STARTER_FLOATING_BUY_BUTTON_TEXT') return '⚡ 抢先体验知行OS'
      if (key === 'STARTER_FLOATING_BUY_BUTTON_URL') return '#pricing-vip'
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_ENABLE') return false
      return defaultValue
    })

    const html = renderToStaticMarkup(<FloatingBuyButton />)

    expect(html).toContain('href="#pricing-vip"')
    expect(html).toContain('⚡ 抢先体验知行OS')
    expect(html).not.toContain('预览')
  })

  it('supports custom preview url and custom preview text', () => {
    starterConfig.mockImplementation((key, defaultValue) => {
      if (key === 'STARTER_FLOATING_BUY_BUTTON_ENABLE') return false
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_ENABLE') return true
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_TEXT') return '查看知行OS在线演示'
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_URL') return 'https://example.com/demo'
      return defaultValue
    })

    const html = renderToStaticMarkup(<FloatingBuyButton />)

    expect(html).toContain('href="https://example.com/demo"')
    expect(html).toContain('查看知行OS在线演示')
    expect(html).not.toContain('立即获取')
  })

  it('does not render when both buttons are disabled', () => {
    starterConfig.mockImplementation((key, defaultValue) => {
      if (key === 'STARTER_FLOATING_BUY_BUTTON_ENABLE') return false
      if (key === 'STARTER_FLOATING_PREVIEW_BUTTON_ENABLE') return false
      return defaultValue
    })

    const html = renderToStaticMarkup(<FloatingBuyButton />)

    expect(html).toBe('')
  })
})

