/** @jest-environment node */

const mockFetchGlobalAllData = jest.fn()

jest.mock('@/lib/db/SiteDataApi', () => ({
  fetchGlobalAllData: (...args) => mockFetchGlobalAllData(...args)
}))
jest.mock('@/lib/config', () => ({
  siteConfig: (key, fallback) =>
    key === 'LINK' ? 'https://clipper.one2agi.com' : fallback
}))

import { getServerSideProps } from '@/pages/llms.txt'

const originalRole = process.env.NEXT_PUBLIC_SITE_ROLE

describe('role-aware llms.txt', () => {
  afterEach(() => {
    jest.clearAllMocks()
    if (originalRole === undefined) delete process.env.NEXT_PUBLIC_SITE_ROLE
    else process.env.NEXT_PUBLIC_SITE_ROLE = originalRole
  })

  test('clipper llms.txt outputs product-specific knowledge for AI search without reading Notion', async () => {
    process.env.NEXT_PUBLIC_SITE_ROLE = 'clipper'
    let content = ''
    const res = {
      setHeader: jest.fn(),
      statusCode: 200,
      end: jest.fn(data => {
        content = data
      })
    }

    await getServerSideProps({ res })

    expect(mockFetchGlobalAllData).not.toHaveBeenCalled()
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/plain; charset=utf-8'
    )
    expect(content).toContain('one2notion')
    expect(content).toContain('https://clipper.one2agi.com/pricing.md')
    expect(content).toContain('https://clipper.one2agi.com/clipper-help')
    expect(content).toContain('269')
    expect(content).toContain('129')
    expect(content).toContain('裂变与推广返现: 邀请返佣比例 20%')
    expect(content).not.toContain('免单')
  })
})
