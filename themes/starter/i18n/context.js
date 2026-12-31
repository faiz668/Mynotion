import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react'
import zh from './locales/zh'
import en from './locales/en'

export const LOCALES = { zh, en }

/**
 * Detects the user's preferred language.
 * Checks localStorage first, then navigator language preferences.
 * Defaults to 'zh' if navigator language starts with 'zh', otherwise 'en'.
 * In SSR / unknown environments, defaults to 'zh'.
 */
export function detectBrowserLang() {
  try {
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      const urlParams = new URLSearchParams(window.location.search)
      const qLang = urlParams.get('lang')?.toLowerCase()
      if (qLang === 'zh' || qLang === 'en') return qLang
    }

    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('starter_lang')
      if (stored === 'zh' || stored === 'en') return stored
    }

    const nav =
      typeof navigator !== 'undefined'
        ? navigator
        : typeof window !== 'undefined'
        ? window.navigator
        : null

    if (!nav) return 'zh'

    const navLang =
      (nav.languages && nav.languages[0]) || nav.language || ''
    return navLang.toLowerCase().startsWith('zh') ? 'zh' : 'en'
  } catch (_) {
    return 'zh'
  }
}

/**
 * Retrieves nested translation token by dot-separated path.
 * e.g. getTranslation('en', 'brand.title', 'Fallback') => 'LifeOS'
 */
export function getTranslation(lang, path, fallback = '') {
  if (!path || typeof path !== 'string') return fallback
  const dict = LOCALES[lang] || LOCALES.zh
  const keys = path.split('.')
  let current = dict
  for (const k of keys) {
    if (
      current &&
      typeof current === 'object' &&
      Object.prototype.hasOwnProperty.call(current, k)
    ) {
      current = current[k]
    } else {
      return fallback
    }
  }
  return current !== undefined ? current : fallback
}

export const StarterLangContext = createContext({
  lang: 'zh',
  setLang: () => {},
  isEn: false,
  t: (path, fallback = '') => getTranslation('zh', path, fallback),
  dict: zh,
  hasProvider: false
})

export function StarterLangProvider({ children, initialLang }) {
  const [lang, setLangState] = useState(initialLang || 'zh')

  useEffect(() => {
    if (!initialLang) {
      const detected = detectBrowserLang()
      setLangState(detected)
    }
  }, [initialLang])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
    }
  }, [lang])

  const setLang = useCallback(newLang => {
    const target = newLang === 'en' ? 'en' : 'zh'
    setLangState(target)
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('starter_lang', target)
      }
    } catch (_) {}
  }, [])

  const t = useCallback(
    (path, fallback = '') => getTranslation(lang, path, fallback),
    [lang]
  )

  const value = useMemo(
    () => ({
      lang,
      setLang,
      isEn: lang === 'en',
      t,
      dict: LOCALES[lang] || LOCALES.zh,
      hasProvider: true
    }),
    [lang, setLang, t]
  )

  return (
    <StarterLangContext.Provider value={value}>
      {children}
    </StarterLangContext.Provider>
  )
}

export function useStarterLang() {
  return useContext(StarterLangContext)
}
