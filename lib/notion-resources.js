const { Client } = require('@notionhq/client')

const RESOURCE_CATEGORIES = [
  '评测与榜单',
  '开源项目',
  '生产力利器',
  '技能与提示词',
  '聚合站点',
  'AI 应用',
  '权威报告'
]

const RESOURCE_SCENES = [
  '模型测评',
  '编程开发',
  '知识管理',
  '模型与社区',
  'AI 对话',
  'AI 搜索',
  'API 聚合',
  '报告导读'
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

// 官方图标：优先 Simple Icons 品牌标（company-logos skill），没有的用站点 favicon
const SIMPLE_ICON_BY_HOST = {
  'notion.so': 'notion',
  'github.com': 'github',
  'huggingface.co': 'huggingface',
  'gemini.google.com': 'googlegemini',
  'claude.ai': 'claude',
  'anthropic.com': 'anthropic',
  'grok.com': 'x',
  'chat.deepseek.com': 'deepseek',
  'obsidian.md': 'obsidian',
  'perplexity.ai': 'perplexity'
}

function resolvePageIcon(page) {
  const icon = page?.icon
  if (!icon) return ''
  if (icon.type === 'external') return icon.external?.url || ''
  if (icon.type === 'file') return icon.file?.url || ''
  return ''
}

function resolvePageCover(page) {
  const cover = page?.cover
  if (!cover) return ''
  let raw = ''
  if (cover.type === 'external') raw = cover.external?.url || ''
  else if (cover.type === 'file') raw = cover.file?.url || ''
  return isSafeHttpUrl(raw) ? raw.trim() : ''
}

function resolveIconUrl(url) {
  if (!url) return ''
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    const slug = SIMPLE_ICON_BY_HOST[host]
    if (slug) return `https://cdn.simpleicons.org/${slug}`
    return `https://www.google.com/s2/favicons?domain=${host}&sz=128`
  } catch {
    return ''
  }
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
  const lastEditedDate = page?.last_edited_time || ''

  return {
    id: page?.id || '',
    name,
    slug,
    category,
    scenes,
    url,
    iconUrl: resolvePageIcon(page) || resolveIconUrl(url),
    coverUrl: resolvePageCover(page),
    summary,
    status,
    order,
    lastEditedDate
  }
}

function getClient(overrideClient) {
  if (overrideClient) return overrideClient
  const token = process.env.NOTION_TOKEN
  if (!token) return null
  return new Client({ auth: token })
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

  return {
    item: found,
    configured: true
  }
}

module.exports = {
  RESOURCE_CATEGORIES,
  RESOURCE_SCENES,
  isSafeHttpUrl,
  normalizeDatabaseId,
  mapResourcePage,
  resolveIconUrl,
  resolvePageCover,
  getPublishedResources,
  getResourceBySlug
}
