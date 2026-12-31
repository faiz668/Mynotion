'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { checkIsEnglish, resolveLandingLocale } from '../utils/i18n'

/**
 * 极简通用图片全屏灯箱放大预览组件 (Lightbox Modal)
 */
export default function ImageLightbox({ src, alt, visible, onClose }) {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)

  const closeTitle = {
    'zh-CN': '关闭预览 (Esc)',
    'zh-TW': '關閉預覽 (Esc)',
    en: 'Close Preview (Esc)',
    ja: 'プレビューを閉じる (Esc)',
    ko: '미리보기 닫기 (Esc)',
    pt: 'Fechar Visualização (Esc)'
  }[currentLocale] || (isEn ? 'Close Preview (Esc)' : '关闭预览 (Esc)')

  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'Escape') onClose()
    }
    if (visible) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [visible, onClose])

  if (!visible || !src) return null

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 md:p-8 animate-fadeIn transition-opacity duration-200"
      onClick={onClose}
    >
      {/* 右上角关闭按钮 */}
      <button
        onClick={onClose}
        className="absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full backdrop-blur-sm transition-all focus:outline-none z-10"
        title={closeTitle}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* 居中大图容器 */}
      <div
        className="relative max-w-5xl max-h-[90vh] flex flex-col items-center justify-center select-none"
        onClick={e => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt || 'Preview'}
          className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border border-white/10"
        />
        {alt && (
          <div className="mt-3 text-center text-xs md:text-sm text-gray-300 font-medium bg-black/50 px-4 py-1.5 rounded-full border border-white/10">
            {alt}
          </div>
        )}
      </div>
    </div>
  )
}
