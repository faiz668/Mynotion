/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useStarterLang } from '../i18n'

/**
 * 评价头像组件 - 包含多层容灾降级
 * 1. 优先加载配置头像
 * 2. 失败时自动降级回退到本地默认头像
 * 3. 再次失败时降级回退到首字符优雅徽章
 */
const TestimonialAvatar = ({ avatar, nickname, isEn }) => {
  const [currentSrc, setCurrentSrc] = useState(
    avatar || '/images/starter/testimonials/avatar-default.png'
  )
  const [loadFailed, setLoadFailed] = useState(false)

  const handleError = () => {
    if (currentSrc !== '/images/starter/testimonials/avatar-default.png') {
      setCurrentSrc('/images/starter/testimonials/avatar-default.png')
    } else {
      setLoadFailed(true)
    }
  }

  if (loadFailed) {
    const initial = (nickname || (isEn ? 'L' : '知')).trim().charAt(0).toUpperCase()
    return (
      <div
        className='w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/10 to-indigo-500/20 dark:from-blue-400/20 dark:to-purple-500/20 border border-black/[0.06] dark:border-white/[0.1] flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold text-sm select-none'
        aria-label={nickname}>
        {initial}
      </div>
    )
  }

  return (
    <img
      src={currentSrc}
      alt={nickname}
      className='w-10 h-10 rounded-full object-cover border border-black/[0.06] dark:border-white/[0.1]'
      loading='lazy'
      onError={handleError}
    />
  )
}

/**
 * 用户评价区块 - 极简高质感卡片
 * 纯净呈现：评价感受 + 网名 + 微信风格头像（无星星、无已购正版、无职位标签）
 */
export const Testimonials = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn, dict } = useStarterLang()
  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  if (!starterConfig('STARTER_TESTIMONIALS_ENABLE', true)) {
    return null
  }

  const rawTitle = starterConfig('STARTER_TESTIMONIALS_TITLE', '')
  const isDefaultTitle =
    !rawTitle ||
    rawTitle.includes('超级个体真实反馈') ||
    rawTitle === 'Loved by Global Creators'
  const title = isDefaultTitle
    ? t('testimonials.tag', isEn ? 'Loved by Global Creators' : '')
    : rawTitle

  const rawText1 = starterConfig('STARTER_TESTIMONIALS_TEXT_1', '来自用户的真实评价')
  const isDefaultText1 =
    !rawText1 ||
    rawText1.includes('认知行动派') ||
    rawText1 === '来自用户的真实评价' ||
    rawText1 === 'What Creators & Solopreneurs Say' ||
    rawText1 === 'What Creators Are Saying'
  const text1 = isDefaultText1
    ? t(
        'testimonials.title',
        isEn ? 'What Creators & Solopreneurs Say' : '来自用户的真实评价'
      )
    : rawText1

  const rawText2 = starterConfig('STARTER_TESTIMONIALS_TEXT_2', '')
  const isDefaultText2 =
    !rawText2 ||
    rawText2.includes('已有数百位创业者') ||
    rawText2 === 'Real feedback from knowledge workers, builders, and solopreneurs'
  const text2 = isDefaultText2
    ? t(
        'testimonials.subtitle',
        isEn
          ? 'Real feedback from knowledge workers, builders, and solopreneurs'
          : ''
      )
    : rawText2

  const rawList = starterConfig('STARTER_TESTIMONIALS_LIST', null)
  let items = []
  if (rawList) {
    try {
      const parsed = typeof rawList === 'string' ? JSON.parse(rawList) : rawList
      if (Array.isArray(parsed) && parsed.length > 0) {
        items = parsed.map(it => ({
          STARTER_TESTIMONIALS_ITEM_TEXT:
            it.text || it.STARTER_TESTIMONIALS_ITEM_TEXT || it.content || '',
          STARTER_TESTIMONIALS_ITEM_NICKNAME:
            it.nickname ||
            it.name ||
            it.STARTER_TESTIMONIALS_ITEM_NICKNAME ||
            (isEn ? 'LifeOS User' : '知行OS 用户'),
          STARTER_TESTIMONIALS_ITEM_AVATAR:
            it.avatar ||
            it.STARTER_TESTIMONIALS_ITEM_AVATAR ||
            '/images/starter/testimonials/avatar-default.png',
          STARTER_TESTIMONIALS_ITEM_URL:
            it.url || it.STARTER_TESTIMONIALS_ITEM_URL || '#pricing'
        }))
      }
    } catch (e) {
      console.warn('[Testimonials] Failed to parse STARTER_TESTIMONIALS_LIST:', e)
    }
  }

  // 若未通过 Notion 动态配置或配置为空，则使用当前语言字典或默认的 6 条精选评价
  if (!items || items.length === 0) {
    if (
      props?.NOTION_CONFIG?.STARTER_TESTIMONIALS_ITEMS &&
      Array.isArray(props.NOTION_CONFIG.STARTER_TESTIMONIALS_ITEMS) &&
      props.NOTION_CONFIG.STARTER_TESTIMONIALS_ITEMS.length > 0
    ) {
      items = props.NOTION_CONFIG.STARTER_TESTIMONIALS_ITEMS
    } else {
      const dictItems = dict?.testimonials?.items || []
      if (dictItems.length > 0) {
        items = dictItems.map((it, idx) => ({
          STARTER_TESTIMONIALS_ITEM_TEXT: it.text || '',
          STARTER_TESTIMONIALS_ITEM_NICKNAME:
            it.nickname || (isEn ? 'LifeOS User' : '知行OS 用户'),
          STARTER_TESTIMONIALS_ITEM_AVATAR: `/images/starter/testimonials/avatar-${idx + 1}.jpg`,
          STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
        }))
      } else {
        items = starterConfig('STARTER_TESTIMONIALS_ITEMS', []) || []
      }
    }
  }

  return (
    <section
      id='testimonials'
      className='relative overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
      {/* 背景微光晕 */}
      <div className='absolute top-1/3 left-1/4 w-[600px] h-[600px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[180px] pointer-events-none rounded-full' />
      <div className='absolute bottom-10 right-1/4 w-[500px] h-[500px] bg-indigo-500/[0.02] dark:bg-purple-600/10 blur-[180px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10 max-w-7xl'>
        {/* Section 标题区 */}
        <div className='mx-auto mb-12 sm:mb-20 max-w-3xl text-center'>
          {title && (
            <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 backdrop-blur-md'>
              <span>{title}</span>
            </div>
          )}
          <h2 className='text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] leading-[1.2]'>
            {text1}
          </h2>
          {text2 && (
            <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] leading-[1.6] max-w-2xl mx-auto mt-3 sm:mt-4 text-balance'>
              {text2}
            </p>
          )}
        </div>

        {/* 3 列 x 2 行 评价卡片网格 */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6'>
          {items?.map((item, index) => {
            return (
              <div
                key={index}
                className='group relative flex flex-col justify-between rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 border border-black/[0.06] dark:border-white/[0.08] p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 backdrop-blur-xl'>
                {/* 评价正文 */}
                <p className='text-[14.5px] leading-[1.65] text-slate-700 dark:text-slate-300 mb-6'>
                  “{item.STARTER_TESTIMONIALS_ITEM_TEXT}”
                </p>

                {/* 底部用户信息栏：纯净展示网名与头像（含容灾兜底） */}
                <div className='flex items-center gap-3 pt-4 border-t border-black/[0.04] dark:border-white/[0.06]'>
                  <TestimonialAvatar
                    avatar={item.STARTER_TESTIMONIALS_ITEM_AVATAR}
                    nickname={item.STARTER_TESTIMONIALS_ITEM_NICKNAME}
                    isEn={isEn}
                  />
                  <div>
                    <div className='text-[14px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]'>
                      {item.STARTER_TESTIMONIALS_ITEM_NICKNAME}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Testimonials
