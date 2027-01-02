import { RESOURCE_CATEGORIES, RESOURCE_SCENES } from '@/lib/notion-resources'
import { useMemo } from 'react'

/**
 * 资源导航双维筛选吸顶栏（栏目 + 场景）
 */
export default function ResourceFilterBar({
  items = [],
  categories = RESOURCE_CATEGORIES,
  scenes = RESOURCE_SCENES,
  activeKind = '',
  activeScene = '',
  matchedCount,
  onSelectKind,
  onSelectScene,
  onReset
}) {
  const safeItems = Array.isArray(items) ? items : []
  const totalCount = safeItems.length
  const displayMatchedCount =
    typeof matchedCount === 'number' ? matchedCount : totalCount

  const categoryOptions = useMemo(() => {
    const counts = new Map()
    safeItems.forEach(item => {
      const cat = String(item?.category || '').trim()
      if (!cat) return
      counts.set(cat, (counts.get(cat) || 0) + 1)
    })

    const knownList = Array.isArray(categories) ? categories : []
    const knownSet = new Set(knownList)
    const ordered = []

    knownList.forEach(name => {
      const count = counts.get(name) || 0
      if (count > 0) {
        ordered.push({ name, count })
      }
    })

    const extras = []
    counts.forEach((count, name) => {
      if (!knownSet.has(name) && count > 0) {
        extras.push({ name, count })
      }
    })
    extras.sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN')
    )

    return [...ordered, ...extras]
  }, [safeItems, categories])

  const sceneOptions = useMemo(() => {
    const counts = new Map()
    safeItems.forEach(item => {
      if (!Array.isArray(item?.scenes)) return
      item.scenes.forEach(raw => {
        const scene = String(raw || '').trim()
        if (!scene) return
        counts.set(scene, (counts.get(scene) || 0) + 1)
      })
    })

    const knownList = Array.isArray(scenes) ? scenes : []
    const knownSet = new Set(knownList)
    const ordered = []

    knownList.forEach(name => {
      const count = counts.get(name) || 0
      if (count > 0) {
        ordered.push({ name, count })
      }
    })

    const extras = []
    counts.forEach((count, name) => {
      if (!knownSet.has(name) && count > 0) {
        extras.push({ name, count })
      }
    })
    extras.sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN')
    )

    return [...ordered, ...extras]
  }, [safeItems, scenes])

  const normalizedKind = String(activeKind || '').trim()
  const normalizedScene = String(activeScene || '').trim()
  const isFiltered = Boolean(normalizedKind || normalizedScene)

  const handleKindClick = nextKind => {
    if (typeof onSelectKind !== 'function') return
    onSelectKind(nextKind && normalizedKind === nextKind ? '' : nextKind)
  }

  const handleSceneClick = nextScene => {
    if (typeof onSelectScene !== 'function') return
    onSelectScene(nextScene && normalizedScene === nextScene ? '' : nextScene)
  }

  return (
    <div
      id='resource-filter-bar'
      className='sticky top-16 z-[15] mb-6 rounded-2xl border px-3.5 py-2.5 sm:px-4 backdrop-blur-md transition-shadow duration-200'
      style={{
        background: 'var(--heo-header-bg)',
        borderColor: 'var(--heo-border)',
        boxShadow: 'var(--heo-shadow-xs)'
      }}>
      {/* Row 1: 栏目 */}
      <div className='flex items-center justify-between gap-2'>
        <div className='flex items-center gap-1.5 overflow-x-auto scroll-hidden min-w-0 flex-1 py-0.5'>
          <span
            className='text-xs font-bold whitespace-nowrap shrink-0 mr-1'
            style={{ color: 'var(--heo-ink-muted)' }}>
            栏目
          </span>

          <button
            type='button'
            aria-pressed={!normalizedKind}
            onClick={() => handleKindClick('')}
            className='whitespace-nowrap shrink-0 text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg border transition-all duration-150 inline-flex items-center gap-1'
            style={
              !normalizedKind
                ? {
                    background: 'var(--heo-accent)',
                    borderColor: 'var(--heo-accent)',
                    color: 'var(--heo-btn-on-accent)'
                  }
                : {
                    background: 'var(--heo-surface-solid)',
                    borderColor: 'var(--heo-border)',
                    color: 'var(--heo-ink-secondary)'
                  }
            }>
            <span>全部</span>
            <span
              className='text-[11px] opacity-80'
              style={{ fontFamily: 'var(--heo-font-mono)' }}>
              {totalCount}
            </span>
          </button>

          {categoryOptions.map(cat => {
            const isActive = normalizedKind === cat.name
            return (
              <button
                key={cat.name}
                type='button'
                aria-pressed={isActive}
                onClick={() => handleKindClick(cat.name)}
                className='whitespace-nowrap shrink-0 text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg border transition-all duration-150 inline-flex items-center gap-1 hover:opacity-90'
                style={
                  isActive
                    ? {
                        background: 'var(--heo-accent)',
                        borderColor: 'var(--heo-accent)',
                        color: 'var(--heo-btn-on-accent)'
                      }
                    : {
                        background: 'var(--heo-surface-solid)',
                        borderColor: 'var(--heo-border)',
                        color: 'var(--heo-ink-secondary)'
                      }
                }>
                <span>{cat.name}</span>
                <span
                  className='text-[11px] opacity-80'
                  style={{ fontFamily: 'var(--heo-font-mono)' }}>
                  {cat.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className='inline-flex items-center gap-2 shrink-0 pl-1 sm:pl-2'>
          <span
            className='hidden sm:inline-flex text-xs whitespace-nowrap'
            style={{
              color: 'var(--heo-ink-muted)',
              fontFamily: 'var(--heo-font-mono)'
            }}>
            显示 {displayMatchedCount} / {totalCount}
          </span>
          {isFiltered && (
            <button
              type='button'
              onClick={() => onReset?.()}
              className='text-xs font-semibold px-2.5 py-1 rounded-lg border transition-opacity hover:opacity-85 whitespace-nowrap'
              style={{
                background: 'var(--heo-surface-solid)',
                borderColor: 'var(--heo-border)',
                color: 'var(--heo-ink-secondary)'
              }}>
              重置
            </button>
          )}
        </div>
      </div>

      {/* Row 2: 场景 */}
      <div
        className='mt-2 pt-2 border-t border-dashed flex items-center justify-between gap-2'
        style={{ borderColor: 'var(--heo-border)' }}>
        <div className='flex items-center gap-1.5 overflow-x-auto scroll-hidden min-w-0 flex-1 py-0.5'>
          <span
            className='text-xs font-bold whitespace-nowrap shrink-0 mr-1'
            style={{ color: 'var(--heo-ink-muted)' }}>
            场景
          </span>

          <button
            type='button'
            aria-pressed={!normalizedScene}
            onClick={() => handleSceneClick('')}
            className='whitespace-nowrap shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all duration-150'
            style={
              !normalizedScene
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
            }>
            全部场景
          </button>

          {sceneOptions.map(scene => {
            const isActive = normalizedScene === scene.name
            return (
              <button
                key={scene.name}
                type='button'
                aria-pressed={isActive}
                onClick={() => handleSceneClick(scene.name)}
                className='whitespace-nowrap shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all duration-150 inline-flex items-center gap-1 hover:opacity-90'
                style={
                  isActive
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
                }>
                <span>{scene.name}</span>
                <span
                  className='text-[11px] opacity-80'
                  style={{ fontFamily: 'var(--heo-font-mono)' }}>
                  {scene.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
