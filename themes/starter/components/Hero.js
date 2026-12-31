import LazyImage from '@/components/LazyImage'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import SmartLink from '@/components/SmartLink'
import { useStarterLang } from '../i18n'

/**
 * 英雄大图区块 - Linear / Apple 级质感，完美自适应深色(Dark)与浅色(Light/白色)模式
 */
export const Hero = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn } = useStarterLang()

  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  // 优先级：先读取 Notion 数据库配置，未配置或残留旧值则优雅回退
  const rawBadgeText = starterConfig(
    'STARTER_HERO_BANNER_TEXT',
    starterConfig('STARTER_HERO_BADGE_TEXT', '')
  )
  const isDefaultOrLegacyBadge =
    !rawBadgeText ||
    rawBadgeText === '知行OS 2.0 · 专为 AI 时代超级个体与知识工作者打造' ||
    rawBadgeText === '知行OS · 专为 AI 时代超级个体与知识工作者打造' ||
    rawBadgeText === '知行OS 2.0 · 专为 AI 时代的个人玩家打造' ||
    rawBadgeText === '知行OS · 专为 AI 时代的个人玩家打造' ||
    rawBadgeText === 'LifeOS 2.0 · Built for Solopreneurs & Creators'

  const badgeText = isDefaultOrLegacyBadge ? t('hero.badge', '') : rawBadgeText

  const rawTitle1 = starterConfig('STARTER_HERO_TITLE_1', '')
  const isDefaultOrLegacyTitle =
    !rawTitle1 ||
    rawTitle1 === '知行OS' ||
    rawTitle1 === 'LifeOS' ||
    rawTitle1 === '碳基玩家' ||
    rawTitle1 === '知行OS 2.0' ||
    rawTitle1 === 'AI 时代的个人数字化大脑与人生操作系统' ||
    rawTitle1 === '告别假忙与混乱，掌控清晰笃定的下一阶段人生'

  const title1 = isDefaultOrLegacyTitle
    ? t('hero.title', isEn ? 'LifeOS' : '知行OS')
    : rawTitle1

  const rawTitle2 = starterConfig('STARTER_HERO_TITLE_2', '')
  const isDefaultOrLegacySubtitle =
    !rawTitle2 ||
    rawTitle2.includes('一套自运行的个人数字化人生中枢') ||
    rawTitle2.includes('一套能陪伴终身成长的自运行') ||
    rawTitle2.includes('专为 AI 时代超级个体与知识工作者打造') ||
    rawTitle2.includes('The All-in-One Digital Life Operating System') ||
    rawTitle2.includes('Built on Notion for Creators')

  const title2 = isDefaultOrLegacySubtitle
    ? t(
        'hero.subtitle',
        isEn
          ? 'The All-in-One Digital Life Operating System<br class="hidden sm:inline" />Built on Notion for Creators, Solopreneurs, and Knowledge Workers.'
          : '专为 AI 时代超级个体与知识工作者打造<br class="hidden sm:inline" />一套基于 Notion 深度封装、陪伴终身成长的自运行数字化人生中枢'
      )
    : rawTitle2

  const rawBtn1Text = starterConfig('STARTER_HERO_BUTTON_1_TEXT', '')
  const rawBtn1Url = starterConfig('STARTER_HERO_BUTTON_1_URL', '#pricing')
  const rawBtn2Text = starterConfig('STARTER_HERO_BUTTON_2_TEXT', '')
  const rawBtn2Url = starterConfig('STARTER_HERO_BUTTON_2_URL', '#features')

  // 商业落地页防断裂与旧配置自适应清洗（避免外部跳出与语义冲突）
  const isDefaultBtn1 =
    !rawBtn1Text ||
    rawBtn1Text === '查看作品' ||
    rawBtn1Text === '立即获取知行OS →' ||
    rawBtn1Text === 'Get LifeOS Today →'
  const btn1Text = isDefaultBtn1
    ? t('hero.button1', isEn ? 'Get LifeOS Today →' : '立即获取知行OS →')
    : rawBtn1Text

  const btn1Url =
    !rawBtn1Url ||
    rawBtn1Url === 'https://way.one2agi.com' ||
    rawBtn1Url === 'way.one2agi.com'
      ? '#pricing'
      : rawBtn1Url

  const isDefaultBtn2 =
    !rawBtn2Text ||
    rawBtn2Text === '回到博客' ||
    rawBtn2Text === '探索系统全貌 ↓' ||
    rawBtn2Text === 'Explore Architecture ↓'
  const btn2Text = isDefaultBtn2
    ? t('hero.button2', isEn ? 'Explore Architecture ↓' : '探索系统全貌 ↓')
    : rawBtn2Text

  const btn2Url =
    !rawBtn2Url || rawBtn2Url === '/' || rawBtn2Url === '/#'
      ? '#features'
      : rawBtn2Url

  const rawPreview = starterConfig('STARTER_HERO_PREVIEW_IMAGE', '')
  const previewImage =
    !rawPreview ||
    rawPreview.includes('cdn.jsdelivr.net') ||
    rawPreview.includes('zhixing-os-cover')
      ? '/images/starter/hero/hero-image.png'
      : rawPreview

  // 4 大量化核心指标 (支持 Notion STARTER_HERO_METRICS_LIST 动态 JSON 配置)
  const rawMetrics = starterConfig('STARTER_HERO_METRICS_LIST', null)
  const defaultMetrics = [
    {
      title: isEn ? '0 Clutter' : '0 碎片',
      desc: isEn ? 'One central operating system for life' : '一生只需这一个中枢'
    },
    {
      title: isEn ? '100% Closed Loop' : '100% 闭环',
      desc: isEn ? 'From raw input to measurable output' : '从认知输入到行动产出'
    },
    {
      title: isEn ? '2–10 min' : '2~10min',
      desc: isEn ? 'Effortless daily micro-maintenance' : '每日极简微维护'
    },
    {
      title: isEn ? '1 = Team' : '1人 = 1团队',
      desc: isEn ? 'The operating backbone for solopreneurs' : '一人公司的运转底座'
    }
  ]

  let parsedMetrics = null
  if (rawMetrics) {
    try {
      parsedMetrics =
        typeof rawMetrics === 'string' ? JSON.parse(rawMetrics) : rawMetrics
    } catch (e) {
      console.warn('[Hero] Failed to parse STARTER_HERO_METRICS_LIST:', e)
    }
  }

  const isDefaultMetrics =
    !parsedMetrics ||
    !Array.isArray(parsedMetrics) ||
    (parsedMetrics.length === 4 &&
      parsedMetrics[0]?.title === '0 碎片' &&
      parsedMetrics[1]?.title === '100% 闭环')

  let metrics
  if (isDefaultMetrics) {
    const i18nMetrics = t('hero.metrics', defaultMetrics)
    metrics =
      Array.isArray(i18nMetrics) && i18nMetrics.length > 0
        ? i18nMetrics
        : defaultMetrics
  } else {
    metrics = parsedMetrics.map((m, idx) => ({
      title: m.title || m.label || m.num || '',
      desc: m.desc || m.text || '',
      highlight: m.highlight || false
    }))
  }

  const handleScrollTo = (e, url) => {
    if (!url) return
    const targetHash = url.includes('#') ? url.substring(url.indexOf('#')) : null
    if (targetHash) {
      const targetEl = document.querySelector(targetHash)
      if (targetEl) {
        e.preventDefault()
        const headerOffset = 64
        const elementPosition = targetEl.getBoundingClientRect().top
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        })
        if (window.history && window.history.pushState) {
          window.history.pushState(null, null, targetHash)
        }
      }
    }
  }

  return (
    <section
      id='home'
      className='relative overflow-hidden bg-transparent pt-[96px] sm:pt-[120px] md:pt-[140px] lg:pt-[160px] pb-12 sm:pb-16 lg:pb-24 text-slate-900 dark:text-white transition-colors duration-300'>
      {/* 顶部极简环境光晕 */}
      <div className='absolute top-0 left-1/2 -translate-x-1/2 w-[800px] sm:w-[1200px] h-[500px] bg-blue-500/[0.03] dark:bg-blue-600/15 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10'>
        <div className='flex flex-col items-center text-center max-w-4xl mx-auto'>
          {/* 顶栏微胶囊 Badge (SF Symbols 风格) */}
          {badgeText && (
            <div className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] backdrop-blur-md text-[12px] sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 tracking-tight mb-5 sm:mb-8 transition-all cursor-default'>
              <span className='flex h-1.5 w-1.5 rounded-full bg-blue-500' />
              <span>{badgeText}</span>
            </div>
          )}

          {/* 主标题 - Apple HIG 56px 模数 */}
          <h1 className='text-[32px] sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.015em] leading-[1.18] sm:leading-[1.1] mb-4 sm:mb-6 text-[#1d1d1f] dark:text-[#f5f5f7]'>
            {title1}
          </h1>

          {/* 副标题 - Apple 次级灰度 #86868b */}
          <p
            className='text-[14px] sm:text-base md:text-lg text-[#86868b] dark:text-[#a1a1a6] font-normal leading-[1.6] max-w-2xl mb-8 sm:mb-12 text-balance'
            dangerouslySetInnerHTML={{ __html: title2 }}
          />

          {/* CTA 按钮组 (Apple 经典深黑胶囊与磨砂细线边框) */}
          <div className='flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto mb-10 sm:mb-16'>
            {btn1Text && (
              <SmartLink
                href={btn1Url}
                onClick={e => handleScrollTo(e, btn1Url)}
                className='w-full sm:w-auto inline-flex items-center justify-center px-7 sm:px-8 py-3.5 rounded-full font-medium text-[15px] bg-[#1d1d1f] hover:bg-black text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] hover:scale-[1.015] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer'>
                <span>{btn1Text}</span>
              </SmartLink>
            )}
            {btn2Text && (
              <SmartLink
                href={btn2Url}
                onClick={e => handleScrollTo(e, btn2Url)}
                className='w-full sm:w-auto inline-flex items-center justify-center px-7 sm:px-8 py-3.5 rounded-full font-medium text-[15px] bg-black/[0.03] hover:bg-black/[0.06] dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-800 dark:text-slate-200 border border-black/[0.06] dark:border-white/[0.08] backdrop-blur-md hover:scale-[1.015] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer'>
                <span>{btn2Text}</span>
              </SmartLink>
            )}
          </div>

          {/* 信任指标与核心收益行 */}
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-8 pt-6 sm:pt-8 border-t border-black/[0.06] dark:border-white/[0.08] w-full max-w-3xl mb-10 sm:mb-16 text-center'>
            {metrics.map((item, index) => (
              <div key={index} className='flex flex-col items-center p-2'>
                <span
                  className={`text-lg sm:text-2xl font-semibold tracking-tight ${
                    item.highlight
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-[#1d1d1f] dark:text-[#f5f5f7]'
                  }`}>
                  {item.title}
                </span>
                <span className='text-[12px] sm:text-[13px] font-normal text-[#86868b] dark:text-[#a1a1a6] mt-0.5 sm:mt-1'>
                  {item.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 沉浸式 Apple 极简悬浮视窗 Mockup */}
        {previewImage && (
          <div className='relative max-w-5xl mx-auto mt-2'>
            <div className='relative rounded-[20px] sm:rounded-[24px] overflow-hidden bg-white dark:bg-slate-900 border border-black/[0.06] dark:border-white/[0.08] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_80px_-16px_rgba(0,0,0,0.7)] transition-all duration-300'>
              {/* 模拟顶栏 */}
              <div className='flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 bg-slate-50/80 dark:bg-slate-950/80 border-b border-black/[0.04] dark:border-white/[0.06] backdrop-blur-md select-none'>
                <div className='flex items-center space-x-2'>
                  <div className='w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-[#FF5F56]/80' />
                  <div className='w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-[#FFBD2E]/80' />
                  <div className='w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-[#27C93F]/80' />
                </div>
                <div className='hidden sm:flex items-center gap-1.5 px-4 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.04] dark:border-white/[0.06] text-[12px] text-slate-500 dark:text-slate-400 font-mono'>
                  <svg className='w-3 h-3 text-slate-400' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.5'>
                    <path strokeLinecap='round' strokeLinejoin='round' d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' />
                  </svg>
                  <span>
                    {isEn
                      ? 'one2agi.com / Digital Life Operating System'
                      : 'one2agi.com / 数字化人生中枢'}
                  </span>
                </div>
                <div className='sm:hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 font-mono'>
                  one2agi.com
                </div>
                <div className='w-8 sm:w-12' />
              </div>

              {/* 预览大图 */}
              <div className='relative overflow-hidden bg-slate-50 dark:bg-slate-950'>
                <LazyImage
                  src={previewImage}
                  alt={starterConfig('TITLE', t('brand.title', '知行OS'), config)}
                  title={starterConfig('TITLE', t('brand.title', '知行OS'), config)}
                  className='w-full h-auto object-cover object-top max-h-[380px] sm:max-h-[580px]'
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
export default Hero

