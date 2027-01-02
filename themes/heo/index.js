/**
 *   HEO 主题说明
 *  > 主题设计者 [张洪](https://zhheo.com/)
 *  > 主题开发者 [tangly1024](https://github.com/tangly1024)
 *  1. 开启方式 在blog.config.js 将主题配置为 `HEO`
 *  2. 更多说明参考此[文档](https://docs.tangly1024.com/article/notionnext-heo)
 */

import Comment from '@/components/Comment'
import SEO from '@/components/SEO'
import { AdSlot } from '@/components/GoogleAdsense'
import { HashTag } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import LoadingCover from '@/components/LoadingCover'
import replaceSearchResult from '@/components/Mark'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import WWAds from '@/components/WWAds'
import { siteConfig } from '@/lib/config'
import { hasEnabledComments } from '@/lib/utils/comments'
import { useGlobal } from '@/lib/global'
import { loadWowJS } from '@/lib/plugins/wow'
import { isBrowser } from '@/lib/utils'
import { Transition } from '@headlessui/react'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import BlogPostArchive from './components/BlogPostArchive'
import BlogPostListPage from './components/BlogPostListPage'
import BlogPostListScroll from './components/BlogPostListScroll'
import CategoryBar from './components/CategoryBar'
import TagFilterBar from './components/TagFilterBar'
import FloatTocButton from './components/FloatTocButton'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import LatestPostsGroup from './components/LatestPostsGroup'
import { NoticeBar } from './components/NoticeBar'
import PostAdjacent from './components/PostAdjacent'
import PostCopyright from './components/PostCopyright'
import PostHeader from './components/PostHeader'
import { PostLock } from './components/PostLock'
import PostRecommend from './components/PostRecommend'
import SearchNav from './components/SearchNav'
import { AnalyticsCard } from './components/AnalyticsCard'
import Card from './components/Card'
import { MobileBrandBar } from './components/InfoCard'
import SideRight from './components/SideRight'
import TagGroups from './components/TagGroups'
import CONFIG from './config'
import { Style } from './style'
import AISummary from '@/components/AISummary'
import ArticleExpirationNotice from '@/components/ArticleExpirationNotice'
import { RESOURCE_CATEGORIES, RESOURCE_SCENES } from '@/lib/notion-resources'
import ResourceFilterBar from './components/ResourceFilterBar'

/**
 * 基础布局 采用上中下布局，移动端使用顶部侧边导航栏
 * @param props
 * @returns {JSX.Element}
 * @constructor
 */
const LayoutBase = props => {
  const { children, slotTop, className } = props

  // 全屏模式下的最大宽度
  const { fullWidth, isDarkMode } = useGlobal()
  const router = useRouter()
  const [readProgress, setReadProgress] = useState(0)
  const isArticleRoute =
    (Boolean(props?.post) && router.pathname.startsWith('/[prefix]')) ||
    (Boolean(props?.resource) && router.route === '/resources/[slug]')

  // 同步 html[data-theme] 与 body.heo-is-article，确保首页与详情页共用同一套昼夜主题
  useEffect(() => {
    if (!isBrowser) return
    document.body.classList.toggle('heo-is-article', isArticleRoute)
    if (!isArticleRoute) document.body.classList.remove('heo-cinema-mode')
    const html = document.documentElement
    html.setAttribute('data-theme', isDarkMode ? 'dark' : 'light')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', isDarkMode ? '#121314' : '#f2eee4')
    return () => {
      document.body.classList.remove('heo-is-article')
    }
  }, [isArticleRoute, isDarkMode])

  // 文章阅读进度细线
  useEffect(() => {
    if (!isBrowser || !isArticleRoute) {
      setReadProgress(0)
      return
    }
    const onScroll = () => {
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )
      setReadProgress(Math.min(100, Math.max(2, (window.scrollY / max) * 100)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isArticleRoute, router.asPath])

  const HEO_HOME_BANNER_ENABLE = siteConfig(
    'HEO_HOME_BANNER_ENABLE',
    false,
    CONFIG
  )
  const HEO_HERO_BODY_REVERSE = siteConfig(
    'HEO_HERO_BODY_REVERSE',
    false,
    CONFIG
  )
  const HEO_LOADING_COVER = siteConfig('HEO_LOADING_COVER', true, CONFIG)

  const headerSlot = (
    <header>
      {/* 顶部导航 */}
      <Header {...props} />

      {/* 通知横幅（文章详情页不显示，保持沉浸阅读） */}
      {router.route === '/' ? (
        <>
          <div className='mt-4'>
            <NoticeBar />
          </div>
          {HEO_HOME_BANNER_ENABLE && <Hero {...props} />}
        </>
      ) : null}
      {isArticleRoute && (
        <div
          className='heo-read-progress'
          style={{ width: `${readProgress}%` }}
          aria-hidden='true'
        />
      )}
      {fullWidth ? null : <PostHeader {...props} isDarkMode={isDarkMode} lock={props.lock} />}
    </header>
  )

  // 右侧栏 用户信息+标签列表
  const isResourcesIndex = router.route === '/resources'
  const hideRightSide = router.route === '/404' || fullWidth || isResourcesIndex
  const slotRight = hideRightSide ? null : <SideRight {...props} />

  const maxWidth = fullWidth ? 'max-w-[96rem] mx-auto' : 'max-w-[86rem]' // 普通最大宽度是86rem和顶部菜单栏对齐，留空则与窗口对齐

  // 加载wow动画
  useEffect(() => {
    loadWowJS()
  }, [])

  return (
    <div
      id='theme-heo'
      className={`${siteConfig('FONT_STYLE')} h-full min-h-screen flex flex-col scroll-smooth`}>
      <Style />

      {/* ui17 统一背景层：暖纸（白）/ 中性石墨灰（黑）+ 双角克制微光 + 46px 方格纸纹 + 细胶片噪点 */}
      <div className='heo-ui17-stage' aria-hidden='true'>
        <div className='heo-ui17-glow heo-ui17-glow-copper' />
        <div className='heo-ui17-glow heo-ui17-glow-brass' />
        <div className='heo-ui17-grid' />
        <div className='heo-ui17-grain' />
      </div>

      {/* 顶部嵌入 导航栏，首页放hero，文章页放文章详情 */}
      {headerSlot}

      {/* 主区块 */}
      <main
        id='wrapper-outer'
        className={`flex-grow w-full ${maxWidth} mx-auto relative md:px-5`}>
        <div
          id='container-inner'
          className={`${HEO_HERO_BODY_REVERSE ? 'flex-row-reverse' : ''} w-full mx-auto lg:flex justify-center relative z-10`}>
          <div className={`w-full min-w-0 h-auto ${className || ''}`}>
            {/* 主区上部嵌入 */}
            {slotTop}
            {children}
          </div>

          {slotRight && (
            <>
              <div className='lg:px-2 shrink-0'></div>

              <div className='hidden lg:block shrink-0'>
                {/* 主区快右侧 */}
                {slotRight}
              </div>
            </>
          )}
        </div>
      </main>

      {/* 页脚 */}
      <Footer />

      {HEO_LOADING_COVER && <LoadingCover />}
    </div>
  )
}

/**
 * 首页
 * 是一个博客列表，嵌入一个Hero大图
 * @param {*} props
 * @returns
 */
const LayoutIndex = props => {
  const sortedTags = props?.tagOptions?.slice(0, 24) || []
  return (
    <>
      <SEO {...props} />
      <div id='post-outer-wrapper' className='px-5 md:px-0 mt-4'>
        {/* 移动端 / 窄屏保留知行OS 品牌条（<lg） */}
        <div className='lg:hidden'>
          <MobileBrandBar {...props} />
        </div>
        {/* 一级主题筛选栏 */}
        <CategoryBar {...props} />
        {/* 二级专题栏（未选主题时引导先选主题） */}
        <TagFilterBar {...props} />
        {siteConfig('POST_LIST_STYLE') === 'page' ? (
          <BlogPostListPage {...props} />
        ) : (
          <BlogPostListScroll {...props} />
        )}
        {/* 移动端 / 窄屏收口：独立标签 + 紧凑统计 */}
        <div className='lg:hidden mt-4 mb-2'>
          <Card
            className='border'
            style={{
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink)',
              boxShadow: 'var(--heo-shadow-xs)'
            }}>
            <div
              className='flex items-center justify-between mb-2 px-1 text-xs font-bold'
              style={{ color: 'var(--heo-ink)' }}>
              <span>独立标签</span>
              <span className='font-normal opacity-65' style={{ color: 'var(--heo-ink-muted)' }}>
                与专题解耦
              </span>
            </div>
            <TagGroups tags={sortedTags} currentTag={props?.currentTag} />
            <hr className='mx-1 flex border-dashed relative my-4' style={{ borderColor: 'var(--heo-border)' }} />
            <AnalyticsCard {...props} />
          </Card>
        </div>
      </div>
    </>
  )
}

/**
 * 博客列表
 * @param {*} props
 * @returns
 */
const LayoutPostList = props => {
  const { NOTION_CONFIG } = useGlobal()
  const router = useRouter()
  const currentCategory = props?.category || router?.query?.category || null
  const selectedTopic = router?.query?.topic ? String(router.query.topic) : null

  // 当已选一级主题 + 二级专题 (?topic=...) 时，精确按 topic 字段过滤（与 tags 独立）并保持分页
  const filteredProps = (() => {
    if (!currentCategory || !selectedTopic) return props
    const source = props?.allNavPages || props?.posts || []
    const matched = source.filter(p => {
      if (!p || (p.type && p.type !== 'Post')) return false
      const catMatch =
        p.category &&
        String(p.category).trim() === String(currentCategory).trim()
      const topics = Array.isArray(p.topic)
        ? p.topic.map(t => String(t).trim())
        : typeof p.topic === 'string' && p.topic.trim()
          ? p.topic.split(',').map(t => t.trim())
          : []
      return catMatch && topics.includes(selectedTopic)
    })
    const isPageStyle = siteConfig('POST_LIST_STYLE') === 'page'
    const postsPerPage = Math.max(
      1,
      parseInt(siteConfig('POSTS_PER_PAGE', 12, NOTION_CONFIG), 10) || 12
    )
    const topicPage = Math.max(1, parseInt(router?.query?.page, 10) || 1)
    const normalizeTagItems = p => ({
      ...p,
      tagItems:
        p.tagItems ||
        (Array.isArray(p.tags) ? p.tags.map(name => ({ name })) : [])
    })
    const pagedPosts = isPageStyle
      ? matched.slice((topicPage - 1) * postsPerPage, topicPage * postsPerPage)
      : matched
    return {
      ...props,
      posts: pagedPosts.map(normalizeTagItems),
      postCount: matched.length,
      page: isPageStyle ? topicPage : 1
    }
  })()

  return (
    <>
      <SEO {...props} />
      <div id='post-outer-wrapper' className='px-5 md:px-0 mt-4'>
        {/* 一级主题栏 */}
        <CategoryBar {...props} category={currentCategory} />
        {/* 二级专题栏（未选主题时引导先选主题） */}
        <TagFilterBar {...props} category={currentCategory} />

        {/* 三步路径状态条 */}
        {(currentCategory || selectedTopic) && (
          <div
            className='mb-4 flex items-center justify-between gap-2 text-xs px-1 flex-wrap'
            style={{ color: 'var(--heo-ink-muted)' }}>
            <div className='flex items-center gap-1.5 flex-wrap'>
              <SmartLink href='/' className='hover:underline' style={{ color: 'var(--heo-ink-secondary)' }}>
                全部
              </SmartLink>
              {currentCategory && (
                <>
                  <span>/</span>
                  <SmartLink
                    href={`/category/${encodeURIComponent(currentCategory)}`}
                    className='font-semibold hover:underline'
                    style={{ color: selectedTopic ? 'var(--heo-ink-secondary)' : 'var(--heo-accent-text)' }}>
                    {currentCategory}
                  </SmartLink>
                </>
              )}
              {selectedTopic && (
                <>
                  <span>/</span>
                  <span className='font-semibold' style={{ color: 'var(--heo-accent-text)' }}>
                    {selectedTopic}
                  </span>
                </>
              )}
              <span className='ml-1 opacity-80' style={{ fontFamily: 'var(--heo-font-mono)' }}>
                · 共 {filteredProps.postCount ?? filteredProps.posts?.length ?? 0} 篇
              </span>
            </div>
            {selectedTopic && (
              <SmartLink
                href={`/category/${encodeURIComponent(currentCategory)}`}
                className='px-2 py-0.5 rounded-full border transition-opacity hover:opacity-80'
                style={{
                  borderColor: 'var(--heo-border-strong)',
                  color: 'var(--heo-ink-secondary)'
                }}>
                清除专题
              </SmartLink>
            )}
          </div>
        )}

        {siteConfig('POST_LIST_STYLE') === 'page' ? (
          <BlogPostListPage {...filteredProps} />
        ) : (
          <BlogPostListScroll {...filteredProps} />
        )}
      </div>
    </>
  )
}

/**
 * 搜索
 * @param {*} props
 * @returns
 */
const LayoutSearch = props => {
  const { keyword } = props
  const router = useRouter()
  const currentSearch = keyword || router?.query?.s

  useEffect(() => {
    // 高亮搜索结果
    if (currentSearch) {
      const timer = setTimeout(() => {
        replaceSearchResult({
          doms: document.getElementsByClassName('replace'),
          search: currentSearch,
          target: {
            element: 'span',
            className: 'text-red-500 border-b border-dashed'
          }
        })
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [currentSearch])
  return (
    <>
      <SEO {...props} />
      <div data-current-search={currentSearch || ''}>
        <div id='post-outer-wrapper' className='px-5  md:px-0'>
          {!currentSearch ? (
            <SearchNav {...props} />
          ) : (
            <div id='posts-wrapper'>
              {siteConfig('POST_LIST_STYLE') === 'page' ? (
                <BlogPostListPage {...props} />
              ) : (
                <BlogPostListScroll {...props} />
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/**
 * 归档
 * @param {*} props
 * @returns
 */
const LayoutArchive = props => {
  const { archivePosts } = props

  // 归档页顶部显示条，如果是默认归档则不显示。分类详情页显示分类列表，标签详情页显示当前标签

  return (
    <>
      <SEO {...props} />
      <div
        className='p-5 rounded-xl border max-w-6xl w-full'
        style={{
          background: 'var(--heo-surface-solid)',
          borderColor: 'var(--heo-border)',
          color: 'var(--heo-ink)',
          boxShadow: 'var(--heo-shadow-xs)'
        }}>
        {/* 文章分类条 */}
        <CategoryBar {...props} border={false} />

        <div className='px-3'>
          {Object.keys(archivePosts).map(archiveTitle => (
            <BlogPostArchive
              key={archiveTitle}
              posts={archivePosts[archiveTitle]}
              archiveTitle={archiveTitle}
            />
          ))}
        </div>
      </div>
    </>
  )
}

/**
 * 文章详情
 * @param {*} props
 * @returns
 */
const LayoutSlug = props => {
  const { post, lock, validPassword } = props
  const { locale, fullWidth } = useGlobal()

  const [hasCode, setHasCode] = useState(false)
  const [hasVideo, setHasVideo] = useState(false)
  const [cinemaOn, setCinemaOn] = useState(false)

  useEffect(() => {
    setHasCode(document.querySelectorAll('[class^="language-"]').length > 0)
    setHasVideo(
      document.querySelectorAll(
        '.notion-asset-wrapper-video, .notion-asset-wrapper-embed, #notion-article iframe, #notion-article video'
      ).length > 0
    )
  }, [post?.id, lock])

  useEffect(() => {
    setCinemaOn(false)
    if (isBrowser) document.body.classList.remove('heo-cinema-mode')
  }, [post?.id])

  const toggleCinema = () => {
    const next = !cinemaOn
    setCinemaOn(next)
    if (isBrowser) document.body.classList.toggle('heo-cinema-mode', next)
  }

  const commentEnable =
    post?.comment !== 'Hide' && hasEnabledComments(siteConfig)

  const router = useRouter()
  const waiting404 = siteConfig('POST_WAITING_TIME_FOR_404') * 1000
  useEffect(() => {
    // 404
    if (!post) {
      const timer = setTimeout(
        () => {
          if (isBrowser) {
            const article = document.querySelector(
              '#article-wrapper #notion-article'
            )
            if (!article) {
              router.push('/404').then(() => {
                console.warn('找不到页面', router.asPath)
              })
            }
          }
        },
        waiting404
      )
      return () => clearTimeout(timer)
    }
  }, [post, router, waiting404])
  return (
    <>
      <SEO {...props} />
      <div
        className={`heo-article-sheet article h-full w-full ${fullWidth ? '' : 'xl:max-w-4xl'} ${hasCode ? 'xl:w-[73.15vw]' : ''} rounded-2xl lg:px-4 lg:py-6 my-4`}>
        {/* 文章锁 */}
        {lock && <PostLock validPassword={validPassword} />}

        {!lock && post && (
          <div className='mx-auto md:w-full md:px-5'>
            {hasVideo && (
              <div className='flex justify-end px-5 pt-2'>
                <button
                  type='button'
                  onClick={toggleCinema}
                  style={{
                    borderColor: 'var(--heo-accent-border)',
                    color: cinemaOn ? 'var(--heo-btn-on-accent)' : 'var(--heo-accent-text)',
                    background: cinemaOn ? 'var(--heo-accent)' : 'var(--heo-accent-soft)'
                  }}
                  className='text-xs font-semibold px-3 py-1 rounded-full border transition-all'>
                  {cinemaOn ? '开灯阅读' : '影院关灯'}
                </button>
              </div>
            )}
            {/* 文章主体 */}
            <article id='article-wrapper'>
              {/* Notion文章主体 */}
              <section className='p-5 justify-center mx-auto'>
                <ArticleExpirationNotice post={post} />
                <AISummary aiSummary={post.aiSummary} />
                <WWAds orientation='horizontal' className='w-full' />
                {post && <NotionPage post={post} />}
                <WWAds orientation='horizontal' className='w-full' />
              </section>

              {/* 上一篇\下一篇文章 */}
              <PostAdjacent {...props} />

              {/* 分享 */}
              <ShareBar post={post} />
              {post?.type === 'Post' && (
                <div className='px-5'>
                  {/* 版权 */}
                  <PostCopyright {...props} />
                  {/* 文章推荐 */}
                  <PostRecommend {...props} />
                </div>
              )}
            </article>

            {/* 评论区 */}
            {!fullWidth && commentEnable && (
              <div>
                <hr className='my-4 border-dashed' />
                {/* 评论区上方广告 */}
                <div className='py-2'>
                  <AdSlot />
                </div>
                {/* 评论互动 */}
                <div className='duration-200 overflow-x-auto px-5'>
                  <div className='text-2xl dark:text-white'>
                    <i className='fas fa-comment mr-1' />
                    {locale.COMMON.COMMENTS}
                  </div>
                  <Comment frontMatter={post} className='' />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <FloatTocButton {...props} />
    </>
  )
}

/**
 * 404
 * @param {*} props
 * @returns
 */
const Layout404 = props => {
  // const { meta, siteInfo } = props
  const { onLoading, fullWidth } = useGlobal()
  return (
    <>
      <SEO {...props} />
      {/* 主区块 */}
      <main
        id='wrapper-outer'
        className={`flex-grow ${fullWidth ? '' : 'max-w-4xl'} w-screen mx-auto px-5`}>
        <div id='error-wrapper' className={'w-full mx-auto justify-center'}>
          <Transition
            show={!onLoading}
            appear={true}
            enter='transition ease-in-out duration-700 transform order-first'
            enterFrom='opacity-0 translate-y-16'
            enterTo='opacity-100'
            leave='transition ease-in-out duration-300 transform'
            leaveFrom='opacity-100 translate-y-0'
            leaveTo='opacity-0 -translate-y-16'
            unmount={false}>
            {/* 404卡牌 */}
            <div className='error-content flex flex-col md:flex-row w-full mt-12 h-[30rem] md:h-96 justify-center items-center bg-white dark:bg-[#1B1C20] border dark:border-gray-800 rounded-3xl'>
              {/* 左侧动图 */}
              <LazyImage
                className='error-img h-60 md:h-full p-4'
                src={
                  'https://bu.dusays.com/2023/03/03/6401a7906aa4a.gif'
                }></LazyImage>

              {/* 右侧文字 */}
              <div className='error-info flex-1 flex flex-col justify-center items-center space-y-4'>
                <h1 className='error-title font-extrabold md:text-9xl text-7xl dark:text-white'>
                  404
                </h1>
                <div className='dark:text-white'>请尝试站内搜索寻找文章</div>
                <SmartLink href='/'>
                  <button className='heo-accent-btn py-2 px-4 shadow rounded-lg hover:shadow-md duration-200 transition-all'>
                    回到主页
                  </button>
                </SmartLink>
              </div>
            </div>

            {/* 404页面底部显示最新文章 */}
            <div className='mt-12'>
              <LatestPostsGroup {...props} />
            </div>
          </Transition>
        </div>
      </main>
    </>
  )
}

/**
 * 分类列表
 * @param {*} props
 * @returns
 */
const LayoutCategoryIndex = props => {
  const { categoryOptions } = props
  const { locale } = useGlobal()

  return (
    <>
      <SEO {...props} />
      <div id='category-outer-wrapper' className='mt-8 px-5 md:px-0'>
        <div
          className='text-4xl font-extrabold mb-5'
          style={{ color: 'var(--heo-ink)' }}>
          {locale.COMMON.CATEGORY}
        </div>
      <div
        id='category-list'
        className='duration-200 flex flex-wrap m-10 justify-center'>
        {categoryOptions?.map(category => {
          return (
            <SmartLink
              key={category.name}
              href={`/category/${category.name}`}
              passHref
              legacyBehavior>
              <div
                style={{
                  background: 'var(--heo-surface-solid)',
                  borderColor: 'var(--heo-border)',
                  color: 'var(--heo-ink)'
                }}
                className={
                  'group mr-5 mb-5 flex flex-nowrap items-center border text-2xl rounded-xl px-4 cursor-pointer py-3 heo-hover-accent-bg transition-all hover:scale-110 duration-150'
                }>
                <HashTag className={'w-5 h-5 opacity-60 stroke-2'} />
                {category.name}
                <div
                  style={{
                    background: 'var(--heo-surface-subtle)',
                    color: 'var(--heo-ink-secondary)'
                  }}
                  className='heo-pill-count ml-1 px-2 rounded-lg'>
                  {category.count}
                </div>
              </div>
            </SmartLink>
          )
        })}
      </div>
      </div>
    </>
  )
}

/**
 * 标签列表
 * @param {*} props
 * @returns
 */
const LayoutTagIndex = props => {
  const { tagOptions } = props
  const { locale } = useGlobal()

  return (
    <>
      <SEO {...props} />
      <div id='tag-outer-wrapper' className='px-5 mt-8 md:px-0'>
        <div
          className='text-4xl font-extrabold mb-5'
          style={{ color: 'var(--heo-ink)' }}>
          {locale.COMMON.TAGS}
        </div>
      <div
        id='tag-list'
        className='duration-200 flex flex-wrap space-x-5 space-y-5 m-10 justify-center'>
        {tagOptions.map(tag => {
          return (
            <SmartLink
              key={tag.name}
              href={`/tag/${tag.name}`}
              passHref
              legacyBehavior>
              <div
                style={{
                  background: 'var(--heo-surface-solid)',
                  borderColor: 'var(--heo-border)',
                  color: 'var(--heo-ink)'
                }}
                className={
                  'group flex flex-nowrap items-center border text-2xl rounded-xl px-4 cursor-pointer py-3 heo-hover-accent-bg transition-all hover:scale-110 duration-150'
                }>
                <HashTag className={'w-5 h-5 opacity-60 stroke-2'} />
                {tag.name}
                <div
                  style={{
                    background: 'var(--heo-surface-subtle)',
                    color: 'var(--heo-ink-secondary)'
                  }}
                  className='heo-pill-count ml-1 px-2 rounded-lg'>
                  {tag.count}
                </div>
              </div>
            </SmartLink>
          )
        })}
      </div>
      </div>
    </>
  )
}

const ResourceCardIcon = ({ iconUrl, name }) => {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setFailed(false)
  }, [iconUrl])

  const showImage = Boolean(iconUrl) && !failed
  const fallbackChar = String(name || '?').trim().charAt(0).toUpperCase() || '?'

  return (
    <span
      className='heo-resource-icon-plate shrink-0 w-10 h-10 p-2 rounded-xl border flex items-center justify-center overflow-hidden'
      aria-hidden={!showImage}>
      {showImage ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={iconUrl}
          alt={`${name} 图标`}
          width={24}
          height={24}
          loading='lazy'
          decoding='async'
          onError={() => setFailed(true)}
          className='heo-resource-icon-img w-6 h-6 object-contain rounded-[6px]'
        />
      ) : (
        <span
          className='heo-serif text-base font-bold leading-none select-none'
          style={{ color: '#201c16' }}>
          {fallbackChar}
        </span>
      )}
    </span>
  )
}

const ReportCardCover = ({ coverUrl, iconUrl, name }) => {
  const [failed, setFailed] = useState(false)
  const [isPortrait, setIsPortrait] = useState(false)
  const imgRef = useRef(null)

  useEffect(() => {
    setFailed(false)
    const img = imgRef.current
    if (img?.complete && img.naturalWidth && img.naturalHeight) {
      setIsPortrait(img.naturalHeight > img.naturalWidth * 1.05)
    } else {
      setIsPortrait(false)
    }
  }, [coverUrl])

  const showCover = Boolean(coverUrl) && !failed

  return (
    <div className='heo-report-cover-stage relative w-full aspect-[16/10] rounded-xl border overflow-hidden mb-3.5 flex items-center justify-center'>
      {showCover ? (
        <div
          className={
            isPortrait
              ? 'heo-report-booklet-frame h-[88%] w-auto rounded-[4px] overflow-hidden'
              : 'w-full h-full'
          }>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={coverUrl}
            alt={`${name} 封面`}
            loading='lazy'
            decoding='async'
            onError={() => setFailed(true)}
            onLoad={e => {
              const img = e.currentTarget
              if (img.naturalWidth && img.naturalHeight) {
                setIsPortrait(img.naturalHeight > img.naturalWidth * 1.05)
              }
            }}
            className={
              isPortrait
                ? 'h-full w-auto max-w-full object-contain block'
                : 'w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]'
            }
          />
        </div>
      ) : (
        <div className='flex flex-col items-center justify-center gap-2 px-4 text-center'>
          <ResourceCardIcon iconUrl={iconUrl} name={name} />
          <span
            className='text-[11px] tracking-wide'
            style={{ color: 'var(--heo-ink-muted)' }}>
            暂无官方封面
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * 资源导航首页
 * @param {*} props
 * @returns
 */
const LayoutResourcesIndex = props => {
  const { resourceData } = props
  const router = useRouter()
  const configured = Boolean(resourceData?.configured)
  const items = Array.isArray(resourceData?.items) ? resourceData.items : []

  const rawKind = Array.isArray(router?.query?.kind)
    ? router.query.kind[0]
    : router?.query?.kind
  const rawScene = Array.isArray(router?.query?.scene)
    ? router.query.scene[0]
    : router?.query?.scene
  const activeKind = typeof rawKind === 'string' ? rawKind.trim() : ''
  const activeScene = typeof rawScene === 'string' ? rawScene.trim() : ''

  const scrollToListTopIfNeeded = () => {
    if (!isBrowser) return
    const el = document.getElementById('resources-list-top')
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.top < 140) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const updateFilters = (nextKind, nextScene) => {
    const nextQuery = {}
    if (nextKind) nextQuery.kind = nextKind
    if (nextScene) nextQuery.scene = nextScene
    router?.replace?.(
      { pathname: '/resources', query: nextQuery },
      undefined,
      { shallow: true, scroll: false }
    )
    scrollToListTopIfNeeded()
  }

  const handleSelectKind = kind => {
    const normalized = String(kind || '').trim()
    const nextKind = normalized && normalized !== activeKind ? normalized : ''
    updateFilters(nextKind, activeScene)
  }

  const handleSelectScene = scene => {
    const normalized = String(scene || '').trim()
    const nextScene =
      normalized && normalized !== activeScene ? normalized : ''
    updateFilters(activeKind, nextScene)
  }

  const handleReset = () => {
    updateFilters('', '')
  }

  const filteredItems = items.filter(
    item =>
      (!activeKind || item?.category === activeKind) &&
      (!activeScene ||
        (Array.isArray(item?.scenes) && item.scenes.includes(activeScene)))
  )

  const knownCategories = Array.isArray(RESOURCE_CATEGORIES)
    ? RESOURCE_CATEGORIES
    : []
  const groups = knownCategories
    .map(category => ({
      category,
      items: filteredItems.filter(item => item?.category === category)
    }))
    .filter(group => group.items.length > 0)

  const extraItems = filteredItems.filter(
    item => !knownCategories.includes(item?.category)
  )
  if (extraItems.length > 0) {
    const extraByCat = new Map()
    extraItems.forEach(item => {
      const cat = String(item?.category || '').trim() || '其他资源'
      if (!extraByCat.has(cat)) extraByCat.set(cat, [])
      extraByCat.get(cat).push(item)
    })
    extraByCat.forEach((catItems, category) => {
      groups.push({ category, items: catItems })
    })
  }

  return (
    <>
      <SEO {...props} />
      <div id='resources-outer-wrapper' className='px-5 md:px-0 mt-4 mb-10'>
        <header className='mb-6'>
          <h1
            className='heo-serif text-3xl sm:text-4xl font-bold tracking-tight'
            style={{ color: 'var(--heo-ink)' }}>
            资源导航
          </h1>
          <p
            className='mt-2 text-sm sm:text-[15px] leading-relaxed'
            style={{ color: 'var(--heo-ink-muted)' }}>
            精选 AI 工具与优质站点，点卡片查看入门到精通详解，也可右下角一键直达
          </p>
        </header>

        {configured && items.length > 0 && (
          <ResourceFilterBar
            items={items}
            categories={knownCategories}
            scenes={RESOURCE_SCENES}
            activeKind={activeKind}
            activeScene={activeScene}
            matchedCount={filteredItems.length}
            onSelectKind={handleSelectKind}
            onSelectScene={handleSelectScene}
            onReset={handleReset}
          />
        )}

        {!configured ? (
          <div
            className='rounded-2xl border p-6 sm:p-8'
            style={{
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink)',
              boxShadow: 'var(--heo-shadow-xs)'
            }}>
            <div className='text-base font-bold mb-2'>尚未配置资源导航数据源</div>
            <p
              className='text-sm leading-relaxed'
              style={{ color: 'var(--heo-ink-muted)' }}>
              请在服务端环境变量中配置{' '}
              <code
                className='px-1.5 py-0.5 rounded text-xs'
                style={{
                  background: 'var(--heo-surface-subtle)',
                  color: 'var(--heo-accent-text)',
                  fontFamily: 'var(--heo-font-mono)'
                }}>
                NOTION_RESOURCES_DATABASE_ID
              </code>{' '}
              与{' '}
              <code
                className='px-1.5 py-0.5 rounded text-xs'
                style={{
                  background: 'var(--heo-surface-subtle)',
                  color: 'var(--heo-accent-text)',
                  fontFamily: 'var(--heo-font-mono)'
                }}>
                NOTION_TOKEN
              </code>{' '}
              ，并确保该 Notion 数据库已连接对应集成后重新构建或刷新。
            </p>
          </div>
        ) : items.length === 0 ? (
          <div
            className='rounded-2xl border p-6 sm:p-8'
            style={{
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink)',
              boxShadow: 'var(--heo-shadow-xs)'
            }}>
            <p className='text-sm' style={{ color: 'var(--heo-ink-muted)' }}>
              {resourceData?.error
                ? '资源数据库暂时无法读取，请稍后重试。'
                : '暂无已发布的资源条目。'}
            </p>
          </div>
        ) : (
          <div id='resources-list-top' className='scroll-mt-40'>
            {groups.length === 0 ? (
              <div
                className='rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'
                style={{
                  background: 'var(--heo-surface-solid)',
                  borderColor: 'var(--heo-border)',
                  color: 'var(--heo-ink)',
                  boxShadow: 'var(--heo-shadow-xs)'
                }}>
                <div>
                  <div className='text-base font-bold'>
                    当前筛选组合下暂无匹配资源
                  </div>
                  <p
                    className='mt-1 text-sm'
                    style={{ color: 'var(--heo-ink-muted)' }}>
                    可以切换栏目或场景，或清除当前筛选查看全部资源。
                  </p>
                </div>
                <button
                  type='button'
                  onClick={handleReset}
                  className='heo-accent-btn px-4 py-2 rounded-full text-xs font-semibold shrink-0 transition-all duration-150'>
                  清除筛选
                </button>
              </div>
            ) : (
              <div className='space-y-8'>
                {groups.map(group => (
                  <section key={group.category} aria-label={group.category}>
                    <div className='flex items-center gap-2.5 mb-3.5'>
                      <h2
                        className='heo-serif text-xl font-bold'
                        style={{ color: 'var(--heo-ink)' }}>
                        {group.category}
                      </h2>
                      <span
                        className='text-xs px-2 py-0.5 rounded-full'
                        style={{
                          background: 'var(--heo-surface-subtle)',
                          color: 'var(--heo-ink-secondary)',
                          fontFamily: 'var(--heo-font-mono)'
                        }}>
                        {group.items.length}
                      </span>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                      {group.items.map(item => {
                        const isReportCard =
                          item.category === '权威报告' || Boolean(item.coverUrl)
                        return (
                          <article
                            key={item.id || item.slug}
                            className='group flex flex-col h-full rounded-2xl border p-5 transition-all duration-200 heo-hover-accent-border'
                            style={{
                              background: 'var(--heo-surface-solid)',
                              borderColor: 'var(--heo-border)',
                              color: 'var(--heo-ink)',
                              boxShadow: 'var(--heo-shadow-xs)'
                            }}>
                            <SmartLink
                              href={`/resources/${encodeURIComponent(item.slug)}`}
                              className='flex-1 block min-w-0'>
                              {isReportCard ? (
                                <>
                                  <ReportCardCover
                                    coverUrl={item.coverUrl}
                                    iconUrl={item.iconUrl}
                                    name={item.name}
                                  />
                                  <h3
                                    className='text-base sm:text-lg font-bold leading-snug heo-group-hover-accent-text transition-colors min-w-0'
                                    style={{ color: 'var(--heo-ink)' }}>
                                    {item.name}
                                  </h3>
                                </>
                              ) : (
                                <div className='flex items-start gap-3'>
                                  <ResourceCardIcon
                                    iconUrl={item.iconUrl}
                                    name={item.name}
                                  />
                                  <div className='min-w-0 flex-1 min-h-10 flex items-center'>
                                    <h3
                                      className='text-base sm:text-lg font-bold leading-snug heo-group-hover-accent-text transition-colors min-w-0'
                                      style={{ color: 'var(--heo-ink)' }}>
                                      {item.name}
                                    </h3>
                                  </div>
                                </div>
                              )}
                            {item.summary && (
                              <p
                                className='mt-2 text-sm leading-relaxed line-clamp-2'
                                style={{ color: 'var(--heo-ink-muted)' }}>
                                {item.summary}
                              </p>
                            )}
                            {Array.isArray(item.scenes) &&
                              item.scenes.length > 0 && (
                                <div className='mt-3 flex flex-wrap gap-1.5'>
                                  {item.scenes.map(scene => (
                                    <span
                                      key={scene}
                                      className='text-[11px] px-2 py-0.5 rounded-full border'
                                      style={{
                                        background: 'var(--heo-surface-soft)',
                                        borderColor: 'var(--heo-border)',
                                        color: 'var(--heo-ink-secondary)'
                                      }}>
                                      #{scene}
                                    </span>
                                  ))}
                                </div>
                              )}
                          </SmartLink>

                          <div
                            className='mt-4 pt-3 border-t border-dashed flex items-center justify-between gap-2'
                            style={{ borderColor: 'var(--heo-border)' }}>
                            <SmartLink
                              href={`/resources/${encodeURIComponent(item.slug)}`}
                              className='text-xs font-medium hover:underline'
                              style={{ color: 'var(--heo-ink-secondary)' }}>
                              查看详解 →
                            </SmartLink>
                            {item.url && (
                              <a
                                href={item.url}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-150 heo-hover-accent-bg shrink-0'
                                style={{
                                  background: 'var(--heo-accent-soft)',
                                  borderColor: 'var(--heo-accent-border)',
                                  color: 'var(--heo-accent-text)'
                                }}>
                                直达 ↗
                              </a>
                            )}
                          </div>
                        </article>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

/**
 * 资源详解页
 * @param {*} props
 * @returns
 */
const LayoutResourceDetail = props => {
  const { resource } = props

  return (
    <>
      <SEO {...props} />
      <div className='px-5 md:px-0'>
        <article className='heo-article-sheet rounded-2xl p-6 sm:p-10 my-4 border xl:max-w-4xl mx-auto w-full'>
          <div className='flex flex-wrap items-center justify-between gap-3 mb-6'>
            <SmartLink
              href='/resources'
              className='text-sm font-medium hover:underline transition-opacity'
              style={{ color: 'var(--heo-ink-secondary)' }}>
              ← 返回资源导航
            </SmartLink>
            {(resource?.category ||
              (Array.isArray(resource?.scenes) &&
                resource.scenes.length > 0)) && (
              <div className='flex flex-wrap items-center gap-2'>
                {resource?.category && (
                  <span
                    className='text-xs font-semibold px-3 py-1 rounded-full border'
                    style={{
                      background: 'var(--heo-accent-soft)',
                      borderColor: 'var(--heo-accent-border)',
                      color: 'var(--heo-accent-text)'
                    }}>
                    {resource.category}
                  </span>
                )}
                {Array.isArray(resource?.scenes) &&
                  resource.scenes.map(scene => (
                    <span
                      key={scene}
                      className='text-xs px-2.5 py-1 rounded-full border'
                      style={{
                        background: 'var(--heo-surface-soft)',
                        borderColor: 'var(--heo-border)',
                        color: 'var(--heo-ink-secondary)'
                      }}>
                      #{scene}
                    </span>
                  ))}
              </div>
            )}
          </div>

          <header>
            <h1
              className='heo-serif text-2xl sm:text-3xl font-bold leading-snug'
              style={{ color: 'var(--heo-ink)' }}>
              {resource?.name}
            </h1>
            {resource?.summary && (
              <p
                className='mt-3 text-[15px] leading-relaxed'
                style={{ color: 'var(--heo-ink-muted)' }}>
                {resource.summary}
              </p>
            )}
            {resource?.url && (
              <a
                href={resource.url}
                target='_blank'
                rel='noopener noreferrer'
                className='heo-accent-btn inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-full text-sm font-semibold shadow-sm transition-all duration-150'>
                直达官网 ↗
              </a>
            )}
          </header>

          <hr
            className='my-7 border-dashed'
            style={{ borderColor: 'var(--heo-border)' }}
          />

          {resource?.blockMap && Object.keys(resource.blockMap.block || {}).length > 0 ? (
            <NotionPage post={resource} />
          ) : (
            <p className='text-sm py-6 text-center' style={{ color: 'var(--heo-ink-muted)' }}>
              暂无正文内容或暂时无法加载，请稍后刷新。
            </p>
          )}
        </article>
      </div>
    </>
  )
}

export {
  Layout404,
  LayoutArchive,
  LayoutBase,
  LayoutCategoryIndex,
  LayoutIndex,
  LayoutPostList,
  LayoutResourceDetail,
  LayoutResourcesIndex,
  LayoutSearch,
  LayoutSlug,
  LayoutTagIndex,
  CONFIG as THEME_CONFIG
}
