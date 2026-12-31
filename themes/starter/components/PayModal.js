// themes/starter/components/PayModal.js
'use client'

import { useState, useEffect, useRef } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import QRCode from 'qrcode'
import { useStarterLang } from '../i18n'

// 轮询最大持续时间：10 分钟（覆盖正常扫码 + 输密码时间）
const MAX_POLL_DURATION = 10 * 60 * 1000
// 轮询间隔：3 秒
const POLL_INTERVAL = 3000
// 页面隐藏超过此时间，回来时主动查一次（避免后台 throttle 导致状态延迟）
const HIDDEN_RESYNC_THRESHOLD = 60 * 1000

// productId → pricingIndex（与 server-side PRODUCT_MAP 保持一致）
const PRODUCT_TO_INDEX = {
  'starter-basic': 1,
  'starter-pro': 2,
  'starter-premium': 3,
  'clipper-pro': 'clipper-pro'
}

// 知行OS 美元定价配置 (Creem 国际结算)
const ZHIXING_USD_PRICES = {
  'starter-basic': 89,
  'starter-pro': 119,
  'starter-premium': 129,
  'clipper-pro': 39
}

// 国内外常见邮箱后缀
const COMMON_EMAIL_DOMAINS = [
  '@qq.com',
  '@163.com',
  '@gmail.com',
  '@outlook.com',
  '@foxmail.com',
  '@126.com',
  '@icloud.com',
  '@hotmail.com',
  '@sina.com',
  '@aliyun.com'
]

/**
 * 支付弹窗组件
 * 状态机：CLOSED → FORM → LOADING → QR_CODE → POLLING → SUCCESS | FAILED
 * @param {Object} props
 * @param {boolean} props.visible - 控制弹窗显示/隐藏
 * @param {Function} props.onClose - 关闭弹窗回调
 * @param {string} props.productId - 商品 ID（'starter-basic' | 'starter-pro' | 'starter-premium'）
 * @param {string} [props.initialChannel] - 默认通道 ('wechat' | 'creem')
 */
export default function PayModal({
  visible,
  onClose,
  productId,
  defaultProductId,
  initialChannel,
  initialStep = 'FORM',
  initialEmail = '',
  initialOrderId = '',
  NOTION_CONFIG,
  config: propConfig
}) {
  const config = propConfig || NOTION_CONFIG || CONFIG
  const { lang, isEn, t } = useStarterLang()
  const currentProductId = productId || defaultProductId || 'starter-pro'
  const pricingIndex = PRODUCT_TO_INDEX[currentProductId] || 2

  const defaultChannel = initialChannel || (isEn ? 'creem' : 'wechat')
  const [step, setStep] = useState(initialStep || 'FORM')
  const [payChannel, setPayChannel] = useState(defaultChannel)
  const [productName, setProductName] = useState('')
  const [price, setPrice] = useState(0)
  const [formData, setFormData] = useState({ name: '', email: '', discountCode: '' })
  const [discountStatus, setDiscountStatus] = useState('IDLE') // 'IDLE' | 'CHECKING' | 'VALID' | 'INVALID'
  const [discountAmount, setDiscountAmount] = useState(0)
  const [discountMsg, setDiscountMsg] = useState('')
  const [appliedCode, setAppliedCode] = useState('')
  const [emailPrefix, setEmailPrefix] = useState('')
  const [emailSuffix, setEmailSuffix] = useState('@qq.com')
  const [customDomain, setCustomDomain] = useState('')
  const [orderInfo, setOrderInfo] = useState(null)
  const [error, setError] = useState('')
  const [qrcodeUrl, setQrcodeUrl] = useState('')
  const canvasRef = useRef(null)
  const pollingTimerRef = useRef(null)
  const pollingStartTimeRef = useRef(null)
  const currentOutTradeNoRef = useRef(null)
  const hiddenSinceRef = useRef(null)

  // 计算最终完整的邮箱地址
  const getCalculatedEmail = (prefixVal = emailPrefix, suffixVal = emailSuffix, customVal = customDomain) => {
    const p = (prefixVal || '').trim()
    if (!p) return ''
    if (p.includes('@')) return p
    if (suffixVal === 'custom') {
      const d = (customVal || '').trim().replace(/^@/, '')
      return d ? `${p}@${d}` : p
    }
    return `${p}${suffixVal}`
  }

  // 邮箱账号/前缀变更处理（支持智能识别粘贴的完整邮箱）
  const handleEmailPrefixChange = (e) => {
    const val = e.target.value
    setEmailPrefix(val)
    if (val.includes('@')) {
      const [prefix, domainPart] = val.split('@')
      const fullDomain = `@${domainPart}`
      if (COMMON_EMAIL_DOMAINS.includes(fullDomain)) {
        setEmailSuffix(fullDomain)
      } else if (domainPart) {
        setEmailSuffix('custom')
        setCustomDomain(domainPart)
      }
      setFormData(prev => ({ ...prev, email: val }))
    } else {
      const combined = emailSuffix === 'custom'
        ? (customDomain ? `${val}@${customDomain.replace(/^@/, '')}` : val)
        : `${val}${emailSuffix}`
      setFormData(prev => ({ ...prev, email: combined }))
    }
  }

  // 邮箱后缀下拉选择变更
  const handleEmailSuffixChange = (suffix) => {
    setEmailSuffix(suffix)
    const combined = suffix === 'custom'
      ? (customDomain ? `${emailPrefix}@${customDomain.replace(/^@/, '')}` : emailPrefix)
      : `${emailPrefix}${suffix}`
    setFormData(prev => ({ ...prev, email: combined }))
  }

  // 自定义域名变更
  const handleCustomDomainChange = (val) => {
    const clean = val.replace(/^@/, '')
    setCustomDomain(clean)
    setFormData(prev => ({ ...prev, email: `${emailPrefix}@${clean}` }))
  }

  // 预核验指定优惠码（直连 /api/pay/verify-discount，不执行 Redis NX 锁）
  const verifySpecificCode = async (rawCode) => {
    const trimmed = (rawCode || '').trim()
    if (!trimmed) {
      setDiscountStatus('IDLE')
      setDiscountAmount(0)
      setDiscountMsg('')
      setAppliedCode('')
      return
    }

    setDiscountStatus('CHECKING')
    setDiscountMsg('')

    try {
      const resp = await fetch('/api/pay/verify-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed })
      })
      const json = await resp.json()

      if (json.success && json.valid) {
        setDiscountStatus('VALID')
        setDiscountAmount(json.amount || 0)
        setDiscountMsg(
          payChannel === 'creem' || isEn
            ? (isEn
                ? `✅ Applied promo code [${json.code}]: 10% OFF ($${Math.round((ZHIXING_USD_PRICES[currentProductId] || 119) * 0.1)} savings)`
                : `✅ 已应用优惠码 [${json.code}]：享 9 折特惠 (立省 $${Math.round((ZHIXING_USD_PRICES[currentProductId] || 119) * 0.1)})`)
            : `✅ 已应用优惠码 [${json.code}]：立减 ¥${(json.amount || 0).toFixed(2)}`
        )
        setAppliedCode(json.code)
      } else {
        setDiscountStatus('INVALID')
        setDiscountAmount(0)
        setDiscountMsg(isEn ? '❌ Invalid or expired promo code' : `❌ ${json.error || '优惠码无效或已被使用'}`)
        setAppliedCode('')
      }
    } catch (err) {
      setDiscountStatus('INVALID')
      setDiscountAmount(0)
      setDiscountMsg(isEn ? '❌ Verification failed. Please check connection.' : '❌ 核验失败，请检查网络连接')
      setAppliedCode('')
    }
  }

  // 优惠码输入变更处理（修改文字时自动重置核验状态）
  const handleDiscountCodeChange = (e) => {
    const val = e.target.value
    setFormData(prev => ({ ...prev, discountCode: val }))
    if (discountStatus !== 'IDLE') {
      setDiscountStatus('IDLE')
      setDiscountAmount(0)
      setDiscountMsg('')
      setAppliedCode('')
    }
  }

  // 成功状态动态配置（支持图片与描述说明，分档优先，自动继承全局，英文态自适应优化）
  const configuredSuccessImage =
    siteConfig(`STARTER_PRICING_${pricingIndex}_PAY_SUCCESS_IMAGE`, null, config) ||
    siteConfig('STARTER_PAY_SUCCESS_IMAGE', null, config)
  const isDefaultSuccessImage =
    !configuredSuccessImage || configuredSuccessImage === '/images/starter/wechat-qr.png'
  const successImage = isEn
    ? (isDefaultSuccessImage ? null : configuredSuccessImage)
    : (configuredSuccessImage || '/images/starter/wechat-qr.png')

  const configuredSuccessNote =
    siteConfig(`STARTER_PRICING_${pricingIndex}_PAY_SUCCESS_NOTE`, null, config) ||
    siteConfig('STARTER_PAY_SUCCESS_NOTE', null, config)
  const containsChinese = Boolean(configuredSuccessNote && /[\u4e00-\u9fa5]/.test(configuredSuccessNote))
  const isDefaultSuccessNote =
    !configuredSuccessNote ||
    (isEn && containsChinese) ||
    configuredSuccessNote === '通常 1~3 分钟内送达（如未收到请检查垃圾箱）。扫码添加微信获取售后答疑与支持。' ||
    configuredSuccessNote === '通常 1~3 分钟内自动发送至邮箱（如未收到请检查垃圾箱）。如有任何使用疑问，欢迎扫码添加微信沟通。'

  const successNote = isEn && isDefaultSuccessNote
    ? t(
        'payModal.successNote',
        'Usually delivered to your email in 1~3 minutes (please check your spam folder if not received). For questions or support, feel free to reply directly to the delivery email.'
      )
    : (configuredSuccessNote || t('payModal.successNote', '通常 1~3 分钟内送达（如未收到请检查垃圾箱）。扫码添加微信获取售后答疑与支持。'))

  // 优惠与学生特惠配置（支持 Notion 一站式 JSON 配置 与 历史独立字段兼容）
  const rawDiscountJson =
    siteConfig('STARTER_DISCOUNT_CONFIG', null, config) ||
    siteConfig('STARTER_DISCOUNT_BANNER', null, config)

  let modalDiscountCode = siteConfig('STARTER_DISCOUNT_CODE', '', config)
  let modalDiscountAmount = siteConfig('STARTER_DISCOUNT_AMOUNT', '30', config)
  let modalStudentEnable = siteConfig('STARTER_STUDENT_DISCOUNT_ENABLE', true, config)
  let modalStudentAmount = siteConfig('STARTER_STUDENT_DISCOUNT_AMOUNT', '80', config)
  let modalStudentUrl = siteConfig(
    'STARTER_STUDENT_DISCOUNT_URL',
    'https://way.one2agi.com/xsrz',
    config
  )
  let modalStudentNote = siteConfig(
    'STARTER_STUDENT_DISCOUNT_NOTE',
    '认证获取一次性专属优惠码',
    config
  )

  if (rawDiscountJson) {
    try {
      let cleaned = typeof rawDiscountJson === 'string' ? rawDiscountJson.trim() : rawDiscountJson
      if (typeof cleaned === 'string') {
        cleaned = cleaned.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
        cleaned = JSON.parse(cleaned)
      }
      if (cleaned && typeof cleaned === 'object') {
        if (cleaned.code !== undefined) modalDiscountCode = cleaned.code
        if (cleaned.discountCode !== undefined) modalDiscountCode = cleaned.discountCode
        if (cleaned.amount !== undefined) modalDiscountAmount = String(cleaned.amount)
        if (cleaned.studentEnable !== undefined) modalStudentEnable = Boolean(cleaned.studentEnable)
        if (cleaned.studentAmount !== undefined) modalStudentAmount = String(cleaned.studentAmount)
        if (cleaned.studentUrl !== undefined) modalStudentUrl = cleaned.studentUrl
        if (cleaned.url !== undefined) modalStudentUrl = cleaned.url
        if (cleaned.studentNote) modalStudentNote = cleaned.studentNote
      }
    } catch (e) {
      console.warn('[PayModal] Failed to parse STARTER_DISCOUNT_CONFIG JSON:', e)
    }
  }

  const renderHighlightedModalNote = text => {
    if (!text) return null
    const parts = text.split(/(「[^」]+」|FAIZE-WY|【[^】]+】)/i)
    return parts.map((part, i) => {
      if (part.startsWith('「') && part.endsWith('」')) {
        const cleanName = part.slice(1, -1)
        return (
          <strong
            key={i}
            className='font-bold text-emerald-600 dark:text-emerald-400 select-all hover:underline cursor-text'>
            {cleanName}
          </strong>
        )
      }
      if (part.toUpperCase() === 'FAIZE-WY') {
        return (
          <strong
            key={i}
            className='font-bold text-emerald-600 dark:text-emerald-400 select-all hover:underline cursor-text'>
            {part}
          </strong>
        )
      }
      return part
    })
  }

  // 根据 productId 加载商品信息
  useEffect(() => {
    if (visible && currentProductId) {
      if (currentProductId === 'clipper-pro') {
        setProductName(isEn ? 'one2notion Clipper Lifetime' : 'one2notion 剪藏永久版')
        setPrice(139)
        return
      }
      const index = PRODUCT_TO_INDEX[currentProductId]
      if (!index) return
      const rawName = siteConfig(`STARTER_PRICING_${index}_TITLE`, '', config)
      const isDefaultName =
        !rawName ||
        rawName === '行动先锋版' ||
        rawName === '超级个体版' ||
        rawName === '私享进化版' ||
        rawName === 'Action Pioneer' ||
        rawName === 'Solopreneur Pro' ||
        rawName === 'Evolution Elite'

      const name = isDefaultName
        ? t(
            `pricing.plan${index}.title`,
            isEn
              ? (index === 1 ? 'Action Pioneer' : index === 2 ? 'Solopreneur Pro' : 'Evolution Elite')
              : (index === 1 ? '行动先锋版' : index === 2 ? '超级个体版' : '私享进化版')
          )
        : rawName

      const priceVal = parseFloat(siteConfig(`STARTER_PRICING_${index}_PRICE`, '0', config))
      setProductName(name || '')
      setPrice(priceVal || 0)

      if (typeof window !== 'undefined') {
        const storedEmail = localStorage.getItem('one2notion_email')
        if (storedEmail && storedEmail.includes('@')) {
          setEmailPrefix(storedEmail)
          setFormData(prev => ({ ...prev, email: storedEmail }))
        }
      }
    }
  }, [visible, currentProductId, config, isEn, t])

  // 同步外部传入的默认渠道与初始步骤及预填邮箱以及语言联动
  useEffect(() => {
    if (visible) {
      setPayChannel(initialChannel || (isEn ? 'creem' : 'wechat'))
      if (initialStep) {
        setStep(initialStep)
      }
      if (initialEmail && initialEmail.includes('@')) {
        setEmailPrefix(initialEmail)
        setFormData(prev => ({ ...prev, email: initialEmail }))
      }
    }
  }, [visible, initialChannel, initialStep, initialEmail, isEn])

  // 语言变更时自动同步支付通道（如果未显式锁定 initialChannel）
  useEffect(() => {
    if (!initialChannel) {
      setPayChannel(isEn ? 'creem' : 'wechat')
    }
  }, [isEn, initialChannel])

  const isCreem = payChannel === 'creem'
  const configuredUsdPrice =
    typeof pricingIndex === 'number'
      ? parseFloat(siteConfig(`STARTER_PRICING_${pricingIndex}_USD_PRICE`, null, config))
      : null
  const activeUsdPrice =
    configuredUsdPrice && !isNaN(configuredUsdPrice)
      ? configuredUsdPrice
      : (ZHIXING_USD_PRICES[currentProductId] || 119)
  const activeUsdDiscount = discountStatus === 'VALID' ? Math.round(activeUsdPrice * 0.1) : 0
  const finalPriceUsd = Math.max(1, activeUsdPrice - activeUsdDiscount)
  const finalPriceCny = Math.max(0.01, price - (discountStatus === 'VALID' ? discountAmount : 0))

  // 清理轮询定时器 + visibility 监听
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面隐藏，记录隐藏时间
        hiddenSinceRef.current = Date.now()
      } else if (hiddenSinceRef.current && currentOutTradeNoRef.current) {
        // 页面恢复，如果隐藏超过阈值则主动查一次
        const hiddenDuration = Date.now() - hiddenSinceRef.current
        hiddenSinceRef.current = null
        if (hiddenDuration > HIDDEN_RESYNC_THRESHOLD) {
          // 立即触发一次轮询（不等下个 interval tick）
          checkOrderStatus(currentOutTradeNoRef.current)
        }
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearPollingState()
    }
  }, [])

  // 渲染二维码
  useEffect(() => {
    if (qrcodeUrl && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, qrcodeUrl, {
        width: 200,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' }
      })
    }
  }, [qrcodeUrl])

  /**
   * 清理轮询相关的 ref（interval + startTime + outTradeNo）。
   * 单一来源：handleClose、unmount effect、stopPolling 都调它，
   * 避免 4 个 ref 各自手动 clear 导致漏改。
   */
  const clearPollingState = () => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current)
      pollingTimerRef.current = null
    }
    pollingStartTimeRef.current = null
    currentOutTradeNoRef.current = null
  }

  /**
   * 查询一次订单状态，根据返回切到 SUCCESS / FAILED。
   * pollOnce 与 setInterval 回调都调它，避免重复 fetch + 重复判断。
   * @param {string} outTradeNo
   */
  const checkOrderStatus = async (outTradeNo) => {
    try {
      const resp = await fetch(`/api/pay/query-order?outTradeNo=${outTradeNo}`)
      const json = await resp.json()
      if (json.data?.status === 'paid') {
        stopPolling('SUCCESS', null)
      } else if (json.data?.status === 'closed') {
        stopPolling('FAILED', '订单已超时关闭，请重新购买')
      }
    } catch (err) {
      // 网络抖动：忽略，下次 interval tick 再查
    }
  }

  /**
   * 停止轮询并切状态
   * @param {string} nextStep - 'SUCCESS' | 'FAILED'
   * @param {string|null} errMsg
   */
  const stopPolling = (nextStep, errMsg) => {
    clearPollingState()
    if (errMsg) setError(errMsg)
    setStep(nextStep)
  }

  /**
   * 提交表单创建订单
   * @param {React.FormEvent} e - 表单提交事件
   */
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const finalEmail = getCalculatedEmail()
    if (!finalEmail || !finalEmail.includes('@') || !finalEmail.includes('.')) {
      setError(isEn ? 'Please enter a valid email address.' : '请输入有效的接收发货邮箱地址')
      return
    }

    setFormData(prev => ({ ...prev, email: finalEmail }))
    setStep('LOADING')

    const ref = typeof window !== 'undefined' ? localStorage.getItem('one2notion_ref') || '' : ''
    const uid = typeof window !== 'undefined' ? localStorage.getItem('one2notion_uid') || '' : ''
    const code = typeof window !== 'undefined' ? localStorage.getItem('one2notion_code') || '' : ''

    if (payChannel === 'creem') {
      try {
        const resp = await fetch('/api/pay/creem-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan: currentProductId,
            email: finalEmail,
            name: formData.name || (isEn ? 'LifeOS Buyer' : 'Zhixing Buyer'),
            referralCode: formData.discountCode || ref,
            ref,
            uid,
            code
          })
        })

        const json = await resp.json()
        if (!json.success || !json.checkoutUrl) {
          setError(
            isEn
              ? (json.error || 'Failed to launch checkout. Please try again.')
              : (json.error || 'Creem 国际收银台唤起失败，请重试')
          )
          setStep('FORM')
          return
        }
        if (json.discountDegraded) {
          console.warn('[PayModal] Notice: Promo code not applicable to global checkout. Proceeding with standard pricing.')
        }
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              'creem_checkout_pending',
              JSON.stringify({
                plan: currentProductId,
                email: finalEmail,
                name: formData.name || '',
                timestamp: Date.now()
              })
            )
          } catch (_) {}
        }
        window.location.href = json.checkoutUrl
      } catch (err) {
        setError(isEn ? 'Network connection error. Please try again.' : '网络连接异常，请重试')
        setStep('FORM')
      }
      return
    }

    try {
      const resp = await fetch('/api/pay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          email: finalEmail,
          productId: currentProductId,
          ref,
          uid,
          code
        })
      })

      const json = await resp.json()

      if (!json.success) {
        setError(json.error || (isEn ? 'Failed to create order.' : '订单创建失败'))
        setStep('FAILED')
        return
      }

      setOrderInfo(json.data)
      setQrcodeUrl(json.data.qrcode)
      setStep('QR_CODE')

      // 开始轮询
      startPolling(json.data.outTradeNo)
    } catch (err) {
      setError(isEn ? 'Network error. Please try again.' : '网络错误，请重试')
      setStep('FAILED')
    }
  }

  /**
   * 开始轮询订单状态（带超时保护）
   * @param {string} outTradeNo - 订单号
   */
  const startPolling = (outTradeNo) => {
    setStep('POLLING')
    pollingStartTimeRef.current = Date.now()
    currentOutTradeNoRef.current = outTradeNo
    pollingTimerRef.current = setInterval(async () => {
      // 超时检查：避免用户关 tab 离开后无限轮询
      if (Date.now() - pollingStartTimeRef.current > MAX_POLL_DURATION) {
        stopPolling('FAILED', '支付超时，请重新创建订单')
        return
      }
      await checkOrderStatus(outTradeNo)
    }, POLL_INTERVAL)
  }

  /**
   * 关闭弹窗并重置状态
   */
  const handleClose = () => {
    clearPollingState()
    setStep('FORM')
    setFormData({ name: '', email: '', discountCode: '' })
    setEmailPrefix('')
    setCustomDomain('')
    setDiscountStatus('IDLE')
    setDiscountAmount(0)
    setDiscountMsg('')
    setAppliedCode('')
    setOrderInfo(null)
    setError('')
    setQrcodeUrl('')
    onClose()
  }

  if (!visible) return null

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md transition-all duration-300 animate-fadeIn'>
      <div className='relative w-full max-w-[414px] rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200/90 dark:border-white/10 p-5 sm:p-6 shadow-2xl shadow-slate-900/30 dark:shadow-black/80 transition-all duration-300 overflow-hidden'>
        {/* 顶部环境微光 */}
        <div className='absolute top-0 right-0 w-48 h-48 bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-3xl pointer-events-none' />
        <div className='absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/10 dark:purple-600/10 rounded-full blur-3xl pointer-events-none' />

        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          aria-label='关闭弹窗'
          className='absolute right-4 top-4 w-6 h-6 rounded-full flex items-center justify-center bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer z-20'>
          <svg className='w-3 h-3' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M6 18L18 6M6 6l12 12' />
          </svg>
        </button>

        {/* 头部信息 */}
        <div className='relative z-10 mb-4'>
          <div className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200/80 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 text-[11px] font-bold uppercase tracking-wider mb-1.5'>
            <span>{t('payModal.badge', '⚡ 官方正版授权 · 终身买断')}</span>
          </div>
          <h3 className='text-xl sm:text-[23px] font-black text-slate-900 dark:text-white tracking-tight'>
            {productName
              ? (isEn ? `Get ${productName}` : `获取 ${productName}`)
              : t('payModal.title', '获取知行OS').replace('{name}', isEn ? 'LifeOS' : '知行OS')}
          </h3>
          <p className='text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed'>
            {t('payModal.desc', '支付完成后，知行OS 模板链接与专属教程将立即自动发送至您的邮箱。')}
          </p>
        </div>

        {/* FORM 状态 */}
        {step === 'FORM' && (
          <form onSubmit={handleSubmit} className='relative z-10 space-y-3'>
            {currentProductId === 'clipper-pro' && (
              <div className='p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-800/40 text-[11px] flex flex-col gap-1.5'>
                {typeof window !== 'undefined' && localStorage.getItem('one2notion_code') && (
                  <div className='flex items-center justify-between'>
                    <span className='text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1'>
                      <span>🔑</span>
                      <span>剪藏授权专属码:</span>
                    </span>
                    <span className='font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-100/70 dark:bg-blue-900/50 px-1.5 py-0.5 rounded'>
                      {localStorage.getItem('one2notion_code')}
                    </span>
                  </div>
                )}
                {typeof window !== 'undefined' && localStorage.getItem('one2notion_email') && (
                  <div className='flex items-center justify-between text-slate-600 dark:text-slate-300'>
                    <span className='font-medium flex items-center gap-1'>
                      <span>🔗</span>
                      <span>绑定的 Notion 账号:</span>
                    </span>
                    <span className='font-mono text-slate-800 dark:text-slate-200 font-semibold'>
                      {localStorage.getItem('one2notion_email')}
                    </span>
                  </div>
                )}
                <div className='text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5'>
                  💡 支付成功后将自动激活该专属码与 Notion 账号，回到扩展直接使用。
                </div>
              </div>
            )}

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1'>
                {t('payModal.nameLabel', isEn ? 'Your Name' : '您的姓名 / 称呼')} <span className='text-rose-500'>*</span>
              </label>
              <input
                type='text'
                required
                maxLength={50}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className='w-full rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all'
                placeholder={t('payModal.namePlaceholder', isEn ? 'e.g. Alex / Creator' : '例如：Alex / 碳基玩家')}
              />
            </div>

            <div>
              <div className='flex items-center justify-between mb-1'>
                <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  {t('payModal.emailLabel', isEn ? 'Delivery Email' : '接收发货邮箱')} <span className='text-rose-500'>*</span>
                </label>
                {emailPrefix.trim() && !emailPrefix.includes('@') && emailSuffix !== 'custom' && (
                  <span className='text-[10.5px] font-mono text-slate-500 dark:text-slate-400'>
                    {isEn ? 'Delivering to: ' : '发货至：'}<b className='text-blue-600 dark:text-blue-400'>{emailPrefix}{emailSuffix}</b>
                  </span>
                )}
              </div>

              <div className='flex items-stretch rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 overflow-hidden focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all'>
                {/* 邮箱前缀/账号输入框 */}
                <input
                  type='text'
                  required
                  value={emailPrefix}
                  onChange={handleEmailPrefixChange}
                  className='flex-1 min-w-0 bg-transparent px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none font-mono'
                  placeholder={t('payModal.emailPlaceholder', isEn ? 'Enter your email for instant delivery' : '输入邮箱账号，请核对邮箱')}
                />

                {/* 自定义域名模式 */}
                {emailSuffix === 'custom' ? (
                  <div className='flex items-center border-l border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.06] pl-2 pr-1'>
                    <span className='text-xs font-bold text-slate-500 dark:text-slate-400 font-mono'>@</span>
                    <input
                      type='text'
                      required
                      value={customDomain}
                      onChange={(e) => handleCustomDomainChange(e.target.value)}
                      placeholder={t('payModal.customDomainPlaceholder', '域名.com')}
                      className='w-20 sm:w-24 bg-transparent px-1.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none font-mono'
                    />
                    <button
                      type='button'
                      onClick={() => handleEmailSuffixChange('@qq.com')}
                      className='p-1 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer'
                      title={isEn ? 'Back to common domains' : '返回常用邮箱'}>
                      <svg className='w-3 h-3' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M6 18L18 6M6 6l12 12' />
                      </svg>
                    </button>
                  </div>
                ) : (
                  /* 常用邮箱后缀下拉选择 */
                  <div className='relative flex items-center border-l border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.06] hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors'>
                    <select
                      value={emailSuffix}
                      onChange={(e) => handleEmailSuffixChange(e.target.value)}
                      aria-label={isEn ? 'Select email domain' : '选择邮箱后缀'}
                      className='appearance-none bg-transparent pl-2.5 pr-6 py-2 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer'>
                      <option value='@qq.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@qq.com</option>
                      <option value='@163.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@163.com</option>
                      <option value='@gmail.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@gmail.com</option>
                      <option value='@outlook.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@outlook.com</option>
                      <option value='@foxmail.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@foxmail.com</option>
                      <option value='@126.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@126.com</option>
                      <option value='@icloud.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@icloud.com</option>
                      <option value='@hotmail.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@hotmail.com</option>
                      <option value='@sina.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@sina.com</option>
                      <option value='@aliyun.com' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>@aliyun.com</option>
                      <option value='custom' className='bg-white dark:bg-slate-900 text-slate-900 dark:text-white'>{isEn ? '+ Custom Domain' : '+ 其他自定义'}</option>
                    </select>
                    <div className='pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500'>
                      <svg className='w-3 h-3' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M19 9l-7 7-7-7' />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1'>
                {t('payModal.discountLabel', isEn ? 'Discount Code' : '优惠码')} <span className='text-slate-400 font-normal'>{t('payModal.discountOptional', isEn ? '(Optional)' : '(选填)')}</span>
              </label>
              <div className='flex items-stretch gap-2'>
                <input
                  type='text'
                  value={formData.discountCode}
                  onChange={handleDiscountCodeChange}
                  className='flex-1 min-w-0 rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all uppercase font-mono'
                  placeholder={t('payModal.discountPlaceholder', isEn ? 'Enter promo code if available' : '如有早鸟优惠码请输入')}
                />
                <button
                  type='button'
                  onClick={() => verifySpecificCode(formData.discountCode)}
                  disabled={!formData.discountCode.trim() || discountStatus === 'CHECKING' || discountStatus === 'VALID'}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    discountStatus === 'VALID'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 cursor-default'
                      : discountStatus === 'CHECKING'
                      ? 'bg-slate-200 dark:bg-white/10 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed'
                  }`}>
                  {discountStatus === 'CHECKING' ? t('payModal.verifyingBtn', isEn ? 'Checking...' : '核验中...') : discountStatus === 'VALID' ? t('payModal.appliedBtn', isEn ? '✓ Applied' : '✓ 已应用') : t('payModal.verifyBtn', isEn ? 'Apply' : '核验')}
                </button>
              </div>

              {/* 核验状态文字反馈 */}
              {discountMsg && (
                <div className={`mt-1 text-[11px] font-medium ${discountStatus === 'VALID' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                  {discountStatus === 'VALID' && isCreem
                    ? (isEn ? `✅ Promo code [${appliedCode || formData.discountCode}] applied: 10% OFF (-$${activeUsdDiscount})` : `✅ 已应用优惠码 [${appliedCode || formData.discountCode}]：享 9 折优惠 (立减 $${activeUsdDiscount})`)
                    : discountMsg}
                </div>
              )}

              {/* 弹窗内快捷提示：通用码自动填入 + 学生指引 */}
              {(() => {
                const effectiveModalCode = modalDiscountCode || (isEn ? 'ZHIXING10' : '')
                const showModalStudent = modalStudentEnable && !isEn
                if (!effectiveModalCode && !showModalStudent) return null

                return (
                  <div className='mt-1.5 space-y-0.5 text-[10.5px] text-slate-600 dark:text-slate-400'>
                    {effectiveModalCode && (
                      <div className='flex items-center gap-1'>
                        <span>{isEn ? '🎁 Limited Offer: ' : '🎁 限时特惠：'}</span>
                        <button
                          type='button'
                          onClick={() => {
                            setFormData({
                              ...formData,
                              discountCode: effectiveModalCode
                            })
                            verifySpecificCode(effectiveModalCode)
                          }}
                          className='inline-flex items-center gap-0.5 font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer'>
                          {isEn ? `Click to auto-fill [${effectiveModalCode}]` : `点击自动填入 [${effectiveModalCode}]`}
                          {isCreem
                            ? (isEn ? ` (10% OFF / -$${Math.round(activeUsdPrice * 0.1)})` : ` (享 9 折 / 立减 $${Math.round(activeUsdPrice * 0.1)})`)
                            : modalDiscountAmount
                              ? ` (立减 ¥${String(modalDiscountAmount).replace(/[^0-9.]/g, '')})`
                              : ''}
                        </button>
                      </div>
                    )}
                    {showModalStudent && (
                      <div className='flex items-center justify-between gap-1 leading-snug text-[10.5px] text-slate-500 dark:text-slate-400 pt-0.5'>
                        <div className='flex items-center gap-1 overflow-hidden'>
                          <span className='shrink-0 font-bold text-slate-700 dark:text-slate-300'>
                            {isEn ? '🚀 Youth Grant: ' : '🚀 青年启航：'}
                          </span>
                          <span className='truncate'>
                            {modalStudentNote === '认证获取一次性专属优惠码' && isEn
                              ? 'Verify student status for an exclusive 10% discount'
                              : modalStudentNote}
                          </span>
                          {isCreem ? (
                            <span className='font-bold text-blue-600 dark:text-blue-400 shrink-0'>
                              {isEn ? '(10% OFF Exclusive)' : '(享 9 折专属优惠)'}
                            </span>
                          ) : modalStudentAmount ? (
                            <span className='font-bold text-blue-600 dark:text-blue-400 shrink-0'>
                              (立减 ¥{String(modalStudentAmount).replace(/[^0-9.]/g, '')})
                            </span>
                          ) : null}
                        </div>
                        <a
                          href={modalStudentUrl || 'https://way.one2agi.com/xsrz'}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='text-blue-600 dark:text-blue-400 font-semibold hover:underline shrink-0 ml-1'>
                          {isEn ? 'View Verification →' : '查看认证流程 →'}
                        </a>
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* 订单明细小卡片 */}
            <div className='rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/5 p-3 text-[11px] space-y-1.5 text-slate-700 dark:text-slate-300'>
              <div className='flex justify-between items-center'>
                <span>{t('payModal.selectedPlan', isEn ? 'Selected Edition' : '所选版本')}</span>
                <span className='font-bold text-slate-900 dark:text-white'>{productName}</span>
              </div>
              <div className='flex justify-between items-center'>
                <span>{t('payModal.settlement', isEn ? 'Payment Method' : '结算方式')}</span>
                <span className='font-bold text-blue-600 dark:text-blue-400'>
                  {isCreem
                    ? (isEn ? '🌐 Global Credit Card / Creem (USD)' : '🌐 国际信用卡 / Creem (USD)')
                    : (isEn ? '🇨🇳 WeChat Pay (CNY)' : '🇨🇳 微信支付 (CNY)')}
                </span>
              </div>
              {discountStatus === 'VALID' && (
                <>
                  <div className='flex justify-between items-center text-slate-500 dark:text-slate-400'>
                    <span>{t('payModal.originalPrice', isEn ? 'Regular Price' : '官方原价')}</span>
                    <span className='line-through'>{isCreem ? `$${activeUsdPrice}` : `¥${price.toFixed(2)}`}</span>
                  </div>
                  <div className='flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-bold'>
                    <span>{t('payModal.discountAmount', isEn ? 'Discount' : '优惠立减')} ({appliedCode})</span>
                    <span>-{isCreem ? `$${activeUsdDiscount}` : `¥${discountAmount.toFixed(2)}`}</span>
                  </div>
                </>
              )}
              <div className='flex justify-between items-center pt-1.5 border-t border-slate-200/60 dark:border-white/5'>
                <span>{t('payModal.totalPayable', isEn ? 'Total Due (Lifetime)' : '应付总计 (终身买断)')}</span>
                <span className='text-sm font-black text-blue-600 dark:text-blue-400'>
                  {isCreem ? `$${finalPriceUsd}` : `¥${finalPriceCny.toFixed(2)}`}
                </span>
              </div>
              <div className='pt-1 border-t border-slate-200/60 dark:border-white/5 text-[10px] text-slate-500 dark:text-slate-400 leading-normal'>
                ℹ️ {t('payModal.notice', isEn ? 'Notice: LifeOS is a digital virtual asset containing Notion templates and workflows. Due to immediate duplication access, purchases are non-refundable once delivered.' : '购买须知：知行OS 为数字化虚拟商品，包含 Notion 模板架构与自动化工作流，一经发货复制概不支持退款，请确认后下单。')}
              </div>
            </div>

            {/* 表单错误提示横幅 */}
            {error && (
              <div className='p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-1.5'>
                <span className='shrink-0'>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type='submit'
              className='w-full py-3 px-5 rounded-xl font-bold text-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25 border border-blue-400/30 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-1.5 cursor-pointer'>
              {isCreem ? (
                <span>
                  {t('payModal.payBtnCreem', isEn ? 'Proceed to Secure Checkout (${price})' : '前往 Creem 安全支付 (${price})').replace('{price}', finalPriceUsd)}
                </span>
              ) : (
                <span>
                  {t('payModal.payBtnWechat', isEn ? 'Pay ¥{price}' : '立即支付 ¥{price}').replace('{price}', finalPriceCny.toFixed(2))}
                </span>
              )}
              <svg className='w-3.5 h-3.5' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M14 5l7 7m0 0l-7 7m7-7H3' />
              </svg>
            </button>

            {/* 信任声明 */}
            <div className='pt-1 flex flex-wrap items-center justify-center gap-2.5 text-[10.5px] text-slate-600 dark:text-slate-400 font-medium'>
              <span className='flex items-center gap-1'>{isCreem ? t('payModal.trustCreem', '🔒 Creem 官方安全收银') : t('payModal.trustWechat', '🔒 微信官方支付')}</span>
              <span>·</span>
              <span className='flex items-center gap-1'>{t('payModal.trustInstant', '⚡ 即刻自动发货')}</span>
              <span>·</span>
              <span className='flex items-center gap-1'>{t('payModal.trustDigital', '📦 数字产品')}</span>
            </div>
          </form>
        )}

        {/* LOADING 状态 */}
        {step === 'LOADING' && (
          <div className='relative z-10 py-10 text-center space-y-3.5'>
            <div className='mx-auto h-11 w-11 animate-spin rounded-full border-3 border-blue-600 border-t-transparent'></div>
            <p className='text-sm font-semibold text-slate-700 dark:text-slate-300'>
              {isCreem
                ? t('payModal.loadingCreem', '正在前往 Creem 国际收银台，请稍候...')
                : t('payModal.loadingTitle', '正在生成安全支付订单，请稍候...')}
            </p>
          </div>
        )}

        {/* QR_CODE / POLLING 状态 */}
        {(step === 'QR_CODE' || step === 'POLLING') && (
          <div className='relative z-10 text-center space-y-3.5'>
            <div className='inline-block p-3.5 rounded-2xl bg-white shadow-md border border-slate-200/80 mx-auto'>
              <canvas ref={canvasRef} className='mx-auto'></canvas>
            </div>
            
            <div>
              <p className='text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2'>
                <span className='flex h-2 w-2 rounded-full bg-emerald-500 animate-ping' />
                <span>{t('payModal.qrScan', '请使用微信 App 扫码完成支付')}</span>
              </p>
              <p className='text-xs text-slate-600 dark:text-slate-400 mt-1'>
                {t('payModal.qrAutoRedirect', '支付成功后页面将自动跳转，无需手动刷新')}
              </p>
            </div>

            {orderInfo && (
              <div className='rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/5 p-3.5 text-xs space-y-2 text-slate-600 dark:text-slate-300 text-left'>
                <div className='flex justify-between'>
                  <span className='text-slate-600 dark:text-slate-400 font-medium'>{t('payModal.orderNo', '订单单号')}</span>
                  <span className='font-mono text-slate-700 dark:text-slate-300'>{orderInfo.outTradeNo}</span>
                </div>
                {orderInfo.originalAmount !== orderInfo.amount && (
                  <>
                    <div className='flex justify-between'>
                      <span className='text-slate-600 dark:text-slate-400 font-medium'>{t('payModal.originalPrice', '官方原价')}</span>
                      <span>¥{orderInfo.originalAmount.toFixed(2)}</span>
                    </div>
                    <div className='flex justify-between text-emerald-600 dark:text-emerald-400 font-bold'>
                      <span>{t('payModal.discountAmount', '优惠立减')}</span>
                      <span>-¥{orderInfo.discountAmount.toFixed(2)}</span>
                    </div>
                  </>
                )}
                <div className='flex justify-between font-bold pt-2 border-t border-slate-200/60 dark:border-white/5'>
                  <span className='text-slate-900 dark:text-white'>{t('payModal.actualAmount', '实付金额')}</span>
                  <span className='text-blue-600 dark:text-blue-400 text-sm font-black'>¥{orderInfo.amount.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUCCESS 状态 */}
        {step === 'SUCCESS' && (
          <div className='relative z-10 py-5 text-center space-y-3 animate-fadeIn'>
            {/* 顶部已购版本微胶囊 */}
            <div className='inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold tracking-wide mb-1'>
              <span className='flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse' />
              <span>
                {productName
                  ? t('payModal.successBadge', isEn ? 'Purchased · {name}' : '已购买 · {name}').replace('{name}', productName)
                  : (isEn ? 'Payment Successful' : '支付成功 · 授权已生效')}
              </span>
            </div>

            {/* 主标题 */}
            <h4 className='text-2xl font-black text-slate-900 dark:text-white tracking-tight'>
              {t('payModal.successTitle', isEn ? '🎉 Payment Successful' : '🎉 支付成功')}
            </h4>

            {/* 发货提示与买家邮箱高亮 */}
            <div className='max-w-xs mx-auto'>
              {currentProductId === 'clipper-pro' ? (
                <p className='text-xs text-slate-600 dark:text-slate-300 leading-relaxed'>
                  {isEn
                    ? 'Clipper Pro license activated! Access details have been sent to:'
                    : '剪藏扩展永久 Pro 权限已自动激活！授权凭据已同步发送至：'}
                </p>
              ) : (
                <p className='text-xs text-slate-600 dark:text-slate-300 leading-relaxed'>
                  {t('payModal.successDesc', isEn ? 'Your template link and onboarding guide have been sent to:' : '模板链接与专属教程已自动发送至您的邮箱：')}
                </p>
              )}
              {(formData.email || initialEmail) && (
                <div className='my-1.5 py-1 px-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-500/30 text-blue-600 dark:text-blue-300 font-mono text-xs font-bold inline-block max-w-full truncate shadow-xs'>
                  📧 {formData.email || initialEmail}
                </div>
              )}
              {(initialOrderId || orderInfo?.outTradeNo) && (
                <div className='mt-1 text-[11px] text-slate-400 dark:text-slate-500 font-mono'>
                  {isEn ? 'Order ID: ' : '订单号: '}
                  <span className='select-all font-semibold text-slate-600 dark:text-slate-300'>
                    {initialOrderId || orderInfo?.outTradeNo}
                  </span>
                </div>
              )}
              {currentProductId === 'clipper-pro' && typeof window !== 'undefined' && localStorage.getItem('one2notion_code') && (
                <div className='mt-1 text-[11px] text-slate-500 dark:text-slate-400'>
                  {isEn ? 'Code: ' : '专属码: '}
                  <span className='font-mono font-bold text-blue-600 dark:text-blue-400'>{localStorage.getItem('one2notion_code')}</span>
                  {isEn ? ' · Ready to clip in extension' : ' · 回到扩展即可畅享无限制剪藏'}
                </div>
              )}
            </div>

            {/* 交付/售后图片卡片 (配置有图片时优雅居中展示) */}
            {successImage && (
              <div className='my-2 p-3 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 max-w-[260px] mx-auto shadow-inner transition-all'>
                <img
                  src={successImage}
                  alt={isEn ? 'Delivery & Support' : '交付与售后支持'}
                  className='w-28 h-28 sm:w-32 sm:h-32 object-contain mx-auto rounded-xl p-1 bg-white shadow-sm border border-slate-100 dark:border-white/5'
                />
                {successNote && (
                  <p className='text-[11.5px] text-slate-600 dark:text-slate-300 mt-2 font-medium leading-relaxed'>
                    {successNote}
                  </p>
                )}
              </div>
            )}

            {/* 未配置图片时，仅呈现优雅描述说明框 */}
            {!successImage && successNote && (
              <div className='my-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/5 text-xs text-slate-600 dark:text-slate-300 text-center leading-relaxed max-w-xs mx-auto'>
                {successNote}
              </div>
            )}

            {/* 确认关闭按钮 */}
            <div className='pt-1'>
              <button
                onClick={handleClose}
                className='w-full rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 py-3 px-6 text-sm font-bold shadow-md transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer'>
                {currentProductId === 'clipper-pro'
                  ? (isEn ? 'Done · Back to Extension' : '完成 · 返回使用扩展')
                  : t('payModal.successBtn', isEn ? 'Open My LifeOS' : '开启我的知行OS')}
              </button>
            </div>
          </div>
        )}

        {/* FAILED 状态 */}
        {step === 'FAILED' && (
          <div className='relative z-10 py-7 text-center space-y-3.5'>
            <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-500 text-2xl'>
              ✕
            </div>
            <h4 className='text-xl font-bold text-slate-900 dark:text-white'>
              {t('payModal.failedTitle', isEn ? 'Checkout Issue' : '订单处理遇到问题')}
            </h4>
            <p className='text-sm text-rose-500 max-w-xs mx-auto font-medium'>
              {error || t('payModal.failedDefault', isEn ? 'Network connection error. Please try again.' : '网络连接不稳定，请稍后重试')}
            </p>
            <button
              onClick={() => setStep('FORM')}
              className='mt-3 w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-white py-3.5 text-center text-sm font-bold shadow-md shadow-blue-500/25 transition-all'>
              {t('payModal.failedRetry', isEn ? 'Try Again' : '返回重新尝试')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}