import React from 'react'
import { render, screen } from '@testing-library/react'
import { StarterLangProvider } from '@/themes/starter/i18n'
import { Hero } from '@/themes/starter/components/Hero'
import { Features } from '@/themes/starter/components/Features'
import { Modules } from '@/themes/starter/components/Modules'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false,
    toggleDarkMode: jest.fn(),
    locale: {
      NAV: { ARCHIVE: '归档', SEARCH: '搜索' },
      COMMON: { CATEGORY: '分类', TAGS: '标签' }
    }
  }),
  getGlobalSnapshot: () => ({})
}))

jest.mock('@/components/SmartLink', () => ({
  __esModule: true,
  default: ({ children, href, onClick, className }) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  )
}))

jest.mock('@/components/LazyImage', () => ({
  __esModule: true,
  default: ({ src, alt, title, className }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} title={title} className={className} />
  )
}))

describe('Starter Theme Bilingual Sections', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  describe('Hero component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <Hero />
        </StarterLangProvider>
      )

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('知行OS')
      expect(screen.getByText('立即获取知行OS →')).toBeInTheDocument()
      expect(screen.getByText('探索系统全貌 ↓')).toBeInTheDocument()
      expect(screen.getByText('0 碎片')).toBeInTheDocument()
      expect(screen.getByText('100% 闭环')).toBeInTheDocument()
      expect(screen.getByText('2~10min')).toBeInTheDocument()
      expect(screen.getByText('1人 = 1团队')).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Hero />
        </StarterLangProvider>
      )

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('LifeOS')
      expect(screen.getByText('Get LifeOS Today →')).toBeInTheDocument()
      expect(screen.getByText('Explore Architecture ↓')).toBeInTheDocument()
      expect(screen.getByText('LifeOS 2.0 · Built for Solopreneurs & Creators')).toBeInTheDocument()
      expect(screen.getByText('0 Clutter')).toBeInTheDocument()
      expect(screen.getByText('100% Closed Loop')).toBeInTheDocument()
      expect(screen.getByText('2–10 min')).toBeInTheDocument()
      expect(screen.getByText('1 = Team')).toBeInTheDocument()
    })

    it('supports custom Notion override for title and buttons', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Hero
            NOTION_CONFIG={{
              STARTER_HERO_TITLE_1: 'Custom OS Title',
              STARTER_HERO_BUTTON_1_TEXT: 'Buy Now Today'
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Custom OS Title')
      expect(screen.getByText('Buy Now Today')).toBeInTheDocument()
    })
  })

  describe('Features component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <Features />
        </StarterLangProvider>
      )

      expect(screen.getByText('AI 时代 · 认知行动闭环')).toBeInTheDocument()
      expect(
        screen.getByRole('heading', {
          name: /AI 时代信息早已过剩，最稀缺的是把认知转化为行动的闭环能力/i
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /弹性执行体系/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /多巴胺即时反馈/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /活水第二大脑/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /告别数字碎片化/i })
      ).toBeInTheDocument()
      expect(screen.getByText('目标与行动')).toBeInTheDocument()
      expect(screen.getByText('临时待办')).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Features />
        </StarterLangProvider>
      )

      expect(screen.getByText('Turn Knowledge into Action')).toBeInTheDocument()
      expect(
        screen.getByRole('heading', {
          name: /Turn Knowledge into Disciplined Execution/i
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /Adaptive Execution/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /Dopamine Instant Feedback/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /Living Second Brain/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: /End Digital Fragmentation/i })
      ).toBeInTheDocument()
      expect(screen.getByText('Goals & Action')).toBeInTheDocument()
      expect(screen.getByText('Ad-hoc Todos')).toBeInTheDocument()
    })

    it('supports custom Notion override for features section title', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Features
            NOTION_CONFIG={{
              STARTER_FEATURE_TITLE: 'Custom Core Highlights',
              STARTER_FEATURE_TEXT_1: 'Custom Heading'
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByText('Custom Core Highlights')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /Custom Heading/i })).toBeInTheDocument()
    })
  })

  describe('Modules component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <Modules />
        </StarterLangProvider>
      )

      expect(screen.getByText('多端协同 · 专境专用')).toBeInTheDocument()
      expect(screen.getByText('3 大场景工作台')).toBeInTheDocument()
      expect(screen.getByText('桌面全景')).toBeInTheDocument()
      expect(screen.getByText('移动随身')).toBeInTheDocument()
      expect(screen.getByText('心流专注')).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Modules />
        </StarterLangProvider>
      )

      expect(screen.getByText('Multi-Device · Context-Specific')).toBeInTheDocument()
      expect(screen.getByText('3 Contextual Workspaces')).toBeInTheDocument()
      expect(screen.getByText('Desktop Command')).toBeInTheDocument()
      expect(screen.getByText('Mobile Capture')).toBeInTheDocument()
      expect(screen.getByText('Deep Focus')).toBeInTheDocument()
    })

    it('supports custom Notion override for modules badge and title', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Modules
            NOTION_CONFIG={{
              STARTER_MODULES_BADGE: 'Custom Badge',
              STARTER_MODULES_TITLE: 'Custom Workspaces: Do What Matters'
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByText('Custom Badge')).toBeInTheDocument()
      expect(screen.getByText('Custom Workspaces')).toBeInTheDocument()
      expect(screen.getByText('Do What Matters')).toBeInTheDocument()
    })
  })
})
