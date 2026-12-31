import React from 'react'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import ClipperPayModal from '@/themes/landing/components/ClipperPayModal'

jest.mock('qrcode', () => ({
  toDataURL: jest.fn().mockResolvedValue('data:image/png;base64,mockQr')
}))

describe('themes/landing/ClipperPayModal - Plan Switcher & Permanent Pro Guard', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
    global.fetch = jest.fn()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('renders with mini plan switcher when step is INIT', () => {
    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    expect(screen.getByRole('button', { name: /月度会员/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /永久会员/i })).toBeInTheDocument()
  })

  it('sets initial price to 29 when initialPlan="month"', () => {
    render(<ClipperPayModal visible={true} onClose={jest.fn()} initialPlan="month" />)

    expect(screen.getByText('29.00')).toBeInTheDocument()
  })

  it('sets initial price to 26.10 when initialPlan="month" with valid referral code', async () => {
    localStorage.setItem('one2notion_ref', 'ONE-INVITE01')
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: true,
        discountPercent: 10,
        originalPrice: 269,
        discountPrice: 242.10
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} initialPlan="month" />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('ONE-INVITE01')).toBeInTheDocument()
      expect(screen.getByText('26.10')).toBeInTheDocument()
    })
  })

  it('toggles to pro and recalculates price from 29 to 269 (or 26.10 to 242.10 with referral code)', async () => {
    localStorage.setItem('one2notion_ref', 'ONE-INVITE01')
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: true,
        discountPercent: 10,
        originalPrice: 269,
        discountPrice: 242.10
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} initialPlan="month" />)

    await waitFor(() => {
      expect(screen.getByText('26.10')).toBeInTheDocument()
    })

    const proBtn = screen.getByRole('button', { name: /永久会员/i })
    fireEvent.click(proBtn)

    expect(screen.getByText('242.10')).toBeInTheDocument()

    const monthBtn = screen.getByRole('button', { name: /月度会员/i })
    fireEvent.click(monthBtn)

    expect(screen.getByText('26.10')).toBeInTheDocument()
  })

  it('sends correct productId ("clipper-month" vs "clipper-pro") in create-order POST payload', async () => {
    localStorage.setItem('one2notion_code', 'ONE-USER1234')
    localStorage.setItem('one2notion_email', 'user@notion.so')

    global.fetch.mockResolvedValue({
      json: async () => ({
        success: true,
        data: {
          outTradeNo: 'NN123456',
          qrCodeUrl: 'https://pay.example.com/qr',
          amount: 29.0
        }
      })
    })

    const { rerender } = render(<ClipperPayModal visible={true} onClose={jest.fn()} initialPlan="month" />)

    const payBtn = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
    await act(async () => {
      fireEvent.click(payBtn)
    })

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/pay/create-order',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"productId":"clipper-month"')
      })
    )

    // Now test with initialPlan="pro"
    global.fetch.mockClear()
    rerender(<ClipperPayModal visible={false} onClose={jest.fn()} />)
    rerender(<ClipperPayModal visible={true} onClose={jest.fn()} initialPlan="pro" />)

    const payBtnPro = screen.getByRole('button', { name: /确认信息并.*扫码支付/i })
    await act(async () => {
      fireEvent.click(payBtnPro)
    })

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/pay/create-order',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"productId":"clipper-pro"')
      })
    )
  })

  it('intercepts permanent pro user and displays permanent member notice while hiding QR code and payment submission', async () => {
    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    // Simulate postMessage broadcasting permanent_pro status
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
              email: 'pro@notion.so',
              userCode: 'ONE-2BB66A74',
              status: 'permanent_pro',
              isPaid: true
            }
          }
        })
      )
    })

    expect(screen.getByText(/💎 您已是永久会员版/i)).toBeInTheDocument()
    expect(screen.getAllByText(/无需重复购买/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button', { name: /完成并返回/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /确认信息并.*扫码支付/i })).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText('your-email@domain.com')).not.toBeInTheDocument()
  })

  it('does not display notion login guidance link or missing code warning in tourist mode', () => {
    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    expect(screen.queryByRole('link', { name: /打开 notion.so 登录 \/ 切换/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/未检测到登录码/i)).not.toBeInTheDocument()
    expect(screen.getByText(/接收授权的 Notion 邮箱/i)).toBeInTheDocument()
    expect(screen.getByText(/无需提前安装扩展。付款后在浏览器安装插件并登录该 Notion 邮箱，系统将秒级自动激活。/i)).toBeInTheDocument()
  })

  it('hides notion login guidance link when extension is detected with valid userCode and userUid', async () => {
    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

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

    expect(screen.queryByRole('link', { name: /打开 notion.so 登录 \/ 切换/i })).not.toBeInTheDocument()
  })
})

