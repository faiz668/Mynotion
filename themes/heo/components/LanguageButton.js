import BLOG from '@/blog.config'
import { useRouter } from 'next/router'

/**
 * Heo 主题多语言切换按钮
 */
const LanguageButton = ({ className }) => {
  const router = useRouter()
  const isEnglish = router?.asPath?.startsWith('/en') || router?.locale === 'en'

  const toggleLanguage = () => {
    const defaultLocale = BLOG.LANG || 'zh-CN'
    const currentPath = router?.asPath || '/'
    if (isEnglish) {
      let targetPath = currentPath.replace(/^\/en(?=[/?#]|$)/, '') || '/'
      if (!targetPath.startsWith('/')) targetPath = '/' + targetPath
      router?.push(targetPath, targetPath, { locale: defaultLocale })
    } else {
      let targetPath = currentPath
      if (!targetPath.startsWith('/')) targetPath = '/' + targetPath
      router?.push(targetPath, targetPath, { locale: 'en' })
    }
  }

  return (
    <div
      onClick={toggleLanguage}
      title={isEnglish ? '切换至中文' : 'Switch to English'}
      aria-label={isEnglish ? '切换至中文' : 'Switch to English'}
      role='button'
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          toggleLanguage()
        }
      }}
      className={`${
        className || ''
      } cursor-pointer hover:bg-black hover:bg-opacity-10 dark:hover:bg-white dark:hover:bg-opacity-10 rounded-full w-10 h-10 flex justify-center items-center duration-200 transition-all text-xs font-bold select-none`}
    >
      <span className='hover:scale-110 duration-200 transition-transform flex items-center justify-center space-x-0.5'>
        <span>🌐</span>
        <span>{isEnglish ? '中' : 'EN'}</span>
      </span>
    </div>
  )
}

export default LanguageButton
