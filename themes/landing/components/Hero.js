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

export default function Hero() {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tHero = t?.hero || {}

  const scrollToPricing = (e) => {
    const link = siteConfig('LANDING_HERO_BUTTON_2_LINK', '#pricing', CONFIG)
    if (link && link.startsWith('#')) {
      e.preventDefault()
      const target = document.querySelector(link)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  const getText = (key, keyEn, fallbackVal) => getMultiLangText(currentLocale, key, keyEn, fallbackVal)

  const title1 = getText('LANDING_HERO_TITLE_1', 'LANDING_HERO_TITLE_1_EN', tHero.title1)
  const title2 = getText('LANDING_HERO_TITLE_2', 'LANDING_HERO_TITLE_2_EN', tHero.title2)
  const subtitle = getText('LANDING_HERO_P_1', 'LANDING_HERO_P_1_EN', tHero.subtitle)
  const button1Text = getText('LANDING_HERO_BUTTON_1_TEXT', 'LANDING_HERO_BUTTON_1_TEXT_EN', tHero.button1Text)
  const button1Link = siteConfig('LANDING_HERO_BUTTON_1_LINK', 'https://way.one2agi.com/clipper-help', CONFIG)
  const button2Text = getText('LANDING_HERO_BUTTON_2_TEXT', 'LANDING_HERO_BUTTON_2_TEXT_EN', tHero.button2Text)
  const button2Link = siteConfig('LANDING_HERO_BUTTON_2_LINK', '#pricing', CONFIG)
  const disclaimer = getText('LANDING_HERO_DISCLAIMER', 'LANDING_HERO_DISCLAIMER_EN', tHero.disclaimer)

  const pill1 = tHero.pill1 || (isEn ? '0s Silent Save · No Lag' : '0秒静默秒存 · 无需等待')
  const pill2 = tHero.pill2 || (isEn ? 'S3 Permanent Cloud · Never Breaks' : 'S3 官方存储 · 配图永不裂开')


  return (
    <section className="relative overflow-hidden pt-32 pb-16 md:pt-40 md:pb-24">
      {/* Background ambient light */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 blur-[100px] pointer-events-none rounded-full" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section header */}
        <div className="text-center max-w-4xl mx-auto pb-12 md:pb-16">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-[-0.035em] leading-[1.12] mb-6 text-neutral-900 dark:text-white" data-aos="zoom-y-out">
            <span className="block">{title1}</span>
            <span className="text-[#2383E2] dark:text-[#3B82F6]">{title2}</span>
          </h1>

          <p className="text-lg md:text-xl text-neutral-600 dark:text-neutral-300 mb-8 max-w-2xl mx-auto leading-relaxed" data-aos="zoom-y-out" data-aos-delay="150">
            {subtitle}
          </p>

          {/* Dual-CTA Section */}
          <div className="max-w-xs mx-auto sm:max-w-none flex flex-col sm:flex-row sm:justify-center items-center gap-3.5 mb-10" data-aos="zoom-y-out" data-aos-delay="300">
            {/* Primary CTA: 免费安装 Chrome 扩展 */}
            <a
              className="w-full sm:w-auto px-7 py-3.5 rounded-full font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] inline-flex items-center justify-center gap-2.5 text-sm"
              href={button1Link}
              target={button1Link.startsWith('http') ? '_blank' : '_self'}
              rel="noopener noreferrer"
            >
              <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                <path d="M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0zM1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29L1.93 5.47zm13.375 6.257a5.454 5.454 0 0 1-1.306 6.82l3.953 6.848C21.493 22.866 24 17.728 24 12c0-1.042-.133-2.052-.382-3.016H12.91l2.396 2.743z" />
              </svg>
              <span>{button1Text}</span>
            </a>

            {/* Secondary CTA: 查看买断特权 */}
            <a
              className="w-full sm:w-auto px-6 py-3.5 rounded-full font-medium text-neutral-700 dark:text-neutral-200 bg-white/80 dark:bg-neutral-900/80 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm transition-all duration-200 inline-flex items-center justify-center gap-1.5 text-sm cursor-pointer"
              href={button2Link}
              onClick={scrollToPricing}
            >
              <span>{button2Text}</span>
              <span className="text-xs text-neutral-400 dark:text-neutral-500">↓</span>
            </a>
          </div>
        </div>

        {/* Signature Element: Browser Chrome Mockup with Floating Value Badges */}
        <div className="relative max-w-5xl mx-auto" data-aos="zoom-y-out" data-aos-delay="450">
          {/* Floating Pill: Left Top */}
          <div className="hidden lg:flex absolute -top-5 -left-6 z-20 items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200/90 dark:border-neutral-700/80 shadow-lg shadow-black/5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 animate-float">
            <span className="text-emerald-500">⚡</span>
            <span>{pill1}</span>
          </div>

          {/* Floating Pill: Right Bottom */}
          <div className="hidden lg:flex absolute -bottom-5 -right-6 z-20 items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200/90 dark:border-neutral-700/80 shadow-lg shadow-black/5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 animate-float-delayed">
            <span className="text-blue-500">🛡️</span>
            <span>{pill2}</span>
          </div>

          {/* Browser Chrome Window Frame */}
          <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-neutral-100/90 dark:bg-neutral-900/90 shadow-2xl shadow-neutral-900/10 dark:shadow-black/60 overflow-hidden">
            {/* Window title bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/90 dark:bg-neutral-900/90">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
              </div>
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60 text-xs font-mono text-neutral-600 dark:text-neutral-300 max-w-xs sm:max-w-md w-full justify-center">
                <span className="text-neutral-400">🔒</span>
                <span className="truncate">https://nytimes.com/technology/second-brain-system</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold ml-1.5 shrink-0">→ Notion ✓</span>
              </div>
              <div className="w-16 text-right">
                <span className="text-xs font-mono font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">one2notion</span>
              </div>
            </div>

            {/* Inner Screenshot Preview */}
            <div className="relative bg-neutral-950 flex items-center justify-center">
              <img
                src={siteConfig('LANDING_HERO_IMAGE', '/images/one2notion/article-clip.webp', CONFIG)}
                width="1200"
                height="675"
                alt="one2notion Clipper Showcase"
                className="w-full h-auto object-cover block"
                loading="eager"
              />
            </div>
          </div>
        </div>

        <div className="text-center text-xs sm:text-[13px] text-neutral-500 dark:text-neutral-400 mt-8 leading-relaxed">
          {disclaimer}
        </div>
      </div>
    </section>
  )
}
