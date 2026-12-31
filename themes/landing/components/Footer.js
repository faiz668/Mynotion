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

export default function Footer() {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tFooter = t?.footer || {}

  const helpUrl = siteConfig('LANDING_FOOTER_HELP_URL', 'https://way.one2agi.com/clipper-help', CONFIG)
  const privacyUrl = siteConfig('LANDING_FOOTER_PRIVACY_URL', 'https://way.one2agi.com/clipper-privacy', CONFIG)
  const termsUrl = siteConfig('LANDING_FOOTER_TERMS_URL', 'https://way.one2agi.com/clipper-terms', CONFIG)

  const isHelpExternal = helpUrl && (helpUrl.startsWith('http://') || helpUrl.startsWith('https://'))
  const isPrivacyExternal = privacyUrl && (privacyUrl.startsWith('http://') || privacyUrl.startsWith('https://'))
  const isTermsExternal = termsUrl && (termsUrl.startsWith('http://') || termsUrl.startsWith('https://'))

  const getText = (key, keyEn, fallbackVal) => getMultiLangText(currentLocale, key, keyEn, fallbackVal)

  const tagline = getText('LANDING_FOOTER_TAGLINE', 'LANDING_FOOTER_TAGLINE_EN', tFooter.tagline)
  const helpText = getText('LANDING_FOOTER_HELP_TEXT', 'LANDING_FOOTER_HELP_TEXT_EN', tFooter.helpText)
  const privacyText = getText('LANDING_FOOTER_PRIVACY_TEXT', 'LANDING_FOOTER_PRIVACY_TEXT_EN', tFooter.privacyText)
  const termsText = getText('LANDING_FOOTER_TERMS_TEXT', 'LANDING_FOOTER_TERMS_TEXT_EN', tFooter.termsText)
  const copyright = getText('LANDING_FOOTER_COPYRIGHT', 'LANDING_FOOTER_COPYRIGHT_EN', tFooter.copyright)
  const supportEmailLabel = getText('LANDING_FOOTER_SUPPORT_LABEL', 'LANDING_FOOTER_SUPPORT_LABEL_EN', tFooter.supportEmailLabel || (isEn ? 'Support: ' : '支持邮箱：'))

  return (
    <footer className="bg-gray-50 dark:bg-black font-sans transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="py-8 md:py-12 flex flex-col md:flex-row justify-between items-center whitespace-normal gap-4">
          <div className="text-center md:text-left">
            <div className="font-bold text-xl text-gray-900 dark:text-white">
              {siteConfig('LANDING_FOOTER_TITLE', 'one2notion', CONFIG)}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 leading-relaxed">
              {tagline}
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-8 text-sm text-gray-600 dark:text-gray-300">
            <div className="flex space-x-6 justify-center items-center">
              {/* 使用帮助 */}
              <a
                href={helpUrl || '#'}
                target={isHelpExternal ? '_blank' : '_self'}
                rel={isHelpExternal ? 'noopener noreferrer' : undefined}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium cursor-pointer"
                onClick={e => {
                  if (!helpUrl || helpUrl === '#') {
                    e.preventDefault()
                  }
                }}
              >
                {helpText}
              </a>

              {/* 隐私政策 */}
              <a
                href={privacyUrl}
                target={isPrivacyExternal ? '_blank' : '_self'}
                rel={isPrivacyExternal ? 'noopener noreferrer' : undefined}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
              >
                {privacyText}
              </a>

              {/* 服务条款 */}
              <a
                href={termsUrl}
                target={isTermsExternal ? '_blank' : '_self'}
                rel={isTermsExternal ? 'noopener noreferrer' : undefined}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
              >
                {termsText}
              </a>
            </div>

            <div className="bg-gray-100 dark:bg-neutral-900 border border-transparent dark:border-neutral-800 px-4 py-2 rounded-xl text-xs sm:text-sm text-gray-700 dark:text-gray-300">
              <span>{supportEmailLabel}</span>
              <a href={`mailto:${siteConfig('LANDING_FOOTER_SUPPORT_EMAIL', 'faiz2agi@gmail.com', CONFIG)}`} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                {siteConfig('LANDING_FOOTER_SUPPORT_EMAIL', 'faiz2agi@gmail.com', CONFIG)}
              </a>
            </div>
          </div>
        </div>

        <div className="py-6 text-center text-xs sm:text-[13px] text-gray-500 dark:text-gray-400 leading-relaxed">
          &copy; {new Date().getFullYear()} {siteConfig('LANDING_FOOTER_TITLE', 'one2notion', CONFIG)}. {copyright}
        </div>
      </div>
    </footer>
  )
}
