import { render, screen } from '@testing-library/react'
import { LayoutResourceDetail } from '@/themes/heo'

const mockNotionPage = jest.fn(({ post }) => (
  <div data-testid='notion-page'>{post?.id}</div>
))

jest.mock('@/lib/config', () => ({ siteConfig: jest.fn(() => false) }))
jest.mock('@/lib/global', () => ({
  useGlobal: jest.fn(() => ({ locale: { COMMON: { COMMENTS: 'Comments' } }, fullWidth: false }))
}))
jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn(), route: '/resources/[slug]', pathname: '/resources/[slug]', asPath: '/resources/lmarena' })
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
jest.mock('@/components/NotionPage', () => props => mockNotionPage(props))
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
jest.mock('@/themes/heo/style', () => ({ Style: () => null }))

const baseResource = {
  id: 'res-1',
  name: 'LMArena',
  slug: 'lmarena',
  category: '评测与榜单',
  scenes: ['模型测评', '模型与社区'],
  url: 'https://lmarena.ai',
  summary: '大模型盲测对战平台',
  status: 'Published',
  order: 1
}

describe('heo LayoutResourceDetail', () => {
  beforeEach(() => {
    mockNotionPage.mockClear()
  })

  it('renders header metadata and passes resource to NotionPage when blockMap.block is non-empty', () => {
    const resource = {
      ...baseResource,
      blockMap: {
        block: {
          'res-1': { value: { id: 'res-1', type: 'page' } }
        }
      }
    }

    render(<LayoutResourceDetail resource={resource} />)

    const backLink = screen.getByRole('link', { name: '← 返回资源导航' })
    expect(backLink).toHaveAttribute('href', '/resources')

    expect(screen.getByText('评测与榜单')).toBeInTheDocument()
    expect(screen.getByText('#模型测评')).toBeInTheDocument()
    expect(screen.getByText('#模型与社区')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'LMArena' })).toBeInTheDocument()
    expect(screen.getByText('大模型盲测对战平台')).toBeInTheDocument()

    const visitLink = screen.getByRole('link', { name: '直达官网 ↗' })
    expect(visitLink).toHaveAttribute('href', 'https://lmarena.ai')
    expect(visitLink).toHaveAttribute('target', '_blank')

    expect(screen.getByTestId('notion-page')).toHaveTextContent('res-1')
    expect(mockNotionPage).toHaveBeenCalledTimes(1)
    expect(mockNotionPage.mock.calls[0][0].post).toBe(resource)
  })

  it('renders graceful fallback when blockMap is missing or empty', () => {
    const { rerender } = render(<LayoutResourceDetail resource={{ ...baseResource, blockMap: null }} />)

    expect(
      screen.getByText('暂无正文内容或暂时无法加载，请稍后刷新。')
    ).toBeInTheDocument()
    expect(screen.queryByTestId('notion-page')).not.toBeInTheDocument()
    expect(mockNotionPage).not.toHaveBeenCalled()

    rerender(<LayoutResourceDetail resource={{ ...baseResource, blockMap: { block: {} } }} />)

    expect(
      screen.getByText('暂无正文内容或暂时无法加载，请稍后刷新。')
    ).toBeInTheDocument()
    expect(screen.queryByTestId('notion-page')).not.toBeInTheDocument()
    expect(mockNotionPage).not.toHaveBeenCalled()
  })
})
