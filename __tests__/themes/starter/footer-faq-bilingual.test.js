import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { StarterLangProvider, useStarterLang } from '@/themes/starter/i18n'
import Testimonials from '@/themes/starter/components/Testimonials'
import FAQ from '@/themes/starter/components/FAQ'
import Footer from '@/themes/starter/components/Footer'

// Mock next/router
jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    push: jest.fn()
  })
}))

// Mock global context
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

// Mock SmartLink
jest.mock('@/components/SmartLink', () => ({
  __esModule: true,
  default: ({ children, href, onClick, className, target }) => (
    <a href={href} onClick={onClick} className={className} target={target}>
      {children}
    </a>
  )
}))

// Mock LazyImage
jest.mock('@/components/LazyImage', () => ({
  __esModule: true,
  default: ({ src, alt, title, className }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} title={title} className={className} />
  )
}))

function AllSectionsTester() {
  const { setLang } = useStarterLang()
  return (
    <div>
      <button onClick={() => setLang('en')}>Switch to EN</button>
      <button onClick={() => setLang('zh')}>Switch to ZH</button>
      <Testimonials />
      <FAQ />
      <Footer />
    </div>
  )
}

describe('Testimonials, FAQ & Footer bilingual rendering', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  describe('Testimonials component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <Testimonials />
        </StarterLangProvider>
      )

      expect(screen.getByRole('heading', { level: 2, name: /来自用户的真实评价/ })).toBeInTheDocument()
      expect(screen.getByText('Kaito (出海中)')).toBeInTheDocument()
      expect(screen.getByText('林深时见鹿')).toBeInTheDocument()
      expect(screen.getByText(/在 AI 时代算力和工具满天飞/)).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Testimonials />
        </StarterLangProvider>
      )

      expect(screen.getByText('Loved by Global Creators')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /What Creators & Solopreneurs Say/ })).toBeInTheDocument()
      expect(screen.getByText('Real feedback from knowledge workers, builders, and solopreneurs')).toBeInTheDocument()
      expect(screen.getByText('Kaito (Global Nomad)')).toBeInTheDocument()
      expect(screen.getByText('Elena R. (Writer & Designer)')).toBeInTheDocument()
      expect(screen.getByText(/In the AI era, compute is cheap/)).toBeInTheDocument()
    })

    it('preserves custom Notion override for title and custom items', () => {
      const customReviews = [
        {
          nickname: 'Alice Custom',
          text: 'Super bespoke review from Notion!'
        }
      ]
      render(
        <StarterLangProvider initialLang="en">
          <Testimonials
            NOTION_CONFIG={{
              STARTER_TESTIMONIALS_TITLE: 'Custom Testimonial Badge',
              STARTER_TESTIMONIALS_TEXT_1: 'Custom Testimonial Heading',
              STARTER_TESTIMONIALS_LIST: JSON.stringify(customReviews)
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByText('Custom Testimonial Badge')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /Custom Testimonial Heading/ })).toBeInTheDocument()
      expect(screen.getByText('Alice Custom')).toBeInTheDocument()
      expect(screen.getByText(/Super bespoke review from Notion!/)).toBeInTheDocument()
    })
  })

  describe('FAQ component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <FAQ />
        </StarterLangProvider>
      )

      expect(screen.getByText('常见疑问与安心保障')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /常见问题解答/ })).toBeInTheDocument()
      expect(screen.getByText('购买与使用前，您可能关心的所有问题')).toBeInTheDocument()
      expect(screen.getByText('15分钟速通、零基础可用、数据100%私密与终身正版保障')).toBeInTheDocument()
      expect(screen.getByText(/新手能用吗/)).toBeInTheDocument()
      expect(screen.getByText(/还有其他疑问？欢迎关注公众号或添加交流群进行咨询。/)).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <FAQ />
        </StarterLangProvider>
      )

      expect(screen.getByText('Clarity & Guarantees')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /Frequently Asked Questions/ })).toBeInTheDocument()
      expect(screen.getByText('Everything you need to know before getting started')).toBeInTheDocument()
      expect(screen.getByText('15-min onboarding, zero learning curve, 100% data privacy & lifetime access')).toBeInTheDocument()
      expect(screen.getByText(/Can beginners use this/)).toBeInTheDocument()
      expect(screen.getByText(/Have more questions\? Reach out to support anytime\./)).toBeInTheDocument()
    })

    it('preserves custom Notion override for FAQ title, support text, and Q&A list', () => {
      const customFaqs = [
        {
          q: 'Do you offer custom onboarding sessions?',
          a: 'Yes, 1-on-1 sessions are available in the elite edition.'
        }
      ]
      render(
        <StarterLangProvider initialLang="en">
          <FAQ
            NOTION_CONFIG={{
              STARTER_FAQ_TITLE: 'Custom FAQ Section Title',
              STARTER_FAQ_SUPPORT_TEXT: 'Need immediate help? Ping us on Discord.',
              STARTER_FAQ_LIST: JSON.stringify(customFaqs)
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByText('Custom FAQ Section Title')).toBeInTheDocument()
      expect(screen.getByText('Need immediate help? Ping us on Discord.')).toBeInTheDocument()
      expect(screen.getByText('Do you offer custom onboarding sessions?')).toBeInTheDocument()
    })
  })

  describe('Footer component bilingual rendering', () => {
    it('renders Chinese content when lang is zh', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <Footer />
        </StarterLangProvider>
      )

      expect(screen.getByText('碳基玩家指北')).toBeInTheDocument()
      expect(screen.getByText('专为 AI 时代个体打造的成长与生产力深度专栏。')).toBeInTheDocument()
      expect(screen.getByText('产品')).toBeInTheDocument()
      expect(screen.getByText('功能')).toBeInTheDocument()
      expect(screen.getByText('常见问题')).toBeInTheDocument()
      expect(screen.getByText('法律与合规')).toBeInTheDocument()
      expect(screen.getByText('隐私政策')).toBeInTheDocument()
      expect(screen.getByText('服务条款')).toBeInTheDocument()
      expect(screen.getByText('交流与支持')).toBeInTheDocument()
      expect(screen.getByText('对产品功能、版本选择或购买流程有任何疑问，欢迎随时联系咨询沟通。')).toBeInTheDocument()
      expect(screen.getByText('微信答疑')).toBeInTheDocument()
      expect(screen.getByText('关注公众号私发咨询')).toBeInTheDocument()
      expect(screen.getByText('随时获取答疑与交流支持')).toBeInTheDocument()
      expect(screen.getByText(/知行OS · AI时代人生操作系统\. All rights reserved\./)).toBeInTheDocument()
    })

    it('renders English content when lang is en', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Footer />
        </StarterLangProvider>
      )

      expect(screen.getByText('Creator Guide')).toBeInTheDocument()
      expect(screen.getByText('In-depth essays on personal systems, leverage, and AI workflows.')).toBeInTheDocument()
      expect(screen.getByText('Product')).toBeInTheDocument()
      expect(screen.getByText('Features')).toBeInTheDocument()
      expect(screen.getByText('FAQ')).toBeInTheDocument()
      expect(screen.getByText('Legal')).toBeInTheDocument()
      expect(screen.getByText('Privacy Policy')).toBeInTheDocument()
      expect(screen.getByText('Terms of Service')).toBeInTheDocument()
      expect(screen.getByText('Support & Contact')).toBeInTheDocument()
      expect(screen.getByText('Questions about features, editions, or workflows? We are here to help.')).toBeInTheDocument()
      expect(screen.getByText('Direct Support')).toBeInTheDocument()
      expect(screen.getByText('Reach out for setup & guidance')).toBeInTheDocument()
      expect(screen.getByText('Dedicated assistance for creators')).toBeInTheDocument()
      expect(screen.getByText(/LifeOS · All-in-One Digital Life Operating System\. All rights reserved\./)).toBeInTheDocument()
    })

    it('preserves custom Notion override for slogan, link labels, and QR title', () => {
      render(
        <StarterLangProvider initialLang="en">
          <Footer
            NOTION_CONFIG={{
              STARTER_FOOTER_SLOGAN: 'Custom LifeOS Bespoke Slogan 2026',
              STARTER_FOOTER_PRODUCT_FEATURES_TEXT: 'Custom Features Link',
              STARTER_FOOTER_PRODUCT_FAQ_TEXT: 'Custom Help FAQ Link',
              STARTER_FOOTER_QR_TITLE: 'VIP Helpdesk'
            }}
          />
        </StarterLangProvider>
      )

      expect(screen.getByText(/Custom LifeOS Bespoke Slogan 2026/)).toBeInTheDocument()
      expect(screen.getByText('Custom Features Link')).toBeInTheDocument()
      expect(screen.getByText('Custom Help FAQ Link')).toBeInTheDocument()
      expect(screen.getByText('VIP Helpdesk')).toBeInTheDocument()
    })
  })

  describe('Dynamic language switching across all three components', () => {
    it('switches text between Chinese and English when language toggle is triggered', () => {
      render(
        <StarterLangProvider initialLang="zh">
          <AllSectionsTester />
        </StarterLangProvider>
      )

      // Initially Chinese
      expect(screen.getByRole('heading', { level: 2, name: /来自用户的真实评价/ })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /常见问题解答/ })).toBeInTheDocument()
      expect(screen.getByText(/知行OS · AI时代人生操作系统\. All rights reserved\./)).toBeInTheDocument()

      // Switch to English
      act(() => {
        fireEvent.click(screen.getByText('Switch to EN'))
      })

      expect(screen.getByRole('heading', { level: 2, name: /What Creators & Solopreneurs Say/ })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /Frequently Asked Questions/ })).toBeInTheDocument()
      expect(screen.getByText(/LifeOS · All-in-One Digital Life Operating System\. All rights reserved\./)).toBeInTheDocument()

      // Switch back to Chinese
      act(() => {
        fireEvent.click(screen.getByText('Switch to ZH'))
      })

      expect(screen.getByRole('heading', { level: 2, name: /来自用户的真实评价/ })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2, name: /常见问题解答/ })).toBeInTheDocument()
      expect(screen.getByText(/知行OS · AI时代人生操作系统\. All rights reserved\./)).toBeInTheDocument()
    })
  })
})
