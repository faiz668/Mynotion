import LazyImage from '@/components/LazyImage'
import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'
import Card from './Card'

export function normalizeInfoCardGreetings(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item).trim()).filter(Boolean)
  }

  if (typeof value !== 'string') {
    return []
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return []
  }

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed.replace(/'/g, '"'))
      return normalizeInfoCardGreetings(parsed)
    } catch {
      return trimmed
        .slice(1, -1)
        .split(',')
        .map(item => item.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    }
  }

  return [trimmed]
}

function isImageUrl(src) {
  if (!src || typeof src !== 'string') return false
  const trimmed = src.trim()
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  )
}

export function BrandAvatar({ icon, size = 28, alt = '', isSlugPage = false, className = '' }) {
  if (isImageUrl(icon)) {
    return (
      <LazyImage
        src={icon}
        className={`rounded-full object-cover ${className}`}
        width={isSlugPage ? 100 : size}
        height={isSlugPage ? 100 : size}
        alt={alt}
      />
    )
  }
  const glyph = (typeof icon === 'string' && icon.trim()) || '✍️'
  return (
    <span
      role='img'
      aria-label={alt || 'site icon'}
      className='rounded-full flex items-center justify-center border shrink-0 select-none'
      style={{
        width: isSlugPage ? 72 : size,
        height: isSlugPage ? 72 : size,
        fontSize: isSlugPage ? 32 : Math.max(14, Math.round(size * 0.52)),
        background: 'rgba(255, 255, 255, 0.08)',
        borderColor: 'rgba(218, 181, 90, 0.28)'
      }}>
      {glyph}
    </span>
  )
}

/**
 * 移动端 / 窄屏紧凑版品牌条（<lg 显示）
 */
export function MobileBrandBar() {
  const url3 = siteConfig('HEO_INFO_CARD_URL3', 'https://www.one2agi.com', CONFIG)
  return (
    <div
      className='wow fadeInUp rounded-xl px-4 py-3 border flex items-center justify-between gap-3 mb-3'
      style={{
        background: 'var(--heo-infocard-bg)',
        borderColor: 'rgba(218, 181, 90, 0.24)',
        boxShadow: 'var(--heo-shadow-xs)',
        color: '#efede8'
      }}>
      <div className='min-w-0'>
        <div
          className='heo-sans text-sm font-bold tracking-tight truncate'
          style={{ color: '#efede8' }}>
          知行OS
        </div>
        <div
          className='text-[11px] tracking-wide truncate mt-0.5'
          style={{ color: '#c5c3bd' }}>
          AI 时代人生操作系统
        </div>
      </div>
      {url3 && (
        <SmartLink
          href={url3}
          target='_blank'
          rel='noopener noreferrer'
          style={{
            background: 'rgba(218, 181, 90, 0.14)',
            borderColor: 'rgba(218, 181, 90, 0.42)',
            color: '#f0d78c'
          }}
          className='inline-flex items-center justify-center border px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity'>
          进入官网 ↗
        </SmartLink>
      )}
    </div>
  )
}

/**
 * 极简品牌信息卡
 * @param {*} props
 * @returns
 */
export function InfoCard(props) {
  const { className = '' } = props
  const url3 = siteConfig('HEO_INFO_CARD_URL3', 'https://www.one2agi.com', CONFIG)
  return (
    <Card
      className={`wow fadeInUp text-white flex flex-col w-full overflow-hidden relative border ${className}`}
      style={{
        background: 'var(--heo-infocard-bg)',
        borderColor: 'rgba(218, 181, 90, 0.22)',
        boxShadow: 'var(--heo-shadow-sm)',
        color: '#f5f0e6'
      }}>
      <h2
        className='heo-sans text-2xl font-bold tracking-tight'
        style={{ color: '#efede8' }}>
        知行OS
      </h2>
      <p
        className='mt-2 text-xs tracking-wide leading-relaxed'
        style={{ color: '#c5c3bd' }}>
        AI 时代人生操作系统
      </p>
      {url3 && (
        <div className='mt-5 flex'>
          <SmartLink
            href={url3}
            target='_blank'
            rel='noopener noreferrer'
            style={{
              background: 'rgba(218, 181, 90, 0.14)',
              borderColor: 'rgba(218, 181, 90, 0.42)',
              color: '#f0d78c'
            }}
            className='inline-flex items-center justify-center rounded-full border px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-85'>
            进入官网 ↗
          </SmartLink>
        </div>
      )}
    </Card>
  )
}
