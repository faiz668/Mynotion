'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import BLOG from '@/blog.config'
import Logo from './Logo'
import MobileMenu from './MobileMenu'
import CONFIG from '../config'
import {
  checkIsEnglish,
  resolveLandingLocale,
  performLanguageChange,
  SUPPORTED_LOCALES,
  LOCALE_INFO,
  getLandingTranslations
} from '../utils/i18n'

export default function Header() {
  const [top, setTop] = useState(true)
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false)
  const langMenuRef = useRef(null)
  const router = useRouter()
  const { isDarkMode, toggleDarkMode } = useGlobal()

  const scrollHandler = () => {
    window.pageYOffset > 10 ? setTop(false) : setTop(true)
  }

  useEffect(() => {
    scrollHandler()
    window.addEventListener('scroll', scrollHandler, { passive: true })
    return () => window.removeEventListener('scroll', scrollHandler)
  }, [])

  // Close dropdown on outside click or escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setIsLangMenuOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.keyCode === 27) {
        setIsLangMenuOpen(false)
      }
    }

    if (isLangMenuOpen) {
      document.addEventListener('click', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isLangMenuOpen])

  const currentLocale = resolveLandingLocale(router)
  const isEnglish = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)

  const handleSelectLanguage = (targetLocale) => {
    setIsLangMenuOpen(false)
    performLanguageChange(router, targetLocale)
  }

  const centerTitle = isEnglish
    ? siteConfig('LANDING_HEADER_CENTER_TITLE_EN', 'one2notion clipper', CONFIG)
    : siteConfig('LANDING_HEADER_CENTER_TITLE', 'one2notion clipper', CONFIG)
  const centerUrl = siteConfig('LANDING_HEADER_CENTER_URL', '/', CONFIG)

  const renderCenterTitle = () => {
    if (centerTitle === 'one2notion clipper') {
      return (
        <>
          <span>one2notion</span>
          <span className="font-medium text-blue-600 dark:text-blue-400">clipper</span>
        </>
      )
    }
    return <span>{centerTitle}</span>
  }

  const currentLangInfo = LOCALE_INFO[currentLocale] || LOCALE_INFO['zh-CN']

  return (
    <header className={`fixed w-full z-50 md:bg-opacity-90 transition duration-300 ease-in-out ${!top ? 'bg-white/95 dark:bg-black/90 backdrop-blur-md shadow-lg border-b border-gray-100 dark:border-neutral-800' : 'bg-transparent'}`}>
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="flex items-center justify-between h-16 md:h-20 relative">

          {/* Site branding */}
          <div className="shrink-0 z-10">
            <Logo />
          </div>

          {/* Absolute True Center brand title */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 text-center pointer-events-auto">
            <SmartLink
              href={centerUrl}
              className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 inline-flex items-center space-x-1.5 cursor-pointer whitespace-nowrap"
            >
              {renderCenterTitle()}
            </SmartLink>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden md:flex shrink-0 z-10">
            <ul className="flex grow justify-end flex-wrap items-center">
              {/* 深浅色模式切换按钮 */}
              <li>
                <button
                  onClick={toggleDarkMode}
                  className="flex items-center justify-center w-8 h-8 rounded-full border border-gray-200 dark:border-neutral-700 hover:border-gray-400 text-gray-700 dark:text-gray-200 bg-gray-50/80 dark:bg-neutral-800/80 hover:bg-white dark:hover:bg-neutral-700 transition-all mr-2 focus:outline-none cursor-pointer text-sm"
                  title={isDarkMode ? 'Switch to Light Mode / 浅色模式' : 'Switch to Dark Mode / 深色模式'}
                >
                  <span>{isDarkMode ? '☀️' : '🌙'}</span>
                </button>
              </li>

              {/* 官方 6 语系悬浮下拉切换菜单 */}
              <li className="relative" ref={langMenuRef}>
                <button
                  onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                  aria-haspopup="true"
                  aria-expanded={isLangMenuOpen}
                  aria-label="Switch Language / 切换语言"
                  className="flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-gray-200 dark:border-neutral-700 hover:border-gray-400 text-gray-700 dark:text-gray-200 bg-gray-50/80 dark:bg-neutral-800/80 hover:bg-white dark:hover:bg-neutral-700 transition-all mr-3 focus:outline-none cursor-pointer"
                  title="Switch Language / 切换语言"
                >
                  <span className="text-xs">🌐</span>
                  <span>{currentLangInfo.nativeLabel}</span>
                  <svg className={`w-3 h-3 transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isLangMenuOpen && (
                  <div
                    role="menu"
                    aria-orientation="vertical"
                    className="absolute right-0 top-full mt-2 w-36 py-1.5 bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-gray-200/80 dark:border-neutral-800 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    {SUPPORTED_LOCALES.map((loc) => {
                      const info = LOCALE_INFO[loc]
                      const isActive = loc === currentLocale
                      return (
                        <button
                          key={loc}
                          role="menuitem"
                          onClick={() => handleSelectLanguage(loc)}
                          className={`w-full text-left px-3.5 py-1.5 text-xs font-medium flex items-center justify-between transition-colors ${
                            isActive
                              ? 'text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/40 font-semibold'
                              : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span>{info.nativeLabel}</span>
                          {isActive && <span className="text-blue-600 dark:text-blue-400 font-bold ml-1.5">✓</span>}
                        </button>
                      )
                    })}
                  </div>
                )}
              </li>
            </ul>
          </nav>

          <MobileMenu />

        </div>
      </div>
    </header>
  )
}
