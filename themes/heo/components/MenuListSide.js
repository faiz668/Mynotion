import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import CONFIG from '../config'
import { MenuItemCollapse } from './MenuItemCollapse'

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
    .filter(item => item && !isArchiveLink(item) && item.show !== false)
    .map(item =>
      Array.isArray(item.subMenus)
        ? { ...item, subMenus: stripArchiveRecursive(item.subMenus) }
        : item
    )
}

export const MenuListSide = props => {
  const { customNav, customMenu } = props
  const { locale } = useGlobal()

  let links = [
    {
      icon: 'fas fa-search',
      name: locale.NAV.SEARCH,
      href: '/search',
      show: siteConfig('HEO_MENU_SEARCH', null, CONFIG)
    },
    {
      icon: 'fas fa-folder',
      name: locale.COMMON.CATEGORY,
      href: '/category',
      show: siteConfig('HEO_MENU_CATEGORY', null, CONFIG)
    },
    {
      icon: 'fas fa-tag',
      name: locale.COMMON.TAGS,
      href: '/tag',
      show: siteConfig('HEO_MENU_TAG', null, CONFIG)
    }
  ]

  if (customNav) {
    links = customNav.concat(links)
  }

  // 如果开启自定义菜单，则覆盖 Page 生成的菜单
  if (siteConfig('CUSTOM_MENU')) {
    links = customMenu
  }

  links = stripArchiveRecursive(links)

  if (!links || links.length === 0) {
    return null
  }

  return (
    <nav className='flex-col space-y-1'>
      {links.map((link, index) => (
        <MenuItemCollapse key={index} link={link} />
      ))}
    </nav>
  )
}
