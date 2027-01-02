import { siteConfig } from '@/lib/config'
import { isBrowser } from '@/lib/utils'
import throttle from 'lodash.throttle'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useRef, useState } from 'react'
import DarkModeButton from './DarkModeButton'
import LanguageButton from './LanguageButton'
import Logo from './Logo'
import { MenuListTop } from './MenuListTop'
import RandomPostButton from './RandomPostButton'
import ReadingProgress from './ReadingProgress'
import SearchButton from './SearchButton'
import SlideOver from './SlideOver'

/**
 * 页头：顶部导航
 * @param {*} param0
 * @returns
 */
const Header = props => {
  const [fixedNav, setFixedNav] = useState(false)
  const [navBgWhite, setBgWhite] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  // 是否存在文章页背景图（仅客户端检测）
  const [hasPostBg, setHasPostBg] = useState(false)

  const router = useRouter()
  const slideOverRef = useRef()
  // 缓存 #post-bg 节点的引用，避免每次滚动都重新查询 DOM
  const postBgRef = useRef(null)

  const toggleMenuOpen = () => {
    slideOverRef?.current?.toggleSlideOvers()
  }

  /**
   * 根据滚动条，切换导航栏样式
   * 用 useMemo 持有 throttle 实例，避免每次渲染重建
   */
  const scrollTrigger = useMemo(
    () =>
      throttle(() => {
        const scrollS = window.scrollY
        if (scrollS <= 1) {
          setFixedNav(!!postBgRef.current)
          setBgWhite(false)
        } else {
          // 向下滚动后的导航样式
          setFixedNav(true)
          setBgWhite(true)
        }
      }, 100),
    []
  )

  // 路由变化后重新探测 #post-bg 与初始化导航状态
  useEffect(() => {
    postBgRef.current = document.querySelector('#post-bg')
    setHasPostBg(!!postBgRef.current)
    scrollTrigger()
  }, [router.asPath, scrollTrigger])

  // 监听滚动
  useEffect(() => {
    window.addEventListener('scroll', scrollTrigger, { passive: true })
    return () => {
      window.removeEventListener('scroll', scrollTrigger)
      if (typeof scrollTrigger?.cancel === 'function') {
        scrollTrigger.cancel()
      }
    }
  }, [scrollTrigger])

  // 导航栏根据滚动轮播菜单内容
  useEffect(() => {
    let prevScrollY = 0
    let ticking = false

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY
          if (currentScrollY > prevScrollY) {
            setActiveIndex(1) // 向下滚动时设置activeIndex为1
          } else {
            setActiveIndex(0) // 向上滚动时设置activeIndex为0
          }
          prevScrollY = currentScrollY
          ticking = false
        })
        ticking = true
      }
    }

    if (isBrowser) {
      window.addEventListener('scroll', handleScroll, { passive: true })
    }

    return () => {
      if (isBrowser) {
        window.removeEventListener('scroll', handleScroll)
      }
    }
  }, [])

  return (
    <>
      <style jsx>{`
        @keyframes fade-in-down {
          0% {
            opacity: 0.5;
            transform: translateY(-30%);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in-up {
          0% {
            opacity: 0.5;
            transform: translateY(30%);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .fade-in-down {
          animation: fade-in-down 0.3s ease-in-out;
        }

        .fade-in-up {
          animation: fade-in-up 0.3s ease-in-out;
        }
      `}</style>

      {/* fixed时留白高度 */}
      {fixedNav && !hasPostBg && (
        <div className='h-16'></div>
      )}

      {/* 顶部导航菜单栏 */}
      <nav
        id='nav'
        className={`z-20 h-16 top-0 w-full duration-300 transition-all backdrop-blur-md
            ${fixedNav ? 'fixed' : 'relative'}
            ${navBgWhite ? 'shadow-sm' : ''}`}
        style={{
          background: 'var(--heo-header-bg)',
          borderBottom: '1px solid var(--heo-border)',
          color: 'var(--heo-ink)'
        }}>
        <div className='flex h-full mx-auto justify-between items-center max-w-[86rem] px-6'>
          {/* 左侧logo */}
          <Logo {...props} />

          {/* 中间菜单 */}
          <div
            id='nav-bar-swipe'
            className={`hidden lg:flex flex-grow flex-col items-center justify-center h-full relative w-full min-w-0 px-4`}>
            <div
              className={`absolute transition-[opacity,margin,transform] duration-300 ${!props?.post?.title || activeIndex === 0 ? 'opacity-100 mt-0' : '-mt-20 opacity-0 invisible'}`}>
              <MenuListTop {...props} />
            </div>
            {props?.post?.title && (
              <div
                className={`absolute max-w-md px-3 transition-[opacity,margin,transform] duration-300 ${activeIndex === 1 ? 'opacity-100 mb-0' : '-mb-20 opacity-0 invisible'}`}>
                <div
                  className='font-semibold text-sm text-center truncate'
                  style={{ color: 'var(--heo-ink-secondary)' }}
                  title={props.post.title}>
                  {props.post.title}
                </div>
              </div>
            )}
          </div>

          {/* 右侧固定 */}
          <div className='flex flex-shrink-0 justify-end items-center'>
            <LanguageButton {...props} />
            <RandomPostButton {...props} />
            <SearchButton {...props} />
            {!JSON.parse(siteConfig('THEME_SWITCH')) && (
              <div className='hidden md:block'>
                <DarkModeButton {...props} />
              </div>
            )}
            <ReadingProgress />

            {/* 移动端菜单按钮 */}
            <div
              onClick={toggleMenuOpen}
              className='flex lg:hidden w-8 justify-center items-center h-8 cursor-pointer'>
              <i className='fas fa-bars' />
            </div>
          </div>

          {/* 右边侧拉抽屉 */}
          <SlideOver cRef={slideOverRef} {...props} />
        </div>
      </nav>
    </>
  )
}

export default Header
