import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import CONFIG from '../config'
import { MenuItemDrop } from './MenuItemDrop'

/**
 * 过滤顶部导航中的「归档」入口（无论来自默认菜单还是 Notion CUSTOM_MENU）
 */
const isArchiveLink = link => {
  if (!link) return false
  const name = String(link.name || '').trim().toLowerCase()
  const href = String(link.href || '').trim().toLowerCase()
  const cleanHref = href.split(/[?#]/)[0].replace(/\.html$/, '')
  return (
    name === '归档' ||
    name === 'archive' ||
    name === 'archives' ||
    cleanHref === '/archive' ||
    href.startsWith('/archive/') ||
    href.startsWith('/archive?') ||
    href.startsWith('/archive#')
  )
}

const stripArchiveRecursive = items => {
  if (!Array.isArray(items)) return []
  return items
    .filter(item => item && !isArchiveLink(item))
    .map(item =>
      Array.isArray(item.subMenus)
        ? { ...item, subMenus: stripArchiveRecursive(item.subMenus) }
        : item
    )
}

export const MenuListTop = props => {
  const { customNav, customMenu } = props
  const { locale } = useGlobal()

  let links = [
    {
      id: 1,
      icon: 'fa-solid fa-house',
      name: locale.NAV.INDEX,
      href: '/',
      show: siteConfig('HEO_MENU_INDEX', null, CONFIG)
    },
    {
      id: 2,
      icon: 'fas fa-search',
      name: locale.NAV.SEARCH,
      href: '/search',
      show: siteConfig('HEO_MENU_SEARCH', null, CONFIG)
    },
    {
      id: 3,
      icon: 'fas fa-archive',
      name: locale.NAV.ARCHIVE,
      href: '/archive',
      show: siteConfig('HEO_MENU_ARCHIVE', false, CONFIG)
    }
  ]

  if (customNav) {
    links = links.concat(customNav)
  }

  // 如果开启自定义菜单，则覆盖 Page 生成的菜单
  if (siteConfig('CUSTOM_MENU')) {
    links = customMenu
  }

  // 严格移除顶部「归档」入口
  links = stripArchiveRecursive(links)

  if (!links || links.length === 0) {
    return null
  }

  return (
    <>
      <nav
        id='nav-mobile'
        className='leading-8 justify-center font-medium w-full flex'>
        {links.map(
          (link, index) =>
            link && link.show !== false && <MenuItemDrop key={index} link={link} />
        )}
      </nav>
    </>
  )
}
