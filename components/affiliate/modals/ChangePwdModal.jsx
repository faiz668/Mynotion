import React, { useState, useEffect } from 'react'
import { IconLock, IconX, IconEye, IconEyeOff, IconAlertTriangle, IconLoader2 } from '@tabler/icons-react'
import { getAffiliateTranslation } from '@/components/affiliate/locales'

export default function ChangePwdModal({
  isOpen,
  onClose,
  token,
  authData,
  locale,
  lang = 'zh',
  showToast
}) {
  const [pwdStep, setPwdStep] = useState('normal') // 'normal' | 'otp'
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [showOldPwd, setShowOldPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [pwdOtpCode, setPwdOtpCode] = useState('')
  const [pwdOtpCooldown, setPwdOtpCooldown] = useState(0)
  const [pwdSendingOtp, setPwdSendingOtp] = useState(false)
  const [pwdSubmitting, setPwdSubmitting] = useState(false)
  const [pwdErrorCount, setPwdErrorCount] = useState(0)

  const activeLocale = locale || (lang === 'en' ? 'en' : (lang === 'zh' ? 'zh-CN' : lang)) || 'zh-CN'
  const t = getAffiliateTranslation(activeLocale)
  const m = t.changeModal

  useEffect(() => {
    if (pwdOtpCooldown <= 0) return
    const timer = setInterval(() => {
      setPwdOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [pwdOtpCooldown])

  if (!isOpen) return null

  const handleClose = () => {
    if (onClose) onClose()
    setPwdStep('normal')
    setOldPassword('')
    setNewPassword('')
    setConfirmNewPassword('')
    setShowOldPwd(false)
    setShowNewPwd(false)
    setPwdOtpCode('')
  }

  const handleSendPwdOtp = async () => {
    if (pwdOtpCooldown > 0 || pwdSendingOtp) return
    setPwdSendingOtp(true)
    try {
      const res = await fetch('/api/affiliate/send-verify-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: authData?.user_id,
          scene: 'change_password'
        })
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || m.errFailed || '发送验证码失败')
      }
      if (showToast) showToast(data.message || m.otpSentToast || '📩 安全验证码已发送至您的 Notion 注册邮箱', 'success')
      setPwdOtpCooldown(60)
    } catch (err) {
      if (showToast) showToast(err.message || m.errFailed || '发送验证码失败', 'error')
    } finally {
      setPwdSendingOtp(false)
    }
  }

  const handleChangePasswordSubmit = async () => {
    if (pwdStep === 'normal') {
      if (!oldPassword || !newPassword || !confirmNewPassword) {
        if (showToast) showToast(m.errEmpty, 'error')
        return
      }
      if (newPassword !== confirmNewPassword) {
        if (showToast) showToast(m.errMismatch, 'error')
        return
      }
      if (newPassword.length < 6 || newPassword.length > 32) {
        if (showToast) showToast(m.errLength, 'error')
        return
      }

      setPwdSubmitting(true)
      try {
        const res = await fetch('/api/affiliate/password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            action: 'change_with_old',
            token,
            user_code: authData?.user_code,
            old_password: oldPassword,
            new_password: newPassword,
            confirm_password: confirmNewPassword
          })
        })

        const data = await res.json()
        if (!res.ok || !data.ok) {
          if (data.require_email_verify || data.error?.includes('5 次')) {
            setPwdStep('otp')
            setPwdErrorCount(5)
            if (showToast) showToast(m.otpSubtitle || '原密码输错达到 5 次，已开启邮箱安全重置模式', 'info')
            handleSendPwdOtp()
            return
          }
          setPwdErrorCount((prev) => prev + 1)
          throw new Error(data.error || m.errFailed || '修改密码失败')
        }

        if (showToast) showToast(m.successToast, 'success')
        handleClose()
      } catch (err) {
        if (showToast) showToast(err.message || m.errFailed || '修改密码失败', 'error')
      } finally {
        setPwdSubmitting(false)
      }
    } else {
      if (!pwdOtpCode.trim() || !newPassword || !confirmNewPassword) {
        if (showToast) showToast(m.errEmpty, 'error')
        return
      }
      if (newPassword !== confirmNewPassword) {
        if (showToast) showToast(m.errMismatch, 'error')
        return
      }
      if (newPassword.length < 6 || newPassword.length > 32) {
        if (showToast) showToast(m.errLength, 'error')
        return
      }

      setPwdSubmitting(true)
      try {
        const res = await fetch('/api/affiliate/password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reset_with_code',
            email: authData?.email || authData?.user_id,
            user_code: authData?.user_code,
            verify_code: pwdOtpCode.trim(),
            new_password: newPassword,
            confirm_password: confirmNewPassword
          })
        })

        const data = await res.json()
        if (!res.ok || !data.ok) {
          throw new Error(data.error || m.errFailed || '重置密码失败')
        }

        if (showToast) showToast(m.successToast, 'success')
        handleClose()
      } catch (err) {
        if (showToast) showToast(err.message || m.errFailed || '重置密码失败', 'error')
      } finally {
        setPwdSubmitting(false)
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 relative">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 p-1.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          <IconX size={18} />
        </button>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 mx-auto flex items-center justify-center mb-3">
            <IconLock size={24} />
          </div>
          <h3 className="text-lg font-bold">
            {pwdStep === 'normal' ? m.title : (m.otpTitle || m.title)}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {pwdStep === 'normal'
              ? m.subtitle
              : (m.otpSubtitle || m.subtitle)}
          </p>
        </div>

        {pwdStep === 'otp' && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed text-left flex items-start gap-2">
            <IconAlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
            <span>{m.otpSubtitle || m.subtitle}</span>
          </div>
        )}

        <div className="space-y-3.5 text-left">
          {pwdStep === 'normal' ? (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
                {m.oldPwdLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showOldPwd ? 'text' : 'password'}
                  placeholder={m.oldPwdPlaceholder}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPwd(!showOldPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  {showOldPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPwdStep('otp')
                    handleSendPwdOtp()
                  }}
                  className="text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline transition-all"
                >
                  {m.forgotOldPwd}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
                {m.otpCodeLabel} <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder={
                    m.otpCodePlaceholder || (
                      activeLocale.startsWith('en') ? 'Enter 6-digit code' :
                      activeLocale.startsWith('ja') ? '6桁の認証コードを入力' :
                      activeLocale.startsWith('ko') ? '6자리 인증 코드 입력' :
                      activeLocale.startsWith('pt') ? 'Digite o código de 6 dígitos' :
                      activeLocale === 'zh-TW' ? '請輸入 6 位數字驗證碼' :
                      '请输入 6 位数字验证码'
                    )
                  }
                  value={pwdOtpCode}
                  onChange={(e) => setPwdOtpCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 font-mono font-bold tracking-widest focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  type="button"
                  onClick={handleSendPwdOtp}
                  disabled={pwdOtpCooldown > 0 || pwdSendingOtp}
                  className="shrink-0 px-3 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-medium text-blue-600 dark:text-blue-400 border border-gray-300 dark:border-zinc-700 disabled:opacity-50 transition-colors"
                >
                  {pwdOtpCooldown > 0
                    ? `${pwdOtpCooldown}${t.forgotModal?.cooldownSuffix || 's'}`
                    : pwdSendingOtp
                      ? m.sendingOtp
                      : m.sendOtp}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.newPwdLabel} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNewPwd ? 'text' : 'password'}
                placeholder={m.newPwdPlaceholder}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd(!showNewPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {showNewPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.confirmLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type={showNewPwd ? 'text' : 'password'}
              placeholder={m.confirmPlaceholder}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleChangePasswordSubmit}
          disabled={pwdSubmitting}
          className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {pwdSubmitting ? (
            <>
              <IconLoader2 size={16} className="animate-spin" />
              <span>{m.submitting}</span>
            </>
          ) : (
            <span>{pwdStep === 'normal' ? m.submitBtn : (m.submitResetBtn || m.submitBtn)}</span>
          )}
        </button>
      </div>
    </div>
  )
}
