/**
 * @jest-environment node
 */

import BLOG from '@/blog.config'
import { mapImgUrl } from '@/lib/db/notion/mapImage'

const originalRandomImageUrl = BLOG.RANDOM_IMAGE_URL

describe('mapImgUrl', () => {
  beforeEach(() => {
    BLOG.RANDOM_IMAGE_URL = ''
  })

  afterEach(() => {
    BLOG.RANDOM_IMAGE_URL = originalRandomImageUrl
  })

  it('returns data:image/svg+xml URLs unchanged without appending ?t=', () => {
    const svgDataUrl = 'data:image/svg+xml;utf8,<svg></svg>'
    const block = { type: 'image', id: 'block-svg-1' }

    expect(mapImgUrl(svgDataUrl, block, 'block', false)).toBe(svgDataUrl)
    expect(mapImgUrl(`  ${svgDataUrl}  `, block, 'block', true)).toBe(
      svgDataUrl
    )
  })

  it('returns data:image/png base64 URLs unchanged without appending ?t=', () => {
    const pngDataUrl = 'data:image/png;base64,AAA='
    const block = { type: 'image', id: 'block-png-1' }

    expect(mapImgUrl(pngDataUrl, block, 'block', true)).toBe(pngDataUrl)
  })

  it('still proxies regular https:// URLs and appends ?t=<blockId>', () => {
    const externalUrl = 'https://example.com/images/sample.png'
    const block = { type: 'image', id: 'block-https-1' }
    const result = mapImgUrl(externalUrl, block, 'block', false)

    expect(result).toContain(`${BLOG.NOTION_HOST}/image/`)
    expect(result).toContain(encodeURIComponent(externalUrl))
    expect(result).toContain('t=block-https-1')
  })
})
