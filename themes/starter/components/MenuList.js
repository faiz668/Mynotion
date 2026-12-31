import BLOG from '@/blog.config'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { MenuItem } from './MenuItem'
import { useStarterLang } from '../i18n'

/**
 * 响应式 折叠菜单
 */
export const MenuList = props => {
  const { customNav, customMenu, NOTION_CONFIG } = props
  const { locale } = useGlobal()
  const { isEn, setLang, t } = useStarterLang()
  const config = NOTION_CONFIG || CONFIG
  const starterConfig = (key, defaultVal) => siteConfig(key, defaultVal, config)

  // 专栏入口 JSON 一站式配置解析
  const rawNavBlogConfig = starterConfig('STARTER_NAV_BLOG_CONFIG')
  let navBlogEnable = starterConfig('STARTER_NAV_BLOG_ENABLE', true)
  let navBlogText = starterConfig('STARTER_NAV_BLOG_TEXT', '碳基玩家指北')
  let navBlogUrl = starterConfig('STARTER_NAV_BLOG_URL', 'https://way.one2agi.com')

  let isCustomBlogText = false
  if (rawNavBlogConfig) {
    try {
      const parsed =
        typeof rawNavBlogConfig === 'string'
          ? JSON.parse(rawNavBlogConfig)
          : rawNavBlogConfig
      if (parsed && typeof parsed === 'object') {
        if (parsed.disabled) {
          navBlogEnable = false
        } else if (parsed.enable !== undefined) {
          navBlogEnable = Boolean(parsed.enable)
        }
        if (parsed.text) {
          navBlogText = String(parsed.text)
          if (
            navBlogText !== '碳基玩家指北' &&
            navBlogText !== 'Creator Guide'
          ) {
            isCustomBlogText = true
          }
        }
        if (parsed.url) navBlogUrl = String(parsed.url)
      }
    } catch (e) {
      console.warn('[MenuList] Failed to parse STARTER_NAV_BLOG_CONFIG:', e)
    }
  }

  if (!isCustomBlogText) {
    navBlogText = t('header.blog', isEn ? 'Creator Guide' : '碳基玩家指北')
  }

  const [showMenu, setShowMenu] = useState(false) // 控制菜单展开/收起状态
  const router = useRouter()

  let links = [
    {
      icon: 'fas fa-archive',
      name: isEn ? 'Archive' : (locale?.NAV?.ARCHIVE || '归档'),
      href: '/archive',
      show: starterConfig('HEO_MENU_ARCHIVE')
    },
    {
      icon: 'fas fa-search',
      name: isEn ? 'Search' : (locale?.NAV?.SEARCH || '搜索'),
      href: '/search',
      show: starterConfig('HEO_MENU_SEARCH')
    },
    {
      icon: 'fas fa-folder',
      name: isEn ? 'Category' : (locale?.COMMON?.CATEGORY || '分类'),
      href: '/category',
      show: starterConfig('HEO_MENU_CATEGORY')
    },
    {
      icon: 'fas fa-tag',
      name: isEn ? 'Tags' : (locale?.COMMON?.TAGS || '标签'),
      href: '/tag',
      show: starterConfig('HEO_MENU_TAG')
    }
  ]

  if (customNav) {
    links = customNav.concat(links)
  }

  // 如果 开启自定义菜单且传入了有效菜单，则覆盖Page生成的菜单
  if (starterConfig('CUSTOM_MENU', BLOG.CUSTOM_MENU) && customMenu) {
    links = customMenu
  }

  const toggleMenu = () => {
    setShowMenu(!showMenu) // 切换菜单状态
  }

  useEffect(() => {
    setShowMenu(false)
  }, [router])

  const displayLinks = links || []

  return (
    <div>
      {/* 移动端菜单切换按钮 (高对比度 + 丝滑交互) */}
      <button
        id='navbarToggler'
        aria-label='切换导航菜单'
        onClick={toggleMenu}
        className={`absolute right-4 top-1/2 block -translate-y-1/2 rounded-xl p-2 focus:outline-none lg:hidden ${
          showMenu ? 'navbarTogglerActive' : ''
        }`}>
        <span className='relative my-1 block h-[2px] w-5 bg-slate-800 dark:bg-white duration-200 transition-all rounded-full'></span>
        <span className='relative my-1 block h-[2px] w-5 bg-slate-800 dark:bg-white duration-200 transition-all rounded-full'></span>
        <span className='relative my-1 block h-[2px] w-5 bg-slate-800 dark:bg-white duration-200 transition-all rounded-full'></span>
      </button>

      <nav
        id='navbarCollapse'
        className={`absolute right-4 top-full mt-2 w-full max-w-[240px] rounded-[20px] bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] p-3.5 shadow-xl dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] lg:static lg:mt-0 lg:block lg:w-full lg:max-w-full lg:bg-transparent lg:px-4 lg:py-0 lg:shadow-none lg:border-none dark:lg:bg-transparent xl:px-6 ${
          showMenu ? '' : 'hidden'
        }`}>
        {/* 移动端语言切换 (Apple-style 胶囊) */}
        <div className='flex lg:hidden items-center justify-between px-3 py-2 mb-2.5 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200/60 dark:border-white/10'>
          <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>
            {isEn ? 'Language' : '界面语言'}
          </span>
          <button
            type='button'
            onClick={() => setLang(isEn ? 'zh' : 'en')}
            aria-label='移动端切换语言'
            className='flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer shadow-xs active:scale-95'>
            <span className={!isEn ? 'text-blue-600 dark:text-blue-400 font-bold' : 'opacity-60'}>中</span>
            <span className='opacity-30'>/</span>
            <span className={isEn ? 'text-blue-600 dark:text-blue-400 font-bold' : 'opacity-60'}>EN</span>
          </button>
        </div>

        {/* 移动端专栏入口 (在折叠抽屉内置顶呈现，支持 Notion 开关) */}
        {navBlogEnable && (
          <div className='block sm:hidden mb-2.5 pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]'>
            <SmartLink
              href={navBlogUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='flex items-center justify-between px-3 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[13px] font-medium transition-colors'>
              <span className='flex items-center gap-2'>
                <span className='w-1.5 h-1.5 rounded-full bg-blue-500' />
                <span>{isEn ? navBlogText : `${navBlogText}专栏`}</span>
              </span>
              <span className='text-xs opacity-70'>↗</span>
            </SmartLink>
          </div>
        )}

        <ul className='block lg:flex 2xl:ml-20'>
          {displayLinks?.map((link, index) => (
            <MenuItem key={index} link={link} />
          ))}
        </ul>
      </nav>
    </div>
  )
}
