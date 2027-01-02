import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
import { formatNotionBlock } from '@/lib/db/notion/getPostBlocks'
import { getPublicContentRevalidateSeconds } from '@/lib/cache/publicContentCache'
import { getPublishedResources, getResourceBySlug } from '@/lib/notion-resources'
import { adapterNotionBlockMap } from '@/lib/utils/notion.util'
import { redactProtectedBlocks } from '@/lib/utils/publicPost'
import { deepClone } from '@/lib/utils/serverRuntime'
import { DynamicLayout } from '@/themes/theme'

/**
 * Unwrap, format, redact, and prune a Notion resource page recordMap.
 * @param {object} raw
 * @param {object} item
 * @param {Array} allPages
 * @returns {object|null}
 */
function buildResourceBlockMap(raw, item, allPages = []) {
  if (!raw?.block || typeof raw.block !== 'object') return null

  const cloned = deepClone(raw)
  const adapted = adapterNotionBlockMap(cloned)
  if (!adapted?.block || typeof adapted.block !== 'object') return null

  const formatted = formatNotionBlock(adapted.block)
  const cleanBlock = {}
  for (const [id, entry] of Object.entries(formatted)) {
    if (entry?.value?.alive === false) continue
    cleanBlock[id] = entry
  }

  const blockMap = {
    ...adapted,
    block: cleanBlock
  }

  redactProtectedBlocks(
    { id: item.id, title: item.name, blockMap },
    allPages
  )

  delete blockMap.notion_user
  pruneUnreferencedCollections(blockMap)

  return blockMap
}

/**
 * Keep only inline collection records referenced by blocks inside cleanBlock,
 * preventing parent database metadata from leaking into __NEXT_DATA__.
 * @param {object} blockMap
 */
function pruneUnreferencedCollections(blockMap) {
  const referencedCollectionIds = new Set()
  const referencedViewIds = new Set()

  for (const entry of Object.values(blockMap.block || {})) {
    const val = entry?.value
    if (
      val?.type !== 'collection_view' &&
      val?.type !== 'collection_view_page'
    ) {
      continue
    }
    if (val.collection_id) referencedCollectionIds.add(val.collection_id)
    if (val.format?.collection_pointer?.id) {
      referencedCollectionIds.add(val.format.collection_pointer.id)
    }
    if (Array.isArray(val.view_ids)) {
      val.view_ids.forEach(viewId => referencedViewIds.add(viewId))
    }
  }

  if (blockMap.collection_view && typeof blockMap.collection_view === 'object') {
    for (const viewId of Object.keys(blockMap.collection_view)) {
      if (!referencedViewIds.has(viewId)) {
        delete blockMap.collection_view[viewId]
        continue
      }
      const viewEntry = blockMap.collection_view[viewId]
      const viewVal = viewEntry?.value?.value || viewEntry?.value
      if (viewVal?.format?.collection_pointer?.id) {
        referencedCollectionIds.add(viewVal.format.collection_pointer.id)
      }
    }
  }

  for (const key of ['collection', 'collection_query']) {
    const record = blockMap[key]
    if (!record || typeof record !== 'object') continue
    for (const collectionId of Object.keys(record)) {
      if (!referencedCollectionIds.has(collectionId)) {
        delete record[collectionId]
      }
    }
  }
}

/**
 * 资源详解页面
 * @param {*} props
 * @returns
 */
export default function ResourceDetail(props) {
  const theme = siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG)
  return (
    <DynamicLayout theme={theme} layoutName='LayoutResourceDetail' {...props} />
  )
}

export async function getStaticPaths() {
  const { items = [] } = await getPublishedResources()
  return {
    paths: items.map(item => ({ params: { slug: item.slug } })),
    fallback: 'blocking'
  }
}

export async function getStaticProps({ params, locale }) {
  const [props, { item }] = await Promise.all([
    fetchGlobalAllData({ from: 'resource-detail-props', locale }),
    getResourceBySlug(params?.slug)
  ])
  if (!item) {
    return {
      notFound: true,
      revalidate: 60
    }
  }
  let blockMap = null
  try {
    const raw = await getPostBlocks(
      item.id,
      'resource-detail',
      item.lastEditedDate ? { cacheVersion: item.lastEditedDate } : undefined
    )
    blockMap = buildResourceBlockMap(raw, item, props.allPages || [])
  } catch (err) {
    console.warn('[resources/detail] Failed to load blockMap:', err?.message || err)
  }
  delete props.allPages
  return {
    props: {
      ...props,
      resource: {
        ...item,
        blockMap
      }
    },
    revalidate: getPublicContentRevalidateSeconds(props.NOTION_CONFIG)
  }
}
