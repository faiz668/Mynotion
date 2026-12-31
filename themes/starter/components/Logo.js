/* eslint-disable @next/next/no-img-element */
/* eslint-disable @next/next/no-html-link-for-pages */
import LazyImage from '@/components/LazyImage'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useGlobal } from '@/lib/global'
import throttle from 'lodash/throttle'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useStarterLang } from '../i18n'

/**
 * 站点图标与品牌名 - 完美自适应浅色(Light)与深色(Dark)模式
 * @returns
 */
export const Logo = props => {
  const { white, NOTION_CONFIG } = props
  const config = NOTION_CONFIG || CONFIG
  const router = useRouter()
  const { isEn } = useStarterLang()
  const starterConfig = (key, defaultVal) => siteConfig(key, defaultVal, config)

  const logoWhite = starterConfig('STARTER_LOGO_WHITE')
  const logoNormal = starterConfig('STARTER_LOGO')
  const { isDarkMode } = useGlobal()
  const [logo, setLogo] = useState(isDarkMode || white ? logoWhite : logoNormal)
  const [logoTextColor, setLogoTextColor] = useState(
    isDarkMode || white ? 'text-white' : 'text-slate-900'
  )

  useEffect(() => {
    const throttleMs = 200
    const navBarScrollListener = throttle(() => {
      if (white || isDarkMode) {
        setLogo(logoWhite)
        setLogoTextColor('text-white')
      } else {
        setLogo(logoNormal)
        setLogoTextColor('text-slate-900')
      }
    }, throttleMs)

    navBarScrollListener()
    window.addEventListener('scroll', navBarScrollListener, { passive: true })
    return () => {
      window.removeEventListener('scroll', navBarScrollListener)
    }
  }, [isDarkMode, router, white, logoWhite, logoNormal])

  // 1. 读取标题与品牌配置并智能拆分核心品牌与定位词
  const configuredLogoText =
    starterConfig('STARTER_LOGO_TEXT') || starterConfig('STARTER_NAV_TITLE')
  const defaultBrand = isEn ? 'LifeOS' : '知行OS'
  const defaultSubTitle = isEn ? 'AI Life Operating System' : 'AI时代人生操作系统'

  // 判断是否为用户显式配置的自定义Logo文字（排除默认知行OS/LifeOS）
  const isCustomBrand =
    configuredLogoText &&
    configuredLogoText !== '知行OS' &&
    configuredLogoText !== 'LifeOS' &&
    !configuredLogoText.startsWith('知行OS -') &&
    !configuredLogoText.startsWith('LifeOS -')

  let brandName = defaultBrand
  let brandSubTitle = defaultSubTitle

  if (isCustomBrand) {
    const brandParts = configuredLogoText.split(/\s*[-_—–|:：]\s*/)
    brandName = brandParts[0]?.trim() || configuredLogoText
    if (brandParts.length > 1) {
      brandSubTitle = brandParts[1]?.trim()
    }
  }

  const customSubText = starterConfig('STARTER_LOGO_SUBTEXT')
  if (customSubText) {
    brandSubTitle = customSubText
  }

  const fullTitle = isCustomBrand
    ? (starterConfig('TITLE') || starterConfig('BLOG_NAME') || brandName)
    : defaultBrand

  return (
    <div className='flex items-center min-w-0 max-w-[70%] sm:max-w-[55%] lg:max-w-[420px] shrink-0'>
      <div
        className='navbar-logo flex items-center w-full py-2 cursor-pointer overflow-hidden'
        onClick={() => {
          router.push('/')
        }}
        title={fullTitle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && (
          <div className='relative mr-2.5 h-7 w-7 sm:h-8 sm:w-8 shrink-0 flex items-center justify-center overflow-hidden'>
            <LazyImage
              priority
              src={logo}
              alt='logo'
              className='header-logo h-full w-full object-contain'
            />
          </div>
        )}
        <div className='flex items-center truncate min-w-0 select-none'>
          {/* 核心品牌名：知行OS */}
          <span className='text-slate-900 dark:text-white py-0.5 header-logo-text text-[15px] sm:text-[16px] font-bold tracking-tight shrink-0'>
            {brandName}
          </span>
          {/* 品牌定位副标：AI时代人生操作系统 */}
          {brandSubTitle && (
            <span className='inline-flex items-center truncate text-[11px] sm:text-[13px] text-slate-500 dark:text-slate-400 font-normal ml-1.5 sm:ml-2'>
              <span className='opacity-40 mr-1.5 sm:mr-2'>·</span>
              <span className='truncate'>{brandSubTitle}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
export default Logo
