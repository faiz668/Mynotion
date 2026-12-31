import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import AffiliatePage from '@/pages/affiliate'

let mockQuery = {}
let mockAsPath = '/affiliate'
let mockReplace = jest.fn()
jest.mock('next/router', () => ({
  useRouter: () => ({
    query: mockQuery,
    isReady: true,
    pathname: '/affiliate',
    asPath: mockAsPath,
    search: '',
    replace: mockReplace
  })
}))

describe('Affiliate Toast Stacking & Layering', () => {
  beforeEach(() => {
    mockQuery = { code: 'ONE-TESTCODE' }
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, is_authenticated: false, user_code: 'ONE-TESTCODE', exchange_rates: { USD_CNY: 7.2 } })
    })
    sessionStorage.clear()
    localStorage.clear()
    jest.clearAllMocks()
  })

  test('Toast notification uses z-[100] and renders above modals', async () => {
    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
    })

    // 打开找回密码弹窗
    const forgotBtn = screen.getByRole('button', { name: /忘记密码/i })
    fireEvent.click(forgotBtn)

    // 弹窗出现
    expect(await screen.findByRole('heading', { name: /找回提现安全密码/i })).toBeInTheDocument()

    // 触发一个 toast 错误 (如点击发送验证码未填邮箱)
    const sendCodeBtn = screen.getByRole('button', { name: /发送验证码/i })
    fireEvent.click(sendCodeBtn)

    // 检查 toast 容器
    const toast = await screen.findByText(/请输入您的 Notion 注册邮箱/i)
    const toastContainer = toast.closest('div.fixed')
    expect(toastContainer).toHaveClass('z-[100]')
  })
})

describe('Affiliate 6-Language Locales', () => {
  test('exports SUPPORTED_LOCALES and LOCALE_META correctly', async () => {
    const { SUPPORTED_LOCALES, LOCALE_META } = await import('@/components/affiliate/locales')
    expect(SUPPORTED_LOCALES).toEqual(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'pt'])
    for (const loc of SUPPORTED_LOCALES) {
      expect(LOCALE_META[loc]).toBeDefined()
      expect(LOCALE_META[loc].code).toBe(loc)
      expect(LOCALE_META[loc].label).toBeTruthy()
      expect(LOCALE_META[loc].icon).toBeTruthy()
    }
  })

  test('exports complete sections for all 6 locales', async () => {
    const { SUPPORTED_LOCALES, AFFILIATE_LOCALES } = await import('@/components/affiliate/locales')
    for (const loc of SUPPORTED_LOCALES) {
      const dict = AFFILIATE_LOCALES[loc]
      expect(dict).toBeDefined()

      // Header
      expect(dict.header.title).toBeTruthy()
      expect(dict.header.subtitle).toBeTruthy()
      expect(dict.header.changePwd).toBeTruthy()
      expect(dict.header.logout).toBeTruthy()
      expect(dict.header.themeToggle).toBeTruthy()
      expect(dict.header.switchLang).toBeTruthy()

      // Login
      expect(dict.login.title).toBeTruthy()
      expect(dict.login.subtitle).toBeTruthy()
      expect(dict.login.emailLabel).toBeTruthy()
      expect(dict.login.emailPlaceholder).toBeTruthy()
      expect(dict.login.pwdLabel).toBeTruthy()
      expect(dict.login.pwdPlaceholder).toBeTruthy()
      expect(dict.login.forgotPwd).toBeTruthy()
      expect(dict.login.submitBtn).toBeTruthy()
      expect(dict.login.verifying).toBeTruthy()
      expect(dict.login.securityFootnote).toBeTruthy()
      expect(dict.login.errEmptyCredentials).toBeTruthy()

      // Dashboard
      expect(dict.dashboard.title).toBeTruthy()
      expect(dict.dashboard.certifiedBadge).toBeTruthy()
      expect(dict.dashboard.userCodeLabel).toBeTruthy()
      expect(dict.dashboard.balanceTitle).toBeTruthy()
      expect(dict.dashboard.balanceNotice).toBeTruthy()
      expect(dict.dashboard.multiCurrencyTitle).toBeTruthy()
      expect(dict.dashboard.multiCurrencyDesc).toBeTruthy()
      expect(dict.dashboard.securityTitle).toBeTruthy()
      expect(dict.dashboard.canWithdraw).toBeTruthy()
      expect(dict.dashboard.statusNormal).toBeTruthy()
      expect(dict.dashboard.pwdSet).toBeTruthy()
      expect(dict.dashboard.mutexNotice).toBeTruthy()
      expect(dict.dashboard.fxDisclaimer).toBeTruthy()
      expect(dict.dashboard.tabs.wise).toBeTruthy()
      expect(dict.dashboard.tabs.alipay).toBeTruthy()
      expect(dict.dashboard.wiseNotice).toBeTruthy()
      expect(dict.dashboard.alipayNotice).toBeTruthy()
      expect(dict.dashboard.wiseEmailMode).toBeTruthy()
      expect(dict.dashboard.wiseBankMode).toBeTruthy()
      expect(dict.dashboard.withdrawBtn).toBeTruthy()
      expect(dict.dashboard.withdrawing).toBeTruthy()
      expect(dict.dashboard.pendingTitle).toBeTruthy()
      expect(dict.dashboard.pendingDesc).toBeTruthy()
      expect(dict.dashboard.recentOrdersTitle).toBeTruthy()
      expect(dict.dashboard.noOrders).toBeTruthy()

      // Forgot Modal
      expect(dict.forgotModal.title).toBeTruthy()
      expect(dict.forgotModal.subtitle).toBeTruthy()
      expect(dict.forgotModal.accountLabel).toBeTruthy()
      expect(dict.forgotModal.accountPlaceholder).toBeTruthy()
      expect(dict.forgotModal.codeLabel).toBeTruthy()
      expect(dict.forgotModal.codePlaceholder).toBeTruthy()
      expect(dict.forgotModal.sendCode).toBeTruthy()
      expect(dict.forgotModal.sendingCode).toBeTruthy()
      expect(dict.forgotModal.cooldownSuffix).toBeTruthy()
      expect(dict.forgotModal.newPwdLabel).toBeTruthy()
      expect(dict.forgotModal.newPwdPlaceholder).toBeTruthy()
      expect(dict.forgotModal.confirmPwdLabel).toBeTruthy()
      expect(dict.forgotModal.confirmPwdPlaceholder).toBeTruthy()
      expect(dict.forgotModal.submitBtn).toBeTruthy()
      expect(dict.forgotModal.submitting).toBeTruthy()
      expect(dict.forgotModal.successToast).toBeTruthy()
      expect(dict.forgotModal.errEmptyAccount).toBeTruthy()
      expect(dict.forgotModal.errEmptyCode).toBeTruthy()
      expect(dict.forgotModal.errEmptyPwd).toBeTruthy()
      expect(dict.forgotModal.errShortPwd).toBeTruthy()
      expect(dict.forgotModal.errPwdMismatch).toBeTruthy()

      // Init Modal
      expect(dict.initModal.title).toBeTruthy()
      expect(dict.initModal.subtitle).toBeTruthy()
      expect(dict.initModal.notice).toBeTruthy()
      expect(dict.initModal.pwdLabel).toBeTruthy()
      expect(dict.initModal.pwdPlaceholder).toBeTruthy()
      expect(dict.initModal.confirmLabel).toBeTruthy()
      expect(dict.initModal.confirmPlaceholder).toBeTruthy()
      expect(dict.initModal.submitBtn).toBeTruthy()
      expect(dict.initModal.submitting).toBeTruthy()
      expect(dict.initModal.successToast).toBeTruthy()
      expect(dict.initModal.errEmptyPwd).toBeTruthy()
      expect(dict.initModal.errPwdMismatch).toBeTruthy()
      expect(dict.initModal.errShortPwd).toBeTruthy()

      // Change Modal
      expect(dict.changeModal.title).toBeTruthy()
      expect(dict.changeModal.subtitle).toBeTruthy()
      expect(dict.changeModal.oldPwdLabel).toBeTruthy()
      expect(dict.changeModal.oldPwdPlaceholder).toBeTruthy()
      expect(dict.changeModal.newPwdLabel).toBeTruthy()
      expect(dict.changeModal.newPwdPlaceholder).toBeTruthy()
      expect(dict.changeModal.confirmLabel).toBeTruthy()
      expect(dict.changeModal.confirmPlaceholder).toBeTruthy()
      expect(dict.changeModal.submitBtn).toBeTruthy()
      expect(dict.changeModal.submitting).toBeTruthy()
      expect(dict.changeModal.forgotOldPwd).toBeTruthy()
      expect(dict.changeModal.successToast).toBeTruthy()
      expect(dict.changeModal.errEmpty).toBeTruthy()
      expect(dict.changeModal.errMismatch).toBeTruthy()
      expect(dict.changeModal.errLength).toBeTruthy()
      expect(dict.changeModal.otpTitle).toBeTruthy()
      expect(dict.changeModal.otpSubtitle).toBeTruthy()
      expect(dict.changeModal.otpCodeLabel).toBeTruthy()
      expect(dict.changeModal.sendOtp).toBeTruthy()
      expect(dict.changeModal.sendingOtp).toBeTruthy()
      expect(dict.changeModal.submitResetBtn).toBeTruthy()

      // Rebind Alipay Modal
      expect(dict.rebindAlipayModal.title).toBeTruthy()
      expect(dict.rebindAlipayModal.subtitle).toBeTruthy()
      expect(dict.rebindAlipayModal.accountLabel).toBeTruthy()
      expect(dict.rebindAlipayModal.accountPlaceholder).toBeTruthy()
      expect(dict.rebindAlipayModal.nameLabel).toBeTruthy()
      expect(dict.rebindAlipayModal.namePlaceholder).toBeTruthy()
      expect(dict.rebindAlipayModal.pwdLabel).toBeTruthy()
      expect(dict.rebindAlipayModal.pwdPlaceholder).toBeTruthy()
      expect(dict.rebindAlipayModal.submitBtn).toBeTruthy()
      expect(dict.rebindAlipayModal.submitting).toBeTruthy()
      expect(dict.rebindAlipayModal.successToast).toBeTruthy()
      expect(dict.rebindAlipayModal.errEmptyAccount).toBeTruthy()
      expect(dict.rebindAlipayModal.errEmptyName).toBeTruthy()
      expect(dict.rebindAlipayModal.errEmptyPwd).toBeTruthy()

      // Confirm Withdraw Modal
      expect(dict.confirmWithdrawModal).toBeDefined()
      expect(dict.confirmWithdrawModal.title).toBeTruthy()
      expect(dict.confirmWithdrawModal.subtitle).toBeTruthy()
      expect(dict.confirmWithdrawModal.amountLabel).toBeTruthy()
      expect(dict.confirmWithdrawModal.channelLabel).toBeTruthy()
      expect(dict.confirmWithdrawModal.wiseChannel).toBeTruthy()
      expect(dict.confirmWithdrawModal.alipayChannel).toBeTruthy()
      expect(dict.confirmWithdrawModal.accountLabel).toBeTruthy()
      expect(dict.confirmWithdrawModal.pwdLabel).toBeTruthy()
      expect(dict.confirmWithdrawModal.pwdPlaceholder).toBeTruthy()
      expect(dict.confirmWithdrawModal.forgotPwd).toBeTruthy()
      expect(dict.confirmWithdrawModal.cancelBtn).toBeTruthy()
      expect(dict.confirmWithdrawModal.submitBtn).toBeTruthy()
      expect(dict.confirmWithdrawModal.submitting).toBeTruthy()
      expect(dict.confirmWithdrawModal.errEmptyPwd).toBeTruthy()
      expect(dict.confirmWithdrawModal.errPwdLength).toBeTruthy()
      expect(dict.confirmWithdrawModal.errFailed).toBeTruthy()
      expect(dict.confirmWithdrawModal.errLocked).toBeTruthy()
      expect(dict.confirmWithdrawModal.resetPwdBtn).toBeTruthy()
    }
  })

  test('getAffiliateTranslation returns translation or falls back to zh-CN', async () => {
    const { getAffiliateTranslation } = await import('@/components/affiliate/locales')
    expect(getAffiliateTranslation('en').header.title).toBe('one2notion')
    expect(getAffiliateTranslation('ja').login.title).toBeTruthy()
    expect(getAffiliateTranslation('unknown-lang').header.subtitle).toBe('创作者收益结算中心')
    expect(getAffiliateTranslation(null).header.subtitle).toBe('创作者收益结算中心')
  })

  test('resolveAffiliateLocale resolves from query, asPath, localStorage, or fallback', async () => {
    const { resolveAffiliateLocale } = await import('@/components/affiliate/locales')
    // Query param
    expect(resolveAffiliateLocale({ query: { lang: 'en' } })).toBe('en')
    expect(resolveAffiliateLocale({ query: { lang: 'ja' } })).toBe('ja')
    expect(resolveAffiliateLocale({ query: { lang: 'ko' } })).toBe('ko')
    expect(resolveAffiliateLocale({ query: { lang: 'pt' } })).toBe('pt')
    expect(resolveAffiliateLocale({ query: { lang: 'zh-tw' } })).toBe('zh-TW')
    expect(resolveAffiliateLocale({ query: { lang: 'zh-CN' } })).toBe('zh-CN')

    // asPath prefix
    expect(resolveAffiliateLocale({ query: {}, asPath: '/ja/affiliate' })).toBe('ja')
    expect(resolveAffiliateLocale({ query: {}, asPath: '/zh-tw/affiliate' })).toBe('zh-TW')
    expect(resolveAffiliateLocale({ query: {}, asPath: '/affiliate?lang=ko' })).toBe('ko')

    // Fallback
    expect(resolveAffiliateLocale({ query: {} })).toBe('zh-CN')
    expect(resolveAffiliateLocale(null)).toBe('zh-CN')
  })
})

describe('Affiliate Portal 6-Language Internationalization (Header, Login Card, Dashboard)', () => {
  beforeEach(() => {
    mockQuery = {}
    mockAsPath = '/affiliate'
    mockReplace = jest.fn().mockResolvedValue(true)
    sessionStorage.clear()
    localStorage.clear()
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: false,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })
    jest.clearAllMocks()
  })

  describe('Header 6-Language Dropdown', () => {
    test('renders 6-language dropdown trigger with current locale label and chevron', async () => {
      render(<AffiliatePage />)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /切换语言|Switch language/i })).toBeInTheDocument()
      })
      const triggerBtn = screen.getByRole('button', { name: /切换语言|Switch language/i })
      expect(triggerBtn).toHaveTextContent('简体中文')
    })

    test('opens dropdown on click, displays all 6 languages with active checkmark, and switches locale', async () => {
      render(<AffiliatePage />)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /切换语言|Switch language/i })).toBeInTheDocument()
      })

      const triggerBtn = screen.getByRole('button', { name: /切换语言|Switch language/i })
      fireEvent.click(triggerBtn)

      // Dropdown options visible
      expect(screen.getByRole('option', { name: /English/i })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: /日本語/i })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: /한국어/i })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: /Português/i })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: /繁體中文/i })).toBeInTheDocument()
      const zhOption = screen.getByRole('option', { name: /简体中文/i })
      expect(zhOption).toHaveTextContent('✓')

      // Switch to English
      const enOption = screen.getByRole('option', { name: /English/i })
      fireEvent.click(enOption)

      // Dropdown closes, currentLocale updates to en, localStorage saved
      expect(localStorage.getItem('clipper_locale')).toBe('en')
      expect(screen.queryByRole('option', { name: /日本語/i })).not.toBeInTheDocument()

      // Header logo subtitle updates to English
      expect(screen.getByText('Creator Earnings Portal')).toBeInTheDocument()
    })

    test('closes dropdown when Escape key is pressed or clicked outside', async () => {
      render(<AffiliatePage />)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /切换语言|Switch language/i })).toBeInTheDocument()
      })

      const triggerBtn = screen.getByRole('button', { name: /切换语言|Switch language/i })
      fireEvent.click(triggerBtn)
      expect(screen.getByRole('option', { name: /English/i })).toBeInTheDocument()

      // Press Escape
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('option', { name: /English/i })).not.toBeInTheDocument()

      // Open and click outside
      fireEvent.click(triggerBtn)
      expect(screen.getByRole('option', { name: /English/i })).toBeInTheDocument()
      fireEvent.mouseDown(document.body)
      expect(screen.queryByRole('option', { name: /English/i })).not.toBeInTheDocument()
    })
  })

  describe('Login Card 6-Language Internationalization', () => {
    test('renders Login Card in Japanese (ja)', async () => {
      mockQuery = { lang: 'ja' }
      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: '出金センター認証' })).toBeInTheDocument()
      })

      expect(screen.getByText('アカウント情報を入力して残高を確認し、出金を申請してください')).toBeInTheDocument()
      expect(screen.getByText('Notion ログインメールアドレス')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
      expect(screen.getByText('出金セキュリティパスワード')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('6文字以上の出金パスワードを入力')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'パスワードをお忘れですか？' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /出金センターへ進む ➔/i })).toBeInTheDocument()
      // Translated security footnote (replaces hardcoded Chinese)
      expect(screen.getByText('🛡️ USD 統一決済 · Alipay / Wise 直接送金 · サーバーにメモを保存しません')).toBeInTheDocument()
    })

    test('renders Login Card in Korean (ko)', async () => {
      mockQuery = { lang: 'ko' }
      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: '정산 센터 인증' })).toBeInTheDocument()
      })

      expect(screen.getByText('잔액 확인 및 정산 신청을 위해 계정 정보를 입력하세요')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /정산 센터 입장 ➔/i })).toBeInTheDocument()
      expect(screen.getByText('🛡️ USD 통합 정산 · Alipay / Wise 직접 지급 · 서버 메모 무저장')).toBeInTheDocument()
    })

    test('renders Login Card in Portuguese (pt)', async () => {
      mockQuery = { lang: 'pt' }
      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Acesso de Saque' })).toBeInTheDocument()
      })

      expect(screen.getByText('Verifique as credenciais da sua conta para ver o saldo e solicitar saque')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Acessar Portal de Saque ➔/i })).toBeInTheDocument()
      expect(screen.getByText('🛡️ Liquidação Unificada em USD · Pagamento via Alipay / Wise · Zero Notas em Servidores')).toBeInTheDocument()
    })

    test('renders Login Card in English (en)', async () => {
      mockQuery = { lang: 'en' }
      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Withdrawal Access' })).toBeInTheDocument()
      })

      expect(screen.getByText('Verify your account credentials to view balance and withdraw')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Access Payout Portal ➔/i })).toBeInTheDocument()
      expect(screen.getByText('🛡️ USD Standard Ledger · Direct Payout via Alipay & Wise · 0 Notes Stored on Server')).toBeInTheDocument()
    })
  })

  describe('Dashboard Cards and Payout Tabs 6-Language Internationalization', () => {
    test('renders localized dashboard copy in Japanese (ja)', async () => {
      mockQuery = { lang: 'ja' }
      sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.ja.token')
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          user_code: 'ONE-JAPAN01',
          commission_balance: 120.0,
          pending_withdraw_amount: 0,
          withdraw_status: '',
          is_locked: false,
          has_password: true,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })

      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'クリエイター収益ダッシュボード' })).toBeInTheDocument()
      })

      // Header buttons in Japanese
      expect(screen.getAllByRole('button', { name: /パスワード変更/i }).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByTitle('ログアウト')).toBeInTheDocument()

      // Top card info
      expect(screen.getByText('公認クリエイター')).toBeInTheDocument()
      expect(screen.getByText('専用招待コード：')).toBeInTheDocument()

      // Overview cards
      expect(screen.getByText('出金可能残高 (基準通貨)')).toBeInTheDocument()
      expect(screen.getByText('USD 米ドル統一換算、$30.00 以上でいつでも出金可能')).toBeInTheDocument()
      expect(screen.getByText('セキュリティ＆安全ロック状態')).toBeInTheDocument()
      expect(screen.getByText('出金申請可能')).toBeInTheDocument()
      expect(screen.getByText('正常')).toBeInTheDocument()
      expect(screen.getByText('出金セキュリティパスワード設定済')).toBeInTheDocument()
      expect(screen.getByText('単一申請排他保護が有効')).toBeInTheDocument()

      // Legal disclaimer
      expect(screen.getByText(/公式会計および為替免責事項/i)).toBeInTheDocument()

      // Payout tabs
      expect(screen.getByRole('button', { name: /Wise 国際送金/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Alipay 送金/i })).toBeInTheDocument()

      // Wise notice & mode buttons
      expect(screen.getByText(/Wise 国際送金手数料およびコンプライアンスに関する注意/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Wise メール受取 \(推奨\)/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /現地銀行口座へ直接送金/i })).toBeInTheDocument()

      // Withdraw button
      expect(screen.getByRole('button', { name: /出金を申請/i })).toBeInTheDocument()
    })

    test('renders localized dashboard copy in English (en)', async () => {
      mockQuery = { lang: 'en' }
      sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.en.token')
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          user_code: 'ONE-USA001',
          commission_balance: 85.0,
          pending_withdraw_amount: 0,
          withdraw_status: '',
          is_locked: false,
          has_password: true,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })

      render(<AffiliatePage />)

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Creator Earnings Dashboard' })).toBeInTheDocument()
      })

      // Header buttons in English
      expect(screen.getAllByRole('button', { name: /Password/i }).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByTitle(/Exit|Logout/i)).toBeInTheDocument()

      // Overview cards
      expect(screen.getByText('Certified Creator')).toBeInTheDocument()
      expect(screen.getByText('Invite Code:')).toBeInTheDocument()
      expect(screen.getByText('Withdrawable Balance')).toBeInTheDocument()
      expect(screen.getByText('Denominated in USD, withdraw anytime above $30.00')).toBeInTheDocument()
      expect(screen.getByText('Security & Lock Status')).toBeInTheDocument()
      expect(screen.getByText('Eligible for Payout')).toBeInTheDocument()
      expect(screen.getByText('Normal')).toBeInTheDocument()
      expect(screen.getByText('Security Password Set')).toBeInTheDocument()
      expect(screen.getByText('Single Payout Mutex Active')).toBeInTheDocument()

      // Payout tabs
      expect(screen.getByRole('button', { name: /Wise Global Payout/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Alipay Payout/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Wise Email Payout/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Direct Bank Account/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Request Payout/i })).toBeInTheDocument()
    })
  })
})

