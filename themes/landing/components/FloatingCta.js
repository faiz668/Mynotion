'use client'

import { useRouter } from 'next/router'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import {
  checkIsEnglish,
  resolveLandingLocale,
  getLandingTranslations,
  getMultiLangText
} from '../utils/i18n'

export default function FloatingCta() {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tCta = t?.floatingCta || {}

  const isEnabled = siteConfig('LANDING_FLOATING_CTA_ENABLE', true, CONFIG)
  if (!isEnabled) {
    return null
  }

  const text = getMultiLangText(
    currentLocale,
    'LANDING_FLOATING_CTA_TEXT',
    'LANDING_FLOATING_CTA_TEXT_EN',
    tCta.text || (isEn ? 'Get Started' : '立即获取')
  )

  const url = siteConfig('LANDING_FLOATING_CTA_URL', '#pricing', CONFIG)

  const handleClick = (e) => {
    if (url && url.startsWith('#')) {
      e.preventDefault()
      const target = document.querySelector(url)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  return (
    <div
      data-testid="floating-cta-container"
      className="fixed right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-40 group"
    >
      <a
        href={url}
        onClick={handleClick}
        data-testid="floating-cta-button"
        className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/85 dark:bg-neutral-900/85 backdrop-blur-md text-gray-800 dark:text-gray-200 font-medium text-xs shadow-sm hover:shadow-md border border-gray-200/90 dark:border-neutral-700/80 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900 hover:border-transparent dark:hover:border-transparent hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer select-none"
        title={text}
      >
        {/* 微型闪电图标 */}
        <svg
          className="w-3 h-3 text-amber-500 group-hover:text-amber-400 dark:group-hover:text-amber-500 transition-colors shrink-0"
          viewBox="0 0 20 20"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.381z" />
        </svg>
        <span className="tracking-tight whitespace-nowrap">{text}</span>
        {/* 微型小箭头 */}
        <svg
          className="w-2.5 h-2.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
        >
          <path d="M4.5 2.5L8 6L4.5 9.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </div>
  )
}
