/** @jest-environment node */

import { getServerSideProps } from '@/pages/pricing.md'

describe('/pricing.md machine-readable pricing for AI agents', () => {
  test('returns structured pricing markdown with correct headers and tiers', async () => {
    let content = ''
    const res = {
      setHeader: jest.fn(),
      statusCode: 200,
      end: jest.fn(data => {
        content = data
      })
    }

    await getServerSideProps({ res })

    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/markdown; charset=utf-8'
    )
    expect(res.setHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'public, max-age=3600, stale-while-revalidate=59'
    )
    expect(content).toContain('# Pricing — one2notion Clipper')
    expect(content).toContain('## Free Trial')
    expect(content).toContain('## Lifetime Pass')
    expect(content).toContain('269')
    expect(content).toContain('129')
    expect(content).toContain('## Affiliate')
    expect(content).toContain('Earnings: 20% cash rewards')
    expect(content).not.toContain('3 referrals cover the full license cost')
  })
})
