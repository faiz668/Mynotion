import React, { useState, useEffect, useRef, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import {
  IconShieldCheck,
  IconBuildingBank,
  IconCreditCard,
  IconLock,
  IconEye,
  IconEyeOff,
  IconCopy,
  IconCheck,
  IconAlertTriangle,
  IconAlertCircle,
  IconWorld,
  IconArrowRight,
  IconRefresh,
  IconLoader2,
  IconSparkles,
  IconUser,
  IconMail,
  IconKey,
  IconClock,
  IconReceipt,
  IconInfoCircle,
  IconChevronDown,
  IconLogout,
  IconWallet,
  IconCoins,
  IconCash
} from '@tabler/icons-react'
import {
  validateIBAN,
  validateUSRoutingNumber,
  validateUKSortCode,
  validateAUBSB
} from '@/lib/bankValidators'
import { useGlobal } from '@/lib/global'
import ForgotPwdModal from '@/components/affiliate/modals/ForgotPwdModal'
import InitPwdModal from '@/components/affiliate/modals/InitPwdModal'
import ChangePwdModal from '@/components/affiliate/modals/ChangePwdModal'
import ConfirmWithdrawModal from '@/components/affiliate/modals/ConfirmWithdrawModal'
import {
  SUPPORTED_LOCALES,
  LOCALE_META,
  getAffiliateTranslation,
  resolveAffiliateLocale
} from '@/components/affiliate/locales'

function checkWiseChanged(boundWise, currentMode, currentRecipient, currentEmail, currentCountry, currentDetails) {
  if (!boundWise) return false
  let prev = boundWise
  if (typeof prev === 'string') {
    try {
      prev = JSON.parse(prev)
    } catch (_) {}
  }
  if (!prev || typeof prev !== 'object') return false

  if (prev.mode && prev.mode !== currentMode) return true

  const prevName = (prev.recipient_name || '').trim().toLowerCase()
  const currName = (currentRecipient || '').trim().toLowerCase()
  if (prevName && currName && prevName !== currName) return true

  if (currentMode === 'email') {
    const prevEmail = (prev.recipient_email || prev.email || '').trim().toLowerCase()
    const currEmail = (currentEmail || '').trim().toLowerCase()
    if (prevEmail && currEmail && prevEmail !== currEmail) return true
  } else {
    const prevEmail = (prev.email || prev.recipient_email || '').trim().toLowerCase()
    const currEmail = (currentEmail || '').trim().toLowerCase()
    if (prevEmail && currEmail && prevEmail !== currEmail) return true

    if (prev.country && currentCountry && prev.country !== currentCountry) return true

    const prevDetails = prev.details || {}
    const currDetails = currentDetails || {}
    const prevAcct = (prevDetails.account_number || prevDetails.iban || '').trim()
    const currAcct = (currDetails.account_number || currDetails.iban || '').trim()
    if (prevAcct && currAcct && prevAcct !== currAcct) return true

    const prevRouting = (prevDetails.routing_number || '').trim()
    const currRouting = (currDetails.routing_number || '').trim()
    if (prevRouting && currRouting && prevRouting !== currRouting) return true

    const prevSort = (prevDetails.sort_code || '').replace(/[\s-]/g, '').trim()
    const currSort = (currDetails.sort_code || '').replace(/[\s-]/g, '').trim()
    if (prevSort && currSort && prevSort !== currSort) return true

    const prevBsb = (prevDetails.bsb || '').replace(/[\s-]/g, '').trim()
    const currBsb = (currDetails.bsb || '').replace(/[\s-]/g, '').trim()
    if (prevBsb && currBsb && prevBsb !== currBsb) return true
  }

  return false
}

export default function AffiliatePage() {
  const router = useRouter()
  const { isReady, query } = router
  const global = useGlobal ? useGlobal() : {}
  const { isDarkMode, toggleDarkMode } = global || {}

  // ==========================================
  // 1. 核心状态与路由参数
  // ==========================================
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [authData, setAuthData] = useState(null)
  const [publicData, setPublicData] = useState(null)
  const [toastMessage, setToastMessage] = useState(null) // { type: 'success' | 'error' | 'info', text: string }
  const [currentLocale, setCurrentLocale] = useState(() => resolveAffiliateLocale(router, false))
  const t = getAffiliateTranslation(currentLocale)
  const [lang, setLang] = useState(() => (resolveAffiliateLocale(router, false).startsWith('en') ? 'en' : 'zh'))
  const [langDropdownOpen, setLangDropdownOpen] = useState(false)
  const langDropdownRef = useRef(null)

  // 区域模式：'alipay' (中国大陆支付宝) | 'wise' (国际海外Wise)
  const [region, setRegion] = useState('wise')

  // 弹窗状态
  const [showInitPwdModal, setShowInitPwdModal] = useState(false)
  const [showChangePwdModal, setShowChangePwdModal] = useState(false)
  const [showConfirmWithdrawModal, setShowConfirmWithdrawModal] = useState(false)
  const [pendingWithdrawPayoutType, setPendingWithdrawPayoutType] = useState('alipay')
  const [isAccountChanged, setIsAccountChanged] = useState(false)
  const [isEditingAlipay, setIsEditingAlipay] = useState(false)

  // 提现金额输入
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false)
  const [alipayAccountInput, setAlipayAccountInput] = useState('')
  const [realNameInput, setRealNameInput] = useState('')

  // 推荐人登录表单
  const [loginEmail, setLoginEmail] = useState('')
  const [loginUserCode, setLoginUserCode] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPwd, setShowLoginPwd] = useState(false)
  const [loginSubmitting, setLoginSubmitting] = useState(false)

  // 找回提现密码表单 (P0)
  const [showForgotModal, setShowForgotModal] = useState(false)

  // Wise 双模式与级联表单
  const [wiseMode, setWiseMode] = useState('email') // 'email' | 'bank'
  const [wiseRecipientName, setWiseRecipientName] = useState('')
  const [wiseEmail, setWiseEmail] = useState('')
  const [wiseCountry, setWiseCountry] = useState('EU') // EU | US | GB | AU | CA | OTHER
  const [wiseDetails, setWiseDetails] = useState({
    iban: '',
    routing_number: '',
    account_number: '',
    account_type: 'checking',
    street_address: '',
    city: '',
    state: '',
    postal_code: '',
    sort_code: '',
    bsb: '',
    transit_number: '',
    institution_number: '',
    swift_code: '',
    bank_name: ''
  })

  const toastTimerRef = useRef(null)
  const showToast = (text, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    setToastMessage({ text, type })
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null)
    }, 4000)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  // ==========================================
  // 2. Hash Token 清洗与初始化加载
  // ==========================================
  useEffect(() => {
    if (!isReady) return

    let activeToken = ''

    // 1. 抓取并擦除 URL 锚点中的 token
    if (typeof window !== 'undefined') {
      if (window.location.hash) {
        const hash = window.location.hash.substring(1)
        const params = new URLSearchParams(hash)
        const hashToken = params.get('token')
        if (hashToken) {
          activeToken = hashToken
          try {
            sessionStorage.setItem('clipper_affiliate_token', hashToken)
          } catch (_) {}
          window.history.replaceState(null, '', window.location.pathname + window.location.search)
        }
      }

      if (!activeToken) {
        try {
          activeToken =
            sessionStorage.getItem('clipper_affiliate_token') ||
            (typeof query.token === 'string' ? query.token : '') ||
            ''
        } catch (_) {}
      }

      // 2. 读取地域偏好与语言 (客户端已挂载，支持从 localStorage 还原偏好)
      const detectedLocale = resolveAffiliateLocale(router, true)
      setCurrentLocale(detectedLocale)
      setLang(detectedLocale.startsWith('en') ? 'en' : 'zh')

      if (query?.code && !loginUserCode) {
        setLoginUserCode(String(query.code))
      }

      try {
        const savedRegion = localStorage.getItem('clipper_affiliate_region')
        if (savedRegion === 'wise' || savedRegion === 'alipay') {
          setRegion(savedRegion)
        }
      } catch (_) {}
    }

    setToken(activeToken)
    loadAffiliateData(activeToken)
  }, [isReady, query, router.asPath])

  // 监听路由参数与语言变更
  useEffect(() => {
    if (!isReady) return
    const resolved = resolveAffiliateLocale(router, true)
    setCurrentLocale(resolved)
    setLang(resolved.startsWith('en') ? 'en' : 'zh')
  }, [isReady, query?.lang, router.asPath])

  // 下拉菜单点击外部与 Escape 关闭
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setLangDropdownOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLangDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const handleSelectLocale = (loc) => {
    setCurrentLocale(loc)
    setLang(loc.startsWith('en') ? 'en' : 'zh')
    try {
      localStorage.setItem('clipper_locale', loc)
    } catch (_) {}
    setLangDropdownOpen(false)

    if (typeof router?.replace === 'function') {
      const newQuery = { ...router.query, lang: loc }
      router.replace(
        {
          pathname: router.pathname,
          query: newQuery
        },
        undefined,
        { shallow: true }
      ).catch?.(() => {})
    } else if (typeof window !== 'undefined' && window.history?.replaceState) {
      try {
        const url = new URL(window.location.href)
        url.searchParams.set('lang', loc)
        window.history.replaceState(null, '', url.pathname + url.search)
      } catch (_) {}
    }
  }

  // ==========================================
  // 3. 数据拉取 (认证大盘 vs 公开名片)
  // ==========================================
  const loadAffiliateData = async (currentToken) => {
    setLoading(true)
    const codeParam = (query.code || query.ref || query.invite_code || '').toString().trim()

    try {
      let url = '/api/affiliate/info'
      const headers = { 'Content-Type': 'application/json' }

      if (currentToken) {
        headers['Authorization'] = `Bearer ${currentToken}`
      } else if (codeParam) {
        url += `?code=${encodeURIComponent(codeParam)}`
      }

      const res = await fetch(url, { headers })
      const data = await res.json()

      if (res.ok && data.ok) {
        if (data.is_authenticated) {
          setAuthData(data)
          setPublicData(null)
          // 若初次通过 Token 进入且尚未设置密码，自动弹出方案 A 密码设置弹窗
          if (data.has_password === false) {
            setShowInitPwdModal(true)
          }
          // 默认带入创作者登录邮箱至 Wise 收款邮箱
          if (data.email) {
            setWiseEmail(data.email)
          }
          // 默认填入已绑定信息
          if (data.bound_wise && typeof data.bound_wise === 'object') {
            if (data.bound_wise.mode) setWiseMode(data.bound_wise.mode)
            if (data.bound_wise.recipient_name) setWiseRecipientName(data.bound_wise.recipient_name)
            if (data.bound_wise.recipient_email || data.bound_wise.email) {
              setWiseEmail(data.bound_wise.recipient_email || data.bound_wise.email)
            }
            if (data.bound_wise.country) setWiseCountry(data.bound_wise.country)
            if (data.bound_wise.details) setWiseDetails((prev) => ({ ...prev, ...data.bound_wise.details }))
          }
        } else {
          setPublicData(data)
          setAuthData(null)
        }
      } else {
        // Token 失效，清理并降级
        if (currentToken) {
          try {
            sessionStorage.removeItem('clipper_affiliate_token')
          } catch (_) {}
          setToken('')
          showToast(
            lang === 'zh'
              ? '⚠️ 登录凭据已过期或失效，请在插件【个人中心】重新点击查看收益'
              : '⚠️ Session expired, please click View Earnings in extension again',
            'error'
          )
        }
        if (codeParam) {
          setPublicData({ user_code: codeParam, exists: true })
        }
      }
    } catch (err) {
      console.error('[AffiliatePage] 加载数据失败:', err)
      if (codeParam) {
        setPublicData({ user_code: codeParam, exists: true })
      }
    } finally {
      setLoading(false)
    }
  }

  // ==========================================
  // 4. 汇率与金额计算
  // ==========================================
  const usdRate = useMemo(() => {
    const rates = authData?.exchange_rates || publicData?.exchange_rates || {}
    const r = parseFloat(rates.USD_CNY || rates.rates?.CNY)
    return !isNaN(r) && r > 0 ? r : 7.2
  }, [authData, publicData])

  const currentBalance = useMemo(() => {
    return authData?.commission_balance || 0
  }, [authData])

  const pendingAmount = useMemo(() => {
    return authData?.pending_withdraw_amount || 0
  }, [authData])

  const isLocked = useMemo(() => {
    return Boolean(authData?.is_locked || authData?.withdraw_status === '待打款')
  }, [authData])

  const estimatedCnyBalance = useMemo(() => {
    return (currentBalance * usdRate).toFixed(2)
  }, [currentBalance, usdRate])

  const estimatedWithdrawCny = useMemo(() => {
    const amt = parseFloat(withdrawAmount)
    if (isNaN(amt) || amt <= 0) return '0.00'
    return (amt * usdRate).toFixed(2)
  }, [withdrawAmount, usdRate])

  // 最近提现订单出款渠道标签计算 (支持 Wise 邮箱、国际银行与支付宝，兼顾历史已提交工单与动态预览态)
  const recentOrderChannelLabel = useMemo(() => {
    if (authData?.withdraw_status) {
      if (authData.payout_type === 'alipay') {
        return '支付宝'
      }
      let wiseObj = authData.bound_wise
      if (wiseObj && typeof wiseObj === 'string') {
        try {
          wiseObj = JSON.parse(wiseObj)
        } catch (_) {}
      }
      if (wiseObj && typeof wiseObj === 'object') {
        return wiseObj.mode === 'email' ? 'Wise 邮箱收款' : 'Wise 国际银行'
      }
      if (authData.payout_type === 'wise') {
        return wiseMode === 'email' ? 'Wise 邮箱收款' : 'Wise 国际银行'
      }
      if (authData.bound_alipay) {
        return '支付宝'
      }
      return region === 'wise'
        ? (wiseMode === 'email' ? 'Wise 邮箱收款' : 'Wise 国际银行')
        : '支付宝'
    }
    return region === 'wise'
      ? (wiseMode === 'email' ? 'Wise 邮箱收款' : 'Wise 国际银行')
      : '支付宝'
  }, [authData, region, wiseMode])

  // ==========================================
  // 5. 区域切换
  // ==========================================
  const handleSelectRegion = (r) => {
    setRegion(r)
    try {
      localStorage.setItem('clipper_affiliate_region', r)
    } catch (_) {}
  }

  // ==========================================
  // 6. 提现申请提交 (Alipay & Wise 二次验密出款)
  // ==========================================
  const handleApplyWithdrawal = (payoutType) => {
    if (!withdrawAmount || !withdrawAmount.trim()) {
      showToast('请输入提现金额或点击全部提现', 'error')
      return
    }

    const amt = parseFloat(withdrawAmount)
    if (isNaN(amt) || amt < 30) {
      showToast('提现金额未达最低起提门槛 $30.00 USD', 'error')
      return
    }
    if (amt > currentBalance) {
      showToast('提现金额不能超过当前可用余额', 'error')
      return
    }
    if (isLocked) {
      showToast('当前已有提现申请正在处理中，打款完成后方可发起下一笔', 'error')
      return
    }

    let accountChanged = false
    const hasAnyExistingPayout = Boolean(authData?.bound_alipay || authData?.bound_wise)

    if (payoutType === 'alipay') {
      if (!authData?.bound_alipay) {
        if (!alipayAccountInput?.trim() || !realNameInput?.trim()) {
          showToast('请先填写收款支付宝账号与真实姓名', 'error')
          return
        }
        accountChanged = hasAnyExistingPayout
      } else {
        if (isEditingAlipay) {
          if (!alipayAccountInput?.trim() || !realNameInput?.trim()) {
            showToast('请输入新收款支付宝账号与真实姓名', 'error')
            return
          }
          if (alipayAccountInput.trim() !== authData.bound_alipay) {
            accountChanged = true
          }
        } else {
          accountChanged = false
        }
      }
    } else if (payoutType === 'wise') {
      if (wiseMode === 'email') {
        if (!wiseRecipientName.trim()) {
          showToast('请填写 Wise 收款人英文全名', 'error')
          return
        }
        if (!wiseEmail.trim() || !wiseEmail.includes('@')) {
          showToast('请填写有效的 Wise 收款邮箱', 'error')
          return
        }
      } else {
        if (!wiseRecipientName.trim() || !wiseEmail.trim()) {
          showToast('请填写 Wise 收款人英文全名与通知邮箱', 'error')
          return
        }

        // 银行校验
        if (wiseCountry === 'EU') {
          const check = validateIBAN(wiseDetails.iban)
          if (!check.valid) {
            showToast(check.error || '欧洲 IBAN 格式或校验码不正确', 'error')
            return
          }
        } else if (wiseCountry === 'US') {
          const check = validateUSRoutingNumber(wiseDetails.routing_number)
          if (!check.valid) {
            showToast(check.error || '美国 9 位 Routing Number 校验未通过', 'error')
            return
          }
          if (!wiseDetails.account_number.trim()) {
            showToast('请输入美国银行账户号 (Account Number)', 'error')
            return
          }
        } else if (wiseCountry === 'GB') {
          const check = validateUKSortCode(wiseDetails.sort_code)
          if (!check.valid) {
            showToast(check.error || '英国 6 位 Sort Code 格式不正确', 'error')
            return
          }
          if (!wiseDetails.account_number?.trim()) {
            showToast('请输入英国银行账户号 (Account Number)', 'error')
            return
          }
        } else if (wiseCountry === 'AU') {
          const check = validateAUBSB(wiseDetails.bsb)
          if (!check.valid) {
            showToast(check.error || '澳大利亚 6 位 BSB 格式不正确', 'error')
            return
          }
          if (!wiseDetails.account_number?.trim()) {
            showToast('请输入澳大利亚银行账户号 (Account Number)', 'error')
            return
          }
        } else if (wiseCountry === 'CA') {
          if (!/^\d{5}$/.test(wiseDetails.transit_number?.trim() || '')) {
            showToast('加拿大 Transit Number 必须为 5 位数字', 'error')
            return
          }
          if (!/^\d{3}$/.test(wiseDetails.institution_number?.trim() || '')) {
            showToast('加拿大 Institution Number 必须为 3 位数字', 'error')
            return
          }
          if (!wiseDetails.account_number?.trim()) {
            showToast('请输入加拿大银行账户号 (Account Number)', 'error')
            return
          }
        } else if (wiseCountry === 'OTHER') {
          const swift = (wiseDetails.swift_code || '').trim().toUpperCase()
          if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(swift)) {
            showToast('SWIFT / BIC Code 格式不正确（应为 8 或 11 位字母与数字）', 'error')
            return
          }
          if (!wiseDetails.account_number?.trim()) {
            showToast('请输入银行账户号 (Account Number)', 'error')
            return
          }
        }
      }

      if (!authData?.bound_wise) {
        accountChanged = hasAnyExistingPayout
      } else {
        accountChanged = checkWiseChanged(
          authData?.bound_wise,
          wiseMode,
          wiseRecipientName,
          wiseEmail,
          wiseCountry,
          wiseDetails
        )
      }
    }

    if (authData?.has_password === false) {
      showToast('为保障资金安全，请先完成提现安全密码设置', 'warning')
      setShowInitPwdModal(true)
      return
    }

    setIsAccountChanged(accountChanged)
    setPendingWithdrawPayoutType(payoutType)
    setShowConfirmWithdrawModal(true)
  }

  const handleConfirmWithdrawal = async (password, verifyCode) => {
    const amt = parseFloat(withdrawAmount)
    let payload = {
      user_id: authData?.user_id,
      user_code: authData?.user_code,
      payout_type: pendingWithdrawPayoutType,
      amount: amt,
      password: password
    }

    if (verifyCode) {
      payload.verify_code = verifyCode
    }

    if (pendingWithdrawPayoutType === 'alipay') {
      payload.alipay_account = isEditingAlipay ? alipayAccountInput : (alipayAccountInput || authData?.bound_alipay)
      payload.real_name = isEditingAlipay ? realNameInput : (realNameInput || authData?.bound_real_name)
    } else if (pendingWithdrawPayoutType === 'wise') {
      if (wiseMode === 'email') {
        payload.wise_info = {
          mode: 'email',
          recipient_name: wiseRecipientName.trim(),
          recipient_email: wiseEmail.trim()
        }
      } else {
        payload.wise_info = {
          mode: 'bank',
          recipient_name: wiseRecipientName.trim(),
          email: wiseEmail.trim(),
          country: wiseCountry,
          currency:
            wiseCountry === 'EU'
              ? 'EUR'
              : wiseCountry === 'US'
                ? 'USD'
                : wiseCountry === 'GB'
                  ? 'GBP'
                  : wiseCountry === 'AU'
                    ? 'AUD'
                    : wiseCountry === 'CA'
                      ? 'CAD'
                      : 'USD',
          details: wiseDetails
        }
      }
    }

    setWithdrawSubmitting(true)

    try {
      const res = await fetch('/api/affiliate/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        if (data.require_verify_code) {
          setIsAccountChanged(true)
          showToast(data.error || '检测到收款账号变动，请输入您的 Notion 注册邮箱验证码', 'warning')
        }
        const error = new Error(data.error || '提现申请提交失败')
        error.require_verify_code = data.require_verify_code
        error.remaining_attempts = data.remaining_attempts
        throw error
      }

      showToast(t.dashboard?.withdrawSuccessToast || '🎉 提现申请已成功提交，预计 5 个工作日内打款！', 'success')
      setShowConfirmWithdrawModal(false)
      setIsAccountChanged(false)
      setIsEditingAlipay(false)
      setWithdrawAmount('')
      // 刷新最新数据
      loadAffiliateData(token)
    } catch (err) {
      if (!err.require_verify_code) {
        showToast(err.message || '网络繁忙，请稍后重试', 'error')
      }
      throw err
    } finally {
      setWithdrawSubmitting(false)
    }
  }

  // ==========================================
  // 8. 密码初始化、登录与渐进式改密
  // ==========================================
  const handleLoginSubmit = async () => {
    if (!loginEmail.trim() || !loginPassword) {
      showToast(t.login.errEmptyCredentials, 'error')
      return
    }

    setLoginSubmitting(true)
    try {
      const res = await fetch('/api/affiliate/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: loginEmail.trim(),
          password: loginPassword
        })
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        const errMsg = data?.error || ''
        if (errMsg.includes('尚未设置提现密码') || errMsg.includes('未设置提现密码')) {
          throw new Error('该账号尚未设置提现密码，请先在 Notion 智能剪藏浏览器插件【个人中心 ➔ 提现】中完成首次激活')
        }
        throw new Error(errMsg || '登录失败，请核对信息')
      }

      showToast(t.login?.successLoginToast || '🎉 提现中心验证通过，欢迎回来！', 'success')
      const sessionToken = data.session_token
      try {
        sessionStorage.setItem('clipper_affiliate_token', sessionToken)
      } catch (_) {}
      setToken(sessionToken)
      setLoginPassword('')
      loadAffiliateData(sessionToken)
    } catch (err) {
      showToast(err.message || '登录异常', 'error')
    } finally {
      setLoginSubmitting(false)
    }
  }

  const handleLogout = () => {
    try {
      sessionStorage.removeItem('clipper_affiliate_token')
    } catch (_) {}
    setToken('')
    setAuthData(null)
    showToast('已退出登录', 'info')
    loadAffiliateData('')
  }



  // ==========================================
  // 9. 界面渲染
  // ==========================================
  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#121214] text-[#1D1D1F] dark:text-[#F5F5F7] font-sans selection:bg-blue-500 selection:text-white transition-colors duration-200 flex flex-col">
      <Head>
        <title>one2notion - 创作者收益结算中心</title>
        <meta name="description" content="one2notion 创作者私密收益大盘与提现中心，支持支付宝与 Wise 本地银行直连出款" />
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      {/* 顶部全局 Toast：提升至 z-[100]，确保悬浮于所有 z-50 弹窗与遮罩上方 */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`px-4 py-2.5 rounded-2xl shadow-2xl backdrop-blur-md text-xs sm:text-sm font-medium flex items-center gap-2 border ${
              toastMessage.type === 'error'
                ? 'bg-red-500/90 text-white border-red-400'
                : toastMessage.type === 'info'
                  ? 'bg-blue-600/90 text-white border-blue-400'
                  : 'bg-emerald-600/90 text-white border-emerald-400'
            }`}
          >
            {toastMessage.type === 'error' ? (
              <IconAlertCircle size={18} />
            ) : toastMessage.type === 'info' ? (
              <IconInfoCircle size={18} />
            ) : (
              <IconCheck size={18} />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#1A1A1E]/80 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08] px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <IconCoins size={18} stroke={2.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-gray-900 dark:text-gray-100">one2notion</span>
              <span suppressHydrationWarning className="text-[10px] text-gray-500 dark:text-gray-400 -mt-0.5">{t.header.subtitle}</span>
            </div>
          </Link>
        </div>

        {/* 顶部右侧控制区 */}
        <div className="flex items-center gap-2">
          {/* 6 语言切换下拉菜单 */}
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setLangDropdownOpen(open => !open)}
              className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-1.5"
              title={`${t.header.switchLang} (${LOCALE_META[currentLocale]?.label || currentLocale}) - Switch to English / 切换为中文`}
              aria-label={t.header.switchLang || 'Switch language'}
              aria-expanded={langDropdownOpen}
              aria-haspopup="listbox"
            >
              <IconWorld size={14} />
              <span suppressHydrationWarning>{LOCALE_META[currentLocale]?.label || '简体中文'}</span>
              <IconChevronDown size={13} className={`transition-transform duration-200 ${langDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            {langDropdownOpen && (
              <div
                className="absolute right-0 mt-1.5 w-36 py-1 bg-white dark:bg-[#1E1E22] rounded-2xl shadow-xl border border-black/[0.08] dark:border-white/[0.08] z-50 animate-in fade-in zoom-in-95 duration-150"
                role="listbox"
              >
                {SUPPORTED_LOCALES.map((loc) => {
                  const meta = LOCALE_META[loc] || { label: loc, icon: '' }
                  const isActive = loc === currentLocale
                  return (
                    <button
                      key={loc}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectLocale(loc)}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                        isActive
                          ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-900/20'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{meta.icon}</span>
                        <span>{meta.label}</span>
                      </span>
                      {isActive && <span className="text-blue-600 dark:text-blue-400 font-bold">✓</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* 深色模式切换按钮 */}
          {toggleDarkMode && (
            <button
              onClick={toggleDarkMode}
              className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors flex items-center justify-center text-xs"
              title={t.header.themeToggle || "切换深色/浅色模式"}
            >
              {isDarkMode ? '☀️' : '🌙'}
            </button>
          )}

          {authData?.is_authenticated && (
            <div className="flex items-center gap-1.5">
              {authData.has_password && (
                <button
                  onClick={() => setShowChangePwdModal(true)}
                  className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 transition-colors"
                >
                  <IconKey size={14} />
                  <span>{t.header.changePwd}</span>
                </button>
              )}
              <button
                onClick={handleLogout}
                className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 transition-colors flex items-center gap-1"
                title={t.header.logout}
              >
                <IconLogout size={14} />
                <span className="hidden sm:inline">{t.header.logout}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 主内容区 */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {loading ? (
          /* 骨架屏占位 (Zero CLS) */
          <div className="max-w-md mx-auto my-8 animate-pulse">
            <div className="bg-white dark:bg-[#18181B] border border-gray-200/80 dark:border-zinc-800 rounded-3xl p-8 shadow-sm space-y-5 text-center">
              <div className="w-12 h-12 bg-gray-200 dark:bg-zinc-800 rounded-2xl mx-auto" />
              <div className="h-6 bg-gray-200 dark:bg-zinc-800 rounded-xl w-3/4 mx-auto" />
              <div className="h-3 bg-gray-100 dark:bg-zinc-900 rounded-lg w-1/2 mx-auto" />
              <div className="h-20 bg-gray-50 dark:bg-zinc-900/60 rounded-2xl" />
              <div className="h-12 bg-blue-500/20 rounded-2xl" />
            </div>
          </div>
        ) : authData?.is_authenticated ? (
          /* ==========================================
           * 认证态大盘 (Authenticated Dashboard)
           * ========================================== */
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* 顶栏个人信息卡片 */}
            <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-gray-100 text-gray-900 dark:bg-zinc-800 dark:text-gray-100 flex items-center justify-center font-bold text-lg">
                  <IconSparkles size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100">{t.dashboard.title}</h1>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold flex items-center gap-1">
                      <IconShieldCheck size={12} />
                      <span>{t.dashboard.certifiedBadge}</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>{t.dashboard.userCodeLabel}</span>
                    <code className="font-mono font-bold text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                      {authData.user_code}
                    </code>
                  </div>
                </div>
              </div>
            </div>

            {/* 核心资产总览卡片 (USD + 实时折算) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 卡片 1: USD 可提现余额 */}
              <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between hover:border-black/[0.1] dark:hover:border-white/[0.1] transition-colors">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-medium mb-3">
                  <span className="flex items-center gap-1.5">
                    <IconWallet size={15} className="text-gray-500 dark:text-gray-400" />
                    <span>{t.dashboard.balanceTitle}</span>
                  </span>
                  <span className="text-[10px] font-bold tracking-wide bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded">
                    USD
                  </span>
                </div>
                <div className="my-2">
                  <div className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-gray-900 dark:text-gray-100">
                    ${currentBalance.toFixed(2)}
                  </div>
                  {pendingAmount > 0 && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 mt-2 px-2.5 py-1 rounded-full bg-amber-500/10 font-medium">
                      <IconClock size={12} />
                      <span>正在审核打款：${pendingAmount.toFixed(2)} USD</span>
                    </div>
                  )}
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500 pt-3 border-t border-gray-100/80 dark:border-zinc-800/80">
                  {t.dashboard.balanceNotice}
                </div>
              </div>

              {/* 卡片 2: 参考折算预估 (CNY 或 Wise说明) */}
              <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between hover:border-black/[0.1] dark:hover:border-white/[0.1] transition-colors">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-medium mb-3">
                  <span className="flex items-center gap-1.5">
                    {region === 'alipay' ? <IconCash size={15} className="text-gray-500 dark:text-gray-400" /> : <IconWorld size={15} className="text-gray-500 dark:text-gray-400" />}
                    <span>{region === 'alipay' ? (currentLocale === 'zh-CN' ? '参考折算预估 (人民币)' : t.dashboard.multiCurrencyTitle) : t.dashboard.multiCurrencyTitle}</span>
                  </span>
                  <span className="text-[10px] font-bold tracking-wide bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded">
                    {region === 'alipay' ? 'CNY' : 'Multi-Currency'}
                  </span>
                </div>
                <div className="my-2">
                  {region === 'alipay' ? (
                    <div className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-gray-900 dark:text-gray-100">
                      ≈ ¥{estimatedCnyBalance}
                    </div>
                  ) : (
                    <div className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                      {currentLocale === 'zh-CN' ? '支持 EUR / GBP / AUD 等' : t.dashboard.multiCurrencyTitle}
                    </div>
                  )}
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                    {region === 'alipay' ? `实时参考汇率: 1 USD ≈ ${usdRate} CNY` : (currentLocale === 'zh-CN' ? '本地银行直接清算原币到账' : t.dashboard.multiCurrencyDesc)}
                  </div>
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500 pt-3 border-t border-gray-100/80 dark:border-zinc-800/80">
                  {region === 'alipay' ? '公开市场汇率每 6 小时同步一次' : '根据您的银行所在国原币直达'}
                </div>
              </div>

              {/* 卡片 3: 提现状态与安全保护 */}
              <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between hover:border-black/[0.1] dark:hover:border-white/[0.1] transition-colors">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-medium mb-3">
                  <span className="flex items-center gap-1.5">
                    <IconShieldCheck size={15} className="text-gray-500 dark:text-gray-400" />
                    <span>{t.dashboard.securityTitle}</span>
                  </span>
                  {isLocked ? (
                    <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">
                      待打款锁定
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                      {t.dashboard.canWithdraw}
                    </span>
                  )}
                </div>
                <div className="my-2">
                  <div className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    {isLocked ? (
                      <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-semibold">
                        <IconClock size={18} />
                        <span>审核打款中</span>
                      </span>
                    ) : (
                      <span className="text-gray-900 dark:text-gray-100 flex items-center gap-2 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                        <span>{t.dashboard.statusNormal}</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                    {authData.has_password ? t.dashboard.pwdSet : (t.dashboard.pwdNotSet || '尚未设定提现安全密码')}
                  </div>
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500 pt-3 border-t border-gray-100/80 dark:border-zinc-800/80 flex justify-between items-center">
                  <span>{t.dashboard.mutexNotice}</span>
                  {authData.has_password && (
                    <button
                      onClick={() => setShowChangePwdModal(true)}
                      className="text-gray-500 hover:text-gray-900 dark:hover:text-gray-200 text-[11px] underline underline-offset-2 transition-colors"
                    >
                      {t.header.changePwd}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 官方汇率免责法定声明 */}
            <div className="bg-gray-50/80 dark:bg-zinc-900/50 border border-gray-200/60 dark:border-zinc-800/60 rounded-xl px-4 py-3 flex items-start sm:items-center gap-2.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              <IconInfoCircle size={16} className="shrink-0 text-gray-400 dark:text-gray-500 mt-0.5 sm:mt-0" />
              <div>
                <span>{t.dashboard.fxDisclaimer}</span>
              </div>
            </div>

            {/* 提现渠道内联 Tab 切换 */}
            <div className="flex p-1 bg-gray-100 dark:bg-zinc-800/80 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => handleSelectRegion('wise')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  region === 'wise'
                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {t.dashboard.tabs.wise}
              </button>
              <button
                type="button"
                onClick={() => handleSelectRegion('alipay')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  region === 'alipay'
                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {t.dashboard.tabs.alipay}
              </button>
            </div>

            {/* ==========================================
             * 区域面板 A: 🇨🇳 中国大陆支付宝面板
             * ========================================== */}
            {region === 'alipay' && (
              <div className="space-y-6">
                {/* 实名与隐私强提醒 */}
                <div className="bg-amber-500/[0.06] border border-amber-500/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400/90 leading-normal">
                  <IconAlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span>{t.dashboard.alipayNotice}</span>
                  </div>
                </div>

                {/* 统一支付宝收款绑定与提现卡片 */}
                <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                        <IconCreditCard size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">收款支付宝绑定与提现</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">用于接收人民币佣金打款 · 实时汇率直接结算</p>
                      </div>
                    </div>
                  </div>

                  {/* 收款账号信息：已绑定 vs 首次填写 vs 修改中 */}
                  {authData.bound_alipay && !isEditingAlipay ? (
                    <div className="bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500 font-medium">已绑定收款账号</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingAlipay(true)
                            setAlipayAccountInput('')
                            setRealNameInput('')
                          }}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <IconRefresh size={13} />
                          <span>修改账号</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-gray-400 text-[11px]">支付宝账号</span>
                          <div className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100 mt-0.5">
                            {authData.bound_alipay}
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-400 text-[11px]">实名认证姓名</span>
                          <div className="font-bold text-sm text-gray-900 dark:text-gray-100 mt-0.5">
                            {authData.bound_real_name || '未提供'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* 首次提现填写账号 或 修改账号表单 */
                    <div className="space-y-4 pt-1">
                      {isEditingAlipay && (
                        <div className="flex items-center justify-between pb-1 border-b border-gray-100 dark:border-gray-800">
                          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                            🛡️ 修改收款账号（提现时需验证邮箱）
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingAlipay(false)
                              setAlipayAccountInput('')
                              setRealNameInput('')
                            }}
                            className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            取消修改
                          </button>
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            {isEditingAlipay ? '新支付宝账号 (手机号或邮箱)' : '支付宝账号 (手机号或邮箱)'} <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder={isEditingAlipay ? '例如: 13800000000' : '例如: 13800000000 或 user@alipay.com'}
                            value={alipayAccountInput}
                            onChange={(e) => setAlipayAccountInput(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            {isEditingAlipay ? '新真实姓名 (与支付宝认证一致)' : '真实姓名 (必须与支付宝认证一致)'} <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder={isEditingAlipay ? '例如: 李四' : '例如: 张三'}
                            value={realNameInput}
                            onChange={(e) => setRealNameInput(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 待打款互斥提示 */}
                  {isLocked && (
                    <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-800 dark:text-amber-300 font-medium">
                      <IconClock size={20} className="shrink-0 text-amber-600 animate-pulse" />
                      <div>
                        当前有一笔申请正在审核打款中（${pendingAmount.toFixed(2)} USD）。管理员完成打款后，即可发起下一笔。
                      </div>
                    </div>
                  )}

                  <div className="space-y-4 pt-1">
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                          提现金额 (USD) <span className="text-red-500">*</span>
                        </label>
                        <span className="text-xs text-gray-500">
                          当前可用: <strong className="text-gray-900 dark:text-gray-100">${currentBalance.toFixed(2)} USD</strong>
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="30"
                          max={currentBalance}
                          placeholder="请输入提现金额 (>= 30.00)"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          disabled={isLocked || currentBalance < 30}
                          className="w-full pl-8 pr-24 py-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setWithdrawAmount(currentBalance.toFixed(2))}
                          disabled={isLocked || currentBalance < 30}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-800 text-blue-600 dark:text-blue-400 text-xs font-semibold transition-colors disabled:opacity-40"
                        >
                          全部提现
                        </button>
                      </div>
                      {withdrawAmount && !isNaN(parseFloat(withdrawAmount)) && (
                        <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                          <span>预计人民币到账：</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            ≈ ¥{estimatedWithdrawCny} CNY
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 提现提交按钮 */}
                    {isLocked ? (
                      <button
                        disabled
                        className="w-full py-3.5 px-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-semibold text-xs sm:text-sm cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <IconClock size={18} className="animate-spin" />
                        <span>审核打款中，完成后可发起下一笔</span>
                      </button>
                    ) : currentBalance < 30 ? (
                      <button
                        disabled
                        className="w-full py-3.5 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 font-semibold text-xs sm:text-sm cursor-not-allowed"
                      >
                        余额未达最低提现门槛 (需满 $30.00 USD，当前 ${currentBalance.toFixed(2)})
                      </button>
                    ) : (!authData.bound_alipay && !alipayAccountInput) ? (
                      <button
                        disabled
                        className="w-full py-3.5 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 font-semibold text-xs sm:text-sm cursor-not-allowed"
                      >
                        请先输入收款支付宝账号
                      </button>
                    ) : (
                      <button
                        onClick={() => handleApplyWithdrawal('alipay')}
                        disabled={withdrawSubmitting}
                        className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {withdrawSubmitting ? (
                          <>
                            <IconLoader2 size={18} className="animate-spin" />
                            <span>{t.dashboard.withdrawing}</span>
                          </>
                        ) : (
                          <>
                            <IconCash size={18} />
                            <span>
                              {withdrawAmount && withdrawAmount.trim() && !isNaN(parseFloat(withdrawAmount))
                                ? `${t.dashboard.withdrawBtn} $${parseFloat(withdrawAmount).toFixed(2)} USD`
                                : t.dashboard.withdrawBtn}
                            </span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================
             * 区域面板 B: 🌐 国际海外 Wise 面板
             * ========================================== */}
            {region === 'wise' && (
              <div className="space-y-6">
                {/* Wise 手续费与合规提示 */}
                <div className="bg-amber-500/[0.06] border border-amber-500/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400/90 leading-normal">
                  <IconAlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span>{t.dashboard.wiseNotice}</span>
                  </div>
                </div>

                {/* Wise 级联银行信息表单 */}
                <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold">
                      <IconBuildingBank size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Wise 跨国清算信息</h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">支持欧洲、美国、英国、澳洲、加拿大及全球电汇</p>
                    </div>
                  </div>

                  {/* Wise 收款模式单选药丸切换器 */}
                  <div className="flex p-1 bg-gray-100 dark:bg-zinc-800/80 rounded-xl w-fit">
                    <button
                      type="button"
                      onClick={() => setWiseMode('email')}
                      aria-pressed={wiseMode === 'email'}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        wiseMode === 'email'
                          ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      📧 {t.dashboard.wiseEmailMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWiseMode('bank')}
                      aria-pressed={wiseMode === 'bank'}
                      aria-label={currentLocale === 'zh-CN' ? '🏦 直接打入本地银行卡 · 直连本地银行账户' : `🏦 ${t.dashboard.wiseBankMode}`}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        wiseMode === 'bank'
                          ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      🏦 {t.dashboard.wiseBankMode}
                    </button>
                  </div>

                  {/* 模式 A: Wise 邮箱收款 */}
                  {wiseMode === 'email' && (
                    <div className="space-y-4">
                      {/* 收款人英文姓名与 Wise 收款邮箱 */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            收款人英文全名 (Recipient Full Name) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: John Doe"
                            value={wiseRecipientName}
                            onChange={(e) => setWiseRecipientName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            Wise 收款邮箱 (Wise Email) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            placeholder="例如: john@example.com"
                            value={wiseEmail}
                            onChange={(e) => setWiseEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>

                      {/* 温馨提示 */}
                      <div className="bg-gray-50/70 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800/80 rounded-xl p-3 text-xs text-gray-500 dark:text-gray-400 leading-relaxed flex items-start gap-2">
                        <IconInfoCircle size={16} className="shrink-0 text-gray-400 dark:text-gray-500 mt-0.5" />
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">极速打款提示：</span>
                          <span>
                            款项将直接发送至您的 Wise 邮箱绑定的账户，无需繁琐的银行清算代码。若该邮箱尚未注册 Wise，出款后 Wise 官方将发送认领邮件，您可按邮件指引免费领取并直提本地银行卡。
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 模式 B: 本地银行卡清算 */}
                  {wiseMode === 'bank' && (
                    <div className="space-y-4">
                    {/* 收款人英文姓名与通知邮箱 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                          收款人英文全名 (Recipient Full Name) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="例如: John Doe"
                          value={wiseRecipientName}
                          onChange={(e) => setWiseRecipientName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                          接收出款通知邮箱 (Email) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          placeholder="例如: john@example.com"
                          value={wiseEmail}
                          onChange={(e) => setWiseEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* 结算国家 / 币种选择器 */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                        结算国家 / 币种 (Country & Currency) <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={wiseCountry}
                        onChange={(e) => setWiseCountry(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                      >
                        <option value="EU">🇪🇺 欧洲区 (EUR - SEPA/IBAN)</option>
                        <option value="US">🇺🇸 美国 (USD - ACH / Fedwire Routing)</option>
                        <option value="GB">🇬🇧 英国 (GBP - Sort Code & Account)</option>
                        <option value="AU">🇦🇺 澳大利亚 (AUD - BSB & Account)</option>
                        <option value="CA">🇨🇦 加拿大 (CAD - Transit & Institution)</option>
                        <option value="OTHER">🌐 其他国家/地区 (SWIFT / Global Wire)</option>
                      </select>
                    </div>

                    {/* 动态表单 1: 欧洲区 (EUR - IBAN MOD-97) */}
                    {wiseCountry === 'EU' && (
                      <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                          国际银行账号 IBAN <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="例如: DE89370400440532013000 或 FR1420041010050500013M02606"
                          value={wiseDetails.iban}
                          onChange={(e) => setWiseDetails({ ...wiseDetails, iban: e.target.value.toUpperCase() })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                        />
                        {wiseDetails.iban && (
                          <div className="text-[11px] mt-1">
                            {validateIBAN(wiseDetails.iban).valid ? (
                              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                                <IconCheck size={14} /> IBAN MOD-97 算法校验通过
                              </span>
                            ) : (
                              <span className="text-red-500 flex items-center gap-1">
                                <IconAlertCircle size={14} /> {validateIBAN(wiseDetails.iban).error || '无效的 IBAN 格式'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 动态表单 2: 美国 (USD - 9位加权 Routing) */}
                    {wiseCountry === 'US' && (
                      <div className="space-y-3 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                              美联储 9 位 Routing Number <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              maxLength={9}
                              placeholder="例如: 021000021"
                              value={wiseDetails.routing_number}
                              onChange={(e) => setWiseDetails({ ...wiseDetails, routing_number: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                            {wiseDetails.routing_number && (
                              <div className="text-[10px] mt-1">
                                {validateUSRoutingNumber(wiseDetails.routing_number).valid ? (
                                  <span className="text-emerald-600 font-medium flex items-center gap-1">
                                    <IconCheck size={12} /> 9位加权校验通过
                                  </span>
                                ) : (
                                  <span className="text-red-500 flex items-center gap-1">
                                    <IconAlertCircle size={12} /> 校验未通过
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                              银行账号 Account Number <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              placeholder="例如: 1234567890"
                              value={wiseDetails.account_number}
                              onChange={(e) => setWiseDetails({ ...wiseDetails, account_number: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                              账户类型 (Account Type)
                            </label>
                            <select
                              value={wiseDetails.account_type}
                              onChange={(e) => setWiseDetails({ ...wiseDetails, account_type: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              <option value="checking">Checking (支票账户)</option>
                              <option value="savings">Savings (储蓄账户)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                              英文居住地址 (Street Address)
                            </label>
                            <input
                              type="text"
                              placeholder="例如: 123 Main St, New York, NY 10001"
                              value={wiseDetails.street_address}
                              onChange={(e) => setWiseDetails({ ...wiseDetails, street_address: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 动态表单 3: 英国 (GBP - Sort Code) */}
                    {wiseCountry === 'GB' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Sort Code (6 位，格式 XX-XX-XX) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: 60-16-13"
                            value={wiseDetails.sort_code}
                            onChange={(e) => {
                              const v = e.target.value.replace(/[\s-]/g, '')
                              setWiseDetails({ ...wiseDetails, sort_code: v })
                            }}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            8 位账号 Account Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: 31926819"
                            value={wiseDetails.account_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, account_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* 动态表单 4: 澳大利亚 (AUD - BSB) */}
                    {wiseCountry === 'AU' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            BSB Number (6 位，格式 XXX-XXX) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: 033-088"
                            value={wiseDetails.bsb}
                            onChange={(e) => {
                              const v = e.target.value.replace(/[\s-]/g, '')
                              setWiseDetails({ ...wiseDetails, bsb: v })
                            }}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            账号 Account Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: 12345678"
                            value={wiseDetails.account_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, account_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* 动态表单 5: 加拿大 (CAD - Transit & Institution) */}
                    {wiseCountry === 'CA' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Transit (5位) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            maxLength={5}
                            placeholder="12345"
                            value={wiseDetails.transit_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, transit_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Institution (3位) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            maxLength={3}
                            placeholder="001"
                            value={wiseDetails.institution_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, institution_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Account Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="1234567"
                            value={wiseDetails.account_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, account_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* 动态表单 6: 其他国家 (SWIFT / BIC) */}
                    {wiseCountry === 'OTHER' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            SWIFT / BIC Code (8或11位) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="例如: CHASUS33XXX"
                            value={wiseDetails.swift_code}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, swift_code: e.target.value.toUpperCase() })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            银行账号 Account / IBAN <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="账号或 IBAN"
                            value={wiseDetails.account_number}
                            onChange={(e) => setWiseDetails({ ...wiseDetails, account_number: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Wise 提现金额与提交按钮 */}
                    <div className="pt-2">
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                          提现金额 (USD) <span className="text-red-500">*</span>
                        </label>
                        <span className="text-xs text-gray-500">
                          当前可用: <strong className="text-gray-900 dark:text-gray-100">${currentBalance.toFixed(2)} USD</strong>
                        </span>
                      </div>
                      <div className="relative mb-4">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="30"
                          max={currentBalance}
                          placeholder="请输入提现金额 (>= 30.00)"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          disabled={isLocked || currentBalance < 30}
                          className="w-full pl-8 pr-24 py-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setWithdrawAmount(currentBalance.toFixed(2))}
                          disabled={isLocked || currentBalance < 30}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-800 text-blue-600 dark:text-blue-400 text-xs font-semibold transition-colors disabled:opacity-40"
                        >
                          全部提现
                        </button>
                      </div>

                      {isLocked ? (
                        <button
                          disabled
                          className="w-full py-3.5 px-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-semibold text-xs sm:text-sm cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          <IconClock size={18} className="animate-spin" />
                          <span>审核打款中，完成后可发起下一笔</span>
                        </button>
                      ) : currentBalance < 30 ? (
                        <button
                          disabled
                          className="w-full py-3.5 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 font-semibold text-xs sm:text-sm cursor-not-allowed"
                        >
                          余额未达最低提现门槛 (需满 $30.00 USD，当前 ${currentBalance.toFixed(2)})
                        </button>
                      ) : (
                        <button
                          onClick={() => handleApplyWithdrawal('wise')}
                          disabled={withdrawSubmitting}
                          className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                        {withdrawSubmitting ? (
                          <>
                            <IconLoader2 size={18} className="animate-spin" />
                            <span>{t.dashboard.withdrawing}</span>
                          </>
                        ) : (
                          <>
                            <IconWorld size={18} />
                            <span>
                              {withdrawAmount && withdrawAmount.trim() && !isNaN(parseFloat(withdrawAmount))
                                ? `${t.dashboard.withdrawBtn} $${parseFloat(withdrawAmount).toFixed(2)} USD`
                                : t.dashboard.withdrawBtn}
                            </span>
                          </>
                        )}
                        </button>
                      )}
                    </div>
                </div>
              </div>
            )}

            {/* 最近提现订单轻量卡片 */}
            <div className="bg-white dark:bg-[#1E1E20] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 flex items-center justify-center">
                    <IconReceipt size={16} />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                    {currentLocale === 'zh-CN' ? '最近提现订单' : t.dashboard.recentOrdersTitle}
                  </h3>
                </div>
                <div>
                  {authData.withdraw_status === '待打款' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center gap-1.5">
                      <IconClock size={13} />
                      <span>{currentLocale === 'zh-CN' ? '审核打款中' : t.dashboard.pendingTitle}</span>
                    </span>
                  ) : authData.withdraw_status === '已打款' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                      <IconCheck size={13} />
                      <span>已打款到账</span>
                    </span>
                  ) : authData.withdraw_status === '已拒绝' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5">
                      <IconAlertCircle size={13} />
                      <span>已驳回/已退回</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-gray-400 text-xs font-semibold">
                      {t.dashboard.noOrders}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100/80 dark:border-zinc-800/80 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50/70 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800/80">
                  <span className="text-gray-500 dark:text-gray-400">申请金额</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-gray-100 text-sm">
                    {pendingAmount > 0 ? pendingAmount.toFixed(2) : '0.00'} USD
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50/70 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800/80">
                  <span className="text-gray-500 dark:text-gray-400">出款渠道</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {recentOrderChannelLabel}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-1.5 pt-1">
                <IconInfoCircle size={13} className="shrink-0" />
                <span>{t.dashboard.pendingDesc}</span>
              </div>
            </div>
          </div>
        ) : (
          /* ==========================================
           * 提现中心身份验证 (Withdrawal Access)
           * ========================================== */
          <div className="max-w-md w-full mx-auto my-auto py-8 sm:py-12 px-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-white dark:bg-[#18181B] border border-gray-200/90 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-black/[0.04] dark:shadow-black/40 space-y-6">
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center border border-blue-100 dark:border-blue-800/50">
                  <IconLock size={24} />
                </div>
                <h1 suppressHydrationWarning className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {t.login.title}
                </h1>
                <p suppressHydrationWarning className="text-xs text-gray-500 dark:text-gray-400">
                  {t.login.subtitle}
                </p>
              </div>

              <div className="space-y-4">
                {/* 邮箱输入 */}
                <div>
                  <label suppressHydrationWarning className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    {t.login.emailLabel}
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={e => setLoginEmail(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleLoginSubmit()}
                      placeholder={t.login.emailPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900/80 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                    <IconMail size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>

                {/* 提现密码 */}
                <div>
                  <label suppressHydrationWarning className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    {t.login.pwdLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPwd ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleLoginSubmit()}
                      placeholder={t.login.pwdPlaceholder}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900/80 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPwd(!showLoginPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                    >
                      {showLoginPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                    </button>
                  </div>
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline transition-all"
                    >
                      {t.login.forgotPwd}
                    </button>
                  </div>
                </div>

                {/* 提交按钮 */}
                <button
                  onClick={handleLoginSubmit}
                  disabled={loginSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 mt-2"
                >
                  {loginSubmitting ? (
                    <>
                      <IconLoader2 size={16} className="animate-spin" />
                      <span>{t.login.verifying}</span>
                    </>
                  ) : (
                    <span>{t.login.submitBtn}</span>
                  )}
                </button>
              </div>

              {/* 底部保障背书 */}
              <div suppressHydrationWarning className="border-t border-gray-100 dark:border-zinc-800/80 pt-4 text-center text-[11px] text-gray-400 dark:text-gray-500 leading-relaxed">
                <span>{t.login.securityFootnote}</span>
              </div>
            </div>
          </div>
        )}
      </main>



      {/* ==========================================
       * 弹窗: 找回提现安全密码 (P0)
       * ========================================== */}
      <ForgotPwdModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onSuccess={(sessionToken) => {
          try {
            sessionStorage.setItem('clipper_affiliate_token', sessionToken)
          } catch (_) {}
          setToken(sessionToken)
          loadAffiliateData(sessionToken)
        }}
        initialAccount={loginEmail || ''}
        locale={currentLocale}
        lang={lang}
        showToast={showToast}
      />

      {/* ==========================================
       * 弹窗 2: 方案 A 首次设置提现安全密码
       * ========================================== */}
      <InitPwdModal
        isOpen={showInitPwdModal}
        onClose={() => setShowInitPwdModal(false)}
        onSuccess={() => {
          setAuthData((prev) => (prev ? { ...prev, has_password: true } : prev))
        }}
        token={token}
        authData={authData}
        locale={currentLocale}
        lang={lang}
        showToast={showToast}
      />


      {/* ==========================================
       * 弹窗 4: 渐进式修改密码弹窗 (原密码改密 / 邮箱验证码重置)
       * ========================================== */}
      <ChangePwdModal
        isOpen={showChangePwdModal}
        onClose={() => setShowChangePwdModal(false)}
        token={token}
        authData={authData}
        locale={currentLocale}
        lang={lang}
        showToast={showToast}
      />


      {/* ==========================================
       * 弹窗 6: 出款二次安全验密弹窗 (方案 B)
       * ========================================== */}
      <ConfirmWithdrawModal
        isOpen={showConfirmWithdrawModal}
        onClose={() => {
          setShowConfirmWithdrawModal(false)
          setIsAccountChanged(false)
        }}
        onConfirm={handleConfirmWithdrawal}
        onForgotPassword={() => {
          setShowConfirmWithdrawModal(false)
          setShowForgotModal(true)
        }}
        withdrawAmount={withdrawAmount}
        estimatedCny={
          withdrawAmount && !isNaN(parseFloat(withdrawAmount))
            ? (parseFloat(withdrawAmount) * (authData?.exchange_rates?.USD_CNY || 7.2)).toFixed(2)
            : ''
        }
        payoutType={pendingWithdrawPayoutType}
        payoutAccount={
          pendingWithdrawPayoutType === 'wise'
            ? (wiseMode === 'email' ? wiseEmail : (wiseCountry === 'EU' ? wiseDetails.iban : wiseDetails.account_number))
            : (isEditingAlipay ? alipayAccountInput : (authData?.bound_alipay || alipayAccountInput))
        }
        payoutName={
          pendingWithdrawPayoutType === 'wise'
            ? wiseRecipientName
            : (isEditingAlipay ? realNameInput : (authData?.bound_real_name || realNameInput))
        }
        isAccountChanged={isAccountChanged}
        token={token}
        authData={authData}
        submitting={withdrawSubmitting}
        locale={currentLocale}
        lang={lang}
        showToast={showToast}
      />

      {/* 页脚版权与免责 */}
      <footer className="mt-auto border-t border-black/[0.06] dark:border-white/[0.08] py-8 text-center text-xs text-gray-400 dark:text-gray-500 space-y-2">
        <p suppressHydrationWarning>{t.dashboard?.footerTitle || 'Notion 智能剪藏 (Notion Clipper) · 推广合伙人与收益结算中心'}</p>
        <p className="text-[11px] text-gray-400/80">
          Global USD Standard Ledger · Direct Payout via Alipay & Wise Cross-Border Network
        </p>
      </footer>
    </div>
  )
}

// 采用独立全屏布局，彻底摆脱博客主题双层 Header 与文章页脚冲突
AffiliatePage.getLayout = function getLayout(page) {
  return page
}
