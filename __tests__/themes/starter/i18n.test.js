import { detectBrowserLang, getTranslation, StarterLangProvider, useStarterLang } from '@/themes/starter/i18n'
import React from 'react'
import { render, screen, act } from '@testing-library/react'

describe('themes/starter/i18n language detection & lookup', () => {
  const origNavigator = global.navigator
  const origLocation = window.location

  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  afterEach(() => {
    Object.defineProperty(global, 'navigator', {
      value: origNavigator,
      writable: true,
      configurable: true
    })
    if (typeof window !== 'undefined' && window.history) {
      window.history.pushState({}, '', '/')
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  it('detects zh for zh-CN, zh-TW, and zh-HK locales', () => {
    Object.defineProperty(global, 'navigator', {
      value: { languages: ['zh-CN', 'en-US'], language: 'zh-CN' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('zh')

    Object.defineProperty(global, 'navigator', {
      value: { languages: ['zh-TW'], language: 'zh-TW' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('zh')
  })

  it('detects en for all overseas / non-Chinese locales', () => {
    Object.defineProperty(global, 'navigator', {
      value: { languages: ['en-US', 'en'], language: 'en-US' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('en')

    Object.defineProperty(global, 'navigator', {
      value: { languages: ['ja-JP'], language: 'ja-JP' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('en')

    Object.defineProperty(global, 'navigator', {
      value: { languages: ['fr-FR'], language: 'fr-FR' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('en')
  })

  it('prioritizes URL search param ?lang= over localStorage and navigator', () => {
    window.history.pushState({}, '', '/?lang=en')
    localStorage.setItem('starter_lang', 'zh')
    expect(detectBrowserLang()).toBe('en')

    window.history.pushState({}, '', '/?lang=zh')
    localStorage.setItem('starter_lang', 'en')
    expect(detectBrowserLang()).toBe('zh')

    window.history.pushState({}, '', '/')
  })

  it('prioritizes stored language from localStorage over navigator', () => {
    localStorage.setItem('starter_lang', 'en')
    Object.defineProperty(global, 'navigator', {
      value: { languages: ['zh-CN'], language: 'zh-CN' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('en')

    localStorage.setItem('starter_lang', 'zh')
    Object.defineProperty(global, 'navigator', {
      value: { languages: ['en-US'], language: 'en-US' },
      writable: true,
      configurable: true
    })
    expect(detectBrowserLang()).toBe('zh')
  })

  it('retrieves nested keys with fallback', () => {
    expect(getTranslation('en', 'brand.title')).toBe('LifeOS')
    expect(getTranslation('zh', 'brand.title')).toBe('知行OS')
    expect(getTranslation('en', 'nonexistent.key', 'Fallback Text')).toBe('Fallback Text')
    expect(getTranslation('zh', 'nonexistent.key', 'Fallback Text')).toBe('Fallback Text')
  })

  it('provides context with lang, isEn, t, and setLang', () => {
    function ConsumerComponent() {
      const { lang, isEn, t, setLang } = useStarterLang()
      return (
        <div>
          <span data-testid="lang">{lang}</span>
          <span data-testid="isEn">{String(isEn)}</span>
          <span data-testid="title">{t('brand.title')}</span>
          <button data-testid="btn-en" onClick={() => setLang('en')}>
            Switch to EN
          </button>
          <button data-testid="btn-zh" onClick={() => setLang('zh')}>
            Switch to ZH
          </button>
        </div>
      )
    }

    render(
      <StarterLangProvider>
        <ConsumerComponent />
      </StarterLangProvider>
    )

    expect(screen.getByTestId('title')).toBeInTheDocument()

    act(() => {
      screen.getByTestId('btn-en').click()
    })
    expect(screen.getByTestId('lang').textContent).toBe('en')
    expect(screen.getByTestId('isEn').textContent).toBe('true')
    expect(screen.getByTestId('title').textContent).toBe('LifeOS')
    expect(localStorage.getItem('starter_lang')).toBe('en')

    act(() => {
      screen.getByTestId('btn-zh').click()
    })
    expect(screen.getByTestId('lang').textContent).toBe('zh')
    expect(screen.getByTestId('isEn').textContent).toBe('false')
    expect(screen.getByTestId('title').textContent).toBe('知行OS')
    expect(localStorage.getItem('starter_lang')).toBe('zh')
  })
})
