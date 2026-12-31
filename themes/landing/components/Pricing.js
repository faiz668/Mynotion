import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import SmartLink from '@/components/SmartLink'
import ClipperPayModal from './ClipperPayModal'
import {
  checkIsEnglish,
  resolveLandingLocale,
  getLandingTranslations,
  getLocalizedConfig as resolveLocalizedConfig
} from '../utils/i18n'

/**
 * 价格收费表 (one2notion 商业化收银台 - 地区优先 Region-First + 月度/永久双档同屏并列对比)
 */
export const Pricing = props => {
  const [payModalVisible, setPayModalVisible] = useState(false)
  const [payChannel, setPayChannel] = useState('wechat')
  const [selectedPlan, setSelectedPlan] = useState('pro') // 'pro' | 'month'
  const [dynamicPricing, setDynamicPricing] = useState(null)

  useEffect(() => {
    let isMounted = true
    if (typeof fetch === 'function') {
      try {
        const req = fetch('/api/license/config')
        if (req && typeof req.then === 'function') {
          req
            .then(res => (res && typeof res.json === 'function' ? res.json() : null))
            .then(data => {
              if (isMounted && data && data.pricing) {
                setDynamicPricing(data.pricing)
              }
            })
            .catch(() => {})
        }
      } catch (_) {}
    }
    return () => {
      isMounted = false
    }
  }, [])

  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tPricing = t?.pricing || {}

  // 地区一级状态: 'cn' (中国区·人民币) | 'global' (国际区·美元)
  const defaultRegion = currentLocale === 'zh-CN' ? 'cn' : 'global'
  const [pricingRegion, setPricingRegion] = useState(defaultRegion)

  useEffect(() => {
    setPricingRegion(currentLocale === 'zh-CN' ? 'cn' : 'global')
  }, [currentLocale])

  const [isPermanentUser, setIsPermanentUser] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const isPerm = localStorage.getItem('we2n_status') === 'permanent_pro'
    if (isPerm) setIsPermanentUser(true)

    const handleBridgeMessage = event => {
      if (typeof window !== 'undefined' && event.origin && event.origin !== window.location.origin) return
      if (!event || !event.data) return
      const data = event.data
      if (data.source === 'ONE2NOTION_EXTENSION' && (data.type === 'IDENTITY_BROADCAST' || data.type === 'PONG')) {
        const extData = data.data
        if (extData && (extData.status === 'permanent_pro' || extData.isPaid)) {
          setIsPermanentUser(true)
        }
      }
    }
    window.addEventListener('message', handleBridgeMessage)
    try {
      window.postMessage({ source: 'ONE2NOTION_CASHIER', type: 'PING', timestamp: Date.now() }, '*')
    } catch (_) {}

    return () => {
      window.removeEventListener('message', handleBridgeMessage)
    }
  }, [])

  const getLocalizedConfig = (key, keyEn, fallbackEn, fallbackZh) => {
    return resolveLocalizedConfig(isEn, key, keyEn, fallbackEn, fallbackZh)
  }

  const pricingTitle = getLocalizedConfig('LANDING_PRICING_TITLE', 'LANDING_PRICING_TITLE_EN', CONFIG.LANDING_PRICING_TITLE_EN, CONFIG.LANDING_PRICING_TITLE)
  const pricingSubtitle = getLocalizedConfig('LANDING_PRICING_P', 'LANDING_PRICING_P_EN', CONFIG.LANDING_PRICING_P_EN, CONFIG.LANDING_PRICING_P)

  const monthFeatures = [
    tPricing?.featuresAll || '拥有所有功能',
    tPricing?.featuresDevices || '不限剪藏次数与设备',
    tPricing?.featuresUpdatesMonth || '会员期功能更新与技术支持'
  ].join(',')

  const proFeatures = [
    tPricing?.featuresAll || '拥有所有功能',
    tPricing?.featuresDevices || '不限剪藏次数与设备',
    tPricing?.featuresUpdates || '终身功能更新与技术支持'
  ].join(',')

  // 中国区文案与价格
  const rawMonthPriceCny = dynamicPricing?.month_cny !== undefined
    ? `¥${dynamicPricing.month_cny}`
    : siteConfig('CLIPPER_PRICE_MONTH_CNY', '¥29', CONFIG)
  const card1MonthPrice = String(rawMonthPriceCny).startsWith('¥') ? rawMonthPriceCny : `¥${rawMonthPriceCny}`
  const card1ProPrice = dynamicPricing?.cny !== undefined
    ? `¥${dynamicPricing.cny}`
    : siteConfig('LANDING_PRICING_1_PRICE', '¥269', CONFIG)
  const card1MonthTitle = tPricing?.monthlyTab || (isEn ? 'Monthly Pass' : 'one2notion 月度会员')
  const card1ProTitle = (currentLocale !== 'zh-CN' && currentLocale !== 'en')
    ? (tPricing?.lifetimeTab || tPricing?.cnyCardTitle || 'one2notion 永久专业版')
    : getLocalizedConfig('LANDING_PRICING_1_TITLE', 'LANDING_PRICING_1_TITLE_EN', CONFIG.LANDING_PRICING_1_TITLE_EN, CONFIG.LANDING_PRICING_1_TITLE)
  const card1MonthPeriod = tPricing?.cnyPeriodMonth || (isEn ? '/ + 30 day' : '/ + 30 天')
  const card1ProPeriod = tPricing?.cnyPeriod || (isEn ? '/ lifetime' : '/ 终身使用 零续费')
  const permanentButtonText = tPricing?.permanentActive || (isEn ? '✓ Lifetime Pass Active' : '✓ 您已是永久会员')

  const card1MonthBtn = isPermanentUser
    ? permanentButtonText
    : (tPricing?.buyMonthlyPass || (isEn ? 'Get Monthly Pass' : '开通月度版'))

  const card1ProBtn = isPermanentUser
    ? permanentButtonText
    : (tPricing?.buyLifetimePass || (isEn ? 'Buy Lifetime License' : (currentLocale === 'zh-CN' ? getLocalizedConfig('LANDING_PRICING_1_BUTTON', 'LANDING_PRICING_1_BUTTON_EN', CONFIG.LANDING_PRICING_1_BUTTON_EN, '立即永久买断') : '立即永久买断')))

  // 国际区文案与价格
  const rawMonthPriceUsd = dynamicPricing?.month_usd !== undefined
    ? `$${dynamicPricing.month_usd}`
    : siteConfig('CLIPPER_PRICE_MONTH_USD', '$9.9', CONFIG)
  const cardGlobalMonthPrice = String(rawMonthPriceUsd).startsWith('$') ? rawMonthPriceUsd : `$${rawMonthPriceUsd}`
  const cardGlobalProPrice = dynamicPricing?.usd !== undefined
    ? `$${dynamicPricing.usd}`
    : siteConfig('LANDING_PRICING_3_PRICE', '$129', CONFIG)
  const cardGlobalMonthTitle = tPricing?.monthlyTab || (isEn ? 'Monthly Pass' : 'one2notion 月度会员')
  const cardGlobalProTitle = (currentLocale !== 'zh-CN' && currentLocale !== 'en')
    ? (tPricing?.lifetimeTab || 'Global Pass')
    : (isEn ? siteConfig('LANDING_PRICING_3_TITLE', 'Global Lifetime', CONFIG) : (tPricing?.lifetimeTab || 'one2notion 永久会员版'))
  const cardGlobalMonthPeriod = tPricing?.cnyPeriodMonth || (isEn ? '/ + 30 day' : '/ + 30 天')
  const cardGlobalProPeriod = isEn ? '/ one-time' : (tPricing?.cnyPeriod || '/ 终身买断 零续费')
  const cardGlobalMonthBtn = isPermanentUser
    ? permanentButtonText
    : (tPricing?.buyMonthlyPass || (isEn ? 'Buy Monthly Pass' : '开通月度版'))
  const cardGlobalProBtn = isPermanentUser
    ? permanentButtonText
    : (tPricing?.buyLifetimePass || (isEn ? siteConfig('LANDING_PRICING_3_BUTTON', 'Buy Lifetime License (Creem / Stripe)', CONFIG) : (tPricing?.buyGlobalPass || '购买 Global Pass')))

  const pricingBadge = tPricing?.badge || (isEn ? 'Flexible Access · Instant Sync' : '买断授权 · 终身更新')
  const popularBadge = tPricing?.popularBadge || (isEn ? 'Popular' : '推荐')
  const wechatChannelBadge = tPricing?.channelWechat || (isEn ? 'WeChat Pay' : '微信通道')
  const pricingFooterNotice = tPricing?.footerNotice || (isEn
    ? 'Automatically binds to your Notion account upon payment. Instant activation with zero license key friction.'
    : '支付成功后自动绑定您的 Notion 账号，无需手动输入，即刻激活永久权限。')

  const handleCardClick = (plan, channel) => {
    setSelectedPlan(plan)
    setPayChannel(channel)
    setPayModalVisible(true)
  }

  const handleChinaMonthClick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
    handleCardClick('month', 'wechat')
  }

  const handleChinaProClick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
    handleCardClick('pro', 'wechat')
  }

  const handleGlobalCardClick = (e, plan = 'pro') => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation()
    handleCardClick(plan, 'creem')
  }

  return (
    <div id='pricing' className='max-w-4xl mx-auto px-4 py-16 font-sans'>
      {/* 标题区 */}
      <div className='text-center mb-8'>
        <div className="inline-block bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border border-blue-200 dark:border-blue-800/60">
          {pricingBadge}
        </div>
        <h2 className='text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
          {pricingTitle}
        </h2>
        <p className='mt-3 text-lg text-gray-500 dark:text-gray-400 max-w-xl mx-auto'>
          {pricingSubtitle}
        </p>
      </div>

      {/* 地区一级分段切换器 Region Segmented Switcher */}
      <div className='flex justify-center mb-10'>
        <div className='inline-flex p-1.5 bg-gray-100 dark:bg-zinc-800/80 rounded-2xl border border-gray-200/80 dark:border-zinc-700/80 shadow-inner'>
          <button
            type='button'
            onClick={() => setPricingRegion('cn')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
              pricingRegion === 'cn'
                ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-md'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}>
            <span>{tPricing?.regionCn || (isEn ? '🇨🇳 China (WeChat Pay / CNY)' : '🇨🇳 中国大陆 (微信支付 / CNY)')}</span>
          </button>
          <button
            type='button'
            onClick={() => setPricingRegion('global')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
              pricingRegion === 'global'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-md'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}>
            <span>{tPricing?.regionGlobal || (isEn ? '🌍 Global (Cards / USD)' : '🌍 国际专区 (信用卡 / USD)')}</span>
          </button>
        </div>
      </div>

      {/* 两列对称价格卡片 Side-by-side Dual Cards */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch'>
        {pricingRegion === 'cn' ? (
          <>
            {/* 卡片 1: 国内月度体验卡片 */}
            <div className='flex flex-col justify-between p-8 bg-white dark:bg-zinc-900 rounded-3xl border-2 border-gray-100 dark:border-zinc-800 shadow-xl hover:shadow-2xl transition-all duration-300 relative'>
              <div>
                <div className='flex justify-between items-center mb-4'>
                  <h3 className='text-xl font-bold text-gray-900 dark:text-white'>
                    {card1MonthTitle}
                  </h3>
                  <span className='px-3 py-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400 rounded-full border border-emerald-200 dark:border-emerald-800'>
                    {wechatChannelBadge}
                  </span>
                </div>
                <div className='mb-6'>
                  <span className='text-4xl font-extrabold text-gray-900 dark:text-white'>
                    {card1MonthPrice}
                  </span>
                  <span className='text-gray-400 text-sm ml-1'>{card1MonthPeriod}</span>
                </div>
                <ul className='space-y-3.5 mb-8 text-sm text-gray-600 dark:text-gray-300'>
                  {monthFeatures
                    .split(',')
                    .map((feature, idx) => (
                      <li key={idx} className='flex items-start'>
                        <span className='text-emerald-500 mr-2 font-bold'>✓</span>
                        <span>{feature.trim()}</span>
                      </li>
                    ))}
                </ul>
              </div>
              {siteConfig('LANDING_PRICING_MONTH_URL', null, CONFIG) ? (
                <SmartLink
                  href={siteConfig('LANDING_PRICING_MONTH_URL', null, CONFIG)}
                  className='block w-full py-3.5 px-4 text-center font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white rounded-xl shadow transition-all focus:outline-none cursor-pointer'>
                  {card1MonthBtn}
                </SmartLink>
              ) : (
                <div className='w-full'>
                  <button
                    type='button'
                    onClick={handleChinaMonthClick}
                    className='w-full py-3.5 px-4 text-center font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white rounded-xl shadow transition-all focus:outline-none cursor-pointer'>
                    {card1MonthBtn}
                  </button>
                </div>
              )}
            </div>

            {/* 卡片 2: 国内永久买断专业版 (高光锚定卡) */}
            <div className='flex flex-col justify-between p-8 bg-gray-900 text-white dark:bg-zinc-950 rounded-3xl border-2 border-blue-600 shadow-2xl hover:shadow-2xl transition-all duration-300 relative'>
              <div className='absolute -top-3 right-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-md'>
                <span>{popularBadge}</span>
              </div>
              <div>
                <div className='flex justify-between items-center mb-4'>
                  <h3 className='text-xl font-bold text-white'>
                    {card1ProTitle}
                  </h3>
                  <span className='px-3 py-1 text-xs font-bold text-emerald-400 bg-emerald-950/60 rounded-full border border-emerald-700'>
                    {wechatChannelBadge}
                  </span>
                </div>
                <div className='mb-6'>
                  <span className='text-4xl font-extrabold text-white'>
                    {card1ProPrice}
                  </span>
                  <span className='text-gray-400 text-sm ml-1'>{card1ProPeriod}</span>
                </div>
                <ul className='space-y-3.5 mb-8 text-sm text-gray-300'>
                  {proFeatures
                    .split(',')
                    .map((feature, idx) => (
                      <li key={idx} className='flex items-start'>
                        <span className='text-blue-400 mr-2 font-bold'>✓</span>
                        <span>{feature.trim()}</span>
                      </li>
                    ))}
                </ul>
              </div>
              {siteConfig('LANDING_PRICING_1_URL', null, CONFIG) ? (
                <SmartLink
                  href={siteConfig('LANDING_PRICING_1_URL', null, CONFIG)}
                  className='block w-full py-3.5 px-4 text-center font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-lg shadow-blue-500/20 transition-all focus:outline-none cursor-pointer'>
                  {card1ProBtn}
                </SmartLink>
              ) : (
                <div className='w-full'>
                  <button
                    type='button'
                    onClick={handleChinaProClick}
                    className='w-full py-3.5 px-4 text-center font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-lg shadow-blue-500/20 transition-all focus:outline-none cursor-pointer'>
                    {card1ProBtn}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* 卡片 1: 国际月度卡片 */}
            <div className='flex flex-col justify-between p-8 bg-white dark:bg-zinc-900 rounded-3xl border-2 border-gray-100 dark:border-zinc-800 shadow-xl hover:shadow-2xl transition-all duration-300 relative'>
              <div>
                <div className='flex justify-between items-center mb-4'>
                  <h3 className='text-xl font-bold text-gray-900 dark:text-white'>
                    {cardGlobalMonthTitle}
                  </h3>
                  <span className='px-2.5 py-1 text-xs font-semibold text-gray-500 bg-gray-100 dark:bg-zinc-800 dark:text-gray-400 rounded-full'>
                    Cards / Apple Pay
                  </span>
                </div>
                <div className='mb-6'>
                  <span className='text-4xl font-extrabold text-gray-900 dark:text-white'>
                    {cardGlobalMonthPrice}
                  </span>
                  <span className='text-gray-400 text-sm ml-1'>{cardGlobalMonthPeriod}</span>
                </div>
                <ul className='space-y-3.5 mb-8 text-sm text-gray-600 dark:text-gray-300'>
                  {monthFeatures
                    .split(',')
                    .map((feature, idx) => (
                      <li key={idx} className='flex items-start'>
                        <span className='text-emerald-500 mr-2 font-bold'>✓</span>
                        <span>{feature.trim()}</span>
                      </li>
                    ))}
                </ul>
              </div>
              <div className='w-full'>
                <button
                  type='button'
                  onClick={e => handleGlobalCardClick(e, 'month')}
                  className='w-full py-3.5 px-4 text-center font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white rounded-xl shadow transition-all focus:outline-none cursor-pointer'>
                  {cardGlobalMonthBtn}
                </button>
              </div>
            </div>

            {/* 卡片 2: 国际永久买断卡片 (高光推荐) */}
            <div className='flex flex-col justify-between p-8 bg-gray-900 text-white dark:bg-zinc-950 rounded-3xl border-2 border-amber-500/80 shadow-2xl hover:shadow-2xl transition-all duration-300 relative'>
              <div className='absolute -top-3 right-6 bg-gradient-to-r from-amber-400 to-orange-500 text-gray-900 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-md'>
                <span>{popularBadge}</span>
              </div>
              <div>
                <div className='flex justify-between items-center mb-4'>
                  <h3 className='text-xl font-bold text-white'>
                    {cardGlobalProTitle}
                  </h3>
                  <span className='px-2.5 py-1 text-xs font-semibold text-gray-300 bg-gray-800 rounded-full'>
                    Credit Card / Apple Pay
                  </span>
                </div>
                <div className='mb-6'>
                  <span className='text-4xl font-extrabold text-white'>
                    {cardGlobalProPrice}
                  </span>
                  <span className='text-gray-400 text-sm ml-1'>{cardGlobalProPeriod}</span>
                </div>
                <ul className='space-y-3.5 mb-8 text-sm text-gray-300'>
                  {proFeatures
                    .split(',')
                    .map((feature, idx) => (
                      <li key={idx} className='flex items-start'>
                        <span className='text-amber-400 mr-2 font-bold'>✓</span>
                        <span>{feature.trim()}</span>
                      </li>
                    ))}
                </ul>
              </div>
              <div className='w-full'>
                <button
                  type='button'
                  onClick={e => handleGlobalCardClick(e, 'pro')}
                  className='w-full py-3.5 px-4 text-center font-bold text-gray-900 bg-white hover:bg-gray-100 rounded-xl shadow-lg transition-all focus:outline-none cursor-pointer'>
                  {cardGlobalProBtn}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-8 text-center text-xs sm:text-[13px] text-gray-500 dark:text-gray-400 leading-relaxed">
        {pricingFooterNotice}
      </div>

      {/* 剪藏专用极简支付弹窗 */}
      <ClipperPayModal
        visible={payModalVisible}
        onClose={() => setPayModalVisible(false)}
        initialPlan={selectedPlan}
        initialChannel={payChannel}
        locale={currentLocale}
        dynamicPricing={dynamicPricing}
      />
    </div>
  )
}
export default Pricing
