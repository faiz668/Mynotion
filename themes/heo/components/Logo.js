import { Home } from '@/components/HeroIcons'
import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import { BrandAvatar } from './InfoCard'

const Logo = props => {
  const { siteInfo } = props
  // 顶栏只显示短品牌名（标题在 - 或 | 前的部分），全称留给 SEO，避免挤压中部导航
  const fullTitle = siteConfig('TITLE') || ''
  const brandName = fullTitle.split(/\s*[-|]\s*/)[0].trim() || fullTitle
  return (
    <SmartLink href='/' passHref legacyBehavior>
      <div className='flex flex-nowrap items-center cursor-pointer font-extrabold'>
        <div className='mr-3 hidden md:flex items-center'>
          <BrandAvatar
            icon={siteInfo?.icon}
            size={26}
            alt={siteConfig('AUTHOR')}
          />
        </div>
        <div
          id='logo-text'
          title={fullTitle}
          className='group rounded-xl flex-none relative'>
          <div
            className='heo-serif group-hover:opacity-0 opacity-100 visible group-hover:invisible text-xl my-auto rounded duration-200 whitespace-nowrap'
            style={{ color: 'var(--heo-ink)' }}>
            {brandName}
          </div>
          <div
            className='flex justify-center rounded-xl w-full group-hover:opacity-100 opacity-0 invisible group-hover:visible absolute top-0 py-1 duration-200'
            style={{ background: 'var(--heo-accent)' }}>
            <Home className='w-5 h-5 stroke-white stroke-2' />
          </div>
        </div>
      </div>
    </SmartLink>
  )
}
export default Logo
