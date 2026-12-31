import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import SmartLink from '@/components/SmartLink'

/**
 * 首页的创作者手记与破局理念模块 - 知行OS
 */
export const About = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  if (!starterConfig('STARTER_ABOUT_ENABLE', false)) {
    return null
  }

  const title = starterConfig(
    'STARTER_ABOUT_TITLE',
    '创作者手记：为什么市面上 99% 的模板，买回去都会吃灰？'
  )
  const buttonText = starterConfig('STARTER_ABOUT_BUTTON_TEXT', '了解 4 大生活改变')
  const buttonUrl = starterConfig('STARTER_ABOUT_BUTTON_URL', '#features')
  const tip1 = starterConfig('STARTER_ABOUT_TIPS_1', '2~10min')
  const tip2 = starterConfig('STARTER_ABOUT_TIPS_2', '每日极简微维护')
  const tip3 = starterConfig('STARTER_ABOUT_TIPS_3', '告别繁重填表，一套系统陪伴终身成长')

  const pillars = [
    {
      title: '单一中枢 · 告别到处翻找',
      desc: '任何数据只记录一次，目标、项目、笔记与生活资产全域联动，找东西 3 秒直达，彻底消除碎片化焦虑。'
    },
    {
      title: '极简维护 · 拒绝为了记笔记而记笔记',
      desc: '68 条智能公式与 32 条数据库自动化帮你处理繁杂的整理工作。每天只需花 2~10 分钟查看今日焦点，轻松不累。'
    },
    {
      title: '多巴胺反馈 · 让自律像玩游戏一样上瘾',
      desc: '每一次行动都有经验值与金币即时奖励，兑换心愿商城，用人性动力机制彻底击碎拖延症。'
    }
  ]

  return (
    <section
      id='about'
      className='relative overflow-hidden py-20 lg:py-28 transition-colors duration-300'>
      <div className='container mx-auto px-4 relative z-10'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center max-w-7xl mx-auto'>
          {/* 左侧说明 */}
          <div className='lg:col-span-7 space-y-6'>
            <div className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider'>
              <span>✍️ 创作者思考</span>
            </div>
            <h2 className='text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.18]'>
              {title}
            </h2>
            <p className='text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed'>
              在搭建知行OS之前，我也曾下载过 50+ 个免费模板，但最后全部死于<b>“繁重的机械填表与缺乏正反馈”</b>。知行OS 专为极简执行重构：每天仅需 2~10 分钟微维护，依靠多巴胺游戏化反馈自运行，构建可持续陪伴终身的数字化中枢。
            </p>

            {/* 三大破局支柱卡片 */}
            <div className='space-y-4 pt-2'>
              {pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className='p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-xs'>
                  <h4 className='text-base font-bold text-slate-900 dark:text-white mb-1.5 flex items-center gap-2'>
                    <span className='w-6 h-6 rounded-md bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold text-xs'>
                      0{idx + 1}
                    </span>
                    <span>{pillar.title}</span>
                  </h4>
                  <p className='text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed pl-8'>
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className='pt-2'>
              <SmartLink
                href={buttonUrl}
                className='inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-semibold text-sm bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 transition-all duration-200 shadow-md'>
                <span>{buttonText}</span>
                <svg className='w-4 h-4 ml-2' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M14 5l7 7m0 0l-7 7m7-7H3' />
                </svg>
              </SmartLink>
            </div>
          </div>

          {/* 右侧数据与系统指标视窗 */}
          <div className='lg:col-span-5 space-y-6'>
            <div className='relative rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white shadow-2xl shadow-blue-500/20 overflow-hidden'>
              <div className='absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none' />
              
              <div className='relative z-10 space-y-6'>
                <div>
                  <span className='text-6xl sm:text-7xl font-black tracking-tight block'>
                    {tip1}
                  </span>
                  <span className='text-xl sm:text-2xl font-bold block mt-1'>
                    {tip2}
                  </span>
                  <span className='text-sm text-white/80 block mt-1'>
                    {tip3}
                  </span>
                </div>

                <div className='pt-6 border-t border-white/20 space-y-3'>
                  <div className='flex items-center justify-between text-sm'>
                    <span className='text-white/80'>终身免费核心升级</span>
                    <span className='font-bold text-white'>无按月订阅费</span>
                  </div>
                  <div className='flex items-center justify-between text-sm'>
                    <span className='text-white/80'>私有数据安全性</span>
                    <span className='font-bold text-white'>100% 个人掌握</span>
                  </div>
                  <div className='flex items-center justify-between text-sm'>
                    <span className='text-white/80'>交付形式</span>
                    <span className='font-bold text-amber-300'>官方正版终身授权</span>
                  </div>
                </div>

                <div className='p-4 rounded-xl bg-black/20 backdrop-blur-md border border-white/10 text-xs text-white/90 leading-relaxed'>
                  “知行合一不是道德要求，而是一种被数字化系统精密支撑的行为闭环。”
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
export default About
