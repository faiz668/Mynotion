import React from 'react'
import { render, screen } from '@testing-library/react'
import Hero from '@/themes/landing/components/Hero'
import Features from '@/themes/landing/components/Features'
import Comparison from '@/themes/landing/components/Comparison'
import TrustAndFAQ from '@/themes/landing/components/TrustAndFAQ'
import FloatingCta from '@/themes/landing/components/FloatingCta'
import Footer from '@/themes/landing/components/Footer'

const mockUseRouter = jest.fn()
jest.mock('next/router', () => ({
  useRouter: () => mockUseRouter()
}))

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    toggleDarkMode: jest.fn()
  }),
  getGlobalSnapshot: () => ({})
}))

describe('themes/landing - Body Multi-Language Localization (Hero, Features, Comparison, TrustAndFAQ, FloatingCta, Footer)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Hero Component', () => {
    it('renders Japanese strings when route is /ja', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      render(<Hero />)
      expect(screen.getByText('Web上の乱雑な情報を')).toBeInTheDocument()
      expect(screen.getByText('整理されたNotionデジタル資産へ')).toBeInTheDocument()
      expect(screen.getByText('Chrome拡張を無料インストール')).toBeInTheDocument()
      expect(screen.getByText('買い切りプランを見る')).toBeInTheDocument()
      expect(screen.getByText('0秒サイレント保存 · 待ち時間ゼロ')).toBeInTheDocument()
      expect(screen.getByText('公式S3ストレージ · 画像リンク切れなし')).toBeInTheDocument()
    })

    it('renders Korean strings when route is /ko', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      render(<Hero />)
      expect(screen.getByText('웹의 복잡한 정보를')).toBeInTheDocument()
      expect(screen.getByText('깔끔한 Notion 디지털 자산으로')).toBeInTheDocument()
      expect(screen.getByText('Chrome 확장 프로그램 무료 설치')).toBeInTheDocument()
      expect(screen.getByText('평생 플랜 보기')).toBeInTheDocument()
      expect(screen.getByText('0초 백그라운드 저장 · 대기 없음')).toBeInTheDocument()
      expect(screen.getByText('S3 공식 클라우드 · 이미지 깨짐 방지')).toBeInTheDocument()
    })

    it('renders Traditional Chinese strings when route is /zh-tw', () => {
      mockUseRouter.mockReturnValue({ asPath: '/zh-tw', locale: 'zh-TW', push: jest.fn() })
      render(<Hero />)
      expect(screen.getByText('將網頁雜亂資訊')).toBeInTheDocument()
      expect(screen.getByText('煉成整齊的 Notion 數位資產')).toBeInTheDocument()
      expect(screen.getByText('免費安裝 Chrome 擴充功能')).toBeInTheDocument()
      expect(screen.getByText('查看買斷方案')).toBeInTheDocument()
      expect(screen.getByText('0秒靜默秒存 · 無需等待')).toBeInTheDocument()
      expect(screen.getByText('S3 官方儲存 · 配圖永不失效')).toBeInTheDocument()
    })

    it('renders Portuguese strings when route is /pt', () => {
      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      render(<Hero />)
      expect(screen.getByText('Transforme a desordem da Web')).toBeInTheDocument()
      expect(screen.getByText('em ativos digitais limpos no Notion')).toBeInTheDocument()
      expect(screen.getByText('Instalar Extensão Chrome Grátis')).toBeInTheDocument()
      expect(screen.getByText('Ver Plano Vitalício')).toBeInTheDocument()
      expect(screen.getByText('Salvamento Silencioso em 0s · Sem Espera')).toBeInTheDocument()
      expect(screen.getByText('Armazenamento S3 Oficial · Imagens Sempre Vivas')).toBeInTheDocument()
    })
  })

  describe('Features Component', () => {
    it('renders Japanese titles and badges when route is /ja', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      render(<Features />)
      expect(screen.getByText('全シナリオ知識収集 · 6つのコア体験')).toBeInTheDocument()
      expect(screen.getByText('Webのコンテンツを美しくNotionへ整理')).toBeInTheDocument()
      expect(screen.getByText('Web記事とSNS投稿のクリーンな収集')).toBeInTheDocument()
      expect(screen.getByText('メールスレッドの整理と請求書PDFの自動保存')).toBeInTheDocument()
      expect(screen.getByText('Webスクショのマークアップと画像調整')).toBeInTheDocument()
      expect(screen.getByText('邪魔にならない極小アンカーハイライト · 原文隣接コメント')).toBeInTheDocument()
      expect(screen.getByText('主要動画のNotion内再生とカバー画像カスタマイズ')).toBeInTheDocument()
      expect(screen.getByText('5大シナリオ自動振分け · 手動選択ゼロの快適アーカイブ')).toBeInTheDocument()
      expect(screen.getByText('待ち時間ゼロのサイレント保存')).toBeInTheDocument()
      expect(screen.getByText('本文画像の即時差し替え')).toBeInTheDocument()
      expect(screen.getAllByText('3:5 縦長比率').length).toBe(2)
      expect(screen.getByText('公式S3直伝送 · 永久保存')).toBeInTheDocument()
      expect(screen.getByText('🎬 Notion埋め込み動画プレイヤー')).toBeInTheDocument()
      expect(screen.getByText('動画カバー自動設定')).toBeInTheDocument()
    })

    it('renders Korean titles and badges when route is /ko', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      render(<Features />)
      expect(screen.getByText('모든 시나리오 지식 수집 · 6대 핵심 경험')).toBeInTheDocument()
      expect(screen.getByText('웹 콘텐츠를 Notion에 깔끔하게 정리')).toBeInTheDocument()
      expect(screen.getByText('웹 아티클 및 소셜 게시물 깔끔한 수집')).toBeInTheDocument()
      expect(screen.getByText('이메일 대화 정리 및 영수증 PDF 자동 아카이빙')).toBeInTheDocument()
      expect(screen.getByText('0초 백그라운드 즉시 저장')).toBeInTheDocument()
      expect(screen.getByText('본문 이미지 즉시 교체')).toBeInTheDocument()
      expect(screen.getByText('공식 S3 직접 업로드 · 영구 보관')).toBeInTheDocument()
      expect(screen.getByText('🎬 Notion 임베디드 비디오 플레이어')).toBeInTheDocument()
      expect(screen.getByText('동영상 커버 자동 지정')).toBeInTheDocument()
    })

    it('renders Portuguese checkpoints when route is /pt', () => {
      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      render(<Features />)
      expect(screen.getByText('Substituição de Imagem')).toBeInTheDocument()
      expect(screen.getByText('Upload direto S3 · Permanente')).toBeInTheDocument()
      expect(screen.getByText('🎬 Player de Vídeo Integrado no Notion')).toBeInTheDocument()
      expect(screen.getByText('Capa Automática de Vídeo')).toBeInTheDocument()
    })
  })

  describe('Comparison Component', () => {
    it('renders Japanese titles and headers when route is /ja', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      render(<Comparison />)
      expect(screen.getByText('Webクリッパー比較')).toBeInTheDocument()
      expect(screen.getByText('実際の利用シーンと効果')).toBeInTheDocument()
      expect(screen.getByText('次世代ネイティブ')).toBeInTheDocument()
    })

    it('renders Korean titles and headers when route is /ko', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      render(<Comparison />)
      expect(screen.getByText('웹 클리퍼 비교')).toBeInTheDocument()
      expect(screen.getByText('실제 사용 시나리오 및 효과')).toBeInTheDocument()
      expect(screen.getByText('차세대 네이티브')).toBeInTheDocument()
    })

    it('renders Portuguese titles and headers when route is /pt', () => {
      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      render(<Comparison />)
      expect(screen.getByText('Comparativo de Clippers')).toBeInTheDocument()
      expect(screen.getByText('Cenários Reais e Benefícios')).toBeInTheDocument()
      expect(screen.getByText('Nova Geração')).toBeInTheDocument()
    })
  })

  describe('TrustAndFAQ Component', () => {
    it('renders Japanese badges and FAQs when route is /ja', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      render(<TrustAndFAQ />)
      expect(screen.getByText('安心・安全のプライバシー設計')).toBeInTheDocument()
      expect(screen.getByText('あなたの知識とデータは、100%あなたのもの')).toBeInTheDocument()
      expect(screen.getByText('公式セキュリティ認証')).toBeInTheDocument()
      expect(screen.getByText('サーバー中継なし・完全なプライバシー')).toBeInTheDocument()
      expect(screen.getByText('継続的な保守とアップデート')).toBeInTheDocument()
      expect(screen.getByText('よくあるご質問')).toBeInTheDocument()
      expect(screen.getByText(/ご不明な点がございましたら、直接メールでお問い合わせください：/)).toBeInTheDocument()
      expect(screen.getByText(/（迅速に対応いたします）。/)).toBeInTheDocument()
    })

    it('renders Korean badges and FAQs when route is /ko', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      render(<TrustAndFAQ />)
      expect(screen.getByText('보안 및 개인정보 보호 약속')).toBeInTheDocument()
      expect(screen.getByText('당신의 지식과 데이터는 100% 당신의 것입니다')).toBeInTheDocument()
      expect(screen.getByText('공식 보안 인증')).toBeInTheDocument()
      expect(screen.getByText('중계 서버 0개, 순수한 프라이버시')).toBeInTheDocument()
      expect(screen.getByText('지속적인 유지관리 및 호환성 업데이트')).toBeInTheDocument()
      expect(screen.getByText(/더 궁금한 점이 있으신가요\? 다음 주소로 직접 문의해 주세요:/)).toBeInTheDocument()
      expect(screen.getByText(/신속하게 답변해 드립니다/)).toBeInTheDocument()
    })

    it('renders Portuguese contact texts when route is /pt', () => {
      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      render(<TrustAndFAQ />)
      expect(screen.getByText(/Dúvidas adicionais\? Entre em contato diretamente pelo e-mail/)).toBeInTheDocument()
      expect(screen.getByText(/Responderemos o mais rápido possível\./)).toBeInTheDocument()
    })
  })

  describe('FloatingCta Component', () => {
    it('renders localized action texts', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      const { unmount: u1 } = render(<FloatingCta />)
      expect(screen.getByText('今すぐ入手')).toBeInTheDocument()
      u1()

      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      const { unmount: u2 } = render(<FloatingCta />)
      expect(screen.getByText('지금 시작하기')).toBeInTheDocument()
      u2()

      mockUseRouter.mockReturnValue({ asPath: '/zh-tw', locale: 'zh-TW', push: jest.fn() })
      const { unmount: u3 } = render(<FloatingCta />)
      expect(screen.getByText('立即獲取')).toBeInTheDocument()
      u3()

      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      const { unmount: u4 } = render(<FloatingCta />)
      expect(screen.getByText('Começar Agora')).toBeInTheDocument()
      u4()
    })
  })

  describe('Footer Component', () => {
    it('renders localized links and tagline across languages', () => {
      mockUseRouter.mockReturnValue({ asPath: '/ja', locale: 'ja', push: jest.fn() })
      const { unmount: u1 } = render(<Footer />)
      expect(screen.getByText('ヘルプ＆使い方')).toBeInTheDocument()
      expect(screen.getByText('プライバシーポリシー')).toBeInTheDocument()
      expect(screen.getByText('利用規約')).toBeInTheDocument()
      u1()

      mockUseRouter.mockReturnValue({ asPath: '/ko', locale: 'ko', push: jest.fn() })
      const { unmount: u2 } = render(<Footer />)
      expect(screen.getByText('사용 가이드')).toBeInTheDocument()
      expect(screen.getByText('개인정보처리방침')).toBeInTheDocument()
      expect(screen.getByText('서비스 약관')).toBeInTheDocument()
      u2()

      mockUseRouter.mockReturnValue({ asPath: '/zh-tw', locale: 'zh-TW', push: jest.fn() })
      const { unmount: u3 } = render(<Footer />)
      expect(screen.getByText('使用說明')).toBeInTheDocument()
      expect(screen.getByText('隱私政策')).toBeInTheDocument()
      expect(screen.getByText('服務條款')).toBeInTheDocument()
      u3()

      mockUseRouter.mockReturnValue({ asPath: '/pt', locale: 'pt', push: jest.fn() })
      const { unmount: u4 } = render(<Footer />)
      expect(screen.getByText('Ajuda e Documentação')).toBeInTheDocument()
      expect(screen.getByText('Política de Privacidade')).toBeInTheDocument()
      expect(screen.getByText('Termos de Serviço')).toBeInTheDocument()
      u4()
    })
  })
})
