'use client'

/**
 * 这是一个空白主题，方便您用作创建新主题时的模板，从而开发出您自己喜欢的主题
 * 1. 禁用了代码质量检查功能，提高了代码的宽容度；您可以使用标准的html写法
 * 2. 内容大部分是在此文件中写死，notion数据从props参数中传进来
 * 3. 您可在此网站找到更多喜欢的组件 https://www.tailwind-kit.com/
 */
import Loading from '@/components/Loading'
import NotionPage from '@/components/NotionPage'
import { siteConfig } from '@/lib/config'
import { isBrowser } from '@/lib/utils'
import { useRouter } from 'next/router'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import CONFIG from './config'
import { deriveUserCode } from './components/ClipperPayModal'

const Header = dynamic(() => import('./components/Header'), { ssr: true })
const Hero = dynamic(() => import('./components/Hero'), { ssr: true })
const Features = dynamic(() => import('./components/Features'), { ssr: true })
const Comparison = dynamic(() => import('./components/Comparison'), { ssr: true })
const TrustAndFAQ = dynamic(() => import('./components/TrustAndFAQ'), { ssr: true })
const Pricing = dynamic(() => import('./components/Pricing'), {
  ssr: true
})
const FloatingCta = dynamic(() => import('./components/FloatingCta'), { ssr: true })
const Footer = dynamic(() => import('./components/Footer'), { ssr: true })

const USER_CODE_REGEX = /^ONE-[A-Za-z0-9]{8}$/
const NOTION_UUID_RE = /^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$/

/**
 * 布局框架
 * Landing 主题用作产品落地页展示
 * 结合Stripe或者lemonsqueezy插件可以成为saas支付订阅
 * @param {*} props
 * @returns
 */
const LayoutBase = props => {
  const { children } = props

  // 捕获 URL 中的 ref (推荐人专属码)、uid (Notion 用户 UUID)、code (剪藏授权专属码) 与 email
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const ref = params.get('ref')
      const uid = params.get('uid')
      const code = params.get('code') || params.get('buyer_code')
      const email = params.get('email')

      let cleanCode = ''
      if (code && USER_CODE_REGEX.test(code.trim())) {
        cleanCode = code.trim()
        localStorage.setItem('one2notion_code', cleanCode)
      }

      let cleanUid = ''
      if (uid && NOTION_UUID_RE.test(uid.trim())) {
        cleanUid = uid.trim()
        localStorage.setItem('one2notion_uid', cleanUid)
      }

      if (email && email.includes('@') && email.includes('.')) {
        localStorage.setItem('one2notion_email', email.trim())
      }

      if (ref && USER_CODE_REGEX.test(ref.trim().toUpperCase())) {
        const cleanRef = ref.trim().toUpperCase()
        const effectiveCode = (cleanCode || (cleanUid ? deriveUserCode(cleanUid) : '') || localStorage.getItem('one2notion_code') || '').toUpperCase()
        const effectiveUid = cleanUid || localStorage.getItem('one2notion_uid') || ''
        const isSelfReferral = cleanRef === effectiveCode || (effectiveUid && deriveUserCode(effectiveUid) === cleanRef)

        if (isSelfReferral) {
          localStorage.removeItem('one2notion_ref')
          document.cookie = 'one2notion_ref=; max-age=0; path=/; SameSite=Lax'
        } else {
          localStorage.setItem('one2notion_ref', cleanRef)
          document.cookie = `one2notion_ref=${cleanRef}; max-age=${30 * 24 * 3600}; path=/; SameSite=Lax`
        }
      }

      // 防自交二次兜底：若已存的 ref 与自身 code / uid 衍生码一致，立即清空
      const storedRef = localStorage.getItem('one2notion_ref')
      const storedCode = localStorage.getItem('one2notion_code')
      const storedUid = localStorage.getItem('one2notion_uid')
      if (storedRef && (storedRef === storedCode || (storedUid && deriveUserCode(storedUid) === storedRef))) {
        localStorage.removeItem('one2notion_ref')
        document.cookie = 'one2notion_ref=; max-age=0; path=/; SameSite=Lax'
      }
    }
  }, [])

  return (
    <div
      id='theme-landing'
      className={`${siteConfig('FONT_STYLE')} scroll-smooth overflow-hidden flex flex-col justify-between bg-white dark:bg-black text-gray-900 dark:text-gray-100`}>
      {/* 顶部导航栏 */}
      <Header />

      {/* 内容 */}
      <div id='content-wrapper'>{children}</div>

      {/* 屏幕右侧中间悬浮置顶按键 (立即获取) */}
      <FloatingCta />

      {/* 底部页脚 */}
      <Footer />
    </div>
  )
}

/**
 * 首页布局 (极简转化闭环：Hero ➔ Features ➔ Comparison ➔ Trust & FAQ ➔ Pricing)
 * @param {*} props
 * @returns
 */
const LayoutIndex = props => {
  return (
    <>
      <Hero />
      <Features />
      <Comparison />
      <TrustAndFAQ />
      <Pricing />
    </>
  )
}

/**
 * 文章详情页 / 子前缀路由布局
 * 若访问 /en 等前缀但未匹配具体文章，则优雅渲染完整 Landing 落地页
 * @param {*} props
 * @returns
 */
const LayoutSlug = props => {
  const { post } = props

  // 若没有具体文章（如直接访问 /en 英文主入口），直接渲染完整的 Landing 落地页
  if (!post) {
    return <LayoutIndex {...props} />
  }

  // 如果 是 /article/[slug] 的文章路径且开启了重定向
  const router = useRouter()
  if (
    JSON.parse(siteConfig('LANDING_POST_REDIRECT_ENABLE', null, CONFIG)) &&
    isBrowser &&
    router.route === '/[prefix]/[slug]'
  ) {
    const redirectUrl =
      siteConfig('LANDING_POST_REDIRECT_URL', null, CONFIG) +
      router.asPath.replace('?theme=landing', '')
    router.push(redirectUrl)
    return (
      <div id='theme-landing'>
        <Loading />
      </div>
    )
  }

  return (
    <div id='container-inner' className='mx-auto max-w-screen-lg p-12'>
      <div id='article-wrapper'>
        <NotionPage {...props} />
      </div>
    </div>
  )
}

const LayoutSearch = props => <LayoutIndex {...props} />
const LayoutArchive = props => <LayoutIndex {...props} />
const Layout404 = props => <LayoutIndex {...props} />
const LayoutCategoryIndex = props => <LayoutIndex {...props} />
const LayoutPostList = props => <LayoutIndex {...props} />
const LayoutTagIndex = props => <LayoutIndex {...props} />

export {
  Layout404,
  LayoutArchive,
  LayoutBase,
  LayoutCategoryIndex,
  LayoutIndex,
  LayoutPostList,
  LayoutSearch,
  LayoutSlug,
  LayoutTagIndex,
  CONFIG as THEME_CONFIG
}
