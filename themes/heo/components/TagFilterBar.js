import { HashTag } from '@/components/HeroIcons'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useMemo } from 'react'

/**
 * 二级专题筛选栏（严格遵循：必须先选主题 → 再选专题 → 最后文章）
 * - 未选一级主题时：不直接平铺全部标签，仅展示引导提示条，点击高亮上方主题栏
 * - 已选一级主题时：解锁该主题下的二级专题，并保持 ?topic= 参数停留在当前主题下
 */
export default function TagFilterBar(props) {
  const {
    posts,
    allNavPages,
    tag: propTag,
    category: propCategory
  } = props
  const router = useRouter()
  const currentCategory = propCategory || router?.query?.category || null
  const currentTopic = router?.query?.topic
    ? String(router.query.topic)
    : propTag || null

  const categoryTags = useMemo(() => {
    if (!currentCategory) return []

    const sourcePosts = allNavPages || posts || []
    const matchingPosts = sourcePosts.filter(
      p =>
        p?.category &&
        String(p.category).trim() === String(currentCategory).trim()
    )

    const tagCountMap = {}
    matchingPosts.forEach(p => {
      if (Array.isArray(p?.tags)) {
        p.tags.forEach(t => {
          if (t) tagCountMap[t] = (tagCountMap[t] || 0) + 1
        })
      } else if (Array.isArray(p?.tagItems)) {
        p.tagItems.forEach(t => {
          if (t?.name) tagCountMap[t.name] = (tagCountMap[t.name] || 0) + 1
        })
      }
    })

    return Object.keys(tagCountMap)
      .map(name => ({ name, count: tagCountMap[name] }))
      .sort((a, b) => b.count - a.count)
  }, [currentCategory, allNavPages, posts])

  const pulseCategoryBar = () => {
    const bar = document.getElementById('category-bar')
    if (!bar) return
    bar.classList.remove('heo-theme-pulse')
    void bar.offsetWidth
    bar.classList.add('heo-theme-pulse')
  }

  return (
    <div
      id='tag-filter-bar'
      style={{
        background: 'var(--heo-surface-soft)',
        borderColor: 'var(--heo-border)'
      }}
      className='wow fadeInUp w-full mb-4 px-3 py-2 flex items-center justify-between overflow-hidden rounded-b-xl border border-t-0 transition-all duration-200'>
      {!currentCategory ? (
        <div className='flex items-center justify-between w-full gap-3 flex-wrap'>
          <div className='flex items-center gap-2 min-w-0'>
            <span
              className='text-xs font-bold whitespace-nowrap flex-shrink-0'
              style={{ color: 'var(--heo-ink-muted)' }}>
              专题:
            </span>
            <button
              type='button'
              onClick={pulseCategoryBar}
              style={{
                borderColor: 'var(--heo-border-strong)',
                color: 'var(--heo-ink-muted)',
                background: 'var(--heo-surface-solid)'
              }}
              className='text-xs px-3 py-1 rounded-full border border-dashed cursor-pointer transition-colors hover:opacity-90 whitespace-nowrap'>
              请先在上方选择「主题」，再展开对应二级专题
            </button>
          </div>
          <span
            className='hidden sm:inline-flex items-center gap-1 text-[11px] whitespace-nowrap flex-shrink-0'
            style={{
              color: 'var(--heo-ink-muted)',
              fontFamily: 'var(--heo-font-mono)'
            }}>
            ① 主题 → ② 专题 → ③ 文章
          </span>
        </div>
      ) : (
        <div className='flex items-center gap-2 overflow-x-auto scroll-smooth scroll-hidden pr-2 w-full'>
          <span
            className='text-xs font-bold whitespace-nowrap flex-shrink-0'
            style={{ color: 'var(--heo-ink-muted)' }}>
            专题:
          </span>

          <SmartLink
            href={`/category/${encodeURIComponent(currentCategory)}`}
            style={
              !currentTopic
                ? {
                    background: 'var(--heo-accent-soft)',
                    borderColor: 'var(--heo-accent-border)',
                    color: 'var(--heo-accent-text)'
                  }
                : {
                    background: 'var(--heo-surface-solid)',
                    borderColor: 'var(--heo-border)',
                    color: 'var(--heo-ink-secondary)'
                  }
            }
            className='text-xs px-2.5 py-1 rounded-full border whitespace-nowrap font-semibold transition-all duration-150 flex-shrink-0'>
            全部专题
          </SmartLink>

          {categoryTags.length === 0 ? (
            <span
              className='text-xs px-2 py-1'
              style={{ color: 'var(--heo-ink-muted)' }}>
              当前主题下暂无细分专题
            </span>
          ) : (
            categoryTags.map(tag => {
              const isSelected = currentTopic === tag.name
              return (
                <SmartLink
                  key={tag.name}
                  href={`/category/${encodeURIComponent(currentCategory)}?topic=${encodeURIComponent(tag.name)}`}
                  style={
                    isSelected
                      ? {
                          background: 'var(--heo-accent-soft)',
                          borderColor: 'var(--heo-accent-border)',
                          color: 'var(--heo-accent-text)'
                        }
                      : {
                          background: 'var(--heo-surface-solid)',
                          borderColor: 'var(--heo-border)',
                          color: 'var(--heo-ink-secondary)'
                        }
                  }
                  className='text-xs px-2.5 py-1 rounded-full border inline-flex items-center gap-0.5 whitespace-nowrap font-semibold transition-all duration-150 flex-shrink-0 hover:opacity-85'>
                  <HashTag className='w-3 h-3 opacity-60' />
                  <span>{tag.name}</span>
                  {typeof tag.count === 'number' && (
                    <span
                      className='ml-0.5 opacity-75 text-[10px]'
                      style={{ fontFamily: 'var(--heo-font-mono)' }}>
                      {tag.count}
                    </span>
                  )}
                </SmartLink>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
