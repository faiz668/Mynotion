import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { getPublicContentRevalidateSeconds } from '@/lib/cache/publicContentCache'
import { getPublishedResources } from '@/lib/notion-resources'
import { DynamicLayout } from '@/themes/theme'

/**
 * 资源导航首页
 * @param {*} props
 * @returns
 */
export default function ResourcesIndex(props) {
  const theme = siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG)
  return (
    <DynamicLayout theme={theme} layoutName='LayoutResourcesIndex' {...props} />
  )
}

export async function getStaticProps({ locale }) {
  const [props, resourceData] = await Promise.all([
    fetchGlobalAllData({ from: 'resources-index-props', locale }),
    getPublishedResources()
  ])
  delete props.allPages
  return {
    props: {
      ...props,
      resourceData
    },
    revalidate: resourceData?.configured === false ? 10 : getPublicContentRevalidateSeconds(props.NOTION_CONFIG)
  }
}
