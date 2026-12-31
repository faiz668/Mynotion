import { renderToStaticMarkup } from 'react-dom/server.node'
import { Features } from '@/themes/starter/components/Features'
import { siteConfig } from '@/lib/config'

jest.mock('@/lib/config', () => ({
  siteConfig: jest.fn()
}))

jest.mock('@/components/SmartLink', () => ({
  __esModule: true,
  default: ({ children, href, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}))

describe('starter Features', () => {
  beforeEach(() => {
    const config = {
      STARTER_FEATURE_TITLE: '⚡ AI 时代 · 认知行动闭环',
      STARTER_FEATURE_TEXT_1: '特性副标题',
      STARTER_FEATURE_TEXT_2: '特性描述',
      STARTER_FEATURE_1_TITLE_1: '弹性执行',
      STARTER_FEATURE_2_TITLE_1: '游戏化',
      STARTER_FEATURE_3_TITLE_1: '活水大脑',
      STARTER_FEATURE_4_TITLE_1: '财务闭环'
    }

    siteConfig.mockImplementation((key, defaultValue) => {
      return config[key] ?? defaultValue ?? ''
    })
  })

  it('renders features titles and bento grid', () => {
    const html = renderToStaticMarkup(<Features />)

    expect(html).toContain('弹性执行')
    expect(html).toContain('游戏化')
    expect(html).toContain('活水大脑')
    expect(html).toContain('财务闭环')
  })
})
