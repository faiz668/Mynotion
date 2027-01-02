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

  it('renders landscape report cover inside .heo-report-cover-stage without duplicate inline icon row', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'rep-1',
          name: 'Stanford AI Index 2026',
          slug: 'ai-index-2026',
          category: '权威报告',
          scenes: ['报告导读'],
          url: 'https://hai.stanford.edu/ai-index',
          iconUrl: 'https://www.google.com/s2/favicons?domain=hai.stanford.edu&sz=128',
          coverUrl: 'https://hai.stanford.edu/cover.jpg',
          summary: 'Annual AI trends report'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    const stage = container.querySelector('.heo-report-cover-stage')
    expect(stage).toBeInTheDocument()

    const coverImg = screen.getByAltText('Stanford AI Index 2026 封面')
    expect(coverImg).toHaveClass('w-full', 'h-full', 'object-cover', 'object-center')
    expect(container.querySelector('.heo-report-booklet-frame')).not.toBeInTheDocument()
    expect(screen.queryByAltText('Stanford AI Index 2026 图标')).not.toBeInTheDocument()

    const heading = screen.getByRole('heading', {
      level: 3,
      name: 'Stanford AI Index 2026'
    })
    expect(heading).toBeInTheDocument()
    expect(heading.parentElement).not.toHaveClass('min-h-10')
  })

  it('applies .heo-report-booklet-frame and object-contain on portrait cover load without remounting img', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'rep-2',
          name: 'CAICT 智能体治理白皮书',
          slug: 'caict-agent-governance-2026',
          category: '权威报告',
          scenes: ['报告导读'],
          url: 'https://www.caict.ac.cn',
          iconUrl: '',
          coverUrl: '/images/reports/caict-agent-governance-2026.jpg',
          summary: 'Portrait PDF cover'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    const coverImg = screen.getByAltText('CAICT 智能体治理白皮书 封面')
    Object.defineProperty(coverImg, 'naturalWidth', { configurable: true, value: 800 })
    Object.defineProperty(coverImg, 'naturalHeight', { configurable: true, value: 1130 })
    fireEvent.load(coverImg)

    const sameImg = screen.getByAltText('CAICT 智能体治理白皮书 封面')
    expect(sameImg).toBe(coverImg)
    expect(container.querySelector('.heo-report-booklet-frame')).toBeInTheDocument()
    expect(sameImg).toHaveClass('h-full', 'w-auto', 'max-w-full', 'object-contain', 'block')
    expect(sameImg).not.toHaveClass('object-cover')
  })

  it('renders neutral placeholder stage with ResourceCardIcon and 暂无官方封面 when coverUrl is missing or errors', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'rep-3',
          name: 'WEF Future of Jobs',
          slug: 'wef-future-of-jobs',
          category: '权威报告',
          scenes: ['报告导读'],
          url: 'https://www.weforum.org',
          iconUrl: 'https://www.google.com/s2/favicons?domain=weforum.org&sz=128',
          coverUrl: '',
          summary: 'Missing cover placeholder'
        },
        {
          id: 'rep-4',
          name: 'McKinsey State of AI',
          slug: 'mckinsey-state-of-ai',
          category: '权威报告',
          scenes: ['报告导读'],
          url: 'https://www.mckinsey.com',
          iconUrl: 'https://www.google.com/s2/favicons?domain=mckinsey.com&sz=128',
          coverUrl: 'https://www.mckinsey.com/broken-cover.jpg',
          summary: 'Error cover placeholder'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    expect(container.querySelectorAll('.heo-report-cover-stage')).toHaveLength(2)
    expect(screen.getByText('暂无官方封面')).toBeInTheDocument()
    expect(screen.getByAltText('WEF Future of Jobs 图标')).toBeInTheDocument()

    const brokenCoverImg = screen.getByAltText('McKinsey State of AI 封面')
    fireEvent.error(brokenCoverImg)

    expect(screen.queryByAltText('McKinsey State of AI 封面')).not.toBeInTheDocument()
    expect(screen.getAllByText('暂无官方封面')).toHaveLength(2)
    expect(screen.getByAltText('McKinsey State of AI 图标')).toBeInTheDocument()
  })

  it('keeps compact ResourceCardIcon + items-start header without .heo-report-cover-stage for regular tool cards', () => {
    const resourceData = {
      configured: true,
      items: [
        {
          id: 'tool-1',
          name: 'Cursor',
          slug: 'cursor',
          category: '生产力利器',
          scenes: ['编程开发'],
          url: 'https://cursor.com',
          iconUrl: 'https://www.google.com/s2/favicons?domain=cursor.com&sz=128',
          coverUrl: '',
          summary: 'AI code editor'
        }
      ]
    }

    const { container } = render(
      <LayoutResourcesIndex resourceData={resourceData} />
    )

    expect(container.querySelector('.heo-report-cover-stage')).not.toBeInTheDocument()
    expect(container.querySelector('.heo-resource-icon-plate')).toBeInTheDocument()
    const heading = screen.getByRole('heading', { level: 3, name: 'Cursor' })
    expect(heading.parentElement).toHaveClass('min-h-10', 'flex', 'items-center')
    expect(heading.parentElement.parentElement).toHaveClass('flex', 'items-start')
  })
})
