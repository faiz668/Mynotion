import { ArrowRightCircle } from '@/components/HeroIcons'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import CONFIG from '../config'
import Swipe from './Swipe'

/**
 * 通知横幅
 */
export function NoticeBar() {
  let notices = siteConfig('HEO_NOTICE_BAR', null, CONFIG)
  const { locale } = useGlobal()
  if (typeof notices === 'string') {
    notices = JSON.parse(notices)
  }
  if (!notices || notices?.length === 0) {
    return <></>
  }

  return (
    <div className='max-w-[86rem] w-full mx-auto flex h-12 mb-4 px-5 font-bold'>
      <div
        style={{
          background: 'var(--heo-surface-solid)',
          borderColor: 'var(--heo-border)',
          color: 'var(--heo-ink)',
          boxShadow: 'var(--heo-shadow-xs)'
        }}
        className='animate__animated animate__fadeIn animate__fast group cursor-pointer border duration-200 hover:shadow-md transition-all rounded-xl w-full h-full flex items-center justify-between px-5'>
        <span
          className='whitespace-nowrap text-xs px-2.5 py-0.5 rounded-full border'
          style={{
            background: 'var(--heo-accent-soft)',
            borderColor: 'var(--heo-accent-border)',
            color: 'var(--heo-accent-text)',
            fontFamily: 'var(--heo-font-mono)'
          }}>
          ✦ NOTE
        </span>
        <div className='w-full h-full flex justify-center items-center'>
          <Swipe items={notices} />
        </div>
        <div>
          <ArrowRightCircle className={'w-5 h-5'} />
        </div>
      </div>
    </div>
  )
}
