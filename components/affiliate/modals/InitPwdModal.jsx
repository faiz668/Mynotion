import React, { useState } from 'react'
import { IconShieldCheck, IconEye, IconEyeOff, IconLoader2 } from '@tabler/icons-react'
import { getAffiliateTranslation } from '@/components/affiliate/locales'

export default function InitPwdModal({
  isOpen,
  onClose,
  onSuccess,
  token,
  authData,
  locale,
  lang = 'zh',
  showToast
}) {
  const [initPassword, setInitPassword] = useState('')
  const [initConfirmPassword, setInitConfirmPassword] = useState('')
  const [showInitPwd, setShowInitPwd] = useState(false)
  const [initPwdSubmitting, setInitPwdSubmitting] = useState(false)

  const activeLocale = locale || (lang === 'en' ? 'en' : (lang === 'zh' ? 'zh-CN' : lang)) || 'zh-CN'
  const t = getAffiliateTranslation(activeLocale)
  const m = t.initModal

  if (!isOpen) return null

  const handleInitPassword = async () => {
    if (!initPassword || !initConfirmPassword) {
      if (showToast) showToast(m.errEmptyPwd, 'error')
      return
    }
    if (initPassword !== initConfirmPassword) {
      if (showToast) showToast(m.errPwdMismatch, 'error')
      return
    }
    if (initPassword.length < 6 || initPassword.length > 32) {
      if (showToast) showToast(m.errShortPwd, 'error')
      return
    }

    setInitPwdSubmitting(true)
    try {
      const res = await fetch('/api/affiliate/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'init',
          token,
          password: initPassword,
          confirm_password: initConfirmPassword
        })
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || m.errFailed || '密码初始化失败')
      }

      if (showToast) showToast(m.successToast, 'success')
      onClose()
      setInitPassword('')
      setInitConfirmPassword('')
      if (onSuccess) onSuccess()
    } catch (err) {
      if (showToast) showToast(err.message || m.errFailed || '密码初始化失败', 'error')
    } finally {
      setInitPwdSubmitting(false)
    }
  }

  const accountLabelText = t.dashboard?.accountLabel || (
    activeLocale.startsWith('en') ? 'Linked Account:' :
    activeLocale.startsWith('ja') ? '連携アカウント：' :
    activeLocale.startsWith('ko') ? '연동 계정:' :
    activeLocale.startsWith('pt') ? 'Conta Vinculada:' :
    activeLocale === 'zh-TW' ? '綁定帳號：' : '绑定账号：'
  )

  const userCodeLabelText = t.dashboard?.userCodeLabel || (
    activeLocale.startsWith('en') ? 'Invite Code:' :
    activeLocale.startsWith('ja') ? '招待コード：' :
    activeLocale.startsWith('ko') ? '추천 코드:' :
    activeLocale.startsWith('pt') ? 'Código de Convite:' :
    activeLocale === 'zh-TW' ? '專屬邀請碼：' : '专属邀请码：'
  )

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 mx-auto flex items-center justify-center mb-3">
            <IconShieldCheck size={26} stroke={2.5} />
          </div>
          <h3 className="text-lg font-bold">{m.title}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
            {m.subtitle}
          </p>
        </div>

        <div className="bg-gray-50/90 dark:bg-black/40 border border-gray-200/80 dark:border-white/10 rounded-2xl p-3.5 text-xs space-y-1.5 text-left">
          <div className="flex justify-between text-gray-600 dark:text-zinc-300">
            <span>{accountLabelText}</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {authData?.email || authData?.user_id}
            </span>
          </div>
          <div className="flex justify-between text-gray-600 dark:text-zinc-300">
            <span>{userCodeLabelText}</span>
            <span className="font-mono font-bold text-gray-900 dark:text-white">
              {authData?.user_code}
            </span>
          </div>
        </div>

        <div className="space-y-3 text-left">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.pwdLabel} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showInitPwd ? 'text' : 'password'}
                placeholder={m.pwdPlaceholder}
                value={initPassword}
                onChange={(e) => setInitPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none pr-10"
              />
              <button
                type="button"
                onClick={() => setShowInitPwd(!showInitPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {showInitPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1">
              {m.confirmLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type={showInitPwd ? 'text' : 'password'}
              placeholder={m.confirmPlaceholder}
              value={initConfirmPassword}
              onChange={(e) => setInitConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/30 border border-gray-300 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleInitPassword}
          disabled={initPwdSubmitting}
          className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {initPwdSubmitting ? (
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
