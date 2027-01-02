import BLOG from '@/blog.config'
import DarkModeButton from '@/components/DarkModeButton'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { Dialog, Transition } from '@headlessui/react'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import {
  Fragment,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react'
import CONFIG from '../config'
import { MenuListSide } from './MenuListSide'
import TagGroups from './TagGroups'

/**
 * 侧边抽屉
 * 移动端的菜单在这里
 */
export default function SlideOver(props) {
  const { cRef, tagOptions } = props
  const [open, setOpen] = useState(false)
  const { locale } = useGlobal()
  const router = useRouter()
  const githubUrl = siteConfig(
    'HEO_INFO_CARD_URL2',
    'https://github.com/one2agi',
    CONFIG
  )
  /**
   * 函数组件暴露方法useImperativeHandle
   **/
  useImperativeHandle(cRef, () => ({
    toggleSlideOvers: toggleSlideOvers
  }))

  /**
   * 开关侧拉抽屉
   */
  const toggleSlideOvers = () => {
    setOpen(!open)
  }

  /**
   * 自动关闭抽屉
   */
  useEffect(() => {
    setOpen(false)
  }, [router])

  return (
    <Transition.Root show={open} as={Fragment}>
      <Dialog as='div' className='relative z-20' onClose={setOpen}>
        <Transition.Child
          as={Fragment}
          enter='ease-in-out duration-500'
          enterFrom='opacity-0'
          enterTo='opacity-100'
          leave='ease-in-out duration-500'
          leaveFrom='opacity-100'
          leaveTo='opacity-0'>
          <div className='fixed inset-0 glassmorphism bg-black bg-opacity-30 transition-opacity' />
        </Transition.Child>

        <div className='fixed inset-0 overflow-hidden'>
          <div className='absolute inset-0 overflow-hidden'>
            <div className='pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10'>
              <Transition.Child
                as={Fragment}
                enter='transform transition ease-in-out duration-500 sm:duration-700'
                enterFrom='translate-x-full'
                enterTo='translate-x-0'
                leave='transform transition ease-in-out duration-500 sm:duration-700'
                leaveFrom='translate-x-0'
                leaveTo='translate-x-full'>
                <Dialog.Panel className='pointer-events-auto relative w-96 max-w-md'>
                  <Transition.Child
                    as={Fragment}
                    enter='ease-in-out duration-500'
                    enterFrom='opacity-0'
                    enterTo='opacity-100'
                    leave='ease-in-out duration-500'
                    leaveFrom='opacity-100'
                    leaveTo='opacity-0'>
                    <div className='absolute left-0 top-0 -ml-8 flex pr-2 pt-4 sm:-ml-10 sm:pr-4'>
                      <button
                        type='button'
                        className='rounded-md text-gray-500 hover:text-white focus:outline-none focus:ring-2 focus:ring-white'
                        onClick={() => setOpen(false)}>
                        <span className='sr-only'>Close panel</span>
                        <i className='fa-solid fa-xmark px-2'></i>
                      </button>
                    </div>
                  </Transition.Child>
                  {/* 内容 */}
                  <div
                    style={{
                      background: 'var(--heo-surface-solid)',
                      color: 'var(--heo-ink)'
                    }}
                    className='flex h-full flex-col overflow-y-scroll py-6 shadow-xl'>
                    <div className='relative mt-6 flex-1 flex-col space-y-3 px-4 sm:px-6'>
                      <section className='space-y-2 flex flex-col'>
                        {/* 切换多语言 */}
                        <LanguageBlockButton />
                        {/* 切换深色模式 */}
                        <DarkModeBlockButton />
                      </section>

                      <section className='space-y-2 flex flex-col'>
                        <div>{locale.COMMON.BLOG}</div>
                        {/* 导航按钮 */}
                        <div className='gap-2 grid grid-cols-2'>
                          <Button title={'主页'} url={'/'} />
                          {githubUrl && (
                            <Button
                              title={'GitHub'}
                              url={githubUrl}
                              external
                            />
                          )}
                        </div>
                        {/* 用户自定义菜单 */}
                        <MenuListSide {...props} />
                      </section>

                      <section className='space-y-2 flex flex-col'>
                        <div>{locale.COMMON.TAGS}</div>
                        <TagGroups tags={tagOptions} />
                      </section>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
}

/**
 * 多语言切换块按钮
 */
function LanguageBlockButton() {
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
    <button
      onClick={toggleLanguage}
      style={{
        background: 'var(--heo-surface-soft)',
        borderColor: 'var(--heo-border)',
        color: 'var(--heo-ink)'
      }}
      className='group duration-200 hover:shadow-md heo-hover-accent-bg flex justify-between items-center px-4 py-2 border rounded-lg'
    >
      <div className='flex items-center space-x-2'>
        <span>🌐</span>
        <span className='font-medium text-sm'>{isEnglish ? 'Switch to 中文' : 'Switch to English'}</span>
      </div>
      <span className='text-xs opacity-75 font-bold'>
        {isEnglish ? 'ZH' : 'EN'}
      </span>
    </button>
  )
}

/**
 * 一个包含图标的按钮
 */
function DarkModeBlockButton() {
  const darkModeRef = useRef()
  const { isDarkMode, locale } = useGlobal()

  function handleChangeDarkMode() {
    darkModeRef?.current?.handleChangeDarkMode()
  }
  return (
    <button
      onClick={handleChangeDarkMode}
      style={{
        background: 'var(--heo-surface-soft)',
        borderColor: 'var(--heo-border)',
        color: 'var(--heo-ink)'
      }}
      className={
        'group duration-200 hover:shadow-md heo-hover-accent-bg flex justify-between items-center px-2 py-2 border rounded-lg'
      }>
      <DarkModeButton cRef={darkModeRef} />{' '}
      {isDarkMode ? locale.MENU.LIGHT_MODE : locale.MENU.DARK_MODE}
    </button>
  )
}

/**
 * 一个简单的按钮
 */
function Button({ title, url, external = false }) {
  return (
    <SmartLink
      href={url}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      style={{
        background: 'var(--heo-surface-soft)',
        borderColor: 'var(--heo-border)',
        color: 'var(--heo-ink)'
      }}
      className={
        'duration-200 hover:shadow-md heo-hover-accent-bg flex cursor-pointer justify-between items-center px-2 py-2 border rounded-lg'
      }>
      <span>{title}</span>
      {external && <span className='text-xs opacity-60'>↗</span>}
    </SmartLink>
  )
}
