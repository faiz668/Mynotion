import { useGlobal } from '@/lib/global'
import { saveDarkModeToLocalStorage } from '@/themes/theme'
import { Moon, Sun } from '@/components/HeroIcons'
import { useEffect, useImperativeHandle } from 'react'

/**
 * 深色/浅色模式切换（同步 html class、data-theme 与 theme-color）
 */
const DarkModeButton = props => {
  const { cRef, className } = props
  const { isDarkMode, updateDarkMode } = useGlobal()

  const applyThemeDom = dark => {
    const htmlElement = document.documentElement
    htmlElement.classList.remove(dark ? 'light' : 'dark')
    htmlElement.classList.add(dark ? 'dark' : 'light')
    htmlElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', dark ? '#121314' : '#f2eee4')
  }

  useEffect(() => {
    applyThemeDom(isDarkMode)
  }, [isDarkMode])

  const handleChangeDarkMode = () => {
    const newStatus = !isDarkMode
    saveDarkModeToLocalStorage(newStatus)
    updateDarkMode(newStatus)
    applyThemeDom(newStatus)
  }

  useImperativeHandle(cRef, () => ({
    handleChangeDarkMode
  }))

  return (
    <button
      type='button'
      onClick={handleChangeDarkMode}
      aria-label={isDarkMode ? '切换为日间暖纸模式' : '切换为夜间石墨模式'}
      title={isDarkMode ? '切换为日间暖纸模式' : '切换为夜间石墨模式'}
      style={{ color: 'var(--heo-ink-secondary)' }}
      className={`${className || ''} cursor-pointer rounded-full w-9 h-9 flex justify-center items-center duration-200 transition-colors hover:opacity-80`}>
      <span id='darkModeButton' className='w-5 h-5 flex items-center justify-center'>
        {isDarkMode ? <Sun /> : <Moon />}
      </span>
    </button>
  )
}

export default DarkModeButton
