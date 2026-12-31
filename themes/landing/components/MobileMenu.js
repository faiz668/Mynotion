'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/router'
import { Transition } from '@headlessui/react'
import {
  resolveLandingLocale,
  performLanguageChange,
  SUPPORTED_LOCALES,
  LOCALE_INFO,
  getLandingTranslations
} from '../utils/i18n'

export default function MobileMenu() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const router = useRouter()

  const trigger = useRef(null)
  const mobileNav = useRef(null)

  // close the mobile menu on click outside
  useEffect(() => {
    const clickHandler = ({ target }) => {
      if (!mobileNav.current || !trigger.current) return
      if (!mobileNavOpen || mobileNav.current.contains(target) || trigger.current.contains(target)) return
      setMobileNavOpen(false)
    }
    document.addEventListener('click', clickHandler)
    return () => document.removeEventListener('click', clickHandler)
  })

  // close the mobile menu if the esc key is pressed
  useEffect(() => {
    const keyHandler = ({ keyCode }) => {
      if (!mobileNavOpen || keyCode !== 27) return
      setMobileNavOpen(false)
    }
    document.addEventListener('keydown', keyHandler)
    return () => document.removeEventListener('keydown', keyHandler)
  })

  const currentLocale = resolveLandingLocale(router)
  const t = getLandingTranslations(currentLocale)

  const handleSelectLanguage = (targetLocale) => {
    setMobileNavOpen(false)
    performLanguageChange(router, targetLocale)
  }

  return (
    <div className="flex md:hidden">
      {/* Hamburger button */}
      <button
        ref={trigger}
        className={`hamburger ${mobileNavOpen && 'active'}`}
        aria-controls="mobile-nav"
        aria-expanded={mobileNavOpen}
        onClick={() => setMobileNavOpen(!mobileNavOpen)}
      >
        <span className="sr-only">Menu</span>
        <svg className="w-6 h-6 fill-current text-gray-900 dark:text-gray-100" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect y="4" width="24" height="2" />
          <rect y="11" width="24" height="2" />
          <rect y="18" width="24" height="2" />
        </svg>
      </button>

      {/* Mobile navigation */}
      <div ref={mobileNav}>
        <Transition
          show={mobileNavOpen}
          as="nav"
          id="mobile-nav"
          className="absolute top-full h-screen pb-16 z-20 left-0 w-full overflow-scroll bg-white dark:bg-black border-t border-gray-100 dark:border-neutral-800"
          enter="transition ease-out duration-200 transform"
          enterFrom="opacity-0 -translate-y-2"
          enterTo="opacity-100"
          leave="transition ease-out duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <ul className="px-5 py-3 space-y-3">
            <li className="space-y-1.5">
              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1">
                🌐 {t?.header?.switchLang || 'Language'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SUPPORTED_LOCALES.map((loc) => {
                  const info = LOCALE_INFO[loc]
                  const isActive = loc === currentLocale
                  return (
                    <button
                      key={loc}
                      onClick={() => handleSelectLanguage(loc)}
                      className={`flex items-center justify-between text-xs font-semibold py-2 px-3 rounded-xl border transition-all ${
                        isActive
                          ? 'border-blue-500 bg-blue-50/80 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                          : 'border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <span>{info.nativeLabel}</span>
                      {isActive && <span className="font-bold ml-1">✓</span>}
                    </button>
                  )
                })}
              </div>
            </li>
          </ul>
        </Transition>
      </div>
    </div>
  )
}
