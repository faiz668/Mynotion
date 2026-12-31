import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Pricing } from '@/themes/landing/components/Pricing'
import { useRouter } from 'next/router'

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({ isDarkMode: false, locale: { name: 'zh-CN' } }),
  getGlobalSnapshot: () => ({})
}))

describe('Pricing multi-language localization (6 locales)', () => {
  let mockRouter

  beforeEach(() => {
    jest.clearAllMocks()
    mockRouter = {
      asPath: '/',
      locale: 'zh-CN',
      push: jest.fn()
    }
    useRouter.mockReturnValue(mockRouter)
  })

  test('renders Japanese pricing titles, buttons, and feature bullets when route is /ja', () => {
    mockRouter.asPath = '/ja'
    mockRouter.locale = 'ja'
    render(<Pricing />)

    expect(screen.getByText('月額プラン')).toBeInTheDocument()
    expect(screen.getAllByText('永久プロ版').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/すべての機能を利用可能/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/クリップ数・デバイス無制限/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/永久アップデートと技術サポート/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('買い切りライセンス · 永久アップデート')).toBeInTheDocument()
    expect(screen.getByText('人気')).toBeInTheDocument()
    expect(screen.getByText(/Notionアカウントに自動連携されます/i)).toBeInTheDocument()
  })

  test('renders Traditional Chinese pricing titles, tabs, and features when route is /zh-tw', () => {
    mockRouter.asPath = '/zh-tw'
    mockRouter.locale = 'zh-TW'
    render(<Pricing />)

    expect(screen.getByText('月度體驗')).toBeInTheDocument()
    expect(screen.getAllByText('終身買斷').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/擁有所有功能/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/不限剪藏次數與設備/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/終身功能更新與技術支援/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('買斷授權 · 終身更新')).toBeInTheDocument()
    expect(screen.getByText('推薦')).toBeInTheDocument()
    expect(screen.getByText(/即刻啟用永久權限/i)).toBeInTheDocument()
  })

  test('renders Korean pricing titles and features when route is /ko', () => {
    mockRouter.asPath = '/ko'
    mockRouter.locale = 'ko'
    render(<Pricing />)

    expect(screen.getByText('월간 패스')).toBeInTheDocument()
    expect(screen.getAllByText('평생 프로').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/모든 기능 포함/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/무제한 클립 및 디바이스/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/평생 업데이트 및 기술 지원/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('평생 라이선스 · 영구 업데이트')).toBeInTheDocument()
    expect(screen.getByText('추천')).toBeInTheDocument()
    expect(screen.getByText(/즉시 영구 권한이 활성화됩니다/i)).toBeInTheDocument()
  })

  test('renders Portuguese pricing titles and features when route is /pt', () => {
    mockRouter.asPath = '/pt'
    mockRouter.locale = 'pt'
    render(<Pricing />)

    expect(screen.getByText('Passe Mensal')).toBeInTheDocument()
    expect(screen.getAllByText('Vitalício Pro').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Todos os recursos inclusos/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Clipes e dispositivos ilimitados/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Atualizações vitalícias e suporte/i).length).toBeGreaterThanOrEqual(1)
  })

  test('switches between monthly and lifetime tabs in Japanese mode and updates feature text', () => {
    mockRouter.asPath = '/ja'
    mockRouter.locale = 'ja'
    render(<Pricing />)

    const monthlyTab = screen.getByText('月額プラン')
    fireEvent.click(monthlyTab)

    expect(screen.getAllByText(/会員期間中のアップデートとサポート/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('月額プランを開始').length).toBeGreaterThanOrEqual(1)
  })
})
