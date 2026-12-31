import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import CONFIG, { starterConfig } from '../config'
import { SparklesIcon, ArrowRightIcon, EyeIcon, ExternalLinkIcon } from './Icons'
import { useStarterLang } from '../i18n'

/**
 * 极简节流函数 (Zero-dependency Throttle)
 */
function throttle(func, limit) {
  let inThrottle = false
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }
}

/**
 * 页面右侧常驻悬浮控制组 (Sticky Floating CTAs: Preview + Buy)
 * 包含两枚胶囊按钮：
 * 1. 上方：系统真实页面预览跳转按钮 ("预览'知行OS'" / "Preview 'LifeOS'")
 * 2. 下方：极简黑曜石立即获取按钮 ("立即获取" / "Get LifeOS")，平滑滚动至定价表 #pricing
 * 完美避让回顶与知识图谱悬浮层，支持跨页面智能路由导航与中英双语自适应
 */
export const FloatingBuyButton = props => {
  const router = useRouter()
  const config = props?.NOTION_CONFIG || CONFIG
  const { isEn, hasProvider, t } = useStarterLang()

  // 购买按钮配置
  const buyEnable = starterConfig('STARTER_FLOATING_BUY_BUTTON_ENABLE', true, config)
  const rawButtonText = starterConfig('STARTER_FLOATING_BUY_BUTTON_TEXT', '立即获取', config)
  const targetUrl = starterConfig('STARTER_FLOATING_BUY_BUTTON_URL', '#pricing', config)

  // 预览按钮配置 (支持环境变量 NEXT_PUBLIC_STARTER_PREVIEW_URL / CONFIG-TABLE 动态覆盖)
  const previewEnable = starterConfig('STARTER_FLOATING_PREVIEW_BUTTON_ENABLE', true, config)
  const rawPreviewText = starterConfig('STARTER_FLOATING_PREVIEW_BUTTON_TEXT', "预览'知行OS'", config)
  const previewUrl = starterConfig(
    'STARTER_FLOATING_PREVIEW_BUTTON_URL',
    process.env.NEXT_PUBLIC_STARTER_PREVIEW_URL ||
      process.env.NEXT_PUBLIC_STARTER_FLOATING_PREVIEW_URL ||
      'https://one2agi.notion.site/OS-0cf4f4cfc8e283768ebf81f1d7caec40?source=copy_link',
    config
  )

  // 购买按钮默认文案判定与中英双语自适应联动
  const isDefaultOrLegacy =
    !rawButtonText ||
    rawButtonText === '立即获取' ||
    rawButtonText === '获取知行OS (¥279起)' ||
    rawButtonText === 'Get LifeOS ($89+)' ||
    rawButtonText === 'Get LifeOS'

  const buttonText = hasProvider
    ? (isDefaultOrLegacy ? t('floatingBtn.fullText', isEn ? 'Get LifeOS' : '立即获取') : rawButtonText)
    : (isEn && isDefaultOrLegacy ? 'Get LifeOS' : rawButtonText)

  // 预览按钮默认文案判定与中英双语自适应联动
  const isPreviewDefault =
    !rawPreviewText ||
    rawPreviewText === "预览'知行OS'" ||
    rawPreviewText === "Preview 'LifeOS'" ||
    rawPreviewText === 'Preview LifeOS'

  const previewText = hasProvider
    ? (isPreviewDefault ? t('floatingBtn.previewText', isEn ? "Preview 'LifeOS'" : "预览'知行OS'") : rawPreviewText)
    : (isEn && isPreviewDefault ? "Preview 'LifeOS'" : rawPreviewText)

  const [visible, setVisible] = useState(false)

  const hasAnyButton = buyEnable || previewEnable

  useEffect(() => {
    if (!hasAnyButton || typeof window === 'undefined') return

    const handleScroll = throttle(() => {
      const scrollY = window.scrollY || window.pageYOffset || 0
      const pricingEl = document.querySelector('#pricing')

      // 在首屏 300px 内隐藏
      if (scrollY < 300) {
        setVisible(false)
        return
      }

      // 如果进入了 pricing 视口区域，自动淡出避免遮挡卡片
      if (pricingEl) {
        const rect = pricingEl.getBoundingClientRect()
        const isPricingVisible = rect.top < window.innerHeight - 100 && rect.bottom > 100
        if (isPricingVisible) {
          setVisible(false)
          return
        }
      }

      setVisible(true)
    }, 150)

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [hasAnyButton])

  if (!hasAnyButton) {
    return null
  }

  const handleClick = e => {
    if (targetUrl && targetUrl.startsWith('#')) {
      e.preventDefault()
      if (typeof window !== 'undefined') {
        const targetEl = document.querySelector(targetUrl)
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' })
        } else {
          // 若在博客长文等子页面，无对应锚点则路由回首页定价区
          router?.push('/' + targetUrl)
        }
      }
    }
  }

  const asideAriaLabel =
    previewEnable && buyEnable
      ? '快速购买与预览入口'
      : previewEnable
        ? '快速预览入口'
        : '快速购买入口'

  return (
    <aside
      aria-label={asideAriaLabel}
      className={`floating-buy-btn fixed right-4 sm:right-6 bottom-20 sm:bottom-28 z-[998] flex flex-col items-end gap-2 sm:gap-2.5 transition-all duration-500 ease-out transform ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto scale-100'
          : 'opacity-0 translate-y-6 pointer-events-none scale-95'
      }`}>
      {/* 上方：预览知行OS 按钮 */}
      {previewEnable && (
        <a
          href={previewUrl}
          target='_blank'
          rel='noopener noreferrer'
          aria-label='预览知行OS'
          className='group relative flex items-center gap-1.5 pl-3 pr-3.5 py-2 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-950 dark:bg-[#1e2029]/90 dark:hover:bg-[#252836] dark:text-slate-200 dark:hover:text-white text-[12px] sm:text-[13px] font-medium tracking-tight shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.4)] backdrop-blur-xl border border-slate-200/80 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'>
          <EyeIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0 transition-transform duration-300 group-hover:scale-110' />
          <span className='whitespace-nowrap'>{previewText}</span>
          <ExternalLinkIcon className='w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity duration-300' />
        </a>
      )}

      {/* 下方：立即获取 按钮 */}
      {buyEnable && (
        <a
          href={targetUrl}
          onClick={handleClick}
          aria-label='立即获取'
          className='group relative flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full bg-[#1d1d1f] hover:bg-black text-white dark:bg-[#f5f5f7] dark:hover:bg-white dark:text-[#1d1d1f] text-[13px] font-medium tracking-tight shadow-[0_8px_32px_rgba(0,0,0,0.18)] dark:shadow-[0_8px_32px_rgba(255,255,255,0.1)] backdrop-blur-xl border border-white/15 dark:border-black/10 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'>
          <SparklesIcon className='w-4 h-4 text-blue-400 dark:text-blue-500 shrink-0 transition-transform duration-300 group-hover:scale-110' />
          <span className='whitespace-nowrap'>{buttonText}</span>
          <ArrowRightIcon className='w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-300' />
        </a>
      )}
    </aside>
  )
}

export default FloatingBuyButton
