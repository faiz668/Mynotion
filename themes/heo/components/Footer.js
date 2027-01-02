import { BeiAnGongAn } from '@/components/BeiAnGongAn'
import CopyRightDate from '@/components/CopyRightDate'
import PoweredBy from '@/components/PoweredBy'
import { siteConfig } from '@/lib/config'
import SocialButton from './SocialButton'
/**
 * 页脚
 * @returns
 */
const Footer = () => {
  const BEI_AN = siteConfig('BEI_AN')
  const BEI_AN_LINK = siteConfig('BEI_AN_LINK')
  const BIO = siteConfig('BIO')
  return (
    <footer
      className='relative flex-shrink-0 justify-center text-center m-auto w-full leading-6 text-sm'
      style={{ background: 'var(--heo-footer-top-bg)', color: 'var(--heo-ink-secondary)', borderTop: '1px solid var(--heo-border)' }}>
      {/* 社交按钮 */}
      <div className='w-full py-5 flex items-center justify-center'>
        <SocialButton />
      </div>

      {/* 底部页面信息 */}
      <div
        id='footer-bottom'
        style={{ background: 'var(--heo-footer-bg)', borderTop: '1px solid var(--heo-border)' }}
        className='w-full min-h-[4.5rem] flex flex-col gap-1 py-3 px-6 pr-20 lg:flex-row justify-between items-center'>
        <div id='footer-bottom-left' className='text-center lg:text-start'>
          <PoweredBy />
          <div className='flex flex-wrap justify-center lg:justify-start gap-x-1'>
            <CopyRightDate />
            <a
              href={'/about'}
              style={{ color: 'var(--heo-ink)' }}
              className='underline font-semibold'>
              {siteConfig('AUTHOR')}
            </a>
            {BIO && <span className='mx-1'> | {BIO}</span>}
          </div>
        </div>

        <div id='footer-bottom-right' className='text-center lg:text-end'>
          {BEI_AN && (
            <>
              <i className='fas fa-shield-alt' />{' '}
              <a
                href={BEI_AN_LINK}
                style={{ color: 'var(--heo-ink-secondary)' }}
                className='mr-2 hover:underline whitespace-nowrap'>
                {siteConfig('BEI_AN')}
              </a>
            </>
          )}
          <BeiAnGongAn />

          <span className='hidden busuanzi_container_site_pv'>
            <i className='fas fa-eye' />
            <span className='px-1 busuanzi_value_site_pv'> </span>{' '}
          </span>
          <span className='pl-2 hidden busuanzi_container_site_uv'>
            <i className='fas fa-users' />{' '}
            <span className='px-1 busuanzi_value_site_uv'> </span>{' '}
          </span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
