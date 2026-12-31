'use client'

import { useState } from 'react'
import { useRouter } from 'next/router'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import {
  checkIsEnglish,
  resolveLandingLocale,
  getLandingTranslations,
  getMultiLangText
} from '../utils/i18n'

export default function TrustAndFAQ() {
  const [openFaq, setOpenFaq] = useState(0)
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tTrust = t?.trustAndFaq || {}

  const toggleFaq = index => {
    setOpenFaq(openFaq === index ? null : index)
  }

  const getText = (key, keyEn, fallbackVal) => getMultiLangText(currentLocale, key, keyEn, fallbackVal)

  const contactPrefix = getText(
    'LANDING_FAQ_CONTACT_PREFIX',
    'LANDING_FAQ_CONTACT_PREFIX_EN',
    tTrust.contactPrefix || ({
      'zh-CN': '还有其他疑问？欢迎直接发送邮件至 ',
      'zh-TW': '還有其他疑問？歡迎直接發送郵件至 ',
      en: 'Have more questions? Reach out directly to ',
      ja: 'ご不明な点がございましたら、直接メールでお問い合わせください：',
      ko: '더 궁금한 점이 있으신가요? 다음 주소로 직접 문의해 주세요: ',
      pt: 'Dúvidas adicionais? Entre em contato diretamente pelo e-mail '
    }[currentLocale] || '还有其他疑问？欢迎直接发送邮件至 ')
  )

  const contactSuffix = getText(
    'LANDING_FAQ_CONTACT_SUFFIX',
    'LANDING_FAQ_CONTACT_SUFFIX_EN',
    tTrust.contactSuffix || ({
      'zh-CN': '，我们会第一时间为您解答。',
      'zh-TW': '，我們會第一時間為您解答。',
      en: '. We are always here to help.',
      ja: '（迅速に対応いたします）。',
      ko: ' (신속하게 답변해 드립니다).',
      pt: '. Responderemos o mais rápido possível.'
    }[currentLocale] || '，我们会第一时间为您解答。')
  )

  const securityBadges = [
    {
      icon: (
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/80 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm mb-4 transition-transform group-hover:scale-110 duration-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
      ),
      title: getText(
        'LANDING_TRUST_1_TITLE',
        'LANDING_TRUST_1_TITLE_EN',
        tTrust.securityBadges?.[0]?.title || (isEn ? 'Official Security Auth' : '官方安全鉴权')
      ),
      desc: getText(
        'LANDING_TRUST_1_DESC',
        'LANDING_TRUST_1_DESC_EN',
        tTrust.securityBadges?.[0]?.desc || (isEn ? 'Connects directly through official Notion protocols without storing passwords. Permissions are 100% transparent.' : '直接通过 Notion 官方安全协议连接，不记录您的账号密码，权限完全透明可控。')
      )
    },
    {
      icon: (
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm mb-4 transition-transform group-hover:scale-110 duration-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
      ),
      title: getText(
        'LANDING_TRUST_2_TITLE',
        'LANDING_TRUST_2_TITLE_EN',
        tTrust.securityBadges?.[1]?.title || (isEn ? 'Zero Middleman Storage, 100% Privacy' : '0 中转存储，纯净隐私')
      ),
      desc: getText(
        'LANDING_TRUST_2_DESC',
        'LANDING_TRUST_2_DESC_EN',
        tTrust.securityBadges?.[1]?.desc || (isEn ? 'All clips sync directly to your personal Notion workspace. We never host intermediate servers to snoop on your notes.' : '剪藏内容直接同步至您的 Notion 空间，我们不设任何中间服务器，绝不窥探您的私人笔记。')
      )
    },
    {
      icon: (
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/80 border border-amber-100 dark:border-amber-900/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-sm mb-4 transition-transform group-hover:scale-110 duration-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
      ),
      title: getText(
        'LANDING_TRUST_3_TITLE',
        'LANDING_TRUST_3_TITLE_EN',
        tTrust.securityBadges?.[2]?.title || (isEn ? 'Continuous Updates & Compatibility' : '持续维护与兼容升级')
      ),
      desc: getText(
        'LANDING_TRUST_3_DESC',
        'LANDING_TRUST_3_DESC_EN',
        tTrust.securityBadges?.[2]?.desc || (isEn ? 'Regularly upgraded alongside Notion API and Chrome releases. Lifetime license includes ongoing maintenance and support.' : '持续跟进 Notion 官方 API 与 Chrome 浏览器升级，买断版享受所有后续功能迭代与技术支持。')
      )
    }
  ]

  const faqs = [
    {
      q: getText(
        'LANDING_FAQ_1_Q',
        'LANDING_FAQ_1_Q_EN',
        tTrust.faqs?.[0]?.q || (isEn ? 'Why choose a one-time lifetime license over annual subscription?' : '为什么选择一次性买断，而不是按年订阅？')
      ),
      a: getText(
        'LANDING_FAQ_1_A',
        'LANDING_FAQ_1_A_EN',
        tTrust.faqs?.[0]?.a || (isEn ? 'We believe essential productivity tools should belong to you forever like a great chair. No recurring monthly or yearly fees—buy once and enjoy lifetime updates and support.' : '我们认为核心生产力工具应当像一把好椅子，买下它就永远属于你。您无需为基础工具无休止地按月/按年续费，一次购买即享终身使用与后续持续更新。')
      )
    },
    {
      q: getText(
        'LANDING_FAQ_2_Q',
        'LANDING_FAQ_2_Q_EN',
        tTrust.faqs?.[1]?.q || (isEn ? 'Does the extension read or store my private notes?' : '插件会读取或保存我的私人笔记与隐私数据吗？')
      ),
      a: getText(
        'LANDING_FAQ_2_A',
        'LANDING_FAQ_2_A_EN',
        tTrust.faqs?.[1]?.a || (isEn ? 'Absolutely not. one2notion connects directly from your local browser to official Notion APIs without any intermediate database or servers storing your content. Your data stays 100% yours.' : '绝对不会。one2notion 基于本地浏览器与 Notion 官方 API 直连通信，不设任何中间服务器转存您的私人笔记内容，数据 100% 属于您自己。')
      )
    },
    {
      q: getText(
        'LANDING_FAQ_3_Q',
        'LANDING_FAQ_3_Q_EN',
        tTrust.faqs?.[2]?.q || (isEn ? 'Can I still use my license if I change computers or reinstall browsers?' : '更换电脑或重新安装浏览器后，我的授权还能用吗？')
      ),
      a: getText(
        'LANDING_FAQ_3_A',
        'LANDING_FAQ_3_A_EN',
        tTrust.faqs?.[2]?.a || (isEn ? 'Yes, absolutely. Your license is automatically bound to your Notion account. On any new computer or browser, simply install the extension and make sure your browser is logged into the bound Notion account—it will activate automatically without any manual setup.' : '完全可以。授权与您的 Notion 账号绑定。在任何新电脑或新浏览器上，只需安装扩展并确保浏览器登录了所绑定的 Notion 账号，即可自动激活并使用全部功能。')
      )
    },
    {
      q: getText(
        'LANDING_FAQ_4_Q',
        'LANDING_FAQ_4_Q_EN',
        tTrust.faqs?.[3]?.q || (isEn ? 'Which browsers are supported?' : '支持哪些浏览器？')
      ),
      a: getText(
        'LANDING_FAQ_4_A',
        'LANDING_FAQ_4_A_EN',
        tTrust.faqs?.[3]?.a || (isEn ? 'Supported on Google Chrome, Microsoft Edge, Brave, Arc, Opera, and all Chromium-based desktop browsers.' : '支持 Chrome、Edge、Brave、Arc、Opera 等所有主流 Chromium 内核浏览器。')
      )
    },
    {
      q: getText(
        'LANDING_FAQ_6_Q',
        'LANDING_FAQ_6_Q_EN',
        tTrust.faqs?.[4]?.q || (isEn ? 'Which keyboard shortcuts are supported? Can they be customized?' : '支持哪些快捷键？是否支持自定义？')
      ),
      a: getText(
        'LANDING_FAQ_6_A',
        'LANDING_FAQ_6_A_EN',
        tTrust.faqs?.[4]?.a || (isEn ? 'Fully keyboard-driven and completely customizable via browser extension settings. You can freely bind your preferred summon shortcut (such as Alt + S or Alt + Shift + E), and press Ctrl + Enter (⌘ + Enter on Mac) to save silently.' : '全链路支持键盘快捷操作，且完全支持在浏览器扩展设置中自定义。您可以自由绑定专属唤起热键（如 Alt + S 或 Alt + Shift + E 等），在剪藏弹窗内按 Ctrl + Enter（Mac 为 ⌘ + Enter）极速静默保存，完全契合您的个人肌肉记忆。')
      )
    },
    {
      q: getText(
        'LANDING_FAQ_5_Q',
        'LANDING_FAQ_5_Q_EN',
        tTrust.faqs?.[5]?.q || (isEn ? 'How can I get support if I encounter an issue?' : '遇到使用问题如何获得技术支持？')
      ),
      a: getText(
        'LANDING_FAQ_5_A',
        'LANDING_FAQ_5_A_EN',
        tTrust.faqs?.[5]?.a || (isEn ? 'Feel free to email developer support at faiz2agi@gmail.com anytime. We investigate and resolve user feedback promptly.' : '欢迎随时发送邮件至 faiz2agi@gmail.com，开发者将在第一时间为您排查并提供技术支持。')
      )
    }
  ]


  return (
    <section id="trust-faq" className="py-20 md:py-28 bg-white dark:bg-black transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {/* 1. 安全信任背书 3 列卡片 */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border border-blue-200 dark:border-blue-800/60">
              {getText('LANDING_TRUST_BADGE', 'LANDING_TRUST_BADGE_EN', tTrust.trustBadge || (isEn ? 'Security & Trust · Reliable' : '安全与隐私承诺 · 值得托付'))}
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-4">
              {getText('LANDING_TRUST_TITLE', 'LANDING_TRUST_TITLE_EN', tTrust.trustTitle || (isEn ? 'Your Knowledge & Data Always 100% Belong to You' : '您的知识与数据，始终 100% 属于您'))}
            </h2>
            <p className="text-base md:text-lg text-gray-600 dark:text-neutral-400">
              {getText('LANDING_TRUST_SUBTITLE', 'LANDING_TRUST_SUBTITLE_EN', tTrust.trustSubtitle || (isEn ? 'We adhere to simple, transparent privacy standards to ensure every clip is safe and secure.' : '我们坚持极简透明的隐私标准，确保您的每一次剪藏都安全无虞。'))}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {securityBadges.map((badge, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-neutral-900/60 p-8 rounded-3xl border border-gray-100 dark:border-neutral-800 shadow-sm hover:shadow-md hover:border-gray-200 dark:hover:border-neutral-700 transition-all duration-200 flex flex-col group"
              >
                {badge.icon}
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{badge.title}</h3>
                <p className="text-sm text-gray-600 dark:text-neutral-400 leading-relaxed">{badge.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 2. 常见问题 FAQ 极简手风琴 */}
        <div className="max-w-4xl mx-auto bg-gray-50 dark:bg-neutral-900/50 p-6 md:p-10 rounded-3xl border border-gray-100 dark:border-neutral-800">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="inline-block bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border border-purple-200 dark:border-purple-800/60">
              {getText('LANDING_FAQ_BADGE', 'LANDING_FAQ_BADGE_EN', tTrust.faqBadge || (isEn ? 'Got Questions · Cleared Up' : '答疑解惑 · 消除顾虑'))}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2">
              {getText('LANDING_FAQ_TITLE', 'LANDING_FAQ_TITLE_EN', tTrust.faqTitle || (isEn ? 'Frequently Asked Questions' : '常见问题解答'))}
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-neutral-400">
              {getText('LANDING_FAQ_SUBTITLE', 'LANDING_FAQ_SUBTITLE_EN', tTrust.faqSubtitle || (isEn ? 'Selected questions users care about most, explained simply.' : '挑选了大家最关心的几个问题，为您一一道来。'))}
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-gray-200/80 dark:border-neutral-700/80 bg-white dark:bg-neutral-900 shadow-sm overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full px-6 py-4 sm:py-5 text-left flex items-center justify-between font-semibold text-gray-900 dark:text-white text-base md:text-lg focus:outline-none bg-white dark:bg-neutral-900 hover:bg-gray-50/50 dark:hover:bg-neutral-800/50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span className="ml-4 flex-shrink-0 text-gray-400 dark:text-neutral-400 transition-transform duration-200 text-sm">
                      {isOpen ? '▲' : '▼'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-gray-600 dark:text-neutral-300 text-sm md:text-base leading-relaxed border-t border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-12 text-center text-xs md:text-sm text-gray-500 dark:text-neutral-400">
            {contactPrefix}
            <a href="mailto:faiz2agi@gmail.com" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
              faiz2agi@gmail.com
            </a>
            {contactSuffix}
          </div>
        </div>

      </div>
    </section>
  )
}
