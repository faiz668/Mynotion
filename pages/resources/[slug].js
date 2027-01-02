import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { getPublicContentRevalidateSeconds } from '@/lib/cache/publicContentCache'
import { getPublishedResources, getResourceBySlug } from '@/lib/notion-resources'
import { DynamicLayout } from '@/themes/theme'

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
  delete props.allPages
  return {
    props: {
      ...props,
      resource: item
    },
    revalidate: getPublicContentRevalidateSeconds(props.NOTION_CONFIG)
  }
}
