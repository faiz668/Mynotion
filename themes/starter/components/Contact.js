import { siteConfig } from '@/lib/config'
import CONFIG, { starterConfig } from '../config'
import { SparklesIcon, ZapIcon, LayersIcon } from './Icons'

/**
 * 售前咨询与专属支持 (Contact) - Apple HIG 极简卡片
 */
export const Contact = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const starterConfigHelper = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  if (!starterConfigHelper('STARTER_CONTACT_ENABLE', false)) {
    return null
  }

  return (
    <section
      id='contact'
      className='relative overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
      {/* 渐变氛围晕影 */}
      <div className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10 max-w-5xl'>
        {/* Header 标题区 */}
        <div className='mx-auto mb-12 sm:mb-20 text-center max-w-3xl'>
          <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 backdrop-blur-md'>
            <span>售前咨询与私享支持</span>
          </div>
          <h2 className='mb-4 text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] leading-[1.2]'>
            有任何疑问？随时获取 1v1 专属支持
          </h2>
          <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] max-w-2xl mx-auto leading-[1.6] text-balance'>
            告别繁琐的邮件表单。直接与架构师 1v1 沟通版本与配置，或加入超级个体交流圈。
          </p>
        </div>

        {/* 3 张高转化服务卡片 */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6'>
          {/* 卡片 1: 微信 1v1 极速答疑 */}
          <div className='group p-6 sm:p-8 rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between'>
            <div>
              <div className='w-10 h-10 rounded-full bg-black/[0.04] dark:bg-white/[0.08] flex items-center justify-center text-blue-500 mb-6'>
                <SparklesIcon className='w-5 h-5' />
              </div>
              <h3 className='text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-2'>
                微信 1v1 专属答疑
              </h3>
              <p className='text-[14px] text-[#86868b] dark:text-[#a1a1a6] leading-[1.6]'>
                对版本选择、企业发票开具、发货流程或 Notion 基础配置有任何疑问，架构师亲自为您解答。
              </p>
            </div>
            <div className='mt-8 pt-6 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between'>
              <span className='inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400'>
                <span className='w-1.5 h-1.5 rounded-full bg-emerald-500'></span>
                15分钟内响应
              </span>
              <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>扫码即连</span>
            </div>
          </div>

          {/* 卡片 2: 正版用户进阶社群 */}
          <div className='group p-6 sm:p-8 rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between'>
            <div>
              <div className='w-10 h-10 rounded-full bg-black/[0.04] dark:bg-white/[0.08] flex items-center justify-center text-blue-500 mb-6'>
                <LayersIcon className='w-5 h-5' />
              </div>
              <h3 className='text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-2'>
                认知行动派进阶社群
              </h3>
              <p className='text-[14px] text-[#86868b] dark:text-[#a1a1a6] leading-[1.6]'>
                与数百位出海独立开发者、知识 IP 与效率极客同行，日常交流 AI Agent 实战流与系统自运行心得。
              </p>
            </div>
            <div className='mt-8 pt-6 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between'>
              <span className='inline-flex items-center gap-1.5 text-[12px] font-medium text-blue-600 dark:text-blue-400'>
                <span className='w-1.5 h-1.5 rounded-full bg-blue-500'></span>
                高质量同行者圈子
              </span>
              <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>购后自动受邀</span>
            </div>
          </div>

          {/* 卡片 3: 秒级全自动交付 */}
          <div className='group p-8 rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:border-black/[0.12] dark:hover:border-white/[0.18] hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between'>
            <div>
              <div className='w-10 h-10 rounded-full bg-black/[0.04] dark:bg-white/[0.08] flex items-center justify-center text-blue-500 mb-6'>
                <ZapIcon className='w-5 h-5' />
              </div>
              <h3 className='text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-2'>
                全天候自动即时发货
              </h3>
              <p className='text-[14px] text-[#86868b] dark:text-[#a1a1a6] leading-[1.6]'>
                支付成功后系统秒级下发专属复制链接与邮件凭证。附赠保姆级视频教程，无需漫长等待。
              </p>
            </div>
            <div className='mt-8 pt-6 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between'>
              <span className='inline-flex items-center gap-1.5 text-[12px] font-medium text-purple-600 dark:text-purple-400'>
                <span className='w-1.5 h-1.5 rounded-full bg-purple-500'></span>
                秒级全自动下发
              </span>
              <span className='text-[12px] text-[#86868b] dark:text-[#a1a1a6]'>无需等待</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Contact
