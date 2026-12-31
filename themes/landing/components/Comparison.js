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

// 渲染对比状态单元格：支持三态（完整支持、受限/有瑕疵、未提供/不支持）及纯文本
const renderStatus = (val) => {
  if (!val || val === false) {
    return (
      <span className="w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 flex items-center justify-center text-xs font-bold mx-auto">
        —
      </span>
    )
  }
  if (val === true) {
    return (
      <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mx-auto">
        ✓
      </span>
    )
  }
  if (typeof val === 'object') {
    if (val.status === 'supported') {
      return (
        <div className="flex flex-col items-center justify-center gap-1.5">
          <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold shadow-xs">
            ✓
          </span>
          {val.note && <span className="text-xs sm:text-[13px] text-emerald-700 dark:text-emerald-300 font-semibold leading-tight text-center">{val.note}</span>}
        </div>
      )
    }
    if (val.status === 'partial') {
      return (
        <div className="flex flex-col items-center justify-center gap-1.5">
          <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold shadow-xs">
            !
          </span>
          {val.note && <span className="text-xs sm:text-[13px] text-amber-800 dark:text-amber-300 font-medium leading-tight text-center">{val.note}</span>}
        </div>
      )
    }
    if (val.status === 'unsupported') {
      return (
        <div className="flex flex-col items-center justify-center gap-1.5">
          <span className="w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 flex items-center justify-center text-xs font-bold">
            —
          </span>
          {val.note && <span className="text-xs sm:text-[13px] text-gray-500 dark:text-gray-400 font-medium leading-tight text-center">{val.note}</span>}
        </div>
      )
    }
  }
  return <span className="text-gray-700 dark:text-gray-200 font-medium text-xs sm:text-[13px] leading-relaxed">{val}</span>
}

// 统一 12 项场景矢量图标 (Lucide / Feather 极简工匠风格)
const SCENARIO_ICONS = {
  instantSave: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  highlight: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 11-6 6v3h3l6-6" />
      <path d="m22 7-4.6-4.6a2 2 0 0 0-2.8 0l-5.2 5.2 7.4 7.4 5.2-5.2a2 2 0 0 0 0-2.8Z" />
      <line x1="18" y1="12" x2="22" y2="16" />
    </svg>
  ),
  imageShield: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  markupCrop: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
  ),
  template: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
    </svg>
  ),
  email: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  invoice: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  video: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="15" x="2" y="4.5" rx="2.5" />
      <polygon points="10 9 15 12 10 15 10 9" />
    </svg>
  ),
  codeMath: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  ),
  threads: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="m22 12.5-8.58 3.91a2 2 0 0 1-1.66 0L2 12.5" />
      <path d="m22 17.5-8.58 3.91a2 2 0 0 1-1.66 0L2 17.5" />
    </svg>
  ),
  socialPost: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </svg>
  ),
  pricing: (
    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      <path d="M12 18V6" />
    </svg>
  )
}

export default function Comparison() {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tComp = t?.comparison || {}

  const getText = (key, keyEn, fallbackVal) => getMultiLangText(currentLocale, key, keyEn, fallbackVal)

  const rowIcons = [
    SCENARIO_ICONS.instantSave,
    SCENARIO_ICONS.highlight,
    SCENARIO_ICONS.imageShield,
    SCENARIO_ICONS.markupCrop,
    SCENARIO_ICONS.template,
    SCENARIO_ICONS.email,
    SCENARIO_ICONS.invoice,
    SCENARIO_ICONS.video,
    SCENARIO_ICONS.codeMath,
    SCENARIO_ICONS.threads,
    SCENARIO_ICONS.socialPost,
    SCENARIO_ICONS.pricing
  ]

  const featuresList = (tComp.rows || []).map((row, index) => ({
    ...row,
    icon: rowIcons[index] || row.icon
  }))

  const compareBadge = getText('LANDING_COMPARE_BADGE', 'LANDING_COMPARE_BADGE_EN', tComp.badge)
  const compareTitle = getText('LANDING_COMPARE_TITLE', 'LANDING_COMPARE_TITLE_EN', tComp.title)
  const compareSubtitle = getText('LANDING_COMPARE_SUBTITLE', 'LANDING_COMPARE_SUBTITLE_EN', tComp.subtitle)

  return (
    <section id="comparison" className="py-16 md:py-24 bg-white dark:bg-black transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 md:mb-16">
          {compareBadge && (
            <div className="inline-block bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
              {compareBadge}
            </div>
          )}
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-4">
            {compareTitle}
          </h2>
          <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
            {compareSubtitle}
          </p>
        </div>

        {/* Comparison Table Container */}
        <div className="overflow-x-auto shadow-sm rounded-2xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-left border-collapse min-w-[700px] table-fixed">
            <colgroup>
              <col className="w-[36%]" />
              <col className="w-[16%]" />
              <col className="w-[16%]" />
              <col className="w-[16%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/75 dark:bg-neutral-900/50">
                <th className="py-5 px-4 sm:px-6 text-sm sm:text-[15px] font-bold text-gray-900 dark:text-white w-[36%]">
                  {tComp.scenarioCol || (isEn ? 'Scenario & Benefit' : '真实使用场景与效果')}
                </th>
                <th className="py-5 px-3 text-center w-[16%] bg-blue-50/50 dark:bg-blue-950/20 border-x border-blue-100 dark:border-blue-900/30">
                  <span className="block font-bold text-blue-600 dark:text-blue-400 text-sm sm:text-base">one2notion</span>
                  <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 rounded-full">
                    {tComp.one2notionBadge || (isEn ? 'Next-Gen' : '新一代原生')}
                  </span>
                </th>
                <th className="py-5 px-3 text-center w-[16%] text-gray-800 dark:text-gray-200">
                  <span className="block font-semibold text-xs sm:text-sm">Save to Notion</span>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 block">
                    {tComp.saveToNotionSub || (isEn ? 'Traditional' : '传统插件')}
                  </span>
                </th>
                <th className="py-5 px-3 text-center w-[16%] text-gray-800 dark:text-gray-200">
                  <span className="block font-semibold text-xs sm:text-sm">Readwise / Reader</span>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 block">
                    {tComp.readwiseSub || (isEn ? 'Sync App' : '稍后读中转')}
                  </span>
                </th>
                <th className="py-5 px-3 text-center w-[16%] text-gray-800 dark:text-gray-200">
                  <span className="block font-semibold text-xs sm:text-sm">
                    {tComp.officialClipper || (isEn ? 'Official Clipper' : 'Notion 官方')}
                  </span>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 block">
                    {tComp.officialSub || (isEn ? 'Basic' : '基础收藏')}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60 bg-white dark:bg-black text-sm">
              {featuresList.map((item, index) => (
                <tr
                  key={index}
                  className={`hover:bg-gray-50/60 dark:hover:bg-neutral-900/40 transition-colors ${
                    item.isText ? 'bg-gray-50/40 dark:bg-neutral-900/20' : ''
                  }`}
                >
                  {/* Feature Title & Description with unified vector icon */}
                  <td className="py-4 px-4 sm:px-6 w-[36%] align-middle">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100/80 dark:border-blue-900/40 flex-shrink-0 mt-0.5 sm:mt-0 shadow-xs">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-[15px] tracking-tight">{item.name}</div>
                        {item.desc && <div className="text-xs sm:text-[13px] text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{item.desc}</div>}
                      </div>
                    </div>
                  </td>

                  {/* one2notion */}
                  <td className="py-4 px-3 text-center w-[16%] align-middle bg-blue-50/30 dark:bg-blue-950/10 border-x border-blue-100 dark:border-blue-900/20">
                    {item.isText ? (
                      <span className="text-blue-600 dark:text-blue-400 font-bold text-xs sm:text-[13px] leading-relaxed">{item.one2notion}</span>
                    ) : (
                      renderStatus(item.one2notion)
                    )}
                  </td>

                  {/* Save to Notion */}
                  <td className="py-4 px-3 text-center w-[16%] align-middle">
                    {item.isText ? (
                      <span className="text-gray-700 dark:text-gray-200 font-medium text-xs sm:text-[13px] leading-relaxed">{item.saveToNotion}</span>
                    ) : (
                      renderStatus(item.saveToNotion)
                    )}
                  </td>

                  {/* Readwise / Reader */}
                  <td className="py-4 px-3 text-center w-[16%] align-middle">
                    {item.isText ? (
                      <span className="text-gray-700 dark:text-gray-200 font-medium text-xs sm:text-[13px] leading-relaxed">{item.readwise}</span>
                    ) : (
                      renderStatus(item.readwise)
                    )}
                  </td>

                  {/* Notion 官方 */}
                  <td className="py-4 px-3 text-center w-[16%] align-middle">
                    {item.isText ? (
                      <span className="text-gray-700 dark:text-gray-200 font-medium text-xs sm:text-[13px] leading-relaxed">{item.official}</span>
                    ) : (
                      renderStatus(item.official)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
