import fs from 'fs'
import path from 'path'
import CONFIG from '@/themes/landing/config'

const ONE2NOTION_DIR = path.join(process.cwd(), 'public/images/one2notion')

const REQUIRED_IMAGES = [
  'article-clip',
  'async-silent-save',
  'cover-select',
  'custom-database',
  'custom-form-sort',
  'custom-form-switch',
  'db-prop-adjust',
  'email-clip',
  'email-perfect-layout',
  'email-receipt-pdf',
  'email-thread-expand',
  'email-thread-toggle',
  'history-cache',
  'image-markup',
  'image-replace',
  'lang-highlight-config',
  'markdown-github-clip',
  'scene-database',
  'sentence-comment',
  'template-select',
  'video-clip',
  'x-post-clip'
]

describe('themes/landing - One2notion Image Assets (WebP Migration)', () => {
  it('has all 22 required one2notion images in both .png and .webp format', () => {
    expect(REQUIRED_IMAGES.length).toBe(22)

    REQUIRED_IMAGES.forEach(name => {
      const pngPath = path.join(ONE2NOTION_DIR, `${name}.png`)
      const webpPath = path.join(ONE2NOTION_DIR, `${name}.webp`)

      expect(fs.existsSync(pngPath)).toBe(true)
      expect(fs.existsSync(webpPath)).toBe(true)
    })
  })

  it('validates each .webp image size is > 1KB and < 300KB', () => {
    REQUIRED_IMAGES.forEach(name => {
      const webpPath = path.join(ONE2NOTION_DIR, `${name}.webp`)
      expect(fs.existsSync(webpPath)).toBe(true)

      const stats = fs.statSync(webpPath)
      expect(stats.size).toBeGreaterThan(1024) // > 1KB
      expect(stats.size).toBeLessThan(300 * 1024) // < 300KB
    })
  })

  it('achieves at least 60% total size reduction for webp compared to png', () => {
    let totalPngSize = 0
    let totalWebpSize = 0

    REQUIRED_IMAGES.forEach(name => {
      const pngPath = path.join(ONE2NOTION_DIR, `${name}.png`)
      const webpPath = path.join(ONE2NOTION_DIR, `${name}.webp`)

      totalPngSize += fs.statSync(pngPath).size
      totalWebpSize += fs.statSync(webpPath).size
    })

    const reductionRatio = (totalPngSize - totalWebpSize) / totalPngSize
    expect(reductionRatio).toBeGreaterThanOrEqual(0.6)
  })

  it('ensures themes/landing/config.js uses .webp for all default one2notion images', () => {
    const one2notionEntries = Object.entries(CONFIG).filter(
      ([, value]) => typeof value === 'string' && value.includes('/images/one2notion/')
    )

    expect(one2notionEntries.length).toBeGreaterThan(0)

    one2notionEntries.forEach(([key, value]) => {
      expect(value).toMatch(/\.webp$/)
      expect(value).not.toMatch(/\.png$/)
    })
  })
})
