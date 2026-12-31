import React, { useState, useEffect } from 'react'
import { IconShieldCheck, IconX, IconLoader2, IconEye, IconEyeOff } from '@tabler/icons-react'
import { getAffiliateTranslation } from '@/components/affiliate/locales'

export default function ForgotPwdModal({
  isOpen,
  onClose,
  onSuccess,
  initialAccount = '',
  locale,
  lang = 'zh',
  showToast
}) {
  const [forgotAccount, setForgotAccount] = useState(initialAccount)
  const [forgotOtpCode, setForgotOtpCode] = useState('')
  const [forgotNewPassword, setForgotNewPassword] = useState('')
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('')
  const [showForgotNewPwd, setShowForgotNewPwd] = useState(false)
  const [forgotCooldown, setForgotCooldown] = useState(0)
  const [forgotSendingOtp, setForgotSendingOtp] = useState(false)
  const [forgotSubmitting, setForgotSubmitting] = useState(false)

  const activeLocale = locale || (lang === 'en' ? 'en' : (lang === 'zh' ? 'zh-CN' : lang)) || 'zh-CN'
  const t = getAffiliateTranslation(activeLocale)
  const m = t.forgotModal

  useEffect(() => {
    if (initialAccount) {
      setForgotAccount(initialAccount)
    }
  }, [initialAccount])

  useEffect(() => {
    if (forgotCooldown <= 0) return
    const timer = setInterval(() => {
      setForgotCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [forgotCooldown])

  if (!isOpen) return null

  const handleSendForgotOtp = async () => {
    if (!forgotAccount.trim()) {
      if (showToast) showToast(m.errEmptyAccount, 'error')
      return
    }
    if (forgotCooldown > 0 || forgotSendingOtp) return
    setForgotSendingOtp(true)

    try {
      const res = await fetch('/api/affiliate/send-verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account: forgotAccount.trim(),
          scene: 'reset_password'
        })
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || m.errFailed || '发送验证码失败')
      }

      if (showToast) showToast(data.message || m.otpSentToast || '📩 若该账号存在，验证码已发送至您的注册邮箱', 'success')
      setForgotCooldown(60)
    } catch (err) {
      if (showToast) showToast(err.message || m.errFailed || '发送验证码失败', 'error')
    } finally {
      setForgotSendingOtp(false)
    }
  }

  const handleClose = () => {
    if (onClose) onClose()
    setForgotOtpCode('')
    setForgotNewPassword('')
    setForgotConfirmPassword('')
    setShowForgotNewPwd(false)
  }

  const handleForgotSubmit = async () => {
    if (!forgotAccount.trim()) {
      if (showToast) showToast(m.errEmptyAccount, 'error')
      return
    }
    if (!forgotOtpCode.trim()) {
      if (showToast) showToast(m.errEmptyCode, 'error')
      return
    }
    if (!forgotNewPassword || !forgotConfirmPassword) {
      if (showToast) showToast(m.errEmptyPwd, 'error')
      return
    }
    if (forgotNewPassword.length < 6) {
      if (showToast) showToast(m.errShortPwd, 'error')
      return
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      if (showToast) showToast(m.errPwdMismatch, 'error')
      return
    }

    setForgotSubmitting(true)
    try {
      const res = await fetch('/api/affiliate/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_with_code',
          account: forgotAccount.trim(),
          code: forgotOtpCode.trim(),
          new_password: forgotNewPassword
        })
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || m.errFailed || '重置密码失败')
      }

      if (showToast) showToast(m.successToast, 'success')
      const sessionToken = data.session_token
      if (sessionToken && onSuccess) {
        onSuccess(sessionToken)
      }
      handleClose()
    } catch (err) {
      if (showToast) showToast(err.message || m.errFailed || '重置密码失败', 'error')
    } finally {
      setForgotSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 p-1.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          <IconX size={18} />
        </button>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 mx-auto flex items-center justify-center mb-3">
            <IconShieldCheck size={26} stroke={2.5} />
          </div>
          <h3 className="text-lg font-bold">
            {m.title}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
            {m.subtitle}
          </p>
        </div>

        <div className="space-y-3.5 text-left">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.accountLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder={m.accountPlaceholder}
              value={forgotAccount}
              onChange={(e) => setForgotAccount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.codeLabel} <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                placeholder={m.codePlaceholder}
                value={forgotOtpCode}
                onChange={(e) => setForgotOtpCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 font-mono font-bold tracking-widest focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                type="button"
                onClick={handleSendForgotOtp}
                disabled={forgotCooldown > 0 || forgotSendingOtp}
                className="shrink-0 px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-700/50 text-xs font-medium transition-colors disabled:opacity-50"
              >
                {forgotCooldown > 0
                  ? `${forgotCooldown}${m.cooldownSuffix || 's'}`
                  : forgotSendingOtp
                    ? m.sendingCode
                    : m.sendCode}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.newPwdLabel} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showForgotNewPwd ? 'text' : 'password'}
                placeholder={m.newPwdPlaceholder}
                value={forgotNewPassword}
                onChange={(e) => setForgotNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none pr-10"
              />
              <button
                type="button"
                onClick={() => setShowForgotNewPwd(!showForgotNewPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {showForgotNewPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.confirmPwdLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type={showForgotNewPwd ? 'text' : 'password'}
              placeholder={m.confirmPwdPlaceholder}
              value={forgotConfirmPassword}
              onChange={(e) => setForgotConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleForgotSubmit}
          disabled={forgotSubmitting}
          className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {forgotSubmitting ? (
            <>
              <IconLoader2 size={16} className="animate-spin" />
              <span>{m.submitting}</span>
            </>
          ) : (
            <span>{m.submitBtn}</span>
          )}
        </button>
      </div>
    </div>
  )
}
