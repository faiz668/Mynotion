import React from 'react'
import { render, screen, act, fireEvent } from '@testing-library/react'
import Pricing from '@/themes/starter/components/Pricing'
import PayModal from '@/themes/starter/components/PayModal'
import FloatingBuyButton from '@/themes/starter/components/FloatingBuyButton'
import { StarterLangProvider, useStarterLang } from '@/themes/starter/i18n'

// Mock next/router
jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    push: jest.fn()
  })
}))

// Mock qrcode
jest.mock('qrcode', () => ({
  toCanvas: jest.fn(() => Promise.resolve())
}))

// Mock fetch
global.fetch = jest.fn()

function LangTester() {
  const { setLang } = useStarterLang()
  return (
    <div>
      <button onClick={() => setLang('en')}>Set EN</button>
      <button onClick={() => setLang('zh')}>Set ZH</button>
      <Pricing />
    </div>
  )
}

function FloatingTester() {
  const { setLang } = useStarterLang()
  return (
    <div>
      <button onClick={() => setLang('en')}>Set EN</button>
      <button onClick={() => setLang('zh')}>Set ZH</button>
      <FloatingBuyButton />
    </div>
  )
}

describe('Pricing language & currency coupling', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  it('automatically syncs currency to USD in English mode and CNY in Chinese mode', () => {
    render(
      <StarterLangProvider initialLang="zh">
        <LangTester />
      </StarterLangProvider>
    )

    // Initially in Chinese mode
    expect(screen.getByRole('heading', { name: /行动先锋版/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /超级个体版/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /私享进化版/i })).toBeInTheDocument()
    expect(screen.getByText(/279/)).toBeInTheDocument()
    expect(screen.getByText('在校生专属')).toBeInTheDocument()

    // Switch to English
    act(() => {
      screen.getByText('Set EN').click()
    })

    // Pricing cards display $89 / $119 / $129 and English titles
    expect(screen.getByRole('heading', { name: /Action Pioneer/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Solopreneur Pro/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Evolution Elite/i })).toBeInTheDocument()
    expect(screen.getByText(/89/)).toBeInTheDocument()
    expect(screen.getByText(/119/)).toBeInTheDocument()
    expect(screen.getByText(/129/)).toBeInTheDocument()
    expect(screen.getAllByText(/\$/)[0]).toBeInTheDocument()

    // In English mode, student discount must be completely removed
    expect(screen.queryByText('Students Only')).not.toBeInTheDocument()
    expect(screen.queryByText('Youth Grant')).not.toBeInTheDocument()

    // Switch back to Chinese
    act(() => {
      screen.getByText('Set ZH').click()
    })
    expect(screen.getByRole('heading', { name: /行动先锋版/i })).toBeInTheDocument()
    expect(screen.getByText(/279/)).toBeInTheDocument()
    expect(screen.getAllByText(/¥/)[0]).toBeInTheDocument()
    expect(screen.getByText('在校生专属')).toBeInTheDocument()
  })

  it('displays USD prices $89, $119, $129 when user selects USD in Chinese mode', () => {
    render(
      <StarterLangProvider initialLang="zh">
        <Pricing />
      </StarterLangProvider>
    )

    // Initially Chinese mode + CNY
    expect(screen.getByRole('heading', { name: /行动先锋版/i })).toBeInTheDocument()
    expect(screen.getByText(/279/)).toBeInTheDocument()
    expect(screen.getByText(/319/)).toBeInTheDocument()
    expect(screen.getByText(/369/)).toBeInTheDocument()

    // Click USD currency switcher
    const usdBtn = screen.getByRole('button', { name: /Global \/ USD/i })
    fireEvent.click(usdBtn)

    // Must display $89, $119, $129 while keeping Chinese titles
    expect(screen.getByRole('heading', { name: /行动先锋版/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /超级个体版/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /私享进化版/i })).toBeInTheDocument()
    expect(screen.getByText('89')).toBeInTheDocument()
    expect(screen.getByText('119')).toBeInTheDocument()
    expect(screen.getByText('129')).toBeInTheDocument()
    expect(screen.queryByText('279')).not.toBeInTheDocument()
    expect(screen.queryByText('319')).not.toBeInTheDocument()
    expect(screen.queryByText('369')).not.toBeInTheDocument()

    // Switch back to CNY
    const cnyBtn = screen.getByRole('button', { name: /人民币结算/i })
    fireEvent.click(cnyBtn)

    expect(screen.getByText('279')).toBeInTheDocument()
    expect(screen.getByText('319')).toBeInTheDocument()
    expect(screen.getByText('369')).toBeInTheDocument()
  })

  it('preserves custom Notion override in Pricing for custom tier title', () => {
    render(
      <StarterLangProvider initialLang="en">
        <Pricing
          NOTION_CONFIG={{
            STARTER_PRICING_1_TITLE: 'Custom Pioneer VIP'
          }}
        />
      </StarterLangProvider>
    )

    expect(screen.getByText('Custom Pioneer VIP')).toBeInTheDocument()
  })
})

describe('PayModal bilingual & channel coupling', () => {
  it('defaults to Creem payment channel and English labels in English mode without channel switcher', () => {
    render(
      <StarterLangProvider initialLang="en">
        <PayModal visible={true} onClose={jest.fn()} defaultProductId="starter-pro" />
      </StarterLangProvider>
    )

    // Should NOT display channel switch buttons
    expect(screen.queryByRole('button', { name: /微信支付/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Global Credit Card \/ Creem/i })).not.toBeInTheDocument()

    // Order summary shows Creem settlement
    expect(screen.getByText(/Global Credit Card \/ Creem \(USD\)/i)).toBeInTheDocument()
    // Delivery email label in English
    expect(screen.getByText(/Delivery Email/i)).toBeInTheDocument()
    // Checkout button for Creem in English
    expect(screen.getByText(/Proceed to Secure Checkout/i)).toBeInTheDocument()
    // Student discount should NOT appear in English mode
    expect(screen.queryByText(/Youth Grant/i)).not.toBeInTheDocument()
  })

  it('defaults to WeChat Pay channel and Chinese labels in Chinese mode without channel switcher', () => {
    render(
      <StarterLangProvider initialLang="zh">
        <PayModal visible={true} onClose={jest.fn()} defaultProductId="starter-pro" />
      </StarterLangProvider>
    )

    // Should NOT display channel switch buttons
    expect(screen.queryByRole('button', { name: /Creem/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /微信支付 \(¥\)/i })).not.toBeInTheDocument()

    // Order summary shows WeChat settlement
    expect(screen.getByText(/微信支付 \(CNY\)/i)).toBeInTheDocument()
    // Delivery email label in Chinese
    expect(screen.getByText(/接收发货邮箱/i)).toBeInTheDocument()
    // Checkout button in Chinese
    expect(screen.getByText(/立即支付/i)).toBeInTheDocument()
    // Student discount should appear in Chinese mode
    expect(screen.getByText(/青年启航/i)).toBeInTheDocument()
  })

  it('renders SUCCESS step with bilingual content in English', () => {
    render(
      <StarterLangProvider initialLang="en">
        <PayModal
          visible={true}
          onClose={jest.fn()}
          defaultProductId="starter-pro"
          initialStep="SUCCESS"
          initialEmail="buyer@example.com"
          initialOrderId="CREEM_ORDER_123"
        />
      </StarterLangProvider>
    )

    expect(screen.getByText(/Payment Successful/i)).toBeInTheDocument()
    expect(screen.getByText(/Your template link and onboarding guide have been sent to:/i)).toBeInTheDocument()
    expect(screen.getByText(/Order ID:/i)).toBeInTheDocument()
    expect(screen.getByText(/buyer@example.com/i)).toBeInTheDocument()
    expect(screen.getByText(/Open My LifeOS/i)).toBeInTheDocument()
    // Localized English success note
    expect(screen.getByText(/Usually delivered to your email in 1~3 minutes/i)).toBeInTheDocument()
    // Domestic WeChat QR should NOT be displayed to overseas buyers
    expect(screen.queryByAltText(/Delivery & Support/i)).not.toBeInTheDocument()
  })

  it('filters out custom Chinese WeChat/Official Account note in English mode', () => {
    const customConfig = {
      STARTER_PAY_SUCCESS_NOTE: '通常 1~3 分钟内送达邮箱，请务必关注公众号获取后续的支持，公众号获取群聊'
    }

    render(
      <StarterLangProvider initialLang="en">
        <PayModal
          visible={true}
          onClose={jest.fn()}
          defaultProductId="starter-pro"
          initialStep="SUCCESS"
          initialEmail="buyer@example.com"
          initialOrderId="CREEM_ORDER_123"
          config={customConfig}
        />
      </StarterLangProvider>
    )

    // Should NOT display Chinese WeChat/Official account text in English mode
    expect(screen.queryByText(/关注公众号/i)).not.toBeInTheDocument()
    // Should display English delivery note
    expect(screen.getByText(/Usually delivered to your email in 1~3 minutes/i)).toBeInTheDocument()
  })

  it('preserves custom Chinese note in Chinese mode', () => {
    const customConfig = {
      STARTER_PAY_SUCCESS_NOTE: '通常 1~3 分钟内送达邮箱，请务必关注公众号获取后续的支持，公众号获取群聊'
    }

    render(
      <StarterLangProvider initialLang="zh">
        <PayModal
          visible={true}
          onClose={jest.fn()}
          defaultProductId="starter-pro"
          initialStep="SUCCESS"
          initialEmail="buyer@example.com"
          initialOrderId="WX_ORDER_456"
          config={customConfig}
        />
      </StarterLangProvider>
    )

    expect(screen.getByText(/关注公众号获取后续的支持/i)).toBeInTheDocument()
  })
})

describe('FloatingBuyButton bilingual text coupling', () => {
  it('switches text between Chinese and English for both buy and preview buttons', () => {
    render(
      <StarterLangProvider initialLang="zh">
        <FloatingTester />
      </StarterLangProvider>
    )

    // In Chinese mode
    expect(screen.getByText('立即获取')).toBeInTheDocument()
    expect(screen.getByText("预览'知行OS'")).toBeInTheDocument()

    // Switch to English
    act(() => {
      screen.getByText('Set EN').click()
    })
    expect(screen.getByText('Get LifeOS')).toBeInTheDocument()
    expect(screen.getByText("Preview 'LifeOS'")).toBeInTheDocument()
  })
})
