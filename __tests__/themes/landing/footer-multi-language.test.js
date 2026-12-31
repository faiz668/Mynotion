import React from 'react'
import { render, screen } from '@testing-library/react'
import Footer from '@/themes/landing/components/Footer'
import { useRouter } from 'next/router'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false
  }),
  getGlobalSnapshot: () => ({})
}))

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}))

describe('themes/landing - Footer 6-Language Localization', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders default Simplified Chinese footer support label and links', () => {
    useRouter.mockReturnValue({ asPath: '/', locale: 'zh-CN' })
    render(<Footer />)

    expect(screen.getByText(/支持邮箱/)).toBeInTheDocument()
    expect(screen.getByText('使用帮助')).toBeInTheDocument()
    expect(screen.getByText('隐私政策')).toBeInTheDocument()
    expect(screen.getByText('服务条款')).toBeInTheDocument()
    expect(screen.getByText('faiz2agi@gmail.com')).toBeInTheDocument()
  })

  it('renders Traditional Chinese footer support label and links for /zh-tw', () => {
    useRouter.mockReturnValue({ asPath: '/zh-tw', locale: 'zh-TW' })
    render(<Footer />)

    expect(screen.getByText(/支援信箱/)).toBeInTheDocument()
    expect(screen.getByText('使用說明')).toBeInTheDocument()
    expect(screen.getByText('隱私政策')).toBeInTheDocument()
    expect(screen.getByText('服務條款')).toBeInTheDocument()
  })

  it('renders English footer support label and links for /en', () => {
    useRouter.mockReturnValue({ asPath: '/en', locale: 'en' })
    render(<Footer />)

    expect(screen.getByText(/Support:/)).toBeInTheDocument()
    expect(screen.getByText('Help & Docs')).toBeInTheDocument()
    expect(screen.getByText('Privacy Policy')).toBeInTheDocument()
    expect(screen.getByText('Terms of Service')).toBeInTheDocument()
  })

  it('renders Japanese footer support label and links for /ja', () => {
    useRouter.mockReturnValue({ asPath: '/ja', locale: 'ja' })
    render(<Footer />)

    expect(screen.getByText(/サポート窓口/)).toBeInTheDocument()
    expect(screen.getByText('ヘルプ＆使い方')).toBeInTheDocument()
    expect(screen.getByText('プライバシーポリシー')).toBeInTheDocument()
    expect(screen.getByText('利用規約')).toBeInTheDocument()
  })

  it('renders Korean footer support label and links for /ko', () => {
    useRouter.mockReturnValue({ asPath: '/ko', locale: 'ko' })
    render(<Footer />)

    expect(screen.getByText(/지원 이메일/)).toBeInTheDocument()
    expect(screen.getByText('사용 가이드')).toBeInTheDocument()
    expect(screen.getByText('개인정보처리방침')).toBeInTheDocument()
    expect(screen.getByText('서비스 약관')).toBeInTheDocument()
  })

  it('renders Portuguese footer support label and links for /pt', () => {
    useRouter.mockReturnValue({ asPath: '/pt', locale: 'pt' })
    render(<Footer />)

    expect(screen.getByText(/Suporte:/)).toBeInTheDocument()
    expect(screen.getByText('Ajuda e Documentação')).toBeInTheDocument()
    expect(screen.getByText('Política de Privacidade')).toBeInTheDocument()
    expect(screen.getByText('Termos de Serviço')).toBeInTheDocument()
  })
})
