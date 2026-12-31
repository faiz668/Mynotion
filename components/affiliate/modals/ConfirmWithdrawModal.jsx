import React, { useState, useEffect } from 'react'
import { IconShieldLock, IconX, IconEye, IconEyeOff, IconLoader2, IconAlertCircle } from '@tabler/icons-react'
import { getAffiliateTranslation, CONFIRM_WITHDRAW_LOCALES } from '@/components/affiliate/locales'

export default function ConfirmWithdrawModal({
  isOpen,
  onClose,
  onConfirm,
  onForgotPassword,
  withdrawAmount,
  estimatedCny,
  payoutType = 'alipay',
  payoutAccount = '',
  payoutName = '',
  isAccountChanged = false,
  token = '',
  authData = null,
  submitting = false,
  locale,
  lang = 'zh',
  showToast
}) {
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [sendingOtp, setSendingOtp] = useState(false)

  const activeLocale = locale || (lang === 'en' ? 'en' : (lang === 'zh' ? 'zh-CN' : lang)) || 'zh-CN'
  const t = getAffiliateTranslation(activeLocale)
  const m = {
    ...(CONFIRM_WITHDRAW_LOCALES[activeLocale] || CONFIRM_WITHDRAW_LOCALES['zh-CN']),
    ...(t?.confirmWithdrawModal || {})
  }

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    if (isOpen) {
      setPassword('')
      setOtp('')
      setShowPwd(false)
      setErrorMsg('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSendOtp = async () => {
    if (cooldown > 0 || sendingOtp) return
    setSendingOtp(true)

    try {
      const res = await fetch('/api/affiliate/send-verify-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          user_id: authData?.user_id,
          scene: payoutType === 'wise' ? 'bind_wise' : 'bind_alipay'
        })
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || m.errFailed || '验证码发送失败')
      }

      if (showToast) showToast(data.message || m.otpSentToast || '📩 验证码已发送至您的 Notion 注册邮箱', 'success')
      setCooldown(60)
    } catch (err) {
      if (showToast) showToast(err.message || m.errFailed || '发送验证码失败', 'error')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    const cleanPwd = password.trim()
    if (!cleanPwd) {
      if (showToast) showToast(m.errEmptyPwd, 'error')
      setErrorMsg(m.errEmptyPwd)
      return
    }
    if (cleanPwd.length < 6 || cleanPwd.length > 32) {
      if (showToast) showToast(m.errPwdLength, 'error')
      setErrorMsg(m.errPwdLength)
      return
    }

    const cleanOtp = otp.trim()
    if (isAccountChanged && !cleanOtp) {
      if (showToast) showToast(m.errEmptyOtp || '请输入邮箱验证码', 'error')
      setErrorMsg(m.errEmptyOtp || '请输入邮箱验证码')
      return
    }

    setErrorMsg('')
    try {
      if (onConfirm) {
        await onConfirm(cleanPwd, isAccountChanged ? cleanOtp : '')
      }
    } catch (err) {
      const isLocked = err?.require_email_verify || (err?.message && (
        err.message.includes('锁定') ||
        err.message.includes('locked') ||
        err.message.includes('ロック') ||
        err.message.includes('잠금') ||
        err.message.includes('bloqueado') ||
        err.message.includes('上限')
      ))
      setErrorMsg(isLocked ? (m.errLocked || err.message) : (err?.message || m.errFailed))
    }
  }

  const isWise = payoutType === 'wise'

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 relative text-left">
        {/* 关闭按钮 */}
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
        >
          <IconX size={20} />
        </button>

        {/* 头部图标与标题 */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-3">
            <IconShieldLock size={26} stroke={2.5} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{m.title}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
            {m.subtitle}
          </p>
        </div>

        {/* 出款信息摘要卡片 */}
        <div className="bg-gray-50/90 dark:bg-black/40 border border-gray-200/80 dark:border-white/10 rounded-2xl p-4 text-xs space-y-2">
          <div className="flex justify-between items-center text-gray-600 dark:text-zinc-300">
            <span className="text-gray-600 dark:text-zinc-300">{m.amountLabel}</span>
            <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
              ${parseFloat(withdrawAmount || 0).toFixed(2)} USD
              {estimatedCny && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 ml-1.5">
                  (≈ ¥{estimatedCny} CNY)
                </span>
              )}
            </span>
          </div>
          <div className="flex justify-between text-gray-600 dark:text-zinc-300">
            <span className="text-gray-600 dark:text-zinc-300">{m.channelLabel}</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {isWise ? m.wiseChannel : m.alipayChannel}
            </span>
          </div>
          <div className="flex justify-between text-gray-600 dark:text-zinc-300">
            <span className="text-gray-600 dark:text-zinc-300">{m.accountLabel}</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">
              {payoutAccount || '—'}
            </span>
          </div>
          {payoutName && (
            <div className="flex justify-between text-gray-600 dark:text-zinc-300">
              <span className="text-gray-600 dark:text-zinc-300">{m.nameLabel}</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {payoutName}
              </span>
            </div>
          )}
        </div>

        {/* 换绑安全提示横幅 */}
        {isAccountChanged && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <IconAlertCircle size={18} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="font-medium">{m.accountChangedBanner}</span>
          </div>
        )}

        {/* 错误提示横幅与自愈入口 */}
        {errorMsg && (
          <div className="p-3 bg-red-500/10 dark:bg-red-950/40 border border-red-500/20 dark:border-red-500/30 rounded-xl text-xs text-red-600 dark:text-red-300 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <IconAlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {(errorMsg.includes('锁定') || errorMsg.includes('locked') || errorMsg.includes('ロック') || errorMsg.includes('잠금') || errorMsg.includes('bloqueado') || errorMsg.includes('上限')) && onForgotPassword && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onForgotPassword()
                }}
                className="self-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-0.5"
              >
                {m.resetPwdBtn || m.forgotPwd} →
              </button>
            )}
          </div>
        )}

        {/* 密码输入表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300">
                {m.pwdLabel} <span className="text-red-500">*</span>
              </label>
              {onForgotPassword && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onForgotPassword()
                  }}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {m.forgotPwd}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={m.pwdPlaceholder}
                disabled={submitting}
                className="w-full bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 dark:focus:ring-amber-400/30 transition-all pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {showPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          {isAccountChanged && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
                {m.otpLabel} <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.trim())}
                  placeholder={m.otpPlaceholder}
                  maxLength={6}
                  disabled={submitting}
                  className="flex-1 bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 dark:focus:ring-amber-400/30 transition-all font-mono tracking-wider"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={cooldown > 0 || sendingOtp || submitting}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  {sendingOtp ? (
                    <IconLoader2 size={13} className="animate-spin" />
                  ) : cooldown > 0 ? (
                    <span>{cooldown}s</span>
                  ) : (
                    <span>{m.getOtpBtn}</span>
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 text-xs font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              {m.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting || !password.trim() || (isAccountChanged && !otp.trim())}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white text-xs font-semibold shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-1.5 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 disabled:shadow-none disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <IconLoader2 size={14} className="animate-spin" />
                  <span>{m.submitting}</span>
                </>
              ) : (
                <span>{m.submitBtn}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}