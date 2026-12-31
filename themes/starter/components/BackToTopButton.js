import { useCallback, useEffect } from 'react'

/**
 * 回顶按钮 (Apple/Linear 风格磨砂质感 + 统一右侧对齐)
 * @returns
 */
export const BackToTopButton = () => {
  useEffect(() => {
    Math.easeInOutQuad = function (t, b, c, d) {
      t /= d / 2
      if (t < 1) return (c / 2) * t * t + b
      t--
      return (-c / 2) * (t * (t - 2) - 1) + b
    }

    const navBarScrollListener = () => {
      const scrollY = window.scrollY || window.pageYOffset || 0
      const backToTop = document.querySelector('.back-to-top')
      if (backToTop) {
        if (scrollY > 150) {
          backToTop.classList.remove('opacity-0', 'pointer-events-none', 'scale-95')
          backToTop.classList.add('opacity-100', 'pointer-events-auto', 'scale-100')
        } else {
          backToTop.classList.remove('opacity-100', 'pointer-events-auto', 'scale-100')
          backToTop.classList.add('opacity-0', 'pointer-events-none', 'scale-95')
        }
      }
    }

    window.addEventListener('scroll', navBarScrollListener, { passive: true })
    navBarScrollListener()

    return () => {
      window.removeEventListener('scroll', navBarScrollListener)
    }
  }, [])

  // ====== scroll top js
  function scrollTo(element, to = 0, duration = 500) {
    const start = element.scrollTop
    const change = to - start
    const increment = 20
    let currentTime = 0

    const animateScroll = () => {
      currentTime += increment

      const val = Math.easeInOutQuad(currentTime, start, change, duration)

      element.scrollTop = val

      if (currentTime < duration) {
        setTimeout(animateScroll, increment)
      }
    }

    animateScroll()
  }

  function scrollTop() {
    if (typeof document !== 'undefined') {
      scrollTo(document.documentElement)
    }
  }

  return (
    <a
      aria-label='返回顶部'
      onClick={scrollTop}
      className='back-to-top cursor-pointer fixed bottom-6 sm:bottom-12 right-4 sm:right-6 z-[997] h-10 w-10 sm:h-11 sm:w-11 flex items-center justify-center rounded-full bg-white/90 dark:bg-[#1C1C1E]/90 text-[#1d1d1f] dark:text-white shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)] backdrop-blur-xl border border-black/[0.08] dark:border-white/10 opacity-0 pointer-events-none scale-95 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 active:scale-95'>
      <svg className='w-4 h-4 text-current transition-transform duration-200 group-hover:-translate-y-0.5' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M5 15l7-7 7 7' />
      </svg>
    </a>
  )
}

export default BackToTopButton
