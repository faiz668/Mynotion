// pages/sitemap.xml.js
import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import {
  buildSitemapLoc,
  normalizeSitemapBaseUrl,
  normalizeSitemapLocale,
  toSitemapDateString
} from '@/lib/sitemap-utils'
import { extractLangId, extractLangPrefix } from '@/lib/utils/pageId'
import { getServerSideSitemap } from 'next-sitemap'
import { isLandingSite, isClipperSite } from '@/lib/site-role'

export const getServerSideProps = async ctx => {
  if (isClipperSite()) {
    const link = normalizeSitemapBaseUrl(siteConfig('LINK', BLOG.LINK))
    const now = toSitemapDateString(new Date())
    const alternateRefs = [
      {
        href: buildSitemapLoc({ baseUrl: link }),
        hreflang: 'zh-CN'
      },
      {
        href: buildSitemapLoc({ baseUrl: link, slug: 'en' }),
        hreflang: 'en'
      },
      {
        href: buildSitemapLoc({ baseUrl: link }),
        hreflang: 'x-default'
      }
    ]
    const fields = [
      {
        loc: buildSitemapLoc({ baseUrl: link }),
        lastmod: now,
        changefreq: 'weekly',
        priority: '1.0',
        alternateRefs
      },
      {
        loc: buildSitemapLoc({ baseUrl: link, slug: 'en' }),
        lastmod: now,
        changefreq: 'weekly',
        priority: '0.8',
        alternateRefs
      },
      {
        loc: buildSitemapLoc({ baseUrl: link, slug: 'clipper-help' }),
        lastmod: now,
        changefreq: 'weekly',
        priority: '0.8'
      },
      {
        loc: buildSitemapLoc({ baseUrl: link, slug: 'clipper-privacy' }),
        lastmod: now,
        changefreq: 'monthly',
        priority: '0.5'
      },
      {
        loc: buildSitemapLoc({ baseUrl: link, slug: 'clipper-terms' }),
        lastmod: now,
        changefreq: 'monthly',
        priority: '0.5'
      }
    ]
    ctx.res.setHeader(
      'Cache-Control',
      'public, max-age=3600, stale-while-revalidate=59'
    )
    return getServerSideSitemap(ctx, fields)
  }

  if (isLandingSite()) {
    const link = normalizeSitemapBaseUrl(siteConfig('LINK', BLOG.LINK))
    const fields = [
      {
        loc: buildSitemapLoc({ baseUrl: link }),
        lastmod: toSitemapDateString(new Date()),
        changefreq: 'weekly',
        priority: '1.0'
      }
    ]
    ctx.res.setHeader(
      'Cache-Control',
      'public, max-age=3600, stale-while-revalidate=59'
    )
    return getServerSideSitemap(ctx, fields)
  }

  let fields = []
  const siteIds = BLOG.NOTION_PAGE_ID.split(',')

  for (let index = 0; index < siteIds.length; index++) {
    const siteId = siteIds[index]
    const id = extractLangId(siteId)
    const locale = extractLangPrefix(siteId)
    // 第一个id站点默认语言
    const siteData = await fetchGlobalAllData({
      pageId: id,
      from: 'sitemap.xml'
    })
    const link = siteConfig(
      'LINK',
      siteData?.siteInfo?.link,
      siteData.NOTION_CONFIG
    )
    const localeFields = generateLocalesSitemap(link, siteData.allPages, locale)
    fields = fields.concat(localeFields)
  }

  fields = getUniqueFields(fields)

  // 缓存
  ctx.res.setHeader(
    'Cache-Control',
    'public, max-age=3600, stale-while-revalidate=59'
  )
  return getServerSideSitemap(ctx, fields)
}

function generateLocalesSitemap(link, allPages, locale) {
  const normalizedLink = normalizeSitemapBaseUrl(link)
  const normalizedLocale = normalizeSitemapLocale(locale)
  const dateNow = toSitemapDateString(new Date())

  const defaultFields = [
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    },
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale,
        slug: 'archive'
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    },
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale,
        slug: 'category'
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    },
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale,
        slug: 'rss/feed.xml'
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    },
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale,
        slug: 'search'
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    },
    {
      loc: buildSitemapLoc({
        baseUrl: normalizedLink,
        locale: normalizedLocale,
        slug: 'tag'
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.7'
    }
  ].filter(field => Boolean(field?.loc))

  const postFields =
    allPages
      ?.filter(p => p.status === BLOG.NOTION_PROPERTY_NAME.status_publish)
      // 过滤掉外部链接(http开头)和锚点链接(#开头)
      ?.filter(
        p => p.slug && !p.slug.startsWith('http') && !p.slug.startsWith('#')
      )
      ?.map(post => {
        const loc = buildSitemapLoc({
          baseUrl: normalizedLink,
          locale: normalizedLocale,
          slug: post?.slug
        })
        if (!loc) return null

        return {
          loc,
          lastmod: toSitemapDateString(post?.publishDay, dateNow),
          changefreq: 'daily',
          priority: '0.7'
        }
      })
      ?.filter(Boolean) ?? []

  return defaultFields.concat(postFields)
}

function getUniqueFields(fields) {
  const uniqueFieldsMap = new Map()

  fields.forEach(field => {
    const existingField = uniqueFieldsMap.get(field.loc)

    if (
      !existingField ||
      new Date(field.lastmod) > new Date(existingField.lastmod)
    ) {
      uniqueFieldsMap.set(field.loc, field)
    }
  })

  return Array.from(uniqueFieldsMap.values())
}

export default () => {}
