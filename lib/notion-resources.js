const { Client } = require('@notionhq/client')

const RESOURCE_CATEGORIES = [
  '评测与榜单',
  '开源项目',
  '生产力利器',
  '技能与提示词',
  '聚合站点'
]

const RESOURCE_SCENES = [
  '模型测评',
  '编程开发',
  '知识管理',
  '模型与社区'
]

function isSafeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return false
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function normalizeDatabaseId(raw) {
  if (!raw || typeof raw !== 'string') return ''
  const cleaned = raw.trim().replace(/-/g, '')
  if (/^[0-9a-f]{32}$/i.test(cleaned)) {
    return `${cleaned.slice(0, 8)}-${cleaned.slice(8, 12)}-${cleaned.slice(12, 16)}-${cleaned.slice(16, 20)}-${cleaned.slice(20)}`
  }
  return raw.trim()
}

function extractPlainText(richTextArr) {
  if (!Array.isArray(richTextArr)) return ''
  return richTextArr
    .map(part => part?.plain_text || part?.text?.content || '')
    .join('')
    .trim()
}

function mapResourcePage(page) {
  const props = page?.properties || {}
  const name = extractPlainText(props['名称']?.title || props.Name?.title || props.title?.title)
  const rawSlug = extractPlainText(props.slug?.rich_text)
  const slug = (rawSlug || page?.id || '').trim()
  const category = props['分类']?.select?.name || '聚合站点'
  const rawScenes = props['场景']?.multi_select
  const scenes = Array.isArray(rawScenes)
    ? rawScenes.map(part => String(part?.name || '').trim()).filter(Boolean)
    : []
  const rawUrl = props['直达链接']?.url || ''
  const url = isSafeHttpUrl(rawUrl) ? rawUrl.trim() : ''
  const summary = extractPlainText(props['一句话简介']?.rich_text)
  const status = props['状态']?.select?.name || props['状态']?.status?.name || 'Published'
  const orderVal = props['排序']?.number
  const order = typeof orderVal === 'number' && Number.isFinite(orderVal) ? orderVal : 999

  return {
    id: page?.id || '',
    name,
    slug,
    category,
    scenes,
    url,
    summary,
    status,
    order
  }
}

function getClient(overrideClient) {
  if (overrideClient) return overrideClient
  const token = process.env.NOTION_TOKEN
  if (!token) return null
  return new Client({ auth: token })
}

async function fetchChildBlocks(client, blockId, depth = 0) {
  if (!client || !blockId || depth > 2) return []
  const blocks = []
  let cursor
  do {
    const res = await client.blocks.children.list({
      block_id: blockId,
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {})
    })
    for (const block of res?.results || []) {
      if (block.has_children && ['toggle', 'bulleted_list_item', 'numbered_list_item', 'callout', 'quote'].includes(block.type) && depth < 2) {
        const children = await fetchChildBlocks(client, block.id, depth + 1)
        blocks.push({ ...block, children })
      } else {
        blocks.push(block)
      }
    }
    cursor = res?.has_more ? res.next_cursor : undefined
  } while (cursor && blocks.length < 300)
  return blocks
}

async function getPublishedResources(options = {}) {
  const databaseId = normalizeDatabaseId(
    options.databaseId !== undefined ? options.databaseId : process.env.NOTION_RESOURCES_DATABASE_ID
  )
  const client = getClient(options.client)

  if (!databaseId || !client) {
    return {
      items: [],
      configured: false
    }
  }

  try {
    const results = []
    let cursor
    do {
      const res = await client.databases.query({
        database_id: databaseId,
        filter: {
          property: '状态',
          select: { equals: 'Published' }
        },
        sorts: [{ property: '排序', direction: 'ascending' }],
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {})
      })
      results.push(...(res?.results || []))
      cursor = res?.has_more ? res.next_cursor : undefined
    } while (cursor && results.length < 500)

    const items = results
      .map(mapResourcePage)
      .filter(item => item.name && item.slug)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-CN'))

    return {
      items,
      configured: true
    }
  } catch (error) {
    console.warn('[notion-resources] Failed to query resources database:', error?.message || error)
    return {
      items: [],
      configured: true,
      error: error?.message || 'Failed to query resources database'
    }
  }
}

async function getResourceBySlug(slug, options = {}) {
  const normalizedSlug = String(slug || '').trim()
  if (!normalizedSlug) {
    return { item: null, configured: false }
  }
  const { items, configured, error } = await getPublishedResources(options)
  if (!configured || error) {
    return { item: null, configured, ...(error ? { error } : {}) }
  }

  const found = items.find(item => item.slug === normalizedSlug)
  if (!found) {
    return { item: null, configured: true }
  }

  const client = getClient(options.client)
  try {
    const blocks = await fetchChildBlocks(client, found.id)
    return {
      item: {
        ...found,
        blocks
      },
      configured: true
    }
  } catch (err) {
    console.warn('[notion-resources] Failed to load resource blocks:', err?.message || err)
    return {
      item: {
        ...found,
        blocks: []
      },
      configured: true,
      error: err?.message || 'Failed to load resource blocks'
    }
  }
}

module.exports = {
  RESOURCE_CATEGORIES,
  RESOURCE_SCENES,
  isSafeHttpUrl,
  normalizeDatabaseId,
  mapResourcePage,
  getPublishedResources,
  getResourceBySlug
}
