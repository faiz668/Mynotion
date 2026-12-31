/* eslint-disable @next/next/no-img-element */
import { siteConfig } from '@/lib/config'
import CONFIG, { starterConfig } from '../config'
import SmartLink from '@/components/SmartLink'
import { Logo } from './Logo'
import { BookOpenIcon } from './Icons'
import { useStarterLang } from '../i18n'

/**
 * 全局页脚 (Footer) - Apple / Linear 极简设计
 * 支持通过 Notion 数据库 (CONFIG-TABLE) 灵活配置二维码图片与文字
 */
export const Footer = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn } = useStarterLang()
  const currentYear = new Date().getFullYear()

  // 1. 二维码与社群配置（优先从 Notion CONFIG-TABLE 动态读取）
  const qrImage =
    siteConfig('STARTER_FOOTER_QR_IMAGE', '', config) ||
    siteConfig('STARTER_FOOTER_QR_CODE', '', config) ||
    siteConfig('CONTACT_WECHAT_QR', '', config) ||
    '/images/starter/wechat-qr.png'

  const rawQrTitle = siteConfig('STARTER_FOOTER_QR_TITLE', '', config)
  const isDefaultQrTitle =
    !rawQrTitle ||
    rawQrTitle === '微信答疑' ||
    rawQrTitle === 'Direct Support'
  const qrTitle = isDefaultQrTitle
    ? t('footer.qrTitle', isEn ? 'Direct Support' : '微信答疑')
    : rawQrTitle

  const rawQrDesc = siteConfig('STARTER_FOOTER_QR_DESC', '', config)
  const isDefaultQrDesc =
    !rawQrDesc ||
    rawQrDesc === '关注公众号私发咨询' ||
    rawQrDesc === 'Reach out for setup & guidance'
  const qrDesc = isDefaultQrDesc
    ? t('footer.qrDesc', isEn ? 'Reach out for setup & guidance' : '关注公众号私发咨询')
    : rawQrDesc

  const rawQrSub = siteConfig('STARTER_FOOTER_QR_SUB', '', config)
  const isDefaultQrSub =
    !rawQrSub ||
    rawQrSub === '随时获取答疑与交流支持' ||
    rawQrSub === 'Dedicated assistance for creators'
  const qrSub = isDefaultQrSub
    ? t('footer.qrSub', isEn ? 'Dedicated assistance for creators' : '随时获取答疑与交流支持')
    : rawQrSub

  const rawCommunityDesc = siteConfig('STARTER_FOOTER_COMMUNITY_DESC', '', config)
  const isDefaultCommunityDesc =
    !rawCommunityDesc ||
    rawCommunityDesc ===
      '对产品功能、版本选择或购买流程有任何疑问，欢迎随时联系咨询沟通。' ||
    rawCommunityDesc ===
      'Questions about features, editions, or workflows? We are here to help.'
  const communityDesc = isDefaultCommunityDesc
    ? t(
        'footer.communityDesc',
        isEn
          ? 'Questions about features, editions, or workflows? We are here to help.'
          : '对产品功能、版本选择或购买流程有任何疑问，欢迎随时联系咨询沟通。'
      )
    : rawCommunityDesc

  // 2. 法律与备案配置
  const privacyUrl = siteConfig('STARTER_FOOTER_PRIVACY_POLICY_URL', '/privacy-policy', config)
  const termsUrl = siteConfig('STARTER_FOOTER_PRIVACY_TERMS_OF_SERVICE_URL', '/terms-of-use', config)
  const rawPrivacyText = siteConfig('STARTER_FOOTER_PRIVACY_POLICY_TEXT', '', config)
  const isDefaultPrivacy =
    !rawPrivacyText ||
    rawPrivacyText === '隐私政策' ||
    rawPrivacyText === 'Privacy Policy'
  const privacyText = isDefaultPrivacy
    ? t('footer.privacy', isEn ? 'Privacy Policy' : '隐私政策')
    : rawPrivacyText

  const rawTermsText = siteConfig('STARTER_FOOTER_PRIVACY_TERMS_OF_SERVICE_TEXT', '', config)
  const isDefaultTerms =
    !rawTermsText ||
    rawTermsText === '服务协议' ||
    rawTermsText === '服务条款' ||
    rawTermsText === 'Terms of Service'
  const termsText = isDefaultTerms
    ? t('footer.terms', isEn ? 'Terms of Service' : '服务条款')
    : rawTermsText

  const colProduct =
    siteConfig('STARTER_FOOTER_COL_PRODUCT', '', config) ||
    t('footer.colProduct', isEn ? 'Product' : '产品')
  const colLegal =
    siteConfig('STARTER_FOOTER_COL_LEGAL', '', config) ||
    t('footer.colLegal', isEn ? 'Legal' : '法律与合规')
  const colSupport =
    siteConfig('STARTER_FOOTER_COL_SUPPORT', '', config) ||
    t('footer.colSupport', isEn ? 'Support & Contact' : '交流与支持')

  const beiAn =
    siteConfig('BEI_AN', '', config) ||
    siteConfig('STARTER_BEI_AN', '', config) ||
    '黔ICP备2026008471号-1'
  const beiAnLink = siteConfig(
    'BEI_AN_LINK',
    'https://beian.miit.gov.cn/#/Integrated/recordQuery',
    config
  )

  // 3. 产品导航配置 (支持从 Notion CONFIG-TABLE 动态配置完整文章/页面链接或锚点)
  const rawProductFeaturesText = siteConfig('STARTER_FOOTER_PRODUCT_FEATURES_TEXT', '', config)
  const isDefaultFeaturesText =
    !rawProductFeaturesText ||
    rawProductFeaturesText === '功能' ||
    rawProductFeaturesText === 'Features'
  const productFeaturesText = isDefaultFeaturesText
    ? t('footer.features', isEn ? 'Features' : '功能')
    : rawProductFeaturesText
  const productFeaturesUrl = siteConfig('STARTER_FOOTER_PRODUCT_FEATURES_URL', '#features', config)

  const rawProductFaqText = siteConfig('STARTER_FOOTER_PRODUCT_FAQ_TEXT', '', config)
  const isDefaultFaqText =
    !rawProductFaqText ||
    rawProductFaqText === '常见问题' ||
    rawProductFaqText === 'FAQ'
  const productFaqText = isDefaultFaqText
    ? t('footer.faq', isEn ? 'FAQ' : '常见问题')
    : rawProductFaqText
  const productFaqUrl = siteConfig('STARTER_FOOTER_PRODUCT_FAQ_URL', '#faq', config)

  const rawProductBlogText = siteConfig('STARTER_FOOTER_PRODUCT_BLOG_TEXT', '', config)
  const isDefaultBlogText =
    !rawProductBlogText ||
    rawProductBlogText === '碳基玩家指北' ||
    rawProductBlogText === 'Creator Guide'
  const productBlogText = isDefaultBlogText
    ? t('footer.blogTitle', isEn ? 'Creator Guide' : '碳基玩家指北')
    : rawProductBlogText

  const rawProductBlogDesc = siteConfig(
    'STARTER_FOOTER_PRODUCT_BLOG_DESC',
    '',
    config
  )
  const isDefaultBlogDesc =
    !rawProductBlogDesc ||
    rawProductBlogDesc === '专为 AI 时代个体打造的成长与生产力深度专栏。' ||
    rawProductBlogDesc === 'In-depth essays on personal systems, leverage, and AI workflows.'
  const productBlogDesc = isDefaultBlogDesc
    ? t(
        'footer.blogDesc',
        isEn
          ? 'In-depth essays on personal systems, leverage, and AI workflows.'
          : '专为 AI 时代个体打造的成长与生产力深度专栏。'
      )
    : rawProductBlogDesc

  const productBlogUrl = siteConfig('STARTER_FOOTER_PRODUCT_BLOG_URL', 'https://way.one2agi.com', config)

  // 4. 版权与标语配置
  const rawCopyright = siteConfig('STARTER_FOOTER_COPYRIGHT', '', config)
  const rawSlogan = siteConfig('STARTER_FOOTER_SLOGAN', '', config)
  const isDefaultSlogan =
    !rawSlogan ||
    rawSlogan ===
      '知行合一 · 专为超级个体与认知行动派打造的数字化人生操作系统。' ||
    rawSlogan === '知行OS · AI时代人生操作系统. All rights reserved.' ||
    rawSlogan ===
      'LifeOS · All-in-One Digital Life Operating System. All rights reserved.'
  const isDefaultCopyright =
    !rawCopyright ||
    rawCopyright === '知行OS · AI时代人生操作系统. All rights reserved.' ||
    rawCopyright ===
      'LifeOS · All-in-One Digital Life Operating System. All rights reserved.'

  const copyrightText =
    (!isDefaultCopyright && rawCopyright) ||
    (!isDefaultSlogan && rawSlogan) ||
    t(
      'footer.copyright',
      isEn
        ? 'LifeOS · All-in-One Digital Life Operating System. All rights reserved.'
        : '知行OS · AI时代人生操作系统. All rights reserved.'
    )

  return (
    <footer className='relative overflow-hidden bg-black/[0.02] dark:bg-white/[0.02] border-t border-black/[0.06] dark:border-white/[0.06] text-slate-600 dark:text-slate-400 text-sm transition-colors duration-300'>
      {/* 极光背景微光 */}
      <div className='absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[250px] bg-blue-600/5 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 py-12 sm:py-16 lg:py-20 relative z-10 max-w-6xl'>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 sm:pb-14 border-b border-black/[0.06] dark:border-white/5 items-start'>
          {/* 1. 左侧专栏卡片 (4列) */}
          <div className='lg:col-span-4'>
            <SmartLink
              href={productBlogUrl}
              target={productBlogUrl.startsWith('http') ? '_blank' : undefined}
              className='group relative block p-3.5 sm:p-4 rounded-[20px] bg-white dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.12] dark:hover:border-white/[0.18] shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all duration-300 max-w-sm'>
              <div className='flex items-start gap-3'>
                {/* 网站图标 */}
                <div className='w-9 h-9 rounded-full bg-black/[0.04] dark:bg-white/[0.08] text-blue-500 dark:text-blue-400 flex items-center justify-center shrink-0 text-base'>
                  <BookOpenIcon className='w-4 h-4' />
                </div>

                {/* 文本内容 */}
                <div className='min-w-0 flex-1 space-y-1'>
                  <div className='flex items-center justify-between gap-1.5'>
                    <div className='text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate'>
                      {productBlogText}
                    </div>
                    <svg
                      className='w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0'
                      fill='none'
                      viewBox='0 0 24 24'
                      stroke='currentColor'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth='2'
                        d='M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14'
                      />
                    </svg>
                  </div>

                  <p className='text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed'>
                    {productBlogDesc}
                  </p>

                  <div className='pt-0.5 text-[11px] font-mono text-slate-400 dark:text-slate-500'>
                    way.one2agi.com
                  </div>
                </div>
              </div>
            </SmartLink>
          </div>

          {/* 2. 产品 (2列) */}
          <div className='lg:col-span-2 space-y-4'>
            <h4 className='text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200'>
              {colProduct}
            </h4>
            <ul className='space-y-2.5 text-sm'>
              <li>
                <SmartLink
                  href={productFeaturesUrl}
                  target={productFeaturesUrl.startsWith('http') ? '_blank' : undefined}
                  className='hover:text-blue-600 dark:hover:text-white transition-colors'>
                  {productFeaturesText}
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href={productFaqUrl}
                  target={productFaqUrl.startsWith('http') ? '_blank' : undefined}
                  className='hover:text-blue-600 dark:hover:text-white transition-colors'>
                  {productFaqText}
                </SmartLink>
              </li>
            </ul>
          </div>

          {/* 3. 法律与合规 (2列) */}
          <div className='lg:col-span-2 space-y-4'>
            <h4 className='text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200'>
              {colLegal}
            </h4>
            <ul className='space-y-2.5 text-sm'>
              <li>
                <SmartLink
                  href={privacyUrl}
                  className='hover:text-blue-600 dark:hover:text-white transition-colors'>
                  {privacyText}
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href={termsUrl}
                  className='hover:text-blue-600 dark:hover:text-white transition-colors'>
                  {termsText}
                </SmartLink>
              </li>
              <li>
                <SmartLink
                  href={beiAnLink}
                  target='_blank'
                  className='hover:text-blue-600 dark:hover:text-white transition-colors text-xs inline-flex items-center gap-1'>
                  <span>{beiAn}</span>
                </SmartLink>
              </li>
            </ul>
          </div>

          {/* 4. 交流与支持 (4列) */}
          <div className='lg:col-span-4 space-y-4'>
            <h4 className='text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200'>
              {colSupport}
            </h4>
            <div className='space-y-3 text-sm'>
              <p className='text-slate-600 dark:text-slate-400 text-xs leading-relaxed'>
                {communityDesc}
              </p>
              <div className='p-4 sm:p-5 rounded-2xl bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center gap-4 sm:gap-5'>
                {qrImage && (
                  <img
                    src={qrImage}
                    alt={qrTitle || (isEn ? 'Support QR Code' : '关注公众号二维码')}
                    className='w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-contain bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 shrink-0 p-1.5 shadow-2xs'
                  />
                )}
                <div className='space-y-1.5 min-w-0'>
                  <div className='text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400'>
                    {qrTitle}
                  </div>
                  <div className='text-base font-bold text-slate-900 dark:text-white leading-snug break-words'>
                    {qrDesc}
                  </div>
                  <div className='text-xs text-slate-500 dark:text-slate-400'>
                    {qrSub}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底部版权与备案 */}
        <div className='pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500'>
          <div>
            © {currentYear} {copyrightText}
          </div>
          {beiAn && (
            <SmartLink
              href={beiAnLink}
              target='_blank'
              className='hover:text-slate-800 dark:hover:text-slate-300 transition-colors'>
              {beiAn}
            </SmartLink>
          )}
        </div>
      </div>
    </footer>
  )
}

export default Footer
