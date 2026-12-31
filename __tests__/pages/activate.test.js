import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import ActivatePage from '@/pages/activate'

// Mock useRouter
const mockPush = jest.fn()
let mockQuery = {}
jest.mock('next/router', () => ({
  useRouter: () => ({
    query: mockQuery,
    push: mockPush,
    isReady: true
  })
}))

describe('pages/activate.js Payment Success & Onboarding Page', () => {
  beforeEach(() => {
    mockQuery = { lang: 'zh' }
    jest.clearAllMocks()
  })

  test('无论订单号是否提供或为 {order_id} 占位符，均友好展示支付成功标题，绝不抛错', () => {
    mockQuery = { order: '{order_id}', lang: 'zh' }
    render(<ActivatePage />)

    expect(screen.getByRole('heading', { name: /支付成功/i })).toBeInTheDocument()
    expect(screen.queryByText(/未检测到有效的订单号/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/激活码格式无效/i)).not.toBeInTheDocument()
  })

  test('页面挂载时向 window 发送 PING 与 PAYMENT_SUCCESS 握手指令，触发扩展静默刷新', async () => {
    const postMessageSpy = jest.spyOn(window, 'postMessage')
    render(<ActivatePage />)

    await waitFor(() => {
      expect(postMessageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'ONE2NOTION_CASHIER',
          type: 'PING'
        }),
        '*'
      )
      expect(postMessageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'ONE2NOTION_CASHIER',
          type: 'PAYMENT_SUCCESS'
        }),
        '*'
      )
    })
    postMessageSpy.mockRestore()
  })

  test('已绑定邮箱和专属码时：不显示前往Notion按钮，直接提示可以继续使用剪藏所有功能', async () => {
    render(<ActivatePage />)

    await React.act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            source: 'ONE2NOTION_EXTENSION',
            type: 'IDENTITY_BROADCAST',
            data: {
              installed: true,
              isLoggedIn: true,
              uid: '27dd872b-594c-81c3-af22-000219f4599f',
              email: 'alex@company.com',
              userCode: 'ONE-2BB66A74'
            }
          },
          origin: window.location.origin
        })
      )
    })

    await waitFor(() => {
      expect(screen.getByText(/alex@company.com/i)).toBeInTheDocument()
      expect(screen.getByText(/ONE-2BB66A74/i)).toBeInTheDocument()
      // 核心需求2：不需要前往notion开始剪藏，不用按钮
      expect(screen.queryByText(/前往 Notion 开始剪藏/i)).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /前往 Notion 开始剪藏/i })).not.toBeInTheDocument()
      // 直接说明可以继续使用剪藏所有功能
      expect(screen.getByText(/可以继续使用剪藏所有功能/i)).toBeInTheDocument()
    })
  })

  test('未显示专属码场景：提示在应用商店搜索扩展，并明确展示扩展名称「Clipper:one 2 notion」', async () => {
    render(<ActivatePage />)

    // 核心需求3：假若是没有显示专属码，提示搜索扩展：扩展名称：Clipper:one 2 notion
    expect(screen.getByText('Clipper:one 2 notion')).toBeInTheDocument()
    expect(screen.getByText(/未检测到专属码/i)).toBeInTheDocument()
    expect(screen.getByText(/前往 Chrome 应用商店安装/i)).toBeInTheDocument()
  })

  test('支持 6 大国际语言（zh-CN, zh-TW, en, ja, ko, pt）多语言渲染与自由切换', async () => {
    // 测试日语
    mockQuery = { lang: 'ja' }
    const { rerender } = render(<ActivatePage />)
    expect(screen.getByRole('heading', { name: /お支払いが完了しました/i })).toBeInTheDocument()

    // 测试繁体中文
    mockQuery = { lang: 'zh-TW' }
    rerender(<ActivatePage />)
    expect(screen.getByRole('heading', { name: /支付成功/i })).toBeInTheDocument()

    // 测试韩语
    mockQuery = { lang: 'ko' }
    rerender(<ActivatePage />)
    expect(screen.getByRole('heading', { name: /결제가 완료되었습니다/i })).toBeInTheDocument()

    // 测试葡萄牙语
    mockQuery = { lang: 'pt' }
    rerender(<ActivatePage />)
    expect(screen.getByRole('heading', { name: /Pagamento Concluído/i })).toBeInTheDocument()

    // 测试英语
    mockQuery = { lang: 'en' }
    rerender(<ActivatePage />)
    expect(screen.getByRole('heading', { name: /Payment Successful/i })).toBeInTheDocument()

    // 测试点击下拉选择菜单手动切换为简体中文
    const langBtn = screen.getByRole('button', { name: /Language selector/i })
    fireEvent.click(langBtn)
    const zhCnOption = screen.getByRole('button', { name: /简体中文/i })
    fireEvent.click(zhCnOption)
    expect(screen.getByRole('heading', { name: /支付成功/i })).toBeInTheDocument()
  })
})
