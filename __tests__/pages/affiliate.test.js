import React from 'react'
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import AffiliatePage from '@/pages/affiliate'

let mockQuery = {}
jest.mock('next/router', () => ({
  useRouter: () => ({
    query: mockQuery,
    isReady: true,
    pathname: '/affiliate',
    search: ''
  })
}))

describe('pages/affiliate.js Standalone Affiliate & Withdrawal Portal', () => {
  let replaceStateSpy

  beforeEach(() => {
    mockQuery = {}
    global.fetch = jest.fn()
    replaceStateSpy = jest.spyOn(window.history, 'replaceState').mockImplementation(() => {})
    sessionStorage.clear()
    localStorage.clear()
    jest.clearAllMocks()
  })

  afterEach(() => {
    replaceStateSpy.mockRestore()
  })

  test('1. Unauthenticated Mode: renders clean inline withdrawal login card without patronizing text or redundant header buttons', async () => {
    mockQuery = { code: 'ONE-8B9C0D2E' }
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: false,
        user_code: 'ONE-8B9C0D2E',
        exists: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      // 1. Direct inline login card with pure email and password
      expect(screen.getByRole('heading', { name: /提现中心验证/i })).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/输入6位以上提现密码/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /进入提现中心/i })).toBeInTheDocument()

      // Pure Email + Password Card: No referral/invite code input, no standalone forgot password link
      expect(screen.queryByPlaceholderText(/ONE-XXXXXXXX/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/专属推广码|专属邀请码/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/忘记提现密码/i)).not.toBeInTheDocument()

      // 2. Strict No-Fluff Assertions: No preaching or patronizing text
      expect(screen.queryByText(/当前为公开页面/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/如何管理收益与申请提现/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/请直接在您的 Notion 智能剪藏 浏览器扩展中打开/i)).not.toBeInTheDocument()

      // 3. Header Cleanliness: No "返回官网", No separate "推荐人登录" button
      expect(screen.queryByText(/返回官网/i)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^推荐人登录$/i })).not.toBeInTheDocument()

      // 4. Header features only theme and language switchers
      expect(screen.getByTitle(/切换为中文|Switch to English/i)).toBeInTheDocument()
    })
  })

  test('1b. Inline Login Card: submits pure email and password, stores sessionToken and loads dashboard', async () => {
    mockQuery = {}
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: false,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          session_token: 'SESSION.TOKEN.NEW',
          user_code: 'ONE-LOGINUSER',
          message: '登录成功'
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          user_code: 'ONE-LOGINUSER',
          user_id: 'user-uuid-1234',
          commission_balance: 100.0,
          pending_withdraw_amount: 0,
          withdraw_status: '',
          is_locked: false,
          has_password: true,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
    })

    const emailInput = screen.getByPlaceholderText(/creator@example\.com/i)
    const pwdInput = screen.getByPlaceholderText(/输入6位以上提现密码/i)
    const submitBtn = screen.getByRole('button', { name: /进入提现中心/i })

    fireEvent.change(emailInput, { target: { value: 'creator@example.com' } })
    fireEvent.change(pwdInput, { target: { value: 'secret123' } })

    await act(async () => {
      fireEvent.click(submitBtn)
    })

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/affiliate/password',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            action: 'login',
            email: 'creator@example.com',
            password: 'secret123'
          })
        })
      )
      expect(sessionStorage.getItem('clipper_affiliate_token')).toBe('SESSION.TOKEN.NEW')
    })
  })

  test('1c. Inline Login Card: shows friendly toast when account has not set password', async () => {
    mockQuery = {}
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: false,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          ok: false,
          error: '该账号尚未设置提现密码，请先通过插件外跳设置'
        })
      })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
    })

    const emailInput = screen.getByPlaceholderText(/creator@example\.com/i)
    const pwdInput = screen.getByPlaceholderText(/输入6位以上提现密码/i)
    const submitBtn = screen.getByRole('button', { name: /进入提现中心/i })

    fireEvent.change(emailInput, { target: { value: 'nopwd@example.com' } })
    fireEvent.change(pwdInput, { target: { value: 'secret123' } })

    await act(async () => {
      fireEvent.click(submitBtn)
    })

    await waitFor(() => {
      expect(
        screen.getByText(/该账号尚未设置提现密码，请先在 Notion 智能剪藏浏览器插件【个人中心 ➔ 提现】中完成首次激活/i)
      ).toBeInTheDocument()
    })
  })

  test('2. Token in SessionStorage: loads authenticated dashboard with balance and FX', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.mock.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 150.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '张*三',
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/我的推广收益大盘/i)).toBeInTheDocument()
      expect(screen.getAllByText(/\$150\.00/i).length).toBeGreaterThan(0)
      expect(screen.getByText(/支持 EUR \/ GBP \/ AUD 等/i)).toBeInTheDocument()
    })
  })

  test('3. Option A Initial Password Setup Modal: pops up automatically when has_password is false', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 50.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: false,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /设置提现安全密码/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /确认完成设置/i })).toBeInTheDocument()
    })
  })

  test('4. Inline Tab Switcher: defaults to Wise payout tab, renders inline tabs, and switches between Wise and Alipay', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 80.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '张*三',
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    // 1. Assert payout dashboard defaults to Wise international payout tab
    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // 2. Assert inline Tab switcher buttons are rendered
    const wiseTabBtn = screen.getByRole('button', { name: /🌐 Wise 国际打款/i })
    const alipayTabBtn = screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })
    expect(wiseTabBtn).toBeInTheDocument()
    expect(alipayTabBtn).toBeInTheDocument()

    // 3. Switch to Alipay
    await act(async () => {
      fireEvent.click(alipayTabBtn)
    })

    expect(screen.getByText(/收款支付宝绑定/i)).toBeInTheDocument()
    expect(localStorage.getItem('clipper_affiliate_region')).toBe('alipay')

    // 4. Switch back to Wise
    await act(async () => {
      fireEvent.click(wiseTabBtn)
    })

    expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    expect(localStorage.getItem('clipper_affiliate_region')).toBe('wise')
  })

  test('4b. Dynamic Withdraw Button: displays 申请提现 when empty, toasts on click without submitting, and updates to 申请提现 $50.00 USD', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 80.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // 1. Initial button text when amount is empty
    const submitBtn = screen.getByRole('button', { name: /^申请提现$/i })
    expect(submitBtn).toBeInTheDocument()

    // 2. Click button when amount is empty -> Toast warning and no withdrawal API request
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    expect(screen.getByText(/请输入提现金额或点击全部提现/i)).toBeInTheDocument()
    const withdrawFetchCalls = global.fetch.mock.calls.filter(call => call[0] === '/api/affiliate/withdraw')
    expect(withdrawFetchCalls.length).toBe(0)

    // 3. Enter amount (50) -> button text dynamically updates
    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    expect(screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })).toBeInTheDocument()
  })

  test('4c. Wise UK (GB) and AU Payout: intercepts and shows friendly toast when account_number is empty', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 100.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // Switch to Bank Mode to test UK and AU bank account validations
    const bankModeBtn = screen.getByRole('button', { name: /🏦 直接打入本地银行卡/i })
    fireEvent.click(bankModeBtn)

    const nameInput = screen.getByPlaceholderText(/例如: John Doe/i)
    const emailInput = screen.getByPlaceholderText(/例如: john@example.com/i)
    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)

    fireEvent.change(nameInput, { target: { value: 'John Smith' } })
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } })
    fireEvent.change(amountInput, { target: { value: '50' } })

    const countrySelect = screen.getByRole('combobox')

    // --- UK (GB) validation ---
    fireEvent.change(countrySelect, { target: { value: 'GB' } })
    const sortCodeInput = screen.getByPlaceholderText(/例如: 60-16-13/i)
    fireEvent.change(sortCodeInput, { target: { value: '60-16-13' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    expect(screen.getByText(/请输入英国银行账户号/i)).toBeInTheDocument()
    let withdrawCalls = global.fetch.mock.calls.filter(call => call[0] === '/api/affiliate/withdraw')
    expect(withdrawCalls.length).toBe(0)

    // --- AU validation ---
    fireEvent.change(countrySelect, { target: { value: 'AU' } })
    const bsbInput = screen.getByPlaceholderText(/例如: 033-088/i)
    fireEvent.change(bsbInput, { target: { value: '033-088' } })

    await act(async () => {
      fireEvent.click(submitBtn)
    })

    expect(screen.getByText(/请输入澳大利亚银行账户号/i)).toBeInTheDocument()
    withdrawCalls = global.fetch.mock.calls.filter(call => call[0] === '/api/affiliate/withdraw')
    expect(withdrawCalls.length).toBe(0)
  })

  test('4d. Wise Dual Mode: defaults to email payout mode, auto-fills creator email, hides bank fields, and switches to bank mode on click', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        email: 'creator.notion@example.com',
        commission_balance: 100.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // 1. Dual mode switcher pills rendered and default to email mode
    const emailModeBtn = screen.getByRole('button', { name: /📧 Wise 邮箱收款 \(推荐\)/i })
    const bankModeBtn = screen.getByRole('button', { name: /🏦 直接打入本地银行卡/i })
    expect(emailModeBtn).toBeInTheDocument()
    expect(bankModeBtn).toBeInTheDocument()
    expect(emailModeBtn).toHaveAttribute('aria-pressed', 'true')
    expect(bankModeBtn).toHaveAttribute('aria-pressed', 'false')

    // 2. Email input auto-filled with authenticated user's email
    const emailInput = screen.getByPlaceholderText(/例如: john@example.com/i)
    expect(emailInput).toHaveValue('creator.notion@example.com')

    // 3. Bank code fields (IBAN, Routing, Sort code, Country select) are NOT rendered in email mode
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/DE89370400440532013000/i)).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/021000021/i)).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/60-16-13/i)).not.toBeInTheDocument()

    // 4. Click "直接打入本地银行卡" to switch to bank mode
    await act(async () => {
      fireEvent.click(bankModeBtn)
    })

    expect(emailModeBtn).toHaveAttribute('aria-pressed', 'false')
    expect(bankModeBtn).toHaveAttribute('aria-pressed', 'true')

    // Bank fields (country selector and default EU IBAN) are smoothly expanded and rendered
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/DE89370400440532013000/i)).toBeInTheDocument()
  })

  test('4e. Wise Email Payout Submission: submits withdrawal request with wise_info { mode: \'email\', recipient_name, recipient_email }', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          user_code: 'ONE-8B9C0D2E',
          user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
          email: 'creator.autofill@example.com',
          commission_balance: 100.0,
          pending_withdraw_amount: 0,
          withdraw_status: '',
          is_locked: false,
          has_password: true,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          message: '提现申请已提交，预计 5 个工作日内审核打款',
          withdraw_amount: 60
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          user_code: 'ONE-8B9C0D2E',
          user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
          email: 'creator.autofill@example.com',
          commission_balance: 40.0,
          pending_withdraw_amount: 60.0,
          withdraw_status: '待打款',
          is_locked: true,
          has_password: true,
          exchange_rates: { USD_CNY: 7.2 }
        })
      })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    const nameInput = screen.getByPlaceholderText(/例如: John Doe/i)
    const emailInput = screen.getByPlaceholderText(/例如: john@example.com/i)
    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)

    // Verify auto-fill from authData
    expect(emailInput).toHaveValue('creator.autofill@example.com')

    // Fill in recipient full name and custom Wise email if needed
    fireEvent.change(nameInput, { target: { value: 'Alice Smith' } })
    fireEvent.change(emailInput, { target: { value: 'alice.wise@example.com' } })
    fireEvent.change(amountInput, { target: { value: '60' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$60\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // Plan B: 出款二次验密弹窗唤出
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.getAllByText(/\$60\.00 USD/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/alice\.wise@example\.com/i)).toBeInTheDocument()

    const pwdInput = screen.getByPlaceholderText(/请输入您设置的提现密码/i)
    fireEvent.change(pwdInput, { target: { value: 'ValidPassword123' } })

    const confirmBtn = screen.getByRole('button', { name: /确认申请提现/i })
    await act(async () => {
      fireEvent.click(confirmBtn)
    })

    await waitFor(() => {
      const withdrawCall = global.fetch.mock.calls.find(call => call[0] === '/api/affiliate/withdraw')
      expect(withdrawCall).toBeDefined()
      expect(withdrawCall[1].method).toBe('POST')
      expect(withdrawCall[1].headers).toEqual(
        expect.objectContaining({
          'Content-Type': 'application/json',
          Authorization: 'Bearer LIC2.valid.token'
        })
      )
      const parsedBody = JSON.parse(withdrawCall[1].body)
      expect(parsedBody.amount).toBe(60)
      expect(parsedBody.payout_type).toBe('wise')
      expect(parsedBody.password).toBe('ValidPassword123')
      expect(parsedBody.wise_info).toEqual({
        mode: 'email',
        recipient_name: 'Alice Smith',
        recipient_email: 'alice.wise@example.com'
      })
    })
  })

  test('5. Single Pending Mutex Lock: disables withdraw button and shows amber status when withdraw_status is 待打款', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 70.0,
        pending_withdraw_amount: 50.0,
        withdraw_status: '待打款',
        is_locked: true,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '张*三',
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/审核打款中，完成后可发起下一笔/i)).toBeInTheDocument()
      expect(screen.getByText(/正在审核打款：\$50.00 USD/i)).toBeInTheDocument()
    })
  })

  test('6. Official Disclaimer: renders full legal disclaimer text', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 60.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(
        screen.getByText(/USD为全局唯一核算本币。金额仅为申请时根据公开市场汇率计算的参考预估/i)
      ).toBeInTheDocument()
    })
  })

  test('7. Visual Purity: removes referral link copy button and only preserves creator invite code', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-CREATOR999',
        user_id: 'creator-uuid-999',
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
      expect(screen.getByText(/我的推广收益大盘/i)).toBeInTheDocument()
    })

    // Strict Purity Assertions: No copy referral link button, no copied message
    expect(screen.queryByText(/一键复制我的推广链接/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/推广链接已复制/i)).not.toBeInTheDocument()

    // Preserves creator invite code
    expect(screen.getByText(/专属邀请码：/i)).toBeInTheDocument()
    expect(screen.getByText('ONE-CREATOR999')).toBeInTheDocument()
  })

  test('8. Recent Withdrawal Order Card: renders card with correct status badges and details for pending, completed, rejected, and empty states', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    // 8a. withdraw_status === '待打款'
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 70.0,
        pending_withdraw_amount: 50.0,
        withdraw_status: '待打款',
        is_locked: true,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })

    // Assert status badge and details in pending state
    const orderCard1 = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCard1).getByText('审核打款中')).toBeInTheDocument()
    expect(within(orderCard1).getByText(/50\.00 USD/i)).toBeInTheDocument()
    expect(within(orderCard1).getByText(/打款审核通常在 1~5 个工作日内完成，款项原路直达/i)).toBeInTheDocument()
    unmount()

    // 8b. withdraw_status === '已打款'
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 70.0,
        pending_withdraw_amount: 0,
        withdraw_status: '已打款',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount2 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })
    const orderCard2 = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCard2).getByText('已打款到账')).toBeInTheDocument()
    unmount2()

    // 8c. withdraw_status === '' (未发起提现)
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 70.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount3 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })
    const orderCard3 = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCard3).getByText('暂无提现记录')).toBeInTheDocument()
    unmount3()

    // 8d. withdraw_status === '已拒绝'
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 70.0,
        pending_withdraw_amount: 0,
        withdraw_status: '已拒绝',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount4 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })
    const orderCard4 = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCard4).getByText('已驳回/已退回')).toBeInTheDocument()
    unmount4()
  })

  test('9. 最近提现订单: 出款渠道展示精确映射 (Wise 邮箱收款 / Wise 国际银行 / 支付宝 及已提交工单)', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    // Part 1: Preview mode (no active/submitted withdrawal)
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 100.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })

    const orderCard = screen.getByText('最近提现订单').closest('div.bg-white')

    // 1. 验证在默认 Wise 邮箱模式下，「最近提现订单」卡片中的出款渠道展示为「Wise 邮箱收款」
    expect(within(orderCard).getByText('Wise 邮箱收款')).toBeInTheDocument()

    // 2. 验证切换到「直接打入本地银行卡」后，出款渠道实时更新为「Wise 国际银行」
    const bankModeBtn = screen.getByRole('button', { name: /🏦 直接打入本地银行卡/i })
    await act(async () => {
      fireEvent.click(bankModeBtn)
    })
    expect(within(orderCard).getByText('Wise 国际银行')).toBeInTheDocument()

    // 3. 验证切换到「支付宝打款」后，出款渠道实时更新为「支付宝」
    const alipayTabBtn = screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })
    await act(async () => {
      fireEvent.click(alipayTabBtn)
    })
    expect(within(orderCard).getByText('支付宝')).toBeInTheDocument()

    unmount()

    // Part 2: Submitted order mode (withdraw_status === '待打款' with bound_wise.mode === 'email')
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 50.0,
        pending_withdraw_amount: 50.0,
        withdraw_status: '待打款',
        is_locked: true,
        has_password: true,
        bound_wise: {
          mode: 'email',
          recipient_name: 'Alice Creator',
          recipient_email: 'alice@example.com'
        },
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount2 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })

    const orderCardSubmitted = screen.getByText('最近提现订单').closest('div.bg-white')

    // 4. 验证当用户已有提现工单（withdraw_status: '待打款'）且后端返回 bound_wise.mode === 'email' 时，订单卡片出款渠道显示为「Wise 邮箱收款」
    expect(within(orderCardSubmitted).getByText('Wise 邮箱收款')).toBeInTheDocument()
    expect(within(orderCardSubmitted).getByText('审核打款中')).toBeInTheDocument()
    expect(within(orderCardSubmitted).getByText(/50\.00 USD/i)).toBeInTheDocument()

    unmount2()

    // Part 3: Submitted order mode with bound_wise.mode === 'bank'
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 30.0,
        pending_withdraw_amount: 70.0,
        withdraw_status: '待打款',
        is_locked: true,
        has_password: true,
        bound_wise: {
          mode: 'bank',
          recipient_name: 'Bob Creator',
          country: 'EU',
          details: { iban: 'DE89370400440532013000' }
        },
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount3 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })

    const orderCardBankSubmitted = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCardBankSubmitted).getByText('Wise 国际银行')).toBeInTheDocument()

    unmount3()

    // Part 4: Submitted order mode with Alipay
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 20.0,
        pending_withdraw_amount: 80.0,
        withdraw_status: '待打款',
        is_locked: true,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '张*三',
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const { unmount: unmount4 } = render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('最近提现订单')).toBeInTheDocument()
    })

    const orderCardAlipaySubmitted = screen.getByText('最近提现订单').closest('div.bg-white')
    expect(within(orderCardAlipaySubmitted).getByText('支付宝')).toBeInTheDocument()

    unmount4()
  })

  test('10. Password Reset OTP & Pruned Dead Modal: sends scene: change_password and confirms dead login modal is pruned', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.mock.token')

    // Initial auth load
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: 'creator-uuid-1',
        commission_balance: 100.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /修改密码/i }).length).toBeGreaterThan(0)
    })

    // Confirm dead modal is completely absent
    expect(screen.queryByText(/请输入您的 Notion 登录邮箱与提现安全密码/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /立即登录收益中心/i })).not.toBeInTheDocument()

    // Click "修改密码" to open modal
    fireEvent.click(screen.getAllByRole('button', { name: /修改密码/i })[0])

    await waitFor(() => {
      expect(screen.getByText('修改提现安全密码')).toBeInTheDocument()
    })

    // Simulate entering wrong password 5 times to trigger otp mode
    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        ok: false,
        require_email_verify: true,
        error: '原密码输错达到 5 次，已开启邮箱安全重置模式'
      })
    })

    // Mock the OTP send response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        message: '安全验证码已发送至您的 Notion 注册邮箱'
      })
    })

    const oldPwdInput = screen.getByPlaceholderText(/请输入当前原密码/i)
    const newPwdInput = screen.getByPlaceholderText(/请输入新密码/i)
    const confirmPwdInput = screen.getByPlaceholderText(/请再次输入新密码/i)
    const submitBtn = screen.getByRole('button', { name: /确认修改密码/i })

    fireEvent.change(oldPwdInput, { target: { value: 'wrongpass' } })
    fireEvent.change(newPwdInput, { target: { value: 'newpassword123' } })
    fireEvent.change(confirmPwdInput, { target: { value: 'newpassword123' } })

    await act(async () => {
      fireEvent.click(submitBtn)
    })

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/affiliate/send-verify-code',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Authorization: 'Bearer LIC2.valid.mock.token'
          }),
          body: JSON.stringify({
            user_id: 'creator-uuid-1',
            scene: 'change_password'
          })
        })
      )
    })
  })

  test('11. 401 Fallback Alert: shows friendly warning toast when token authorization fails', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.invalid.token')

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ ok: false, error: '未授权或 Token 无效' })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/登录凭据已过期或失效/i)).toBeInTheDocument()
    })
  })

  test('12. Password Card Purity: does not render change password button when has_password is false', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        commission_balance: 50.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: false,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText('尚未设定提现安全密码')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /修改密码/i })).not.toBeInTheDocument()
    })
  })

  test('13. P1 In-Modal Direct OTP: renders forgot old password button and switches to otp step on click', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-8B9C0D2E',
        user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
        email: 'creator@example.com',
        commission_balance: 50.0,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /修改密码/i })[0]).toBeInTheDocument()
    })

    fireEvent.click(screen.getAllByRole('button', { name: /修改密码/i })[0])

    const forgotOldBtn = screen.getByRole('button', { name: /忘记原密码？使用注册邮箱验证/i })
    expect(forgotOldBtn).toBeInTheDocument()

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true, message: '验证码已发送至您的 Notion 注册邮箱' })
    })

    fireEvent.click(forgotOldBtn)

    await waitFor(() => {
      expect(screen.queryByPlaceholderText('请输入当前原密码')).not.toBeInTheDocument()
      expect(screen.getByPlaceholderText('请输入 6 位数字验证码')).toBeInTheDocument()
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/affiliate/send-verify-code',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            user_id: '27dd872b-5e9a-4c8f-9a1b-3c4d5e6f7a8b',
            scene: 'change_password'
          })
        })
      )
    })
  })

  it('14. P0 Login Card Forgot Password: opens modal, sends public otp, submits new password, and auto-logs into dashboard', async () => {
    mockQuery = {}
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: false,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/creator@example\.com/i)).toBeInTheDocument()
    })

    // 1. In unauthenticated mode, login card renders "忘记密码？" button
    const forgotPwdBtn = screen.getByRole('button', { name: /忘记密码？/i })
    expect(forgotPwdBtn).toBeInTheDocument()

    // 2. Clicking opens the modal
    fireEvent.click(forgotPwdBtn)

    expect(screen.getByText('找回提现安全密码')).toBeInTheDocument()

    // 3. Input account and send OTP
    const accountInput = screen.getByPlaceholderText(/例如: creator@example.com 或 ONE-XXXXXXXX/i)
    fireEvent.change(accountInput, { target: { value: 'creator@example.com' } })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true, message: '若该账号存在，验证码已发送至您的注册邮箱' })
    })

    const sendOtpBtn = screen.getByRole('button', { name: /发送验证码/i })
    fireEvent.click(sendOtpBtn)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/affiliate/send-verify-code',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            account: 'creator@example.com',
            scene: 'reset_password'
          })
        })
      )
    })

    // 4. Fill OTP and new passwords
    const otpInput = screen.getByPlaceholderText('请输入 6 位验证码')
    const newPwdInput = screen.getByPlaceholderText('请输入 6~32 位新密码')
    const confirmPwdInput = screen.getByPlaceholderText('请再次输入确认新密码')

    fireEvent.change(otpInput, { target: { value: '654321' } })
    fireEvent.change(newPwdInput, { target: { value: 'NewSecret123' } })
    fireEvent.change(confirmPwdInput, { target: { value: 'NewSecret123' } })

    // 5. Submit reset request which returns session_token and loads dashboard
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          session_token: 'NEW_SESSION_TOKEN_123',
          user_code: 'ONE-AUTO123'
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          is_authenticated: true,
          has_password: true,
          user_code: 'ONE-AUTO123',
          stats: { total_earnings_usd: 120.0, available_balance_usd: 88.0 },
          exchange_rates: { USD_CNY: 7.2 }
        })
      })

    const submitBtn = screen.getByRole('button', { name: /重置密码并进入大盘/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/affiliate/password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            action: 'reset_with_code',
            account: 'creator@example.com',
            code: '654321',
            new_password: 'NewSecret123'
          })
        })
      )
      expect(sessionStorage.getItem('clipper_affiliate_token')).toBe('NEW_SESSION_TOKEN_123')
      expect(screen.queryByText('找回提现安全密码')).not.toBeInTheDocument()
    })
    expect(await screen.findByText(/我的推广收益大盘/i)).toBeInTheDocument()
  })

  test('15. Plan B ConfirmWithdrawModal: wrong password displays error banner, and forgot password link opens ForgotPwdModal', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'ONE-WB8899',
        commission_balance: 150.0,
        bound_wise: { mode: 'email', recipient_name: 'Alice Smith', recipient_email: 'alice@example.com' },
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // ConfirmWithdrawModal is open
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()

    // 1. Submit wrong password
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({
        ok: false,
        error: '提现密码错误，请核对后重试'
      })
    })

    const pwdInput = screen.getByPlaceholderText(/请输入您设置的提现密码/i)
    fireEvent.change(pwdInput, { target: { value: 'WrongPass123' } })

    const confirmBtn = screen.getByRole('button', { name: /确认申请提现/i })
    await act(async () => {
      fireEvent.click(confirmBtn)
    })

    // Error banner is displayed, modal stays open
    await waitFor(() => {
      expect(screen.getAllByText(/提现密码错误，请核对后重试/i).length).toBeGreaterThanOrEqual(1)
    })
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()

    // 2. Click forgot password link inside ConfirmWithdrawModal
    const forgotLink = screen.getByRole('button', { name: /忘记提现密码？/i })
    fireEvent.click(forgotLink)

    // ConfirmWithdrawModal closes, ForgotPwdModal opens
    expect(screen.queryByRole('heading', { name: /确认出款与安全验密/i })).not.toBeInTheDocument()
    expect(screen.getByText('找回提现安全密码')).toBeInTheDocument()
  })

  test('16. Unified Withdrawal: Wise Repeat Withdrawal without change requires only password (no OTP)', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_wise: {
          mode: 'email',
          recipient_name: 'John Doe',
          recipient_email: 'creator@example.com'
        },
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // Modal is open
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    // Yellow security warning and OTP should NOT be present
    expect(screen.queryByText(/检测到收款账户发生变动/i)).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/6 位邮箱验证码/i)).not.toBeInTheDocument()
    // Password input IS present
    expect(screen.getByPlaceholderText(/请输入您设置的提现密码/i)).toBeInTheDocument()
  })

  test('17. Unified Withdrawal: Wise Account Change triggers 2FA security challenge (password + OTP)', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_wise: {
          mode: 'email',
          recipient_name: 'John Doe',
          recipient_email: 'creator@example.com'
        },
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // Change the Wise recipient email
    const emailInput = screen.getByPlaceholderText(/john@example\.com/i)
    fireEvent.change(emailInput, { target: { value: 'new_recipient@example.com' } })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // Modal is open with 2FA Challenge
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.getByText(/检测到收款账户发生变动/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/6 位.*验证码/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /获取验证码/i })).toBeInTheDocument()

    // Submitting with password + OTP
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        message: '提现申请已提交'
      })
    })
    // Mock loadAffiliateData refresh
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        commission_balance: 50,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    const pwdInput = screen.getByPlaceholderText(/请输入您设置的提现密码/i)
    fireEvent.change(pwdInput, { target: { value: 'ValidPass123' } })

    const otpInput = screen.getByPlaceholderText(/6 位.*验证码/i)
    fireEvent.change(otpInput, { target: { value: '123456' } })

    const confirmBtn = screen.getByRole('button', { name: /确认申请提现/i })
    await act(async () => {
      fireEvent.click(confirmBtn)
    })

    // Assert that withdraw payload contained verify_code
    const withdrawCalls = global.fetch.mock.calls.filter((c) => c[0] === '/api/affiliate/withdraw')
    expect(withdrawCalls.length).toBe(1)
    const reqBody = JSON.parse(withdrawCalls[0][1].body)
    expect(reqBody.verify_code).toBe('123456')
    expect(reqBody.wise_info.recipient_email).toBe('new_recipient@example.com')
  })

  test('18. Unified Withdrawal: Alipay First-Time Withdrawal requires only password (no OTP)', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: null,
        bound_real_name: null,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })).toBeInTheDocument()
    })

    // Switch to Alipay tab
    const alipayTabBtn = screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })
    await act(async () => {
      fireEvent.click(alipayTabBtn)
    })

    expect(screen.getByText(/收款支付宝绑定/i)).toBeInTheDocument()

    // Fill inline account & real name
    const acctInput = screen.getByPlaceholderText(/13800000000 或 user@alipay\.com/i)
    const nameInput = screen.getByPlaceholderText(/例如: 张三/i)
    fireEvent.change(acctInput, { target: { value: '13812345678' } })
    fireEvent.change(nameInput, { target: { value: '张三' } })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // ConfirmWithdrawModal is open with NO OTP
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.queryByText(/检测到收款账户发生变动/i)).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/6 位.*验证码/i)).not.toBeInTheDocument()
  })

  test('19. Unified Withdrawal: Alipay Rebind/Change Account triggers 2FA challenge', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '*三',
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })).toBeInTheDocument()
    })

    const alipayTabBtn = screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })
    await act(async () => {
      fireEvent.click(alipayTabBtn)
    })

    expect(screen.getByText('138****0000')).toBeInTheDocument()

    // Click 修改账号 to open inline edit
    const changeBtn = screen.getByRole('button', { name: /修改账号/i })
    await act(async () => {
      fireEvent.click(changeBtn)
    })

    const acctInput = screen.getByPlaceholderText(/例如: 13800000000/i)
    const nameInput = screen.getByPlaceholderText(/例如: 李四/i)
    fireEvent.change(acctInput, { target: { value: '13999998888' } })
    fireEvent.change(nameInput, { target: { value: '李四' } })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // ConfirmWithdrawModal is open WITH 2FA Challenge
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.getByText(/检测到收款账户发生变动/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/6 位.*验证码/i)).toBeInTheDocument()
  })

  test('20. Cross-Channel Switch: user with bound Alipay attempting new Wise withdrawal triggers 2FA challenge', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: '138****0000',
        bound_real_name: '*三',
        bound_wise: null,
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByText(/Wise 跨国清算信息/i)).toBeInTheDocument()
    })

    // Wise recipient details
    const nameInput = screen.getByPlaceholderText(/例如: John Doe/i)
    fireEvent.change(nameInput, { target: { value: 'John Doe' } })

    const emailInput = screen.getByPlaceholderText(/john@example\.com/i)
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // Because user already has bound_alipay, switching to new Wise channel triggers 2FA
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.getByText(/检测到收款账户发生变动/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/6 位.*验证码/i)).toBeInTheDocument()
  })

  test('21. Cross-Channel Switch: user with bound Wise attempting new Alipay withdrawal triggers 2FA challenge', async () => {
    sessionStorage.setItem('clipper_affiliate_token', 'LIC2.valid.token')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        is_authenticated: true,
        user_code: 'USR999',
        user_id: 'uid-999',
        email: 'creator@example.com',
        commission_balance: 100,
        pending_withdraw_amount: 0,
        withdraw_status: '',
        is_locked: false,
        has_password: true,
        bound_alipay: null,
        bound_real_name: null,
        bound_wise: {
          mode: 'email',
          recipient_name: 'John Doe',
          recipient_email: 'john@example.com'
        },
        exchange_rates: { USD_CNY: 7.2 }
      })
    })

    render(<AffiliatePage />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })).toBeInTheDocument()
    })

    const alipayTabBtn = screen.getByRole('button', { name: /🇨🇳 支付宝打款/i })
    await act(async () => {
      fireEvent.click(alipayTabBtn)
    })

    const acctInput = screen.getByPlaceholderText(/13800000000 或 user@alipay\.com/i)
    const nameInput = screen.getByPlaceholderText(/例如: 张三/i)
    fireEvent.change(acctInput, { target: { value: '13800001111' } })
    fireEvent.change(nameInput, { target: { value: '张三' } })

    const amountInput = screen.getByPlaceholderText(/请输入提现金额/i)
    fireEvent.change(amountInput, { target: { value: '50' } })

    const submitBtn = screen.getByRole('button', { name: /申请提现 \$50\.00 USD/i })
    await act(async () => {
      fireEvent.click(submitBtn)
    })

    // Because user already has bound_wise, switching to new Alipay channel triggers 2FA
    expect(screen.getByRole('heading', { name: /确认出款与安全验密/i })).toBeInTheDocument()
    expect(screen.getByText(/检测到收款账户发生变动/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/6 位.*验证码/i)).toBeInTheDocument()
  })
})



