import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { resolveLandingLocale } from '../utils/i18n'

export default function Logo() {
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const homeHref = currentLocale === 'zh-CN' ? '/' : `/${currentLocale.toLowerCase()}`

  return (
    <SmartLink href={homeHref} className="flex items-center gap-2 group" aria-label="one2notion clipper">
      <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
        <svg className="w-4 h-4 text-white dark:text-neutral-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          <path d="M12 11v6" />
          <path d="m9 14 3 3 3-3" />
        </svg>
      </div>
    </SmartLink>
  )
}
