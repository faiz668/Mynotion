import { fireEvent, render, screen } from '@testing-library/react'
import { LayoutResourcesIndex } from '@/themes/heo'

jest.mock('@/lib/config', () => ({ siteConfig: jest.fn(() => false) }))
jest.mock('@/lib/global', () => ({
  useGlobal: jest.fn(() => ({
    locale: { COMMON: { COMMENTS: 'Comments' } },
    fullWidth: false
  }))
}))
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    route: '/resources',
    pathname: '/resources',
    asPath: '/resources',
    query: {}
  })
}))
jest.mock('@/lib/plugins/wow', () => ({ loadWowJS: jest.fn() }))
jest.mock('@/components/SEO', () => () => null)
jest.mock('@/components/SmartLink', () => {
  return function MockSmartLink({ href, children, ...rest }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    )
  }
})
jest.mock('@/components/NotionPage', () => () => null)
jest.mock('@/components/Comment', () => () => null)
jest.mock('@/components/GoogleAdsense', () => ({ AdSlot: () => null }))
jest.mock('@/components/LazyImage', () => () => null)
jest.mock('@/components/LoadingCover', () => () => null)
jest.mock('@/components/Mark', () => jest.fn())
jest.mock('@/components/ShareBar', () => () => null)
jest.mock('@/components/WWAds', () => () => null)
jest.mock('@/components/AISummary', () => () => null)
jest.mock('@/components/ArticleExpirationNotice', () => () => null)
jest.mock('@/themes/heo/components/BlogPostArchive', () => () => null)
jest.mock('@/themes/heo/components/BlogPostListPage', () => () => null)
jest.mock('@/themes/heo/components/BlogPostListScroll', () => () => null)
jest.mock('@/themes/heo/components/CategoryBar', () => () => null)
jest.mock('@/themes/heo/components/FloatTocButton', () => () => null)
jest.mock('@/themes/heo/components/Footer', () => () => null)
jest.mock('@/themes/heo/components/Header', () => () => null)
jest.mock('@/themes/heo/components/Hero', () => () => null)
jest.mock('@/themes/heo/components/LatestPostsGroup', () => () => null)
jest.mock('@/themes/heo/components/NoticeBar', () => ({ NoticeBar: () => null }))
jest.mock('@/themes/heo/components/PostAdjacent', () => () => null)
jest.mock('@/themes/heo/components/PostCopyright', () => () => null)
jest.mock('@/themes/heo/components/PostHeader', () => () => null)
jest.mock('@/themes/heo/components/PostLock', () => ({ PostLock: () => null }))
jest.mock('@/themes/heo/components/PostRecommend', () => () => null)
jest.mock('@/themes/heo/components/SearchNav', () => () => null)
jest.mock('@/themes/heo/components/SideRight', () => () => null)
jest.mock('@/themes/heo/components/ResourceFilterBar', () => () => null)
jest.mock('@/themes/heo/style', () => ({ Style: () => null }))

describe('heo LayoutResourcesIndex', () => {
  it('renders icon plate, image classes/dimensions, items-start header row, and min-h-10 title wrapper', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'res-1',
          name: 'Notion',
          slug: 'notion',
          category: '生产力利器',
          scenes: ['知识管理'],
          url: 'https://www.notion.so',
          iconUrl: 'https://cdn.simpleicons.org/notion',
          summary: 'All-in-one workspace'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    const plate = container.querySelector('.heo-resource-icon-plate')
    expect(plate).toBeInTheDocument()
    expect(plate).toHaveAttribute('aria-hidden', 'false')

    const img = screen.getByAltText('Notion 图标')
    expect(img).toHaveClass('heo-resource-icon-img', 'object-contain', 'rounded-[6px]')
    expect(img).toHaveAttribute('width', '24')
    expect(img).toHaveAttribute('height', '24')

    const heading = screen.getByRole('heading', { level: 3, name: 'Notion' })
    const titleWrapper = heading.parentElement
    expect(titleWrapper).toHaveClass('min-h-10', 'flex', 'items-center')

    const headerRow = titleWrapper.parentElement
    expect(headerRow).toHaveClass('flex', 'items-start')
  })

  it('renders fallback monogram inside .heo-resource-icon-plate when iconUrl is missing', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'res-2',
          name: 'alphaTool',
          slug: 'alpha-tool',
          category: '开源项目',
          scenes: [],
          url: 'https://example.com',
          iconUrl: '',
          summary: 'Missing icon'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    const plate = container.querySelector('.heo-resource-icon-plate')
    expect(plate).toBeInTheDocument()
    expect(plate).toHaveAttribute('aria-hidden', 'true')
    expect(plate).toHaveTextContent('A')
    expect(container.querySelector('img.heo-resource-icon-img')).not.toBeInTheDocument()
  })

  it('switches to fallback monogram inside .heo-resource-icon-plate when image errors', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'res-3',
          name: 'BrokenIcon',
          slug: 'broken-icon',
          category: '聚合站点',
          scenes: [],
          url: 'https://broken.example.com',
          iconUrl: 'https://broken.example.com/favicon.ico',
          summary: 'Broken icon test'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    const img = screen.getByAltText('BrokenIcon 图标')
    fireEvent.error(img)

    const plate = container.querySelector('.heo-resource-icon-plate')
    expect(plate).toBeInTheDocument()
    expect(plate).toHaveAttribute('aria-hidden', 'true')
    expect(plate).toHaveTextContent('B')
    expect(container.querySelector('img.heo-resource-icon-img')).not.toBeInTheDocument()
  })
})
