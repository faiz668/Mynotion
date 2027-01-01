import { ChevronDoubleLeft, ChevronDoubleRight } from '@/components/HeroIcons'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useRef, useState } from 'react'

/**
 * 一级主题筛选栏（先选主题 → 再选专题 → 最后文章）
 */
export default function CategoryBar(props) {
  const { categoryOptions, border = true, category: propCategory } = props
  const { locale } = useGlobal()
  const router = useRouter()
  const activeCategory = propCategory || router?.query?.category || null
  const [scrollRight, setScrollRight] = useState(false)
  const categoryBarItemsRef = useRef(null)

  const handleToggleScroll = () => {
    if (categoryBarItemsRef.current) {
      const { scrollWidth, clientWidth } = categoryBarItemsRef.current
      categoryBarItemsRef.current.scrollLeft = scrollRight
        ? 0
        : scrollWidth - clientWidth
      setScrollRight(!scrollRight)
    }
  }

  return (
    <div
      id='category-bar'
      style={{
        background: 'var(--heo-surface-solid)',
        borderColor: 'var(--heo-border)',
        boxShadow: border ? 'var(--heo-shadow-xs)' : 'none'
      }}
      className={`wow fadeInUp flex flex-nowrap justify-between items-center h-12 px-3 w-full transition-all duration-200 ${
        border ? 'border rounded-t-xl' : 'rounded-xl'
      }`}>
      <div
        id='category-bar-items'
        ref={categoryBarItemsRef}
        className='scroll-smooth max-w-4xl rounded-lg scroll-hidden flex justify-start flex-nowrap items-center overflow-x-auto gap-1 pr-2'>
        <span
          className='text-xs font-bold whitespace-nowrap mr-1.5 flex-shrink-0'
          style={{ color: 'var(--heo-ink-muted)' }}>
          主题:
        </span>
        <MenuItem
          href='/'
          name='全部'
          selected={!activeCategory}
        />
        {categoryOptions?.map((c, index) => (
          <MenuItem
            key={c?.name || index}
            href={`/category/${encodeURIComponent(c.name)}`}
            name={c.name}
            count={c.count}
            selected={activeCategory === c.name}
          />
        ))}
      </div>

      <div id='category-bar-next' className='flex items-center justify-center flex-shrink-0 pl-2'>
        <button
          type='button'
          id='right'
          aria-label='滚动主题栏'
          className='cursor-pointer mx-1.5 transition-colors duration-200'
          style={{ color: 'var(--heo-ink-muted)' }}
          onClick={handleToggleScroll}>
          {scrollRight ? (
            <ChevronDoubleLeft className='w-4 h-4' />
          ) : (
            <ChevronDoubleRight className='w-4 h-4' />
          )}
        </button>
        <SmartLink
          href='/category'
          className='whitespace-nowrap text-xs font-bold transition-colors duration-200 px-2 py-1 rounded-md'
          style={{ color: 'var(--heo-ink-secondary)' }}>
          {locale.MENU.CATEGORY} →
        </SmartLink>
      </div>
    </div>
  )
}

const MenuItem = ({ href, name, count, selected }) => {
  return (
    <SmartLink
      href={href}
      style={
        selected
          ? {
              background: 'var(--heo-accent)',
              color: 'var(--heo-btn-on-accent)'
            }
          : {
              color: 'var(--heo-ink-secondary)'
            }
      }
      className={`whitespace-nowrap duration-150 transition-all font-bold text-sm px-2.5 py-1 rounded-lg inline-flex items-center gap-1 flex-shrink-0 ${
        selected ? 'shadow-sm' : 'hover:opacity-80'
      }`}>
      <span>{name}</span>
      {typeof count === 'number' && (
        <span
          className='text-[11px] opacity-75'
          style={{ fontFamily: 'var(--heo-font-mono)' }}>
          {count}
        </span>
      )}
    </SmartLink>
  )
}
