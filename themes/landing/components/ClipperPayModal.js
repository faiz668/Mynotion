import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import QRCode from 'qrcode'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { resolveLandingLocale, getLandingTranslations } from '../utils/i18n'

export const NOTION_CODE_SALT = '_one2notion_clipper_salt_v1'
export const GUEST_USER_CODE = 'ONE-GUEST0'

/**
 * 判断是否为未登录/游客临时专属码
 */
export function isGuestUserCode(code) {
  return !code || code === GUEST_USER_CODE
}

/**
 * 纯数学确定性散列 (FNV-1a 32-bit Hash ➔ 8位 Hex 大写)
 * 0 依赖，0ms 耗时，跨浏览器与 Node/Next.js 100% 幂等
 * @param {string} notionUserId Notion 用户 UUID (如 "27dd872b-594c-81c3-af22-000219f4599f")
 */
export function deriveUserCode(notionUserId) {
  if (!notionUserId || typeof notionUserId !== 'string') {
    return GUEST_USER_CODE
  }
  const cleanId = notionUserId.trim().toLowerCase().replace(/-/g, '')
  if (cleanId.length < 16 || cleanId === 'unknown_notion_user') {
    return GUEST_USER_CODE
  }
  const combined = cleanId + NOTION_CODE_SALT
  let hash = 0x811c9dc5
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0')
  return `ONE-${hex}`
}

export function isValidEmail(val) {
  return typeof val === 'string' && val.includes('@') && val.includes('.') && val.trim().length >= 5
}

/**
 * 剪藏专用极简收银台弹窗组件 (ClipperPayModal - Apple Store 左右双栏极简主义设计)
 * 专供微信支付通道，桌面端双栏分体、移动端紧凑卡片，彻底消灭视口溢出
 */
export default function ClipperPayModal({
  visible,
  onClose,
  config,
  initialPlan = 'pro',
  initialChannel,
  onCheckoutRedirect,
  locale,
  dynamicPricing: propDynamicPricing,
  fetchDynamicPricing = false
}) {
  const router = useRouter()
  const resolvedLocale = locale || resolveLandingLocale(router)
  const isInternationalLocale = resolvedLocale !== 'zh-CN'
  const defaultChannel = initialChannel || (isInternationalLocale ? 'creem' : 'wechat')

  const t = getLandingTranslations(resolvedLocale)
  const tCashier = t?.cashier || {}
  const tPricing = t?.pricing || {}

  const normalizedInitialPlan = initialPlan === 'month' || initialPlan === 'clipper-month' ? 'month' : 'pro'
  const [currentPlan, setCurrentPlan] = useState(normalizedInitialPlan)
  const [payChannel, setPayChannel] = useState(defaultChannel)
  const [isPermanentUser, setIsPermanentUser] = useState(false)

  const [userCode, setUserCode] = useState('')
  const [userUid, setUserUid] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [userRef, setUserRef] = useState('')
  const [showRefInput, setShowRefInput] = useState(false)
  const [discountInfo, setDiscountInfo] = useState(null)
  const [refError, setRefError] = useState('')
  const [isVerifyingRef, setIsVerifyingRef] = useState(false)
  const [extensionDetected, setExtensionDetected] = useState(false)

  const [dynamicPricing, setDynamicPricing] = useState(propDynamicPricing || null)

  useEffect(() => {
    if (propDynamicPricing) {
      setDynamicPricing(propDynamicPricing)
    }
  }, [propDynamicPricing])

  useEffect(() => {
    if (!visible) return
    if (propDynamicPricing || !fetchDynamicPricing) return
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
  }, [visible, propDynamicPricing, fetchDynamicPricing])

  const getBasePrice = (plan) => {
    if (dynamicPricing) {
      if (plan === 'month') {
        if (typeof dynamicPricing.month_cny === 'number') return dynamicPricing.month_cny
        if (typeof dynamicPricing.priceMonthCny === 'number') return dynamicPricing.priceMonthCny
      } else {
        if (typeof dynamicPricing.cny === 'number') return dynamicPricing.cny
        if (typeof dynamicPricing.priceCny === 'number') return dynamicPricing.priceCny
      }
    }
    if (plan === 'month') {
      const rawMonth = siteConfig('CLIPPER_PRICE_MONTH_CNY', '¥29', CONFIG)
      return parseFloat(String(rawMonth).replace(/[^\d.]/g, '')) || 29
    }
    const rawPrice = siteConfig('LANDING_PRICING_1_PRICE', '¥269', CONFIG)
    return parseFloat(String(rawPrice).replace(/[^\d.]/g, '')) || 269
  }

  const computePrice = (plan, discountData) => {
    const base = getBasePrice(plan)
    if (discountData && discountData.valid) {
      const discountPercent = discountData.discountPercent || 10
      return Math.round(base * (1 - discountPercent / 100) * 100) / 100
    }
    return base
  }

  const getBasePriceUsd = (plan) => {
    if (dynamicPricing) {
      if (plan === 'month') {
        if (typeof dynamicPricing.month_usd === 'number') return dynamicPricing.month_usd
        if (typeof dynamicPricing.priceMonthUsd === 'number') return dynamicPricing.priceMonthUsd
      } else {
        if (typeof dynamicPricing.usd === 'number') return dynamicPricing.usd
        if (typeof dynamicPricing.priceUsd === 'number') return dynamicPricing.priceUsd
      }
    }
    if (plan === 'month') {
      const rawMonth = siteConfig('CLIPPER_PRICE_MONTH_USD', '$9.90', CONFIG)
      return parseFloat(String(rawMonth).replace(/[^\d.]/g, '')) || 9.90
    }
    const rawPrice = siteConfig('LANDING_PRICING_3_PRICE', '$129.00', CONFIG)
    return parseFloat(String(rawPrice).replace(/[^\d.]/g, '')) || 129.00
  }

  const computePriceUsd = (plan, discountData) => {
    const base = getBasePriceUsd(plan)
    if (discountData && discountData.valid) {
      const discountPercent = discountData.discountPercent || 10
      return Math.round(base * (1 - discountPercent / 100) * 100) / 100
    }
    return base
  }

  const [price, setPrice] = useState(() => getBasePrice(normalizedInitialPlan))

  useEffect(() => {
    if (dynamicPricing) {
      setPrice(computePrice(currentPlan, discountInfo))
    }
  }, [dynamicPricing])

  const [step, setStep] = useState('INIT') // 'INIT' | 'LOADING' | 'POLLING' | 'SUCCESS' | 'FAILED'
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [outTradeNo, setOutTradeNo] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const pollingTimerRef = useRef(null)
  const currentOutTradeNoRef = useRef(null)

  // 弹窗打开时，自动从 localStorage / URL 读取识别到的用户信息与配置价格，并与 Content Script 握手
  useEffect(() => {
    if (visible && typeof window !== 'undefined') {
      const plan = initialPlan === 'month' || initialPlan === 'clipper-month' ? 'month' : 'pro'
      setCurrentPlan(plan)
      setIsPermanentUser(localStorage.getItem('we2n_status') === 'permanent_pro')

      try {
        window.postMessage({ source: 'ONE2NOTION_CASHIER', type: 'PING', timestamp: Date.now() }, '*')
      } catch (_) {}

      const handleBridgeMessage = (event) => {
        if (typeof window !== 'undefined' && event.origin && event.origin !== window.location.origin) return
        if (!event || !event.data) return
        const data = event.data
        if (data.source === 'ONE2NOTION_EXTENSION' && (data.type === 'IDENTITY_BROADCAST' || data.type === 'PONG')) {
          const extData = data.data
          if (extData) {
            if (extData.status === 'permanent_pro' || extData.isPaid) {
              setIsPermanentUser(true)
            }
            if (extData.installed && extData.isLoggedIn && extData.uid) {
              // 无论插件传什么（即使是旧版 6 位码），只要有 UID，一律实时计算 8 位标准 Hex 码
              const derivedCode = deriveUserCode(extData.uid)
              setUserCode(derivedCode)
              setUserUid(extData.uid)
              if (extData.email) setUserEmail(extData.email)
              setExtensionDetected(true)

              localStorage.setItem('one2notion_code', derivedCode)
              localStorage.setItem('one2notion_uid', extData.uid)
              if (extData.email) localStorage.setItem('one2notion_email', extData.email)

              const currentRef = (localStorage.getItem('one2notion_ref') || '').trim().toUpperCase()
              if (currentRef && (currentRef === derivedCode || currentRef === deriveUserCode(extData.uid))) {
                localStorage.removeItem('one2notion_ref')
                setUserRef('')
              }
            }
          }
        }
      }

      window.addEventListener('message', handleBridgeMessage)

      let urlRef = ''
      try {
        const searchParams = new URLSearchParams(window.location.search)
        urlRef = (searchParams.get('ref') || '').trim().toUpperCase()
      } catch (_) {}

      let storedRef = urlRef || (localStorage.getItem('one2notion_ref') || '').trim().toUpperCase()
      let storedCode = (localStorage.getItem('one2notion_code') || '').trim().toUpperCase()
      const storedEmail = localStorage.getItem('one2notion_email') || ''
      const storedUid = localStorage.getItem('one2notion_uid') || ''

      // 8 位格式强校验自愈：必须符合 ^ONE-[A-Z0-9]{8}$ 且非 GUEST_USER_CODE
      const isStoredCodeValid = /^ONE-[A-Z0-9]{8}$/.test(storedCode) && storedCode !== GUEST_USER_CODE

      if (storedUid) {
        storedCode = deriveUserCode(storedUid)
        localStorage.setItem('one2notion_code', storedCode)
        setExtensionDetected(true)
      } else if (isStoredCodeValid) {
        setExtensionDetected(true)
      } else {
        // 6 位历史旧码或非标准格式，立即自愈清除
        storedCode = ''
        localStorage.removeItem('one2notion_code')
      }

      if (storedRef && (storedRef === storedCode || (storedUid && deriveUserCode(storedUid) === storedRef))) {
        localStorage.removeItem('one2notion_ref')
        storedRef = ''
      }

      setUserRef(storedRef)
      if (storedRef) {
        setShowRefInput(true)
      }
      setUserCode(storedCode)
      setUserUid(storedUid)
      setUserEmail(storedEmail)
      setPayChannel(initialChannel || (isInternationalLocale ? 'creem' : 'wechat'))

      setPrice(getBasePrice(plan))
      setStep('INIT')
      setErrorMsg('')

      return () => {
        window.removeEventListener('message', handleBridgeMessage)
      }
    }
  }, [visible, initialPlan, initialChannel, isInternationalLocale])

  // 校验邀请码防自荐与真实有效性 (Debounced)
  useEffect(() => {
    if (!visible) return

    const cleanRef = (userRef || '').trim().toUpperCase()
    if (!cleanRef) {
      setRefError('')
      setDiscountInfo(null)
      setPrice(getBasePrice(currentPlan))
      return
    }

    // 1. 防自荐拦截
    const effectiveUserCode = userCode || (userUid ? deriveUserCode(userUid) : '')
    const isSelf =
      (effectiveUserCode && cleanRef === effectiveUserCode) ||
      (userUid && cleanRef === deriveUserCode(userUid))

    if (isSelf) {
      localStorage.removeItem('one2notion_ref')
      setRefError(tCashier.selfReferralWarning || '无法使用自己的专属码')
      setDiscountInfo(null)
      setPrice(getBasePrice(currentPlan))
      return
    }

    // 2. 格式校验
    if (!/^ONE-[A-Z0-9]{8}$/.test(cleanRef)) {
      setRefError(tCashier.codeFormatError || '格式为 ONE-XXXXXXXX')
      setDiscountInfo(null)
      setPrice(getBasePrice(currentPlan))
      return
    }

    // 3. 服务端核验
    let isCancelled = false
    const timer = setTimeout(async () => {
      setIsVerifyingRef(true)
      try {
        const res = await fetch('/api/pay/verify-ref', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referralCode: cleanRef,
            buyerCode: effectiveUserCode,
            buyerUid: userUid
          })
        })
        const data = await res.json()
        if (isCancelled) return

        if (data.valid) {
          setDiscountInfo(data)
          setRefError('')
          setPrice(computePrice(currentPlan, data))
          localStorage.setItem('one2notion_ref', cleanRef)
        } else {
          setDiscountInfo(null)
          // 优先使用当前国际化字典映射，彻底杜绝后端中文字符串穿透污染多语言收银台
          let localizedError = tCashier.codeNotFound || (resolvedLocale === 'zh-CN' ? '邀请码不存在，无优惠' : 'Referral code not found')
          if (data.code === 'SELF_REFERRAL' || (data.error && data.error.includes('自己'))) {
            localizedError = tCashier.selfReferralWarning || '无法使用自己的专属码'
          } else if (data.code === 'INVALID_FORMAT' || (data.error && data.error.includes('格式'))) {
            localizedError = tCashier.codeFormatError || '格式为 ONE-XXXXXXXX'
          } else if (data.code === 'CODE_NOT_FOUND' || (data.error && (data.error.includes('不存在') || data.error.includes('无优惠')))) {
            localizedError = tCashier.codeNotFound || (resolvedLocale === 'zh-CN' ? '邀请码不存在，无优惠' : 'Referral code not found')
          } else if (data.error && resolvedLocale === 'zh-CN') {
            localizedError = data.error
          }
          setRefError(localizedError)
          setPrice(getBasePrice(currentPlan))
        }
      } catch (err) {
        if (!isCancelled) {
          setDiscountInfo(null)
          setPrice(getBasePrice(currentPlan))
        }
      } finally {
        if (!isCancelled) setIsVerifyingRef(false)
      }
    }, 250)

    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [userRef, userCode, userUid, visible, currentPlan])

  useEffect(() => {
    return () => {
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
    }
  }, [])

  const handleClose = () => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current)
      pollingTimerRef.current = null
    }
    onClose()
  }

  const handlePlanChange = (newPlan) => {
    if (newPlan === currentPlan) return
    setCurrentPlan(newPlan)
    setPrice(computePrice(newPlan, discountInfo))
    if (step === 'POLLING' || step === 'LOADING') {
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
      setStep('INIT')
      setQrCodeUrl('')
      setQrDataUrl('')
      setOutTradeNo('')
    }
  }

  const handleStartPayment = async () => {
    let effectiveCode = userCode
    if (!effectiveCode && userUid) {
      effectiveCode = deriveUserCode(userUid)
      setUserCode(effectiveCode)
    }

    const trimmedEmail = (userEmail || '').trim()
    if (!effectiveCode && !isValidEmail(trimmedEmail)) {
      setErrorMsg(tCashier.errorInvalidEmail || '请填写接收授权的有效邮箱')
      return
    }

    if (trimmedEmail && isValidEmail(trimmedEmail)) {
      try {
        localStorage.setItem('one2notion_email', trimmedEmail)
      } catch (_) {}
    }

    setStep('LOADING')
    setErrorMsg('')

    try {
      const payload = {
        productId: currentPlan === 'month' ? 'clipper-month' : 'clipper-pro',
        amount: price,
        type: 'wxpay',
        referralCode: userRef || undefined,
        buyerCode: effectiveCode || undefined,
        buyerUid: userUid || undefined,
        email: trimmedEmail || undefined
      }

      const res = await fetch('/api/pay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const json = await res.json()
      if (json.success && json.data) {
        const code_url = json.data.code_url || json.data.qrCodeUrl || json.data.qrcode
        const out_trade_no = json.data.out_trade_no || json.data.outTradeNo
        setOutTradeNo(out_trade_no)
        currentOutTradeNoRef.current = out_trade_no
        setQrCodeUrl(code_url)

        if (QRCode && typeof QRCode.toDataURL === 'function') {
          QRCode.toDataURL(code_url, {
            width: 240,
            margin: 2,
            color: { dark: '#09090b', light: '#ffffff' }
          }).then(dataUrl => setQrDataUrl(dataUrl)).catch(() => setQrDataUrl(code_url))
        } else {
          setQrDataUrl(code_url)
        }

        setStep('POLLING')
        startPolling(out_trade_no)
      } else {
        setErrorMsg(json.error || tCashier.errorCreateOrderFailed || '创建支付订单失败，请稍后重试')
        setStep('FAILED')
      }
    } catch (e) {
      setErrorMsg(tCashier.errorNetwork || '网络请求失败，请检查网络连接后重试')
      setStep('FAILED')
    }
  }

  const handleStartCreemPayment = async () => {
    let effectiveCode = userCode
    if (!effectiveCode && userUid) {
      effectiveCode = deriveUserCode(userUid)
      setUserCode(effectiveCode)
    }

    const trimmedEmail = (userEmail || '').trim()
    if (!effectiveCode && !isValidEmail(trimmedEmail)) {
      setErrorMsg(tCashier.errorInvalidEmail || '请填写接收授权的有效邮箱')
      return
    }

    if (trimmedEmail && isValidEmail(trimmedEmail)) {
      try {
        localStorage.setItem('one2notion_email', trimmedEmail)
      } catch (_) {}
    }

    setStep('LOADING')
    setErrorMsg('')

    try {
      const payload = {
        plan: currentPlan,
        referralCode: userRef || undefined,
        buyerCode: effectiveCode || undefined,
        buyerUid: userUid || undefined,
        email: trimmedEmail || undefined
      }

      const res = await fetch('/api/pay/creem-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const json = await res.json()
      if (json.success && json.checkoutUrl) {
        if (typeof onCheckoutRedirect === 'function') {
          onCheckoutRedirect(json.checkoutUrl)
        } else if (typeof window !== 'undefined') {
          if (typeof window.location?.assign === 'function') {
            window.location.assign(json.checkoutUrl)
          } else {
            window.location.href = json.checkoutUrl
          }
        }
      } else {
        console.warn('[ClipperPayModal] Creem checkout failed:', json)
        setErrorMsg(json?.error || tCashier?.errorFailed || '创建支付会话失败，请稍后重试')
        setStep('INIT')
      }
    } catch (e) {
      console.warn('[ClipperPayModal] Creem checkout network error:', e)
      setErrorMsg(tCashier?.errorFailed || '网络异常，创建支付会话失败，请稍后重试')
      setStep('INIT')
    }
  }

  const startPolling = (tradeNo) => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current)
    }

    const startTime = Date.now()
    const timeout = 10 * 60 * 1000
    let isPolling = false

    pollingTimerRef.current = setInterval(async () => {
      if (isPolling) return
      if (Date.now() - startTime > timeout) {
        if (pollingTimerRef.current) {
          clearInterval(pollingTimerRef.current)
          pollingTimerRef.current = null
        }
        setErrorMsg(tCashier.errorTimeout || '支付超时，请重新发起')
        setStep('FAILED')
        return
      }

      isPolling = true
      try {
        const res = await fetch(`/api/pay/query-order?outTradeNo=${tradeNo}`)
        if (!res || typeof res.json !== 'function') return
        const json = await res.json()
        const isPaid =
          json &&
          json.success &&
          (json.status === 'PAID' ||
            json.status === 'paid' ||
            json.data?.status === 'paid' ||
            json.data?.status === 'PAID')
        if (isPaid) {
          if (pollingTimerRef.current) {
            clearInterval(pollingTimerRef.current)
            pollingTimerRef.current = null
          }

          if (typeof window !== 'undefined') {
            if (currentPlan === 'pro') {
              localStorage.setItem('we2n_status', 'permanent_pro')
            }
            if (userCode) {
              localStorage.setItem('we2n_activation_code', userCode)
            }
            try {
              window.postMessage(
                {
                  source: 'ONE2NOTION_CASHIER',
                  type: 'PAYMENT_SUCCESS',
                  userCode: userCode
                },
                '*'
              )
            } catch (_) {}
          }
          setStep('SUCCESS')
        }
      } catch (_) {
      } finally {
        isPolling = false
      }
    }, 2000)
  }

  if (!visible) return null

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md transition-all animate-fade-in'>
      <div className='relative w-full max-w-3xl max-h-[92vh] bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col md:flex-row text-zinc-900 dark:text-zinc-100 transition-all font-sans'>

        {/* 顶部独立关闭按钮 (无论视口多小永远可点) */}
        <button
          onClick={handleClose}
          className='absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 p-2 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer'
          aria-label={tCashier.closeAria || '关闭'}>
          <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M6 18L18 6M6 6l12 12' />
          </svg>
        </button>

        {/* 0. 永久会员防误充拦截状态 */}
        {isPermanentUser ? (
          <div className='w-full p-8 text-center space-y-4 font-sans flex flex-col items-center justify-center'>
            <div className='w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto shadow-sm'>
              <span className='text-2xl'>💎</span>
            </div>

            <div>
              <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 text-xs font-semibold tracking-wide mb-2'>
                <span>{tCashier.permanentUserBadge || '💎 您已是永久会员版'}</span>
              </div>
              <h3 className='text-xl font-extrabold text-zinc-900 dark:text-white'>
                {tCashier.permanentUserTitle || '当前 Notion 账号已激活终身买断授权'}
              </h3>
              <p className='text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed max-w-sm'>
                {tCashier.permanentUserDesc || '您已拥有终身使用特权，回到扩展直接使用即可，无需重复购买。'}
              </p>
            </div>

            {userCode && (
              <div className='p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 text-xs flex justify-between items-center w-full max-w-xs'>
                <span className='text-zinc-500 dark:text-zinc-400'>{tCashier.authCodeLabel || '专属授权码：'}</span>
                <span className='font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800'>
                  {userCode}
                </span>
              </div>
            )}

            <div className='pt-2 w-full max-w-xs'>
              <button
                type='button'
                onClick={handleClose}
                className='w-full py-3 px-5 rounded-2xl font-bold text-sm bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-black transition-all shadow-md focus:outline-none cursor-pointer'>
                {tCashier.closeAndReturn || '完成并返回'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 1. 确认与收银状态 (INIT / LOADING) */}
            {(step === 'INIT' || step === 'LOADING') && (
              <>
                {/* ────── 左栏：品牌权益锚定 (Desktop: 38% 宽度) ────── */}
                <div className='md:w-[280px] bg-zinc-50/90 dark:bg-zinc-800/40 p-5 sm:p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200/80 dark:border-zinc-800/80 flex-shrink-0'>
                  <div>
                    {/* 徽标 */}
                    <div className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-wide mb-2.5'>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span>{currentPlan === 'month' ? (tCashier.badgeMonth || '月度授权 · 30天顺延') : (tCashier.badgePro || '终身授权 · 永久买断')}</span>
                    </div>

                    <h3 className='text-lg sm:text-xl font-black text-zinc-900 dark:text-white tracking-tight'>
                      {currentPlan === 'month' ? (tCashier.titleMonth || 'one2notion 月度会员') : (tCashier.titlePro || 'one2notion 永久专业版')}
                    </h3>
                    <p className='text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed'>
                      {currentPlan === 'month'
                        ? (tCashier.descMonth || '30 天内无限制使用全部高级剪藏功能。')
                        : (tCashier.descPro || '一次购买，终身享有全套高级生产力特性：')}
                    </p>

                    {/* 权益列表 (标准 3 条核心特权) */}
                    <div className='mt-4 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300'>
                      <div className='flex items-center gap-2'>
                        <span className='w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0'>✓</span>
                        <span className='font-medium'>{tPricing.featuresAll || '拥有所有功能'}</span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0'>✓</span>
                        <span className='font-medium'>{tPricing.featuresDevices || '不限剪藏次数与设备'}</span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0'>✓</span>
                        <span className='font-medium'>{currentPlan === 'month' ? (tPricing.featuresUpdatesMonth || '会员期功能更新与技术支持') : (tPricing.featuresUpdates || '终身功能更新与技术支持')}</span>
                      </div>
                    </div>
                  </div>

                  {/* 底部保障 */}
                  <div className='hidden md:flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 pt-4 border-t border-zinc-200/60 dark:border-zinc-800/80'>
                    <svg className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>{payChannel === 'creem' ? (tCashier.creemGuarantee || 'Creem 官方直连 · 秒级自动开通') : (tCashier.wechatGuarantee || '微信官方直连 · 秒级自动开通')}</span>
                  </div>
                </div>

                {/* ────── 右栏：极简核身与支付收银 (Desktop: 62% 宽度) ────── */}
                <div className='flex-1 p-5 sm:p-6 flex flex-col justify-between overflow-y-auto space-y-4'>
                  {/* 套餐微型切换器 */}
                  <div className='pr-8 space-y-2'>
                    <div className='inline-flex p-1 bg-zinc-100 dark:bg-zinc-800/80 rounded-xl border border-zinc-200/80 dark:border-zinc-700/60 w-full'>
                      <button
                        type='button'
                        onClick={() => handlePlanChange('month')}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                          currentPlan === 'month'
                            ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                        }`}>
                        <span>⚡</span>
                        <span>{tPricing?.monthlyTab || '月度会员'} ({payChannel === 'creem' ? `$${getBasePriceUsd('month').toFixed(2)}` : `¥${getBasePrice('month')}`})</span>
                      </button>
                      <button
                        type='button'
                        onClick={() => handlePlanChange('pro')}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                          currentPlan === 'pro'
                            ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                        }`}>
                        <span>💎</span>
                        <span>{tPricing?.lifetimeTab || '永久会员'} ({payChannel === 'creem' ? `$${getBasePriceUsd('pro').toFixed(2)}` : `¥${getBasePrice('pro')}`})</span>
                        <span className='ml-0.5 px-1 py-0.2 text-[9px] font-extrabold bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full'>
                          {tCashier.popularBadge || (isInternationalLocale ? 'Popular' : '推荐')}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Apple Inset Grouped 一体化核身卡片 */}
                  <div className='rounded-2xl bg-zinc-50/80 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 divide-y divide-zinc-200/60 dark:divide-zinc-700/40 text-xs overflow-hidden'>
                    {extensionDetected ? (
                      <>
                        {/* Row 1: 专属授权码 / 识别 */}
                        <div className='p-2.5 sm:p-3 flex items-center justify-between gap-2'>
                          <span className='text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 font-medium flex-shrink-0'>
                            <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                            </svg>
                            {tCashier.notionIdentityTitle || 'Notion 账号专属识别'}
                          </span>
                          <div className='flex items-center gap-1.5 text-right overflow-hidden'>
                            {userCode ? (
                              <>
                                <span className='font-mono font-bold text-[11px] bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800'>
                                  {userCode}
                                </span>
                                <span className='text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/50 font-medium whitespace-nowrap'>
                                  {tCashier.boundWithExtension || '✓ 已与扩展绑定'}
                                </span>
                              </>
                            ) : (
                              <span className='text-[11px] text-zinc-400 font-mono'>
                                {tCashier.noCodeDetected || '未检测到登录码'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Row 2: 绑定 Notion 账号 / 邮箱 */}
                        <div className='p-2.5 sm:p-3 flex items-center justify-between gap-2'>
                          <span className='text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 font-medium flex-shrink-0'>
                            <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            {tCashier.bindNotionAccountTitle || '绑定 Notion 账号'}
                          </span>
                          <div className='flex items-center gap-1.5 text-right overflow-hidden'>
                            {userEmail ? (
                              <span className='font-mono text-zinc-700 dark:text-zinc-200 font-semibold truncate max-w-[180px]'>
                                {userEmail}
                              </span>
                            ) : (
                              <span className='text-[11px] text-zinc-600 dark:text-zinc-300 font-medium flex items-center gap-1'>
                                {tCashier.browserAccountLabel || '当前浏览器登录账号'}
                                <span className='text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/50 font-medium'>
                                  {tCashier.boundWithExtension || '✓ 已与扩展绑定'}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      /* 游客模式：未安装扩展或未登录，极简单行输入 Notion 邮箱 */
                      <div className='p-2.5 sm:p-3 flex items-center justify-between gap-2'>
                        <span className='text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 font-medium flex-shrink-0'>
                          <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          {tCashier.touristEmailLabel || '接收授权的 Notion 邮箱'}
                        </span>
                        <input
                          type='email'
                          value={userEmail}
                          onChange={(e) => {
                            setUserEmail(e.target.value)
                            setErrorMsg('')
                          }}
                          onBlur={(e) => {
                            const trimmed = (e.target.value || '').trim()
                            if (isValidEmail(trimmed)) {
                              try {
                                localStorage.setItem('one2notion_email', trimmed)
                              } catch (_) {}
                            }
                          }}
                          placeholder='your-email@domain.com'
                          className='flex-1 max-w-[200px] px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-right'
                        />
                      </div>
                    )}

                    {/* Row: 优惠邀请码 (若已有推荐人显示推荐人，未填显示好友邀请码) */}
                    <div className='p-2.5 sm:p-3 flex items-center justify-between gap-2'>
                      <span className='text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 font-medium flex-shrink-0'>
                        <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        {userRef ? (tCashier.referrerCodeTitle || '推荐人邀请码') : (tCashier.friendCodeTitle || '好友邀请码')}
                      </span>

                      <div className='flex items-center gap-1.5'>
                        <div className='relative'>
                          <input
                            type='text'
                            value={userRef}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase()
                              setUserRef(val)
                              if (!val) {
                                localStorage.removeItem('one2notion_ref')
                                setDiscountInfo(null)
                                setRefError('')
                                setPrice(getBasePrice(currentPlan))
                              }
                            }}
                            placeholder={tCashier.inputReferralPlaceholder || '输入邀请码 (享9折)'}
                            maxLength={16}
                            className='w-36 px-2.5 py-1 pr-6 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono uppercase'
                          />
                          {userRef && (
                            <button
                              type='button'
                              onClick={() => {
                                setUserRef('')
                                localStorage.removeItem('one2notion_ref')
                                setDiscountInfo(null)
                                setRefError('')
                                setPrice(getBasePrice(currentPlan))
                              }}
                              className='absolute right-1.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 text-xs cursor-pointer'
                              title={tCashier.removeReferrer || '移除推荐人'}
                              aria-label={tCashier.removeReferrer || '移除推荐人'}>
                              ✕
                            </button>
                          )}
                        </div>

                        {discountInfo?.valid ? (
                          <span className='text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/50 font-bold whitespace-nowrap'>
                            {resolvedLocale === 'zh-CN'
                              ? (tCashier.referralApplied || `已享 ${discountInfo.discountPercent ? `${10 - discountInfo.discountPercent / 10}` : '9'} 折优惠`)
                              : (tCashier.referralApplied ? tCashier.referralApplied.replace('{percent}', discountInfo.discountPercent || 10) : '10% discount applied')}
                          </span>
                        ) : refError ? (
                          <span className='text-[10px] text-amber-600 dark:text-amber-400 font-medium truncate max-w-[150px] sm:max-w-[220px]' title={refError}>
                            {refError}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* 精致的微提示文案 (Micro-copy) */}
                  <p className='text-[10.5px] text-zinc-400 dark:text-zinc-500 leading-normal flex items-center gap-1 pl-0.5'>
                    <svg className="w-3 h-3 text-zinc-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      {extensionDetected
                        ? (tCashier.autoBindNotice || '付款后权益将立即绑定至该 Notion 账号，回到插件自动生效。')
                        : (tCashier.touristAutoBindNotice || '无需提前安装扩展。付款后在浏览器安装插件并登录该 Notion 邮箱，系统将秒级自动激活。')}
                    </span>
                  </p>

                  {/* 价格与支付主按钮 */}
                  <div className='pt-1 space-y-2.5'>
                    <div className='flex items-baseline justify-between px-0.5'>
                      <span className='text-xs font-semibold text-zinc-500 dark:text-zinc-400'>
                        {tCashier.totalPayable || '应付总计'}
                      </span>
                      <div className='flex items-baseline gap-2'>
                        {discountInfo?.valid && (
                          <span className='line-through text-xs font-semibold text-zinc-400 dark:text-zinc-500 font-mono'>
                            {payChannel === 'creem'
                              ? `$${getBasePriceUsd(currentPlan).toFixed(2)}`
                              : `¥${getBasePrice(currentPlan).toFixed(2)}`}
                          </span>
                        )}
                        <div className='flex items-baseline gap-0.5'>
                          <span className='text-sm font-bold text-blue-600 dark:text-blue-400'>
                            {payChannel === 'creem' ? '$' : '¥'}
                          </span>
                          <span className='text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight font-mono'>
                            {payChannel === 'creem'
                              ? computePriceUsd(currentPlan, discountInfo).toFixed(2)
                              : price.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 支付主按钮 (分流微信 / Creem) */}
                    {payChannel === 'creem' ? (
                      <button
                        onClick={handleStartCreemPayment}
                        disabled={step === 'LOADING' || (!extensionDetected && !isValidEmail(userEmail))}
                        className='w-full py-3 sm:py-3.5 px-4 rounded-2xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none'>
                        {step === 'LOADING' ? (
                          <>
                            <svg className='w-4 h-4 animate-spin' fill='none' viewBox='0 0 24 24'>
                              <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
                              <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
                            </svg>
                            <span>{tCashier.creatingCheckout || '正在创建安全收银会话...'}</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                            <span>{tCashier.submitCreem || '前往安全收银台支付 (Creem)'}</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={handleStartPayment}
                        disabled={step === 'LOADING' || (!extensionDetected && !isValidEmail(userEmail))}
                        className='w-full py-3 sm:py-3.5 px-4 rounded-2xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none'>
                        {step === 'LOADING' ? (
                          <>
                            <svg className='w-4 h-4 animate-spin' fill='none' viewBox='0 0 24 24'>
                              <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
                              <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
                            </svg>
                            <span>{tCashier.creatingOrder || '正在创建微信订单...'}</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M8.5 2C4.36 2 1 4.91 1 8.5c0 2.01 1.05 3.82 2.72 5.03l-.68 2.04 2.37-1.19c.96.34 2 .54 3.09.54.2 0 .4-.01.6-.03-.24-.62-.39-1.28-.39-1.97 0-3.31 3.13-6 7-6 .42 0 .83.04 1.23.1C16.14 4.22 12.63 2 8.5 2zm-2.25 4a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zm4.5 0a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zm5 5c-3.31 0-6 2.24-6 5s2.69 5 6 5c.87 0 1.7-.16 2.47-.43l1.89.95-.54-1.63c1.33-.97 2.18-2.42 2.18-4.02 0-2.76-2.69-5-6-5zm-1.75 3a1 1 0 110 2 1 1 0 010-2zm3.5 0a1 1 0 110 2 1 1 0 010-2z" />
                            </svg>
                            <span>{tCashier.submitWechat || '确认信息并使用微信扫码支付'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* 2. 轮询二维码扫码状态 (POLLING) */}
            {step === 'POLLING' && (
              <div className='w-full p-6 sm:p-8 text-center space-y-4 flex flex-col items-center justify-center'>
                <div>
                  <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 text-xs font-semibold tracking-wide mb-2'>
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8.5 2C4.36 2 1 4.91 1 8.5c0 2.01 1.05 3.82 2.72 5.03l-.68 2.04 2.37-1.19c.96.34 2 .54 3.09.54.2 0 .4-.01.6-.03-.24-.62-.39-1.28-.39-1.97 0-3.31 3.13-6 7-6 .42 0 .83.04 1.23.1C16.14 4.22 12.63 2 8.5 2zm-2.25 4a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zm4.5 0a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zm5 5c-3.31 0-6 2.24-6 5s2.69 5 6 5c.87 0 1.7-.16 2.47-.43l1.89.95-.54-1.63c1.33-.97 2.18-2.42 2.18-4.02 0-2.76-2.69-5-6-5zm-1.75 3a1 1 0 110 2 1 1 0 010-2zm3.5 0a1 1 0 110 2 1 1 0 010-2z" />
                    </svg>
                    <span>{tCashier.pollingBadge || '微信扫码支付'}</span>
                  </div>
                  <h3 className='text-xl font-extrabold text-zinc-900 dark:text-white'>
                    {tCashier.pollingTitle || '请使用微信扫一扫完成支付'}
                  </h3>
                  <p className='text-xs text-zinc-500 dark:text-zinc-400 mt-1'>
                    {tCashier.pollingSubtitle || '支付成功后页面将自动同步并升级授权，无需手动操作'}
                  </p>
                </div>

                {/* 二维码容器 */}
                <div className='p-3 bg-white rounded-2xl shadow-lg border border-zinc-200 dark:border-zinc-700 relative'>
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt='WeChat Pay QR Code' className='w-44 h-44 rounded-lg' />
                  ) : (
                    <div className='w-44 h-44 flex items-center justify-center text-zinc-400 text-xs'>
                      {tCashier.qrLoading || '二维码加载中...'}
                    </div>
                  )}
                </div>

                <div className='space-y-1 text-xs text-zinc-500 dark:text-zinc-400'>
                  <div className='flex items-center justify-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200 text-sm'>
                    <span>{tCashier.payAmountLabel || '支付金额：'}</span>
                    <span className='text-blue-600 dark:text-blue-400 font-extrabold text-lg'>¥{price.toFixed(2)}</span>
                  </div>
                  {userCode && (
                    <div className='text-[11px] font-mono'>
                      {tCashier.bindCodeLabel || '绑定专属码:'} <span className='font-bold text-zinc-700 dark:text-zinc-300'>{userCode}</span>
                    </div>
                  )}
                </div>

                <div className='pt-1'>
                  <button
                    onClick={() => setStep('INIT')}
                    className='text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 underline focus:outline-none cursor-pointer'>
                    {tCashier.returnToEdit || '← 返回修改信息'}
                  </button>
                </div>
              </div>
            )}

            {/* 3. 支付成功状态 (SUCCESS) */}
            {step === 'SUCCESS' && (
              <div className='w-full p-6 sm:p-8 text-center space-y-4 flex flex-col items-center justify-center'>
                <div className='w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto shadow-sm'>
                  <svg className='w-7 h-7' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2.5' d='M5 13l4 4L19 7' />
                  </svg>
                </div>

                <div>
                  <h3 className='text-2xl font-black text-zinc-900 dark:text-white'>
                    {currentPlan === 'month'
                      ? (tCashier.successTitleMonth || '支付成功，月度会员已开通！')
                      : (tCashier.successTitlePro || '支付成功，已永久开通！')}
                  </h3>
                  <p className='text-xs text-zinc-500 dark:text-zinc-400 mt-1'>
                    {currentPlan === 'month'
                      ? (tCashier.successSubtitleMonth || '您的 Notion 账号与专属码已成功顺延 30 天会员时长')
                      : (tCashier.successSubtitlePro || '您的 Notion 账号与专属码已升级为永久专业版')}
                  </p>
                </div>

                <div className='p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700 text-left text-xs space-y-2 w-full max-w-sm'>
                  {userCode && (
                    <div className='flex justify-between items-center'>
                      <span className='text-zinc-500 dark:text-zinc-400'>{tCashier.authCodeLabel || '专属授权码：'}</span>
                      <span className='font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800'>
                        {userCode}
                      </span>
                    </div>
                  )}
                  {userEmail && (
                    <div className='flex justify-between items-center'>
                      <span className='text-zinc-500 dark:text-zinc-400'>{tCashier.boundEmailLabel || '绑定 Notion 邮箱：'}</span>
                      <span className='font-mono font-bold text-zinc-800 dark:text-zinc-200 truncate max-w-[180px]'>
                        {userEmail}
                      </span>
                    </div>
                  )}
                  <div className='text-[11px] text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200/50 dark:border-zinc-700/40'>
                    {currentPlan === 'month'
                      ? (tCashier.successTipMonth || '授权已与您的 Notion 账号绑定。您可在任何安装了剪藏插件的浏览器中直接使用。')
                      : (tCashier.successTipPro || '授权已与您的 Notion 账号永久绑定。您可在任何安装了剪藏插件的浏览器中直接使用。')}
                  </div>
                </div>

                <div className='pt-1 w-full max-w-sm'>
                  <button
                    onClick={handleClose}
                    className='w-full py-3 px-4 rounded-2xl font-bold text-sm bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-black transition-all shadow-md focus:outline-none cursor-pointer'>
                    {tCashier.closeAndReturn || '完成并返回'}
                  </button>
                </div>
              </div>
            )}

            {/* 4. 失败报错提示 */}
            {errorMsg && (
              <div className='absolute bottom-3 left-6 right-6 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center justify-between z-30 shadow-lg'>
                <span>{errorMsg}</span>
                {step === 'FAILED' && (
                  <button
                    onClick={() => setStep('INIT')}
                    className='text-[11px] font-bold underline ml-2 focus:outline-none cursor-pointer'>
                    {tCashier.retry || '重试'}
                  </button>
                )}
              </div>
            )}
          </>
        )}

      </div>
    </div>
  )
}
