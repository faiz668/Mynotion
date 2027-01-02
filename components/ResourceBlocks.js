import React from 'react'

function isSafeHref(raw) {
  if (!raw || typeof raw !== 'string') return false
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function renderRichText(richText = []) {
  if (!Array.isArray(richText) || richText.length === 0) return null
  return richText.map((item, idx) => {
    const text = item?.plain_text || item?.text?.content || ''
    const annotations = item?.annotations || {}
    let node = text

    if (annotations.code) {
      node = (
        <code
          key={`code-${idx}`}
          style={{
            background: 'var(--heo-surface-subtle)',
            color: 'var(--heo-accent-text)',
            fontFamily: 'var(--heo-font-mono)'
          }}
          className='px-1.5 py-0.5 rounded text-[0.9em]'>
          {node}
        </code>
      )
    }
    if (annotations.bold) node = <strong key={`b-${idx}`}>{node}</strong>
    if (annotations.italic) node = <em key={`i-${idx}`}>{node}</em>
    if (annotations.strikethrough) node = <s key={`s-${idx}`}>{node}</s>
    if (annotations.underline) node = <u key={`u-${idx}`}>{node}</u>

    const href = item?.href || item?.text?.link?.url
    if (href && isSafeHref(href)) {
      return (
        <a
          key={idx}
          href={href}
          target='_blank'
          rel='noopener noreferrer'
          style={{ color: 'var(--heo-accent-text)' }}
          className='underline underline-offset-2 hover:opacity-80 transition-opacity'>
          {node}
        </a>
      )
    }
    return <React.Fragment key={idx}>{node}</React.Fragment>
  })
}

function renderBlock(block, key) {
  if (!block || !block.type) return null
  const data = block[block.type] || {}
  const children = Array.isArray(block.children) && block.children.length > 0
    ? <div className='mt-2 pl-5'>{renderBlockList(block.children)}</div>
    : null

  switch (block.type) {
    case 'heading_1':
      return (
        <h1
          key={key}
          className='heo-serif text-2xl sm:text-3xl font-bold mt-8 mb-3 leading-snug'
          style={{ color: 'var(--heo-ink)' }}>
          {renderRichText(data.rich_text)}
        </h1>
      )
    case 'heading_2':
      return (
        <h2
          key={key}
          className='heo-serif text-xl sm:text-2xl font-bold mt-7 mb-2.5 leading-snug'
          style={{ color: 'var(--heo-ink)' }}>
          {renderRichText(data.rich_text)}
        </h2>
      )
    case 'heading_3':
      return (
        <h3
          key={key}
          className='text-lg font-bold mt-6 mb-2 leading-snug'
          style={{ color: 'var(--heo-ink)' }}>
          {renderRichText(data.rich_text)}
        </h3>
      )
    case 'paragraph': {
      const content = renderRichText(data.rich_text)
      if (!content) return <div key={key} className='h-3' />
      return (
        <p
          key={key}
          className='text-[15px] leading-7 my-3'
          style={{ color: 'var(--heo-ink-prose)' }}>
          {content}
        </p>
      )
    }
    case 'quote':
      return (
        <blockquote
          key={key}
          className='my-4 pl-4 py-1 border-l-4 text-[15px] leading-7'
          style={{
            borderColor: 'var(--heo-accent)',
            color: 'var(--heo-ink-secondary)'
          }}>
          {renderRichText(data.rich_text)}
          {children}
        </blockquote>
      )
    case 'callout': {
      const emoji = data.icon?.type === 'emoji' ? data.icon.emoji : '💡'
      return (
        <div
          key={key}
          className='my-5 rounded-xl border p-4 flex items-start gap-3 text-sm leading-relaxed'
          style={{
            background: 'var(--heo-surface-soft)',
            borderColor: 'var(--heo-border)',
            color: 'var(--heo-ink-prose)'
          }}>
          <span className='text-base leading-6 shrink-0' aria-hidden='true'>
            {emoji}
          </span>
          <div className='min-w-0 flex-1'>
            <div>{renderRichText(data.rich_text)}</div>
            {children}
          </div>
        </div>
      )
    }
    case 'code': {
      const codeText = (data.rich_text || []).map(t => t?.plain_text || '').join('')
      return (
        <pre
          key={key}
          className='my-4 rounded-xl border p-4 overflow-x-auto text-xs sm:text-sm leading-relaxed'
          style={{
            background: '#16171a',
            borderColor: 'var(--heo-border)',
            color: '#efede8',
            fontFamily: 'var(--heo-font-mono)'
          }}>
          <code>{codeText}</code>
        </pre>
      )
    }
    case 'divider':
      return (
        <hr
          key={key}
          className='my-6 border-dashed'
          style={{ borderColor: 'var(--heo-border)' }}
        />
      )
    case 'toggle':
      return (
        <details
          key={key}
          className='my-3 rounded-xl border px-4 py-3'
          style={{
            background: 'var(--heo-surface-soft)',
            borderColor: 'var(--heo-border)',
            color: 'var(--heo-ink-prose)'
          }}>
          <summary className='cursor-pointer font-semibold text-sm' style={{ color: 'var(--heo-ink)' }}>
            {renderRichText(data.rich_text)}
          </summary>
          {children}
        </details>
      )
    case 'image': {
      const imgUrl = data.type === 'external' ? data.external?.url : data.file?.url
      if (!imgUrl || !isSafeHref(imgUrl)) return null
      const caption = (data.caption || []).map(t => t?.plain_text || '').join('')
      return (
        <figure key={key} className='my-5'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgUrl}
            alt={caption || 'resource image'}
            className='rounded-xl border w-full h-auto object-cover'
            style={{ borderColor: 'var(--heo-border)' }}
            loading='lazy'
          />
          {caption && (
            <figcaption className='mt-1.5 text-center text-xs' style={{ color: 'var(--heo-ink-muted)' }}>
              {caption}
            </figcaption>
          )}
        </figure>
      )
    }
    case 'bookmark': {
      if (!isSafeHref(data.url)) return null
      return (
        <a
          key={key}
          href={data.url}
          target='_blank'
          rel='noopener noreferrer'
          className='my-4 block rounded-xl border px-4 py-3 text-sm hover:opacity-85 transition-opacity break-all'
          style={{
            background: 'var(--heo-surface-soft)',
            borderColor: 'var(--heo-border)',
            color: 'var(--heo-accent-text)'
          }}>
          {data.url} ↗
        </a>
      )
    }
    case 'embed':
    case 'video': {
      const src = data.url || data.external?.url || data.file?.url
      if (!src || !isSafeHref(src)) return null
      return (
        <a
          key={key}
          href={src}
          target='_blank'
          rel='noopener noreferrer'
          className='my-4 block rounded-xl border px-4 py-3 text-sm hover:opacity-85 transition-opacity break-all'
          style={{
            background: 'var(--heo-surface-soft)',
            borderColor: 'var(--heo-accent-border)',
            color: 'var(--heo-accent-text)'
          }}>
          查看外部媒体资源：{src} ↗
        </a>
      )
    }
    default:
      return null
  }
}

function renderBlockList(blocks = []) {
  const nodes = []
  let i = 0
  while (i < blocks.length) {
    const b = blocks[i]
    if (b?.type === 'bulleted_list_item' || b?.type === 'numbered_list_item') {
      const listType = b.type
      const group = []
      while (i < blocks.length && blocks[i]?.type === listType) {
        group.push(blocks[i])
        i++
      }
      const Tag = listType === 'bulleted_list_item' ? 'ul' : 'ol'
      const listClass = listType === 'bulleted_list_item' ? 'list-disc' : 'list-decimal'
      nodes.push(
        <Tag
          key={`list-${group[0].id || i}`}
          className={`my-3 pl-6 space-y-1.5 text-[15px] leading-7 ${listClass}`}
          style={{ color: 'var(--heo-ink-prose)' }}>
          {group.map((item, idx) => (
            <li key={item.id || idx}>
              {renderRichText(item[listType]?.rich_text)}
              {Array.isArray(item.children) && item.children.length > 0 && renderBlockList(item.children)}
            </li>
          ))}
        </Tag>
      )
      continue
    }
    nodes.push(renderBlock(b, b?.id || i))
    i++
  }
  return nodes
}

export default function ResourceBlocks({ blocks = [] }) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return (
      <p className='text-sm py-4' style={{ color: 'var(--heo-ink-muted)' }}>
        暂无详细说明，可直接点击上方按钮访问官网体验。
      </p>
    )
  }
  return <div className='heo-resource-blocks'>{renderBlockList(blocks)}</div>
}
