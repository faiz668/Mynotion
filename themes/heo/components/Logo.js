import { Home } from '@/components/HeroIcons'
import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import { BrandAvatar } from './InfoCard'

const Logo = props => {
  const { siteInfo } = props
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
        <div id='logo-text' className='group rounded-xl flex-none relative'>
          <div
            className='heo-serif group-hover:opacity-0 opacity-100 visible group-hover:invisible text-xl my-auto rounded duration-200'
            style={{ color: 'var(--heo-ink)' }}>
            {siteConfig('TITLE')}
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
