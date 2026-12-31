import { useState, useEffect } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import PayModal from './PayModal'
import { CheckIcon, SparklesIcon, BookOpenIcon, ArrowRightIcon } from './Icons'
import { useStarterLang } from '../i18n'

// 清洗历史配置或 Notion 中残留的 Emoji / 符号
const cleanSymbol = str => {
  if (!str) return ''
  return String(str)
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}⚡🎯🎮🧠🗂📖🤖💎✨🔥🚀🛡★]/gu, '')
    .trim()
}

/**
 * 价格板块 - 知行OS 高客单商业化定价体系 (Apple HIG 极简卡片与微交互)
 * @returns
 */
export const Pricing = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { lang, isEn, t } = useStarterLang()
  const [payModalVisible, setPayModalVisible] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState('starter-pro')
  const [modalStep, setModalStep] = useState('FORM')
  const [currency, setCurrency] = useState(isEn ? 'usd' : 'cny') // 'cny' | 'usd'
  const [copied, setCopied] = useState(false)
  const [successEmail, setSuccessEmail] = useState('')
  const [successOrderId, setSuccessOrderId] = useState('')

  // 监听语言切换，自动同步结算币种 (en -> usd, zh -> cny)
  useEffect(() => {
    if (lang === 'en') {
      setCurrency('usd')
    } else if (lang === 'zh') {
      setCurrency('cny')
    }
  }, [lang])

  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal !== undefined ? defaultVal : CONFIG[key], config)
  }

  // 优惠与学生特惠配置（支持 Notion 一站式 JSON 配置 与 历史独立字段兼容）
  const rawDiscountJson =
    starterConfig('STARTER_DISCOUNT_CONFIG', null) ||
    starterConfig('STARTER_DISCOUNT_BANNER', null)

  let discountCode = starterConfig('STARTER_DISCOUNT_CODE', '')
  let discountAmount = starterConfig('STARTER_DISCOUNT_AMOUNT', '30')
  let studentEnable = starterConfig('STARTER_STUDENT_DISCOUNT_ENABLE', true)
  let studentAmount = starterConfig('STARTER_STUDENT_DISCOUNT_AMOUNT', '80')
  let studentUrl = starterConfig(
    'STARTER_STUDENT_DISCOUNT_URL',
    'https://way.one2agi.com/xsrz'
  )
  let studentButtonText = starterConfig(
    'STARTER_STUDENT_DISCOUNT_BUTTON_TEXT',
    '查看认证流程'
  )
  let studentNote = starterConfig(
    'STARTER_STUDENT_DISCOUNT_NOTE',
    '认证获取一次性专属优惠码'
  )

  if (rawDiscountJson) {
    try {
      let cleaned = typeof rawDiscountJson === 'string' ? rawDiscountJson.trim() : rawDiscountJson
      if (typeof cleaned === 'string') {
        cleaned = cleaned.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
        cleaned = JSON.parse(cleaned)
      }
      if (cleaned && typeof cleaned === 'object') {
        if (cleaned.code !== undefined) discountCode = cleaned.code
        if (cleaned.discountCode !== undefined) discountCode = cleaned.discountCode
        if (cleaned.amount !== undefined) discountAmount = String(cleaned.amount)
        if (cleaned.studentEnable !== undefined) studentEnable = Boolean(cleaned.studentEnable)
        if (cleaned.studentAmount !== undefined) studentAmount = String(cleaned.studentAmount)
        if (cleaned.studentUrl !== undefined) studentUrl = cleaned.studentUrl
        if (cleaned.url !== undefined) studentUrl = cleaned.url
        if (cleaned.studentButtonText !== undefined) studentButtonText = cleaned.studentButtonText
        if (cleaned.buttonText !== undefined) studentButtonText = cleaned.buttonText
        if (cleaned.studentNote) studentNote = cleaned.studentNote
      }
    } catch (e) {
      console.warn('[Pricing] Failed to parse STARTER_DISCOUNT_CONFIG JSON:', e)
    }
  }

  const copyDiscountCode = code => {
    if (!code) return
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // 监听 Creem 国际收银台支付成功跳转返回 (/?payment_success=true&order_id=...)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('payment_success') === 'true') {
        const rawOrderId = params.get('order_id') || ''
        const rawCheckoutId = params.get('checkout_id') || ''
        // 过滤未解析的模板占位符 {order_id}，优先获取真实 order_id，若无则使用 checkout_id
        const orderId =
          rawOrderId && rawOrderId !== '{order_id}'
            ? rawOrderId
            : (rawCheckoutId || '')
        setCurrency('usd')
        setModalStep('SUCCESS')

        let pending = null
        try {
          const raw = sessionStorage.getItem('creem_checkout_pending')
          if (raw) {
            pending = JSON.parse(raw)
            sessionStorage.removeItem('creem_checkout_pending')
          }
        } catch (_) {}

        if (pending?.plan) {
          setSelectedProductId(pending.plan)
        }
        if (pending?.email) {
          setSuccessEmail(pending.email)
        }
        if (orderId) {
          setSuccessOrderId(orderId)
        }

        setPayModalVisible(true)
        try {
          const newUrl = window.location.pathname
          window.history.replaceState({}, '', newUrl)
        } catch (_) {}
      }
    }
  }, [])

  /**
   * 打开支付弹窗
   * @param {string} productId - 商品 ID（'starter-basic' | 'starter-pro' | 'starter-premium'）
   */
  const openPayModal = productId => {
    setSelectedProductId(productId)
    setModalStep('FORM')
    setPayModalVisible(true)
  }

  const rawTitle = starterConfig('STARTER_PRICING_TITLE', '')
  const isDefaultTitle =
    !rawTitle ||
    cleanSymbol(rawTitle) === '一次投资 · 终身受益的人生资产' ||
    cleanSymbol(rawTitle) === 'One Investment · A Lifetime of Compounding Leverage'
  const title = isDefaultTitle
    ? t('pricing.tag', isEn ? 'One Investment · A Lifetime of Compounding Leverage' : '一次投资 · 终身受益的人生资产')
    : cleanSymbol(rawTitle)

  const rawText1 = starterConfig('STARTER_PRICING_TEXT_1', '')
  const isDefaultText1 =
    !rawText1 ||
    cleanSymbol(rawText1) === '选择最适合您的知行OS权益' ||
    cleanSymbol(rawText1) === 'Choose the edition that best empowers your digital life'
  const text1 = isDefaultText1
    ? t('pricing.title', isEn ? 'Choose the edition that best empowers your digital life' : '选择最适合您的知行OS权益')
    : cleanSymbol(rawText1)

  const rawText2 = starterConfig('STARTER_PRICING_TEXT_2', '')
  const isDefaultText2 =
    !rawText2 ||
    cleanSymbol(rawText2) === 'All editions grant lifetime access with zero recurring subscriptions'
  const text2 = isDefaultText2
    ? t('pricing.subtitle', isEn ? 'All editions grant lifetime access with zero recurring subscriptions' : '')
    : cleanSymbol(rawText2)

  // 计划 1: 行动先锋版 / Action Pioneer
  const rawPlan1Title = starterConfig('STARTER_PRICING_1_TITLE', '')
  const isDefaultPlan1Title =
    !rawPlan1Title ||
    rawPlan1Title === '行动先锋版' ||
    rawPlan1Title === 'Action Pioneer'
  const plan1Title = isDefaultPlan1Title
    ? t('pricing.plan1.title', isEn ? 'Action Pioneer' : '行动先锋版')
    : rawPlan1Title

  const plan1Price = starterConfig('STARTER_PRICING_1_PRICE', '279')
  const plan1UsdPrice = starterConfig(
    'STARTER_PRICING_1_USD_PRICE',
    t('pricing.plan1.usdPrice') || '89'
  )

  const rawPlan1Period = starterConfig('STARTER_PRICING_1_PRICE_PERIOD', '')
  const isDefaultPlan1Period =
    !rawPlan1Period ||
    rawPlan1Period === '终身买断' ||
    rawPlan1Period === 'Lifetime Access'
  const plan1Period = isDefaultPlan1Period
    ? t('pricing.plan1.period', isEn ? 'Lifetime Access' : '终身买断')
    : rawPlan1Period

  const rawPlan1Header = starterConfig('STARTER_PRICING_1_HEADER', '')
  const isDefaultPlan1Header =
    !rawPlan1Header ||
    rawPlan1Header === '适合快速理清个人生活秩序的行动者' ||
    rawPlan1Header === 'For proactive action-takers seeking clarity and order'
  const plan1Header = isDefaultPlan1Header
    ? t('pricing.plan1.header', isEn ? 'For proactive action-takers seeking clarity and order' : '适合快速理清个人生活秩序的行动者')
    : rawPlan1Header

  const rawPlan1Features = starterConfig('STARTER_PRICING_1_FEATURES', '')
  const isDefaultPlan1Features =
    !rawPlan1Features ||
    rawPlan1Features.includes('知行OS 核心系统完整买断') ||
    rawPlan1Features.includes('知行OS 核心模板完整版') ||
    rawPlan1Features.includes('Complete LifeOS core system access')
  const plan1Features = isDefaultPlan1Features
    ? (t('pricing.plan1.features') || [
        isEn ? 'Complete LifeOS core system access' : '知行OS 核心系统完整买断',
        isEn ? '15-minute quickstart video & text tutorials' : '15分钟图文与视频速通教程',
        isEn ? 'Continuously updated workflow templates' : '持续更新实战工作流案例'
      ])
    : (rawPlan1Features
        ?.split(/[,，]/)
        .filter(Boolean) || [])
        .filter(f => !f.trim().startsWith('✖') && !f.trim().startsWith('✕') && !f.trim().startsWith('×') && !f.trim().startsWith('x ') && !f.trim().startsWith('X '))

  const rawPlan1ButtonText = starterConfig('STARTER_PRICING_1_BUTTON_TEXT', '')
  const isDefaultPlan1BtnText =
    !rawPlan1ButtonText ||
    rawPlan1ButtonText === '立即购买' ||
    rawPlan1ButtonText === 'Get Pioneer Edition'
  const plan1ButtonText = isDefaultPlan1BtnText
    ? t('pricing.plan1.button', isEn ? 'Get Pioneer Edition' : '立即购买')
    : rawPlan1ButtonText

  // 计划 2: 超级个体版 (核心推荐款) / Solopreneur Pro
  const rawPlan2Tag = starterConfig('STARTER_PRICING_2_TAG', '')
  const isDefaultPlan2Tag =
    !rawPlan2Tag ||
    cleanSymbol(rawPlan2Tag) === '90% 超级个体的首选' ||
    cleanSymbol(rawPlan2Tag) === 'Most Popular · 90% Choose This'
  const plan2Tag = isDefaultPlan2Tag
    ? t('pricing.plan2.badge', isEn ? 'Most Popular · 90% Choose This' : '90% 超级个体的首选')
    : cleanSymbol(rawPlan2Tag)

  const rawPlan2Title = starterConfig('STARTER_PRICING_2_TITLE', '')
  const isDefaultPlan2Title =
    !rawPlan2Title ||
    rawPlan2Title === '超级个体版' ||
    rawPlan2Title === 'Solopreneur Pro'
  const plan2Title = isDefaultPlan2Title
    ? t('pricing.plan2.title', isEn ? 'Solopreneur Pro' : '超级个体版')
    : rawPlan2Title

  const plan2Price = starterConfig('STARTER_PRICING_2_PRICE', '319')
  const plan2UsdPrice = starterConfig(
    'STARTER_PRICING_2_USD_PRICE',
    t('pricing.plan2.usdPrice') || '119'
  )

  const rawPlan2Period = starterConfig('STARTER_PRICING_2_PRICE_PERIOD', '')
  const isDefaultPlan2Period =
    !rawPlan2Period ||
    rawPlan2Period === '终身买断' ||
    rawPlan2Period === 'Lifetime Access'
  const plan2Period = isDefaultPlan2Period
    ? t('pricing.plan2.period', isEn ? 'Lifetime Access' : '终身买断')
    : rawPlan2Period

  const rawPlan2Header = starterConfig('STARTER_PRICING_2_HEADER', '')
  const isDefaultPlan2Header =
    !rawPlan2Header ||
    rawPlan2Header === '打造自运行的个人数字化人生中枢' ||
    rawPlan2Header === 'For creators building scalable personal leverage'
  const plan2Header = isDefaultPlan2Header
    ? t('pricing.plan2.header', isEn ? 'For creators building scalable personal leverage' : '打造自运行的个人数字化人生中枢')
    : rawPlan2Header

  const rawPlan2Features = starterConfig('STARTER_PRICING_2_FEATURES', '')
  const isDefaultPlan2Features =
    !rawPlan2Features ||
    rawPlan2Features.includes('包含先锋版全部交付权益') ||
    rawPlan2Features.includes('先锋版全部交付内容') ||
    rawPlan2Features.includes('All Action Pioneer features included')
  const plan2Features = isDefaultPlan2Features
    ? (t('pricing.plan2.features') || [
        isEn ? 'All Action Pioneer features included' : '包含先锋版全部交付权益',
        isEn ? 'Exclusive VIP community access' : '官方专属答疑交流社群',
        isEn ? 'Lifetime multi-app automation sync support' : '永久多应用自动化同步支持',
        isEn ? 'Bonus LifeOS Agent Skill updates' : '持续更新附赠知行OS Agent Skill'
      ])
    : (rawPlan2Features
        ?.split(/[,，]/)
        .filter(Boolean) || [])
        .filter(f => !f.trim().startsWith('✖') && !f.trim().startsWith('✕') && !f.trim().startsWith('×') && !f.trim().startsWith('x ') && !f.trim().startsWith('X '))

  const rawPlan2ButtonText = starterConfig('STARTER_PRICING_2_BUTTON_TEXT', '')
  const isDefaultPlan2BtnText =
    !rawPlan2ButtonText ||
    rawPlan2ButtonText === '立即购买' ||
    rawPlan2ButtonText === 'Get Pro Edition'
  const plan2ButtonText = isDefaultPlan2BtnText
    ? t('pricing.plan2.button', isEn ? 'Get Pro Edition' : '立即购买')
    : rawPlan2ButtonText

  // 计划 3: 私享进化版 / Evolution Elite
  const rawPlan3Tag = starterConfig('STARTER_PRICING_3_TAG', '')
  const isDefaultPlan3Tag =
    !rawPlan3Tag ||
    cleanSymbol(rawPlan3Tag) === '' ||
    cleanSymbol(rawPlan3Tag) === 'Premium Edition'
  const plan3Tag = isDefaultPlan3Tag
    ? t('pricing.plan3.badge', isEn ? 'Premium Edition' : '')
    : cleanSymbol(rawPlan3Tag)

  const rawPlan3Title = starterConfig('STARTER_PRICING_3_TITLE', '')
  const isDefaultPlan3Title =
    !rawPlan3Title ||
    rawPlan3Title === '私享进化版' ||
    rawPlan3Title === 'Evolution Elite'
  const plan3Title = isDefaultPlan3Title
    ? t('pricing.plan3.title', isEn ? 'Evolution Elite' : '私享进化版')
    : rawPlan3Title

  const plan3Price = starterConfig('STARTER_PRICING_3_PRICE', '369')
  const plan3UsdPrice = starterConfig(
    'STARTER_PRICING_3_USD_PRICE',
    t('pricing.plan3.usdPrice') || '129'
  )

  const rawPlan3Period = starterConfig('STARTER_PRICING_3_PRICE_PERIOD', '')
  const isDefaultPlan3Period =
    !rawPlan3Period ||
    rawPlan3Period === '终身买断' ||
    rawPlan3Period === 'Lifetime Access'
  const plan3Period = isDefaultPlan3Period
    ? t('pricing.plan3.period', isEn ? 'Lifetime Access' : '终身买断')
    : rawPlan3Period

  const rawPlan3Header = starterConfig('STARTER_PRICING_3_HEADER', '')
  const isDefaultPlan3Header =
    !rawPlan3Header ||
    rawPlan3Header === '适合追求极致生产力与专属定制的进阶者' ||
    rawPlan3Header === 'For thinkers seeking a bespoke digital operating system'
  const plan3Header = isDefaultPlan3Header
    ? t('pricing.plan3.header', isEn ? 'For thinkers seeking a bespoke digital operating system' : '适合追求极致生产力与专属定制的进阶者')
    : rawPlan3Header

  const rawPlan3Features = starterConfig('STARTER_PRICING_3_FEATURES', '')
  const isDefaultPlan3Features =
    !rawPlan3Features ||
    rawPlan3Features.includes('包含超级个体版全部交付权益') ||
    rawPlan3Features.includes('超级个体版全部权益') ||
    rawPlan3Features.includes('All Solopreneur Pro features included')
  const plan3Features = isDefaultPlan3Features
    ? (t('pricing.plan3.features') || [
        isEn ? 'All Solopreneur Pro features included' : '包含超级个体版全部交付权益',
        isEn ? 'Lifetime major version upgrades' : '终身大版本免费跨代升级',
        isEn ? '1-on-1 personalized setup guidance' : '1 次 1v1 专属工作台搭建指导'
      ])
    : (rawPlan3Features
        ?.split(/[,，]/)
        .filter(Boolean) || [])
        .filter(f => !f.trim().startsWith('✖') && !f.trim().startsWith('✕') && !f.trim().startsWith('×') && !f.trim().startsWith('x ') && !f.trim().startsWith('X '))

  const rawPlan3ButtonText = starterConfig('STARTER_PRICING_3_BUTTON_TEXT', '')
  const isDefaultPlan3BtnText =
    !rawPlan3ButtonText ||
    rawPlan3ButtonText === '立即购买' ||
    rawPlan3ButtonText === 'Get Elite Edition'
  const plan3ButtonText = isDefaultPlan3BtnText
    ? t('pricing.plan3.button', isEn ? 'Get Elite Edition' : '立即购买')
    : rawPlan3ButtonText

  const isUsd = currency === 'usd'
  const activeCurrencySymbol = isUsd ? '$' : '¥'
  const activePlan1Price = isUsd ? plan1UsdPrice : plan1Price
  const activePlan2Price = isUsd ? plan2UsdPrice : plan2Price
  const activePlan3Price = isUsd ? plan3UsdPrice : plan3Price

  // 统一渲染正向权益清单项 (1.5px 极简 CheckIcon)
  const renderFeatureItem = (feature, isHighlightTier = false, idx = 0) => {
    const cleanText = feature.trim().replace(/^[✔✖✕×xX★•\-]\s*/, '').trim()

    return (
      <li
        key={idx}
        className={`flex items-start text-[14px] leading-relaxed ${
          isHighlightTier ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-600 dark:text-slate-300 font-normal'
        }`}>
        <CheckIcon
          className={`w-4 h-4 ${
            isHighlightTier ? 'text-blue-600 dark:text-blue-400' : 'text-blue-500 dark:text-blue-400'
          } mr-2.5 shrink-0 mt-0.5`}
        />
        <span>{cleanText}</span>
      </li>
    )
  }

  return (
    <>
      <section
        id='pricing'
        className='relative z-20 overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
        {/* 背景微光晕 */}
        <div className='absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[180px] pointer-events-none rounded-full' />

        <div className='container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl relative z-10'>
          <div className='text-center max-w-3xl mx-auto mb-10 sm:mb-14'>
            <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 backdrop-blur-md'>
              <SparklesIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
              <span>{title}</span>
            </div>
            <h2 className='text-2xl sm:text-3xl lg:text-[40px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight leading-[1.2]'>
              {text1}
            </h2>
            {text2 && (
              <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] mt-3 sm:mt-4 leading-[1.6] text-balance'>
                {text2}
              </p>
            )}

            {/* 币种切换分段控制器 Currency Segmented Switcher */}
            <div className='flex justify-center mt-6 sm:mt-8'>
              <div className='inline-flex p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] backdrop-blur-md shadow-inner'>
                <button
                  type='button'
                  onClick={() => setCurrency('cny')}
                  className={`flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-all duration-200 cursor-pointer ${
                    currency === 'cny'
                      ? 'bg-white dark:bg-slate-800 text-[#1d1d1f] dark:text-[#f5f5f7] shadow-sm'
                      : 'text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7]'
                  }`}>
                  <span>{t('pricing.currencyCny', '🇨🇳 人民币结算 (CNY)')}</span>
                </button>
                <button
                  type='button'
                  onClick={() => setCurrency('usd')}
                  className={`flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-all duration-200 cursor-pointer ${
                    currency === 'usd'
                      ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7]'
                  }`}>
                  <span>{t('pricing.currencyUsd', '🌐 Global / USD ($)')}</span>
                  <span className='px-1.5 py-0.2 text-[10px] bg-blue-100/80 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 rounded-full font-bold'>
                    Creem
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch'>
            {/* 卡片 1: 行动先锋版 */}
            <div className='relative flex flex-col justify-between rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-black/[0.12] dark:hover:border-white/[0.18] hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)]'>
              <div>
                <div className='mb-6'>
                  <h3 className='text-xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-1.5'>
                    {plan1Title}
                  </h3>
                  <p className='text-[13px] text-[#86868b] dark:text-[#a1a1a6]'>
                    {plan1Header}
                  </p>
                </div>

                <div className='flex items-baseline mb-6 pb-6 border-b border-black/[0.04] dark:border-white/[0.06]'>
                  <span className='text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] align-top mr-1'>
                    {activeCurrencySymbol}
                  </span>
                  <span className='text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight'>
                    {activePlan1Price}
                  </span>
                  <span className='ml-2 text-[12px] font-normal text-[#86868b] dark:text-[#a1a1a6]'>
                    / {plan1Period}
                  </span>
                </div>

                <div className='mb-8'>
                  <ul className='space-y-3.5'>
                    {plan1Features?.map((feature, idx) =>
                      renderFeatureItem(feature, false, idx)
                    )}
                  </ul>
                </div>
              </div>

              <button
                onClick={() => openPayModal('starter-basic')}
                className='w-full py-3.5 px-6 rounded-full font-medium text-[15px] bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-white border border-black/[0.06] dark:border-white/[0.08] transition-all duration-300 active:scale-[0.98] cursor-pointer'>
                {plan1ButtonText}
              </button>
            </div>

            {/* 卡片 2: 超级个体版 (核心推荐款) */}
            <div className='relative flex flex-col justify-between rounded-[20px] sm:rounded-[24px] bg-white dark:bg-slate-900/90 backdrop-blur-2xl p-6 sm:p-8 lg:p-10 border-2 border-blue-600 dark:border-blue-500 shadow-[0_20px_50px_rgba(37,99,235,0.12)] md:scale-105 z-20 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1'>
              {plan2Tag && (
                <div className='absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-blue-600 text-white text-[12px] font-medium shadow-md shadow-blue-500/25 tracking-tight uppercase whitespace-nowrap flex items-center gap-1.5'>
                  <span>{plan2Tag}</span>
                </div>
              )}

              <div>
                <div className='mb-6'>
                  <h3 className='text-xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-1.5'>
                    {plan2Title}
                  </h3>
                  <p className='text-[13px] text-blue-600 dark:text-blue-400 font-medium'>
                    {plan2Header}
                  </p>
                </div>

                <div className='flex items-baseline mb-6 pb-6 border-b border-black/[0.04] dark:border-white/[0.06]'>
                  <span className='text-lg font-semibold text-blue-600 dark:text-blue-400 align-top mr-1'>
                    {activeCurrencySymbol}
                  </span>
                  <span className='text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight'>
                    {activePlan2Price}
                  </span>
                  <span className='ml-2 text-[12px] font-normal text-[#86868b] dark:text-[#a1a1a6]'>
                    / {plan2Period}
                  </span>
                </div>

                <div className='mb-8'>
                  <ul className='space-y-3.5'>
                    {plan2Features?.map((feature, idx) =>
                      renderFeatureItem(feature, true, idx)
                    )}
                  </ul>
                </div>
              </div>

              <button
                onClick={() => openPayModal('starter-pro')}
                className='w-full py-3.5 px-6 rounded-full font-medium text-[15px] bg-[#1d1d1f] hover:bg-black dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-white text-white shadow-md transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.015] active:scale-[0.98] cursor-pointer'>
                {plan2ButtonText}
              </button>
            </div>

            {/* 卡片 3: 私享进化版 */}
            <div className='relative flex flex-col justify-between rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-black/[0.12] dark:hover:border-white/[0.18] hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)]'>
              {plan3Tag && (
                <div className='absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] text-[11px] font-medium shadow-md tracking-tight uppercase whitespace-nowrap'>
                  {plan3Tag}
                </div>
              )}

              <div>
                <div className='mb-6'>
                  <h3 className='text-xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-1.5'>
                    {plan3Title}
                  </h3>
                  <p className='text-[13px] text-[#86868b] dark:text-[#a1a1a6]'>
                    {plan3Header}
                  </p>
                </div>

                <div className='flex items-baseline mb-6 pb-6 border-b border-black/[0.04] dark:border-white/[0.06]'>
                  <span className='text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] align-top mr-1'>
                    {activeCurrencySymbol}
                  </span>
                  <span className='text-4xl sm:text-5xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight'>
                    {activePlan3Price}
                  </span>
                  <span className='ml-2 text-[12px] font-normal text-[#86868b] dark:text-[#a1a1a6]'>
                    / {plan3Period}
                  </span>
                </div>

                <div className='mb-8'>
                  <ul className='space-y-3.5'>
                    {plan3Features?.map((feature, idx) =>
                      renderFeatureItem(feature, false, idx)
                    )}
                  </ul>
                </div>
              </div>

              <button
                onClick={() => openPayModal('starter-premium')}
                className='w-full py-3.5 px-6 rounded-full font-medium text-[15px] bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-white border border-black/[0.06] dark:border-white/[0.08] transition-all duration-300 active:scale-[0.98] cursor-pointer'>
                {plan3ButtonText}
              </button>
            </div>
          </div>

          {/* 底部独立双微卡片：限时特惠 + 青年启航计划 */}
          {(() => {
            const effectiveDiscountCode = discountCode || (isEn ? 'ZHIXING10' : '')
            const showStudentDiscount = studentEnable && !isEn
            const isDefaultStudentNote =
              !studentNote ||
              studentNote === '认证获取一次性专属优惠码' ||
              studentNote === 'Verify student status for an exclusive 10% discount'
            const isDefaultStudentBtnText =
              !studentButtonText ||
              studentButtonText === '查看认证流程' ||
              studentButtonText === 'View Verification →'

            if (!effectiveDiscountCode && !showStudentDiscount) return null

            return (
              <div className='mt-12 max-w-5xl mx-auto'>
                <div
                  className={`grid grid-cols-1 ${
                    effectiveDiscountCode && showStudentDiscount ? 'md:grid-cols-2' : 'max-w-xl mx-auto'
                  } gap-5`}>
                  {/* 左卡片：限时特惠 */}
                  {effectiveDiscountCode ? (
                    <div className='relative overflow-hidden rounded-[20px] bg-white/90 dark:bg-slate-900/40 border border-black/[0.06] dark:border-white/[0.08] p-5 backdrop-blur-xl flex flex-col justify-between shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300'>
                      <div className='flex items-center justify-between mb-3.5'>
                        <div className='flex items-center gap-2'>
                          <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] font-medium text-[12px]'>
                            <SparklesIcon className='w-3 h-3 text-blue-500 dark:text-blue-400' />
                            {isEn ? 'Limited Offer' : '限时特惠'}
                          </span>
                          <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>
                            {isEn ? 'All Editions' : '全版本通用'}
                          </span>
                        </div>
                        <div className='text-right'>
                          <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>
                            {isEn ? 'Instant' : '结算直接'}
                          </span>
                          <span className='ml-1.5 font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[15px]'>
                            {isUsd
                              ? (isEn ? '10% OFF' : '享 9 折特惠')
                              : (discountAmount ? `立减 ¥${String(discountAmount).replace(/[^0-9.]/g, '')}` : (isEn ? 'Exclusive Discount' : '享专属折扣'))}
                          </span>
                        </div>
                      </div>

                      <div className='flex items-center justify-between gap-2 p-2 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06]'>
                        <div className='pl-2 flex items-center gap-2'>
                          <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>
                            {isEn ? 'Promo Code:' : '优惠码:'}
                          </span>
                          <span className='font-mono font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[15px] tracking-wider'>
                            {effectiveDiscountCode}
                          </span>
                        </div>
                        <button
                          type='button'
                          onClick={() => copyDiscountCode(effectiveDiscountCode)}
                          className='px-3.5 py-1.5 rounded-full text-[12px] font-medium bg-[#1d1d1f] hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#1d1d1f] shadow-xs transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap'>
                          {copied ? (isEn ? 'Copied' : '已复制') : (isEn ? 'Copy' : '一键复制')}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* 右卡片：青年启航计划 (仅在中文态下展示) */}
                  {showStudentDiscount ? (
                    <div className='relative overflow-hidden rounded-[20px] bg-white/90 dark:bg-slate-900/40 border border-black/[0.06] dark:border-white/[0.08] p-5 backdrop-blur-xl flex flex-col justify-between shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300'>
                      <div className='flex items-center justify-between mb-3.5'>
                        <div className='flex items-center gap-2'>
                          <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium text-[12px]'>
                            <BookOpenIcon className='w-3 h-3 text-blue-500 dark:text-blue-400' />
                            {isEn ? 'Youth Grant' : '青年启航计划'}
                          </span>
                          <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>
                            {isEn ? 'Students Only' : '在校生专属'}
                          </span>
                        </div>
                        <div className='text-right'>
                          <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>
                            {isEn ? 'Exclusive Grant' : '专属优惠码'}
                          </span>
                          <span className='ml-1.5 font-semibold text-blue-600 dark:text-blue-400 text-[15px]'>
                            {isUsd
                              ? (isEn ? '10% OFF Grant' : '享 9 折补贴')
                              : (studentAmount ? `立减 ¥${String(studentAmount).replace(/[^0-9.]/g, '')}` : (isEn ? 'Exclusive Grant' : '享专属补贴'))}
                          </span>
                        </div>
                      </div>

                      <div className='flex items-center justify-between gap-2 p-2 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06]'>
                        <div className='pl-2 flex items-center gap-2 overflow-hidden'>
                          <span className='text-[12px] text-slate-600 dark:text-slate-400 font-normal truncate'>
                            {isDefaultStudentNote
                              ? t('pricing.student.note', isEn ? 'Verify student status for an exclusive 10% discount' : '认证获取一次性专属优惠码')
                              : studentNote}
                          </span>
                        </div>
                        <a
                          href={studentUrl || 'https://way.one2agi.com/xsrz'}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[12px] font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap'
                          title={isEn ? 'View student verification guide' : '查看在校学生认证指引流程'}>
                          <span>
                            {isDefaultStudentBtnText
                              ? t('pricing.student.button', isEn ? 'View Verification →' : '查看认证流程')
                              : studentButtonText}
                          </span>
                          <span className='transition-transform duration-200 group-hover:translate-x-0.5'>→</span>
                        </a>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })()}
        </div>

        {/* 支付弹窗 */}
        <PayModal
          visible={payModalVisible}
          onClose={() => {
            setPayModalVisible(false)
            setModalStep('FORM')
            setSuccessEmail('')
            setSuccessOrderId('')
          }}
          defaultProductId={selectedProductId}
          initialChannel={isUsd ? 'creem' : 'wechat'}
          initialStep={modalStep}
          initialEmail={successEmail}
          initialOrderId={successOrderId}
          NOTION_CONFIG={config}
        />
      </section>
    </>
  )
}

export default Pricing

