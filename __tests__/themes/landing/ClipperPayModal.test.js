import { renderToStaticMarkup } from 'react-dom/server.node'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import ClipperPayModal, { deriveUserCode, isValidEmail, NOTION_CODE_SALT } from '@/themes/landing/components/ClipperPayModal'

jest.mock('qrcode', () => ({
  toCanvas: jest.fn()
}))

jest.mock('@/components/NotionPage', () => {
  return function MockNotionPage() {
    return <div data-testid="mock-notion-page" />
  }
})

describe('themes/landing/ClipperPayModal', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('does not render when visible is false', () => {
    const html = renderToStaticMarkup(<ClipperPayModal visible={false} onClose={jest.fn()} />)
    expect(html).toBe('')
  })

  it('renders modal with tourist mode layout when visible is true and extension is not detected', () => {
    const html = renderToStaticMarkup(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    expect(html).toContain('one2notion')
    expect(html).toContain('269.00')
    expect(html).toContain('接收授权的 Notion 邮箱')
    expect(html).toContain('无需提前安装扩展')
    expect(html).not.toContain('未检测到登录码')
    expect(html).not.toContain('打开 notion.so 登录 / 切换')
  })

  describe('deriveUserCode', () => {
    const sampleUserId = '27dd872b-594c-81c3-af22-000219f4599f'
    const sampleUserId2 = '164d872b-594c-81e0-bdbc-00026fef61e1'

    it('computes deterministic 6-hex uppercase code matching extension output', () => {
      expect(deriveUserCode(sampleUserId)).toBe('ONE-2BB66A74')
      expect(deriveUserCode(sampleUserId2)).toBe('ONE-094709B0')
      expect(NOTION_CODE_SALT).toBe('_one2notion_clipper_salt_v1')
    })

    it('is case-insensitive and hyphen-agnostic', () => {
      const code1 = deriveUserCode('27dd872b-594c-81c3-af22-000219f4599f')
      const code2 = deriveUserCode('27DD872B594C81C3AF22000219F4599F')
      expect(code1).toBe(code2)
    })

    it('falls back to ONE-GUEST0 for empty or invalid UUID', () => {
      expect(deriveUserCode('')).toBe('ONE-GUEST0')
      expect(deriveUserCode(null)).toBe('ONE-GUEST0')
      expect(deriveUserCode('unknown_notion_user')).toBe('ONE-GUEST0')
      expect(deriveUserCode('short-id')).toBe('ONE-GUEST0')
    })
  })

  describe('parameter locking and anti-self-referral in ClipperPayModal', () => {
    it('locks provided one2notion_code and does not regenerate random code', () => {
      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(screen.getByText('ONE-A1B2C3D4')).toBeInTheDocument()
      expect(localStorage.getItem('one2notion_code')).toBe('ONE-A1B2C3D4')
    })

    it('derives deterministic code from one2notion_uid and locks it', () => {
      localStorage.setItem('one2notion_uid', '27dd872b-594c-81c3-af22-000219f4599f')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(screen.getByText('ONE-2BB66A74')).toBeInTheDocument()
      expect(localStorage.getItem('one2notion_code')).toBe('ONE-2BB66A74')
    })

    it('clears self-referral ref when one2notion_ref equals one2notion_code', () => {
      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_ref', 'ONE-A1B2C3D4')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(localStorage.getItem('one2notion_ref')).toBeNull()
      expect(screen.queryByText('推荐人邀请码')).not.toBeInTheDocument()
    })

    it('clears self-referral ref when one2notion_ref equals deriveUserCode(one2notion_uid)', () => {
      localStorage.setItem('one2notion_uid', '27dd872b-594c-81c3-af22-000219f4599f')
      localStorage.setItem('one2notion_ref', 'ONE-2BB66A74')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(localStorage.getItem('one2notion_ref')).toBeNull()
      expect(screen.queryByText('推荐人邀请码')).not.toBeInTheDocument()
    })

    it('keeps valid third-party ref when ref does not match buyer code or uid', () => {
      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_ref', 'ONE-99999999')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(localStorage.getItem('one2notion_ref')).toBe('ONE-99999999')
      expect(screen.getByText('推荐人邀请码')).toBeInTheDocument()
      expect(screen.getByDisplayValue('ONE-99999999')).toBeInTheDocument()
    })

    it('renders remove referrer button and clears ref and state when clicked', () => {
      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_ref', 'ONE-INVITE01')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(screen.getByDisplayValue('ONE-INVITE01')).toBeInTheDocument()
      const removeBtn = screen.getByRole('button', { name: /移除推荐人|× 移除/i })
      expect(removeBtn).toBeInTheDocument()

      fireEvent.click(removeBtn)

      expect(localStorage.getItem('one2notion_ref')).toBeNull()
      expect(screen.queryByDisplayValue('ONE-INVITE01')).not.toBeInTheDocument()
      expect(screen.queryByText('推荐人邀请码')).not.toBeInTheDocument()
    })
  })

  describe('Pricing and LayoutBase anti-self-referral integration', () => {
    it('clears self-referral ref in LayoutBase when URL contains matching ref and code/uid', async () => {
      const { LayoutBase } = await import('@/themes/landing/index')
      
      window.history.pushState({}, 'Test', '/?code=ONE-A1B2C3D4&ref=ONE-A1B2C3D4')
      render(<LayoutBase><div>Test Content</div></LayoutBase>)

      expect(localStorage.getItem('one2notion_code')).toBe('ONE-A1B2C3D4')
      expect(localStorage.getItem('one2notion_ref')).toBeNull()
    })

    it('clears self-referral ref in LayoutBase when URL contains uid and matching derived ref', async () => {
      const { LayoutBase } = await import('@/themes/landing/index')

      window.history.pushState({}, 'Test', '/?uid=27dd872b-594c-81c3-af22-000219f4599f&ref=ONE-2BB66A74')
      render(<LayoutBase><div>Test Content</div></LayoutBase>)

      expect(localStorage.getItem('one2notion_uid')).toBe('27dd872b-594c-81c3-af22-000219f4599f')
      expect(localStorage.getItem('one2notion_ref')).toBeNull()
    })

    it('overwrites previous one2notion_ref when new valid ref is provided in URL', async () => {
      const { LayoutBase } = await import('@/themes/landing/index')

      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_ref', 'ONE-OLDREF01')

      window.history.pushState({}, 'Test', '/?ref=ONE-NEWREF01')
      render(<LayoutBase><div>Test Content</div></LayoutBase>)

      expect(localStorage.getItem('one2notion_ref')).toBe('ONE-NEWREF01')
    })

    it('filters out self-referral in Pricing component links', async () => {
      const { Pricing } = await import('@/themes/landing/components/Pricing')

      localStorage.setItem('one2notion_code', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_ref', 'ONE-A1B2C3D4')
      localStorage.setItem('one2notion_uid', '27dd872b-594c-81c3-af22-000219f4599f')

      render(<Pricing />)
      const links = screen.queryAllByRole('link')
      links.forEach(link => {
        const href = link.getAttribute('href') || ''
        expect(href).not.toContain('ref=ONE-A1B2C3D4')
        expect(href).not.toContain('metadata%5Bref_code%5D=ONE-A1B2C3D4')
      })
    })
  })

  describe('email validation and extension detection in ClipperPayModal', () => {
    it('validates email format with isValidEmail', () => {
      expect(isValidEmail('test@example.com')).toBe(true)
      expect(isValidEmail('user.name+tag@domain.co.uk')).toBe(true)
      expect(isValidEmail('invalid-email')).toBe(false)
      expect(isValidEmail('')).toBe(false)
      expect(isValidEmail(null)).toBe(false)
    })

    it('renders 接收授权的 Notion 邮箱 input field when extensionDetected is false and disables payment button until valid email entered', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      expect(screen.getByText(/接收授权的 Notion 邮箱/i)).toBeInTheDocument()
      expect(screen.queryByText(/未检测到登录码/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/打开 notion.so 登录 \/ 切换/i)).not.toBeInTheDocument()
      expect(screen.getByText(/无需提前安装扩展。付款后在浏览器安装插件并登录该 Notion 邮箱，系统将秒级自动激活。/i)).toBeInTheDocument()
      const emailInput = screen.getByPlaceholderText('your-email@domain.com')
      expect(emailInput).toBeInTheDocument()

      const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
      expect(payBtn).toBeDisabled()

      fireEvent.change(emailInput, { target: { value: 'invalid-email' } })
      expect(payBtn).toBeDisabled()

      fireEvent.change(emailInput, { target: { value: 'valid.user@notion.so' } })
      expect(payBtn).not.toBeDisabled()
    })

    it('persists tourist email to localStorage on blur and trims whitespace on submit', async () => {
      global.fetch = jest.fn().mockResolvedValueOnce({
        json: async () => ({
          success: true,
          data: { code_url: 'weixin://wxpay/bizpayurl?pr=TEST', out_trade_no: 'TR_TEST_1' }
        })
      })

      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)
      const emailInput = screen.getByPlaceholderText('your-email@domain.com')

      fireEvent.change(emailInput, { target: { value: '  tourist.saved@notion.so  ' } })
      fireEvent.blur(emailInput)

      expect(localStorage.getItem('one2notion_email')).toBe('tourist.saved@notion.so')

      const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
      fireEvent.click(payBtn)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/pay/create-order',
          expect.objectContaining({
            body: expect.stringContaining('"email":"tourist.saved@notion.so"')
          })
        )
      })
    })

    it('renders locked userEmail with green badge when extensionDetected is true', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: {
              source: 'ONE2NOTION_EXTENSION',
              type: 'IDENTITY_BROADCAST',
              data: {
                installed: true,
                isLoggedIn: true,
                uid: '27dd872b-594c-81c3-af22-000219f4599f',
                email: 'detected@notion.so',
                userCode: 'ONE-2BB66A74'
              }
            }
          })
        )
      })

      expect(screen.getByText('detected@notion.so')).toBeInTheDocument()
      expect(screen.getByText(/已与扩展绑定/i)).toBeInTheDocument()
      expect(screen.queryByPlaceholderText('your-email@domain.com')).not.toBeInTheDocument()

      const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
      expect(payBtn).not.toBeDisabled()
    })
  })

  describe('POLLING and SUCCESS state minimalist UI rendering', () => {
    beforeEach(() => {
      jest.useFakeTimers()
      global.fetch = jest.fn()
    })

    afterEach(() => {
      jest.useRealTimers()
      jest.restoreAllMocks()
    })

    it('renders 绑定 Notion 邮箱 in POLLING state and minimalist guidance in SUCCESS state for tourist users', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({
          success: true,
          data: {
            outTradeNo: 'NN1788192031TOURIST',
            qrCodeUrl: 'https://pay.example.com/qr',
            amount: 269.0
          }
        })
      })

      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      const emailInput = screen.getByPlaceholderText('your-email@domain.com')
      fireEvent.change(emailInput, { target: { value: 'tourist@notion.so' } })

      const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
      await act(async () => {
        fireEvent.click(payBtn)
      })

      // POLLING 状态验证：展示微信扫码提示与价格，不展示专属码
      expect(screen.getByText('请使用微信扫一扫完成支付')).toBeInTheDocument()
      expect(screen.getByText(/269.00/)).toBeInTheDocument()
      expect(screen.queryByText(/绑定专属码/i)).not.toBeInTheDocument()

      // 模拟查询订单支付成功，进入 SUCCESS 状态
      global.fetch.mockResolvedValueOnce({
        json: async () => ({
          success: true,
          data: { status: 'paid' }
        })
      })

      // 推进轮询定时器
      await act(async () => {
        jest.advanceTimersByTime(2000)
        await Promise.resolve()
      })

      expect(global.fetch).toHaveBeenCalledWith('/api/pay/query-order?outTradeNo=NN1788192031TOURIST')

      // SUCCESS 状态验证：展示支付成功与提示文案
      await waitFor(() => {
        expect(screen.getByText(/支付成功/i)).toBeInTheDocument()
      })
      expect(screen.getByText(/您的 Notion 账号与专属码已升级为永久专业版/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /完成并返回/i })).toBeInTheDocument()
    })

    it('renders 绑定专属码 in POLLING state and activation code card in SUCCESS state for extension users', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({
          success: true,
          data: {
            outTradeNo: 'NN1788192031PRO',
            qrCodeUrl: 'https://pay.example.com/qr',
            amount: 269.0
          }
        })
      })

      render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

      // 模拟扩展广播
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: {
              source: 'ONE2NOTION_EXTENSION',
              type: 'IDENTITY_BROADCAST',
              data: {
                installed: true,
                isLoggedIn: true,
                uid: '27dd872b-594c-81c3-af22-000219f4599f',
                email: 'pro.user@notion.so',
                userCode: 'ONE-2BB66A74'
              }
            }
          })
        )
      })

      const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
      await act(async () => {
        fireEvent.click(payBtn)
      })

      // POLLING 状态验证：展示 绑定专属码：ONE-2BB66A74
      expect(screen.getByText(/绑定专属码/i)).toBeInTheDocument()
      expect(screen.getByText('ONE-2BB66A74')).toBeInTheDocument()

      // 模拟查询订单支付成功，进入 SUCCESS 状态
      global.fetch.mockResolvedValueOnce({
        json: async () => ({
          success: true,
          data: { status: 'paid' }
        })
      })

      await act(async () => {
        jest.advanceTimersByTime(2000)
        await Promise.resolve()
      })

      // SUCCESS 状态验证：展示专属授权码与完成按钮
      await waitFor(() => {
        expect(screen.getByText(/支付成功/i)).toBeInTheDocument()
      })
      expect(screen.getByText(/专属授权码/i)).toBeInTheDocument()
      expect(screen.getByText('ONE-2BB66A74')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /完成并返回/i })).toBeInTheDocument()
    })
  })

  describe('multi-channel payment and USD referral discount in ClipperPayModal', () => {
    it('defaults to creem channel when initialChannel="creem" is provided and isolates channel', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="creem" />)
      expect(screen.queryByText('微信支付')).not.toBeInTheDocument()
      expect(screen.getByText('129.00')).toBeInTheDocument()
      expect(screen.getByText('$')).toBeInTheDocument()
    })

    it('isolates channel display based on initialChannel without showing channel switch tabs', () => {
      const { rerender } = render(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="wechat" />)
      expect(screen.getByText('269.00')).toBeInTheDocument()
      expect(screen.getByText('¥')).toBeInTheDocument()
      expect(screen.queryByText('国际信用卡 / Apple Pay')).not.toBeInTheDocument()

      rerender(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="creem" />)
      expect(screen.getByText('129.00')).toBeInTheDocument()
      expect(screen.getByText('$')).toBeInTheDocument()
      expect(screen.queryByText('微信支付')).not.toBeInTheDocument()
    })

    it('shows USD price with 10% referral discount when valid third-party ref is verified', async () => {
      global.fetch = jest.fn().mockResolvedValueOnce({
        json: async () => ({
          valid: true,
          discountPercent: 10,
          originalPrice: 139,
          discountPrice: 125.1
        })
      })

      localStorage.setItem('one2notion_code', 'ONE-BUYER01')
      localStorage.setItem('one2notion_ref', 'ONE-AFF88888')

      render(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="creem" />)

      await waitFor(() => {
        expect(screen.getByText('116.10')).toBeInTheDocument()
      })
      expect(screen.getByText('$129.00')).toBeInTheDocument()
    })

    it('resets USD price to original $129.00 when self-referral is detected', async () => {
      localStorage.setItem('one2notion_code', 'ONE-SELF0001')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="creem" />)

      const refInput = screen.getByPlaceholderText('输入邀请码 (享9折)')
      fireEvent.change(refInput, { target: { value: 'ONE-SELF0001' } })

      await waitFor(() => {
        expect(screen.getByText('无法使用自己的专属码')).toBeInTheDocument()
      })
      expect(screen.getByText('129.00')).toBeInTheDocument()
      expect(screen.queryByText('116.10')).not.toBeInTheDocument()
    })

    it('calls /api/pay/creem-checkout and redirects to checkoutUrl when submitting creem payment', async () => {
      const handleRedirect = jest.fn()

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          checkoutUrl: 'https://checkout.creem.io/ch_test_123'
        })
      })

      localStorage.setItem('one2notion_code', 'ONE-BUYER001')
      render(
        <ClipperPayModal
          visible={true}
          onClose={jest.fn()}
          initialChannel="creem"
          onCheckoutRedirect={handleRedirect}
        />
      )

      const payBtn = screen.getByRole('button', { name: /前往安全收银台|安全收银台支付/i })
      await act(async () => {
        fireEvent.click(payBtn)
      })

      expect(global.fetch).toHaveBeenCalledWith('/api/pay/creem-checkout', expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: expect.stringContaining('"plan":"pro"')
      }))

      expect(handleRedirect).toHaveBeenCalledWith('https://checkout.creem.io/ch_test_123')
    })

    it('does NOT fallback to static Creem checkout when API call fails, and displays error message in modal', async () => {
      const handleRedirect = jest.fn()

      global.fetch = jest.fn().mockImplementation(url => {
        if (typeof url === 'string' && url.includes('/api/pay/verify-ref')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ valid: true, code: 'ONE-INVITE01', role: 'ambassador' })
          })
        }
        if (typeof url === 'string' && url.includes('/api/pay/creem-checkout')) {
          return Promise.resolve({
            ok: false,
            status: 500,
            json: async () => ({ success: false, error: 'Internal server error' })
          })
        }
        return Promise.resolve({ ok: true, json: async () => ({}) })
      })

      localStorage.setItem('one2notion_code', 'ONE-BUYER001')
      render(
        <ClipperPayModal
          visible={true}
          onClose={jest.fn()}
          initialChannel="creem"
          onCheckoutRedirect={handleRedirect}
        />
      )

      const refInput = screen.getByPlaceholderText('输入邀请码 (享9折)')
      fireEvent.change(refInput, { target: { value: 'ONE-INVITE01' } })

      await waitFor(() => {
        expect(screen.getByText('116.10')).toBeInTheDocument()
      })

      const payBtn = screen.getByRole('button', { name: /前往安全收银台|安全收银台支付/i })
      await act(async () => {
        fireEvent.click(payBtn)
      })

      // 严禁发生静默重定向
      expect(handleRedirect).not.toHaveBeenCalled()
      // 错误文案呈现在界面上
      await waitFor(() => {
        expect(screen.getByText(/Internal server error|创建支付会话失败/i)).toBeInTheDocument()
      })
    })
  })

  describe('6-Language Multi-Language Localization and Channel Default in ClipperPayModal', () => {
    it('defaults payChannel to creem when locale is international (ja/ko/en/pt/zh-TW) without explicit initialChannel', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="ja" />)
      expect(screen.getByText('129.00')).toBeInTheDocument()
      expect(screen.getByText('$')).toBeInTheDocument()
    })

    it('renders Japanese localized copy when locale="ja"', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="ja" />)
      expect(screen.getByText('one2notion 永久プロ版')).toBeInTheDocument()
      expect(screen.getByText('永久ライセンス · 買い切り')).toBeInTheDocument()
      expect(screen.getByText('Creem公式決済 · 即時自動アクティベーション')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /安全な決済ページへ進む/i })).toBeInTheDocument()
      expect(screen.getByText('ライセンス受信用Notionメール')).toBeInTheDocument()
      expect(screen.getByText(/事前の拡張機能のインストールは不要です/)).toBeInTheDocument()
      expect(screen.getByText('招待コード')).toBeInTheDocument()
      expect(screen.getByText('お支払い合計')).toBeInTheDocument()
    })

    it('renders English localized copy when locale="en"', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="en" />)
      expect(screen.getByText('one2notion Lifetime Pro')).toBeInTheDocument()
      expect(screen.getByText('Lifetime License · One-time Payment')).toBeInTheDocument()
      expect(screen.getByText('Direct Creem Gateway · Instant automated activation')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Proceed to Secure Checkout/i })).toBeInTheDocument()
      expect(screen.getByText('Notion Email for License')).toBeInTheDocument()
      expect(screen.getByText(/No extension install required beforehand/)).toBeInTheDocument()
      expect(screen.getByText('Invite Code')).toBeInTheDocument()
      expect(screen.getByText('Total Due')).toBeInTheDocument()
    })

    it('renders Korean localized copy when locale="ko"', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="ko" />)
      expect(screen.getByText('one2notion 평생 프로')).toBeInTheDocument()
      expect(screen.getByText('평생 라이선스 · 영구 소장')).toBeInTheDocument()
      expect(screen.getByText('Creem 공식 결제 · 즉시 자동 활성화')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /안전 결제 페이지로 이동/i })).toBeInTheDocument()
      expect(screen.getByText('라이선스를 받을 Notion 이메일')).toBeInTheDocument()
      expect(screen.getByText(/사전에 확장 프로그램을 설치할 필요가 없습니다/)).toBeInTheDocument()
      expect(screen.getByText('초대 코드')).toBeInTheDocument()
      expect(screen.getByText('결제 예정 금액')).toBeInTheDocument()
    })

    it('renders Portuguese localized copy when locale="pt"', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="pt" />)
      expect(screen.getByText('one2notion Pro Vitalício')).toBeInTheDocument()
      expect(screen.getByText('Licença Vitalícia · Pagamento Único')).toBeInTheDocument()
      expect(screen.getByText('Conexão direta Creem · Ativação instantânea')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Ir para o Checkout Seguro/i })).toBeInTheDocument()
      expect(screen.getByText('E-mail do Notion para Licença')).toBeInTheDocument()
      expect(screen.getByText(/Não é necessário instalar a extensão com antecedência/)).toBeInTheDocument()
      expect(screen.getByText('Código de Convite')).toBeInTheDocument()
      expect(screen.getByText('Total a Pagar')).toBeInTheDocument()
    })

    it('renders Traditional Chinese localized copy when locale="zh-TW"', () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="zh-TW" />)
      expect(screen.getByText('one2notion 永久專業版')).toBeInTheDocument()
      expect(screen.getByText('終身授權 · 永久買斷')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /前往國際安全收银台结算|前往國際安全收銀台結算/i })).toBeInTheDocument()
      expect(screen.getByText('接收授權的 Notion 信箱')).toBeInTheDocument()
      expect(screen.getByText(/無需提前安裝擴充功能/)).toBeInTheDocument()
      expect(screen.getByText('好友邀請碼')).toBeInTheDocument()
      expect(screen.getByText('應付總計')).toBeInTheDocument()
    })

    it('renders localized connected state copy when extension is detected', async () => {
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="en" />)
      await act(async () => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: {
              source: 'ONE2NOTION_EXTENSION',
              type: 'IDENTITY_BROADCAST',
              data: {
                installed: true,
                isLoggedIn: true,
                uid: '27dd872b-594c-81c3-af22-000219f4599f',
                email: 'authed@notion.so',
                userCode: 'ONE-2BB66A74'
              }
            }
          })
        )
      })
      expect(screen.getByText('Notion Account Identity')).toBeInTheDocument()
      expect(screen.getByText('Connected Notion Account')).toBeInTheDocument()
      expect(screen.getByText('✓ Connected to extension')).toBeInTheDocument()
    })

    it('renders permanent pro user message in Japanese when isPermanentUser is true', () => {
      localStorage.setItem('we2n_status', 'permanent_pro')
      render(<ClipperPayModal visible={true} onClose={jest.fn()} locale="ja" />)
      expect(screen.getByText('💎 すでに永久Pro会員です')).toBeInTheDocument()
      expect(screen.getByText('現在のNotionアカウントは永久ライセンスが有効です')).toBeInTheDocument()
      expect(screen.getByText('完了して戻る')).toBeInTheDocument()
    })

    it('renders English localized POLLING and SUCCESS states in ClipperPayModal', async () => {
      jest.useFakeTimers()
      try {
        global.fetch = jest.fn()
          .mockResolvedValueOnce({
            json: async () => ({
              success: true,
              data: { code_url: 'weixin://wxpay/bizpayurl?pr=TEST_EN', out_trade_no: 'TR_EN_1' }
            })
          })

        localStorage.setItem('one2notion_code', 'ONE-TESTEN01')
        render(<ClipperPayModal visible={true} onClose={jest.fn()} initialChannel="wechat" locale="en" />)

        const payBtn = screen.getByRole('button', { name: /Confirm & Pay with WeChat/i })
        await act(async () => {
          fireEvent.click(payBtn)
        })

        // Check POLLING state in EN
        expect(screen.getByText('Scan with WeChat to complete payment')).toBeInTheDocument()
        expect(screen.getByText(/User Code:/i)).toBeInTheDocument()
        expect(screen.getByText('← Back to edit details')).toBeInTheDocument()

        // Mock polling query success
        global.fetch.mockResolvedValueOnce({
          json: async () => ({
            success: true,
            data: { status: 'paid' }
          })
        })

        // Fast forward polling
        await act(async () => {
          jest.advanceTimersByTime(2500)
          await Promise.resolve()
        })

        // Check SUCCESS state in EN
        await waitFor(() => {
          expect(screen.getByText('Payment Successful! Lifetime Pro Active')).toBeInTheDocument()
        })
        expect(screen.getByText('License Code:')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Done & Return/i })).toBeInTheDocument()
      } finally {
        jest.useRealTimers()
      }
    })
  })

  describe('dynamic pricing synchronization in ClipperPayModal', () => {
    it('synchronizes modal price with dynamic pricing from dynamicPricing prop', () => {
      render(
        <ClipperPayModal
          visible={true}
          onClose={jest.fn()}
          dynamicPricing={{
            cny: 0.1,
            month_cny: 0.05,
            usd: 0.1,
            month_usd: 0.05
          }}
        />
      )

      expect(screen.getByText('0.10')).toBeInTheDocument()
      expect(screen.queryByText('269.00')).not.toBeInTheDocument()
      expect(screen.getByText(/¥0.1\b/)).toBeInTheDocument()
    })

    it('synchronizes modal price with dynamic pricing from /api/license/config when fetchDynamicPricing is true', async () => {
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
        return Promise.reject(new Error(`Unhandled URL: ${url}`))
      })

      try {
        render(<ClipperPayModal visible={true} onClose={jest.fn()} fetchDynamicPricing={true} />)

        // Wait for dynamic pricing to update the total payable
        expect(await screen.findByText('0.10')).toBeInTheDocument()
        expect(screen.queryByText('269.00')).not.toBeInTheDocument()
      } finally {
        global.fetch = originalFetch
      }
    })
  })
})




