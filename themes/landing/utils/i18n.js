import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { LOCALES } from './locales'

/**
 * 6 大支持语言代码
 */
export const SUPPORTED_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'pt']

/**
 * 语言元数据与路径前缀定义
 */
export const LOCALE_INFO = {
  'zh-CN': { code: 'zh-CN', label: '简体中文', nativeLabel: '简体中文', prefix: '' },
  'zh-TW': { code: 'zh-TW', label: '繁體中文', nativeLabel: '繁體中文', prefix: '/zh-tw' },
  en: { code: 'en', label: 'English', nativeLabel: 'English', prefix: '/en' },
  ja: { code: 'ja', label: '日本語', nativeLabel: '日本語', prefix: '/ja' },
  ko: { code: 'ko', label: '한국어', nativeLabel: '한국어', prefix: '/ko' },
  pt: { code: 'pt', label: 'Português', nativeLabel: 'Português', prefix: '/pt' }
}

export const LANDING_LOCALE_STORAGE_KEY = 'clipper_landing_locale'

/**
 * 多语言解析器：根据路径前缀、router.locale、localStorage 优先级解析当前语言
 * 优先级: router.asPath 前缀 > router.locale > localStorage > 默认 'zh-CN'
 * @param {import('next/router').NextRouter} router
 * @returns {string} 匹配的语言代码 (如 'zh-CN', 'en', 'ja', 'ko', 'zh-TW', 'pt')
 */
export const resolveLandingLocale = (router) => {
  if (router && router.asPath) {
    const asPath = router.asPath
    if (/^\/zh-tw($|[/?#])/i.test(asPath)) return 'zh-TW'
    if (/^\/en($|[/?#])/i.test(asPath)) return 'en'
    if (/^\/ja($|[/?#])/i.test(asPath)) return 'ja'
    if (/^\/ko($|[/?#])/i.test(asPath)) return 'ko'
    if (/^\/pt($|[/?#])/i.test(asPath)) return 'pt'
  }

  if (router && router.locale) {
    const loc = (router.locale || '').toLowerCase()
    if (loc.startsWith('en')) return 'en'
    if (loc.startsWith('ja')) return 'ja'
    if (loc.startsWith('ko')) return 'ko'
    if (loc.startsWith('pt')) return 'pt'
    if (loc.startsWith('zh-tw') || loc.startsWith('zh-hk')) return 'zh-TW'
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const savedLocale = window.localStorage.getItem(LANDING_LOCALE_STORAGE_KEY)
      if (savedLocale && SUPPORTED_LOCALES.includes(savedLocale)) {
        return savedLocale
      }
    } catch (e) {
      // 忽略 localStorage 读取异常
    }
  }

  return 'zh-CN'
}

/**
 * 构造跨语言切换的目标路径
 * 1. 剥离当前可能已有的语言前缀 (/en, /ja, /ko, /zh-tw, /pt)
 * 2. 拼装目标语言前缀
 * 3. 完整保留 Query 参数与 Hash 锚点
 * @param {import('next/router').NextRouter} router
 * @param {string} targetLocale 目标语言代码
 * @returns {string} 目标 URL 路径
 */
export const getLocaleTargetPath = (router, targetLocale) => {
  const targetInfo = LOCALE_INFO[targetLocale] || LOCALE_INFO['zh-CN']
  const targetPrefix = targetInfo?.prefix || ''

  if (!router) {
    return targetPrefix || '/'
  }

  const currentPath = router.asPath || '/'
  const prefixRegex = /^\/(?:zh-tw|en|ja|ko|pt)(?=[/?#]|$)/i
  const cleanPath = currentPath.replace(prefixRegex, '')

  if (!targetPrefix) {
    // 目标为默认中文 (根前缀 '')
    if (!cleanPath || cleanPath === '/') return '/'
    if (cleanPath.startsWith('/')) return cleanPath
    return '/' + cleanPath
  }

  // 目标有前缀 (如 /en, /ja, /ko, /zh-tw, /pt)
  if (!cleanPath || cleanPath === '/') return targetPrefix
  if (cleanPath.startsWith('/?') || cleanPath.startsWith('/#')) {
    return `${targetPrefix}${cleanPath.slice(1)}`
  }
  if (cleanPath.startsWith('?') || cleanPath.startsWith('#')) {
    return `${targetPrefix}${cleanPath}`
  }
  if (!cleanPath.startsWith('/')) {
    return `${targetPrefix}/${cleanPath}`
  }
  return `${targetPrefix}${cleanPath}`
}

/**
 * 执行多语言切换：保存 LocalStorage 并调用 router.push
 * @param {import('next/router').NextRouter} router
 * @param {string} targetLocale 目标语言代码
 */
export const performLanguageChange = (router, targetLocale) => {
  if (!router) return
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(LANDING_LOCALE_STORAGE_KEY, targetLocale)
    } catch (e) {}
  }
  const targetPath = getLocaleTargetPath(router, targetLocale)
  router.push(targetPath, targetPath, { locale: targetLocale })
}

/**
 * 获取指定语言的 landing 字典包，未知语言安全兜底至 zh-CN
 * @param {string} locale
 * @returns {object}
 */
export const getLandingTranslations = (locale) => {
  if (!locale) return LOCALES['zh-CN']
  return LOCALES[locale] || LOCALES['zh-CN']
}


/**
 * 统一判定当前路由或上下文是否为英文环境
 * @param {import('next/router').NextRouter} router
 */
export const checkIsEnglish = (router) => {
  if (!router) return false
  const asPath = router.asPath || ''
  const locale = (router.locale || '').toLowerCase()
  return /^\/en($|[/?#])/.test(asPath) || locale.startsWith('en')
}

/**
 * 获取切换语言后的目标路径 (兼容旧双语调用)
 * @param {import('next/router').NextRouter} router
 */
export const getToggledLanguagePath = (router) => {
  if (!router) return '/'
  const currentPath = router.asPath || '/'
  const isEn = checkIsEnglish(router)
  if (isEn) {
    let target = currentPath.replace(/^\/en(?=[/?#]|$)/, '') || '/'
    if (!target.startsWith('/')) target = '/' + target
    return target
  }
  let target = currentPath === '/' ? '/en' : `/en${currentPath.startsWith('/') ? '' : '/'}${currentPath}`
  return target
}

/**
 * 统一执行中英多语言路由切换 (兼容旧双语调用)
 * @param {import('next/router').NextRouter} router
 */
export const performLanguageToggle = (router) => {
  if (!router) return
  const isEn = checkIsEnglish(router)
  const defaultLocale = BLOG?.LANG || 'zh-CN'
  const currentPath = router.asPath || '/'

  if (isEn) {
    let targetPath = currentPath.replace(/^\/en(?=[/?#]|$)/, '') || '/'
    if (!targetPath.startsWith('/')) targetPath = '/' + targetPath
    router.push(targetPath, targetPath, { locale: defaultLocale })
  } else {
    let targetPath = currentPath
    if (!targetPath.startsWith('/')) targetPath = '/' + targetPath
    router.push(targetPath, targetPath, { locale: 'en' })
  }
}

/**
 * 严格防污染的双语配置解算器
 * 英文模式下优先读取 Notion 数据表或 CONFIG 中的英文专属配置，严禁回退至中文属性
 * @param {boolean} isEn 是否英文
 * @param {string} key 中文属性键
 * @param {string} keyEn 英文属性键
 * @param {string} fallbackEn 英文兜底值
 * @param {string} fallbackZh 中文兜底值
 */
export const getLocalizedConfig = (isEn, key, keyEn, fallbackEn, fallbackZh) => {
  if (isEn) {
    // 1. 优先读取 Notion 数据表或 CONFIG 中的英文专属配置
    const valEn = siteConfig(keyEn, null, CONFIG)
    if (valEn !== null && valEn !== undefined && valEn !== '') {
      return valEn
    }
    // 2. 严禁回退至中文属性 key，直接使用 CONFIG[keyEn] 或 fallbackEn
    return CONFIG[keyEn] || fallbackEn
  }

  // 中文模式：读取 Notion 数据表或 CONFIG 中的中文属性
  const valZh = siteConfig(key, null, CONFIG)
  if (valZh !== null && valZh !== undefined && valZh !== '') {
    return valZh
  }
  return CONFIG[key] || fallbackZh
}

/**
 * 6-语言环境通用配置与字典解算器
 * 支持 Notion 数据表/环境变量针对特定语言自定义覆盖，未配置时安全降级至字典文本
 * @param {string} locale 当前语言 (zh-CN, zh-TW, en, ja, ko, pt)
 * @param {string} key 中文属性键 (如 'LANDING_HERO_TITLE_1')
 * @param {string} keyEn 英文属性键 (如 'LANDING_HERO_TITLE_1_EN')
 * @param {string} fallbackValue 当前语言在字典中的默认翻译文本
 */
export const getMultiLangText = (locale, key, keyEn, fallbackValue) => {
  if (locale === 'en') {
    const valEn = siteConfig(keyEn, null, CONFIG)
    if (valEn !== null && valEn !== undefined && valEn !== '') return valEn
    return fallbackValue || CONFIG[keyEn]
  }
  if (locale === 'zh-CN') {
    const valZh = siteConfig(key, null, CONFIG)
    if (valZh !== null && valZh !== undefined && valZh !== '') return valZh
    return fallbackValue || CONFIG[key]
  }
  // ja, ko, zh-TW, pt: 优先检查是否有针对特定语言的自定义配置 (如 LANDING_HERO_TITLE_1_JA)
  const localeSuffix = (locale || '').toUpperCase().replace('-', '_')
  const customVal = siteConfig(`${key}_${localeSuffix}`, null, CONFIG)
  if (customVal !== null && customVal !== undefined && customVal !== '') {
    return customVal
  }
  return fallbackValue
}

