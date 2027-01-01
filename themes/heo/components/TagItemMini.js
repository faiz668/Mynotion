import { HashTag } from '@/components/HeroIcons'
import SmartLink from '@/components/SmartLink'

const TagItemMini = ({ tag, selected = false }) => {
  return (
    <SmartLink
      key={tag?.name || tag}
      href={selected ? '/' : `/tag/${encodeURIComponent(tag.name)}`}
      passHref
      style={{
        background: selected ? 'var(--heo-accent)' : 'var(--heo-surface-subtle)',
        color: selected ? 'var(--heo-btn-on-accent)' : 'var(--heo-ink-secondary)'
      }}
      className='cursor-pointer inline-block px-2 py-0.5 mr-1.5 mb-1 rounded-md duration-150 text-xs font-medium whitespace-nowrap hover:opacity-80'>
      <div className='font-light flex items-center'>
        <HashTag className='stroke-2 mr-0.5 w-3 h-3' />{' '}
        {tag.name + (tag.count ? `(${tag.count})` : '')}{' '}
      </div>
    </SmartLink>
  )
}

export default TagItemMini
