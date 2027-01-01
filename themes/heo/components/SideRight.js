import Live2D from '@/components/Live2D'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import { AnalyticsCard } from './AnalyticsCard'
import Card from './Card'
import Catalog from './Catalog'
import { InfoCard } from './InfoCard'
import LatestPostsGroupMini from './LatestPostsGroupMini'
import TagGroups from './TagGroups'
import TouchMeCard from './TouchMeCard'

const FaceBookPage = dynamic(
  () => {
    let facebook = <></>
    try {
      facebook = import('@/components/FacebookPage')
    } catch (err) {
      console.error(err)
    }
    return facebook
  },
  { ssr: false }
)

/**
 * Hexo主题右侧栏
 * @param {*} props
 * @returns
 */
export default function SideRight(props) {
  const { post, lock, tagOptions, currentTag, rightAreaSlot } = props
  const router = useRouter()
  const isHomePage = router?.route === '/'

  // 只摘取标签的前24个，保持右侧克制不疲惫
  const sortedTags = tagOptions?.slice(0, 24) || []

  return (
    <div id='sideRight' className='hidden lg:block w-64 xl:w-72 mt-4 space-y-4 h-full shrink-0'>
      <div className='heo-side-infocard'>
        <InfoCard {...props} className='w-full wow fadeInUp' />
      </div>

      <div className='sticky top-20 space-y-4'>
        {/* 文章页显示目录（上锁文章不显示） */}
        {!lock && post && post.toc && post.toc.length > 0 && (
          <Card
            className='wow fadeInUp border'
            style={{
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink)'
            }}>
            <Catalog toc={post.toc} />
          </Card>
        )}

        {/* 联系交流群 */}
        <div className='wow fadeInUp'>
          <TouchMeCard />
        </div>

        {/* 最新文章列表：首页左侧本身已按最新排序，避免首屏重复冗余；仅非首页显示 */}
        {!isHomePage && (
          <div
            style={{
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink)',
              boxShadow: 'var(--heo-shadow-xs)'
            }}
            className='heo-side-latest border wow fadeInUp duration-200 rounded-xl lg:p-5 p-4 hidden lg:block'>
            <LatestPostsGroupMini {...props} />
          </div>
        )}

        {rightAreaSlot}

        <FaceBookPage />
        <Live2D />

        {/* 独立标签和紧凑统计 */}
        <Card
          className='heo-side-tags duration-200 border'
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
          <TagGroups tags={sortedTags} currentTag={currentTag} />
          <hr className='mx-1 flex border-dashed relative my-4' style={{ borderColor: 'var(--heo-border)' }} />
          <AnalyticsCard {...props} />
        </Card>
      </div>
    </div>
  )
}
