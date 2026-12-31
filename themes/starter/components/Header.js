/* eslint-disable no-unreachable */
import CONFIG from '../config'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import throttle from 'lodash/throttle'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useState } from 'react'
import { DarkModeButton } from './DarkModeButton'
import { Logo } from './Logo'
import { MenuList } from './MenuList'
import { useStarterLang } from '../i18n'

/**
 * 顶部导航栏
 */
export const Header = props => {
  const { NOTION_CONFIG } = props
  const config = NOTION_CONFIG || CONFIG
  const starterConfig = (key, defaultVal) => siteConfig(key, defaultVal, config)

  const router = useRouter()
  const { isDarkMode } = useGlobal()
  const { isEn, setLang, t } = useStarterLang()
  const [buttonTextColor, setColor] = useState(
    isDarkMode ? 'text-white' : 'text-slate-800'
  )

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
      console.warn('[Header] Failed to parse STARTER_NAV_BLOG_CONFIG:', e)
    }
  }

  if (!isCustomBlogText) {
    navBlogText = t('header.blog', isEn ? 'Creator Guide' : '碳基玩家指北')
  }

  const navButton1Text = starterConfig('STARTER_NAV_BUTTON_1_TEXT', '')
  const navButton1Url = starterConfig('STARTER_NAV_BUTTON_1_URL', '')
  const navButton2Text = starterConfig('STARTER_NAV_BUTTON_2_TEXT', '')
  const navButton2Url = starterConfig('STARTER_NAV_BUTTON_2_URL', '')

  useEffect(() => {
    if (isDarkMode) {
      setColor('text-white')
    } else {
      setColor('text-slate-800')
    }
    // ======= Sticky
    window.addEventListener('scroll', navBarScollListener, { passive: true })
    return () => {
      window.removeEventListener('scroll', navBarScollListener)
    }
  }, [isDarkMode])

  // 滚动监听
  const throttleMs = 200
  const navBarScollListener = useCallback(
    throttle(() => {
      // eslint-disable-next-line camelcase
      const ud_header = document.querySelector('.ud-header')
      const scrollY = window.scrollY
      // 控制台输出当前滚动位置和 sticky 值
      if (scrollY > 0) {
        ud_header?.classList?.add('sticky')
      } else {
        ud_header?.classList?.remove('sticky')
      }
    }, throttleMs)
  )

  return (
    <>
      {/* <!-- ====== Navbar Section Start (Fixed Apple Frosted Glass) --> */}
      <header className='ud-header fixed left-0 top-0 z-50 flex w-full items-center bg-white/70 dark:bg-[#07090E]/70 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.08] shadow-[0_2px_15px_rgba(0,0,0,0.02)] transition-all duration-300'>
        <div className='container mx-auto px-4 sm:px-6 max-w-7xl'>
          <div className='relative flex h-[52px] sm:h-[54px] lg:h-14 items-center justify-between gap-4'>
            {/* Logo */}
            <Logo {...props} />

            <div className='flex flex-1 items-center justify-end gap-2.5 sm:gap-4 min-w-0'>
              {/* 中间菜单 */}
              <MenuList {...props} />

              {/* 右侧功能 */}
              <div className='flex items-center gap-2 sm:gap-3 shrink-0 pr-10 sm:pr-12 lg:pr-0'>
                {/* 碳基玩家指北 专栏博客入口 (支持 Notion STARTER_NAV_BLOG_ENABLE 动态控制) */}
                {navBlogEnable && (
                  <SmartLink
                    href={navBlogUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='hidden sm:inline-flex group items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100/80 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-white/10 transition-all duration-200'
                    title={isEn ? `Visit ${navBlogText} blog` : `访问${navBlogText}专栏博客`}>
                    <span className='w-1.5 h-1.5 rounded-full bg-blue-500' />
                    <span>{navBlogText}</span>
                  </SmartLink>
                )}

                {/* 语言切换胶囊按钮 (中 / EN) */}
                <button
                  type='button'
                  onClick={() => setLang(isEn ? 'zh' : 'en')}
                  aria-label='Switch Language / 切换语言'
                  className='flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-all text-slate-700 dark:text-slate-200 cursor-pointer shadow-xs active:scale-95'>
                  <span className={!isEn ? 'text-blue-600 dark:text-blue-400 font-bold' : 'opacity-60'}>中</span>
                  <span className='opacity-30'>/</span>
                  <span className={isEn ? 'text-blue-600 dark:text-blue-400 font-bold' : 'opacity-60'}>EN</span>
                </button>

                {/* 深色模式切换 */}
                <DarkModeButton />
                {/* 可选的通用导航按钮 */}
                {((navButton1Text && navButton1Url) ||
                  (navButton2Text && navButton2Url)) && (
                  <div className='hidden sm:flex gap-3'>
                    {navButton1Text && navButton1Url && (
                      <SmartLink
                        href={navButton1Url}
                        className={`loginBtn ${buttonTextColor} px-3 py-2 text-sm font-medium hover:opacity-70 transition`}>
                        {navButton1Text}
                      </SmartLink>
                    )}
                    {navButton2Text && navButton2Url && (
                      <SmartLink
                        href={navButton2Url}
                        className={`signUpBtn ${buttonTextColor} px-4 py-2 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-sm font-medium duration-200 hover:opacity-90 transition`}>
                        {navButton2Text}
                      </SmartLink>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      {/* <!-- ====== Navbar Section End --> */}
    </>
  )
}
