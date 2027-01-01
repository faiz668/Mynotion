import BLOG from '@/blog.config'
import useNotification from '@/components/Notification'
import TechGrow from '@/components/TechGrow'
import { siteConfig } from '@/lib/config'
import { resolvePostProps } from '@/lib/db/SiteDataApi'
import { useGlobal } from '@/lib/global'
import useProtectedPost from '@/hooks/useProtectedPost'
import ArticleLock from '@/components/ArticleLock'
import { checkSlugHasNoSlash } from '@/lib/utils/post'
import { DynamicLayout } from '@/themes/theme'
import { useRouter } from 'next/router'
import PropTypes from 'prop-types'
import { getSharedAllPages, getStaticPathsBase } from '@/lib/build/staticPaths'
import { getPublicContentRevalidateSeconds } from '@/lib/cache/publicContentCache'
import {
  isLegacyNotionId,
  resolveLegacyNotionRedirect
} from '@/lib/utils/legacyNotionRedirect'

export const TEMPORARY_NOT_FOUND_REVALIDATE_SECONDS = 60

const normalizeLocalRedirect = value => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('//') ||
    value.includes('\\') ||
    value.includes('?') ||
    value.includes('#') ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return null
  }
  return value.length > 1 ? value.replace(/\/+$/, '') : value
}

export async function resolveStoredSlugResult({
  props,
  segments,
  locale,
  revalidate,
  readStoredRedirect
}) {
  if (props.post) {
    return { props, revalidate }
  }

  const storedLocale = locale && locale !== BLOG.LANG ? locale : undefined
  const requestedPath = `/${[
    ...(storedLocale ? [storedLocale] : []),
    ...segments
  ]
    .map(segment => encodeURIComponent(String(segment)))
    .join('/')}`

  let destination
  try {
    if (typeof readStoredRedirect !== 'function') {
      throw new TypeError('route-state redirect reader is required')
    }
    destination = await readStoredRedirect(storedLocale, requestedPath)
  } catch (error) {
    console.error('[stored-slug-redirect] route state unavailable:', error)
    return {
      notFound: true,
      revalidate: TEMPORARY_NOT_FOUND_REVALIDATE_SECONDS
    }
  }

  const safeDestination = normalizeLocalRedirect(destination)
  if (
    safeDestination === null ||
    safeDestination === normalizeLocalRedirect(requestedPath)
  ) {
    return {
      notFound: true,
      revalidate: TEMPORARY_NOT_FOUND_REVALIDATE_SECONDS
    }
  }

  return {
    redirect: { destination: safeDestination, permanent: true }
  }
}

/**
 * 根据notion的slug访问页面
 * 只解析一级目录例如 /about
 * @param {*} props
 * @returns
 */
const Slug = props => {
  const router = useRouter()
  const { locale } = useGlobal()
  const access = useProtectedPost(
    props.post,
    router,
    locale,
    props.postUnlockUnavailable
  )
  const { showNotification, Notification } = useNotification()
  const validPassword = async password => {
    const valid = await access.validPassword(password)
    if (valid) showNotification(locale.COMMON.ARTICLE_UNLOCK_TIPS)
    return valid
  }
  const theme = siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG)
  return (
    <>
      {access.unlockError && (
        <p role='alert' className='p-4 text-center text-red-600'>
          {access.unlockError}
        </p>
      )}
      {props.postUnlockUnavailable ? (
        <ArticleLock unavailable post={props.post} />
      ) : (
        <DynamicLayout
          theme={theme}
          layoutName='LayoutSlug'
          {...props}
          {...access}
          validPassword={validPassword}
        />
      )}
      {/* 解锁密码提示框 */}
      {props.post?.password && !access.lock && <Notification />}
      {/* 导流工具 */}
      <TechGrow lock={access.lock} />
    </>
  )
}

Slug.propTypes = {
  post: PropTypes.shape({
    id: PropTypes.string,
    slug: PropTypes.string,
    password: PropTypes.string,
    content: PropTypes.array,
    toc: PropTypes.array,
    blockMap: PropTypes.shape({
      block: PropTypes.object
    })
  }),
  NOTION_CONFIG: PropTypes.object
}

export async function getStaticPaths() {
  return getStaticPathsBase({
    from: 'slug-paths',
    filterFn: row => checkSlugHasNoSlash(row),
    mapPageToParams: row => ({ params: { prefix: row.slug } })
  })
}

export async function getStaticProps({
  params: { prefix },
  locale,
  revalidateReason
}) {
  // This import must stay directly inside the page data hook. routeState uses
  // ioredis and must never be traversed by the browser webpack compilation.
  const { getStoredRedirect, isExplicitlyPrivate } = await import(
    '@/lib/notion-webhook/routeState'
  )

  if (isLegacyNotionId(prefix)) {
    const allPages = await getSharedAllPages({
      locale,
      from: 'legacy-notion-redirect'
    })
    const redirect = resolveLegacyNotionRedirect({
      value: prefix,
      allPages,
      locale
    })
    if (redirect) return { redirect }
    return { notFound: true }
  }

  const props = await resolvePostProps({
    prefix,
    locale,
    revalidateReason,
    isPageExplicitlyPrivate: isExplicitlyPrivate,
    allowSourceConfirmedWithoutRouteState: !BLOG.REDIS_URL
  })

  return resolveStoredSlugResult({
    props,
    segments: [prefix],
    locale,
    revalidate: getPublicContentRevalidateSeconds(props.NOTION_CONFIG),
    readStoredRedirect: getStoredRedirect
  })
}

export default Slug
