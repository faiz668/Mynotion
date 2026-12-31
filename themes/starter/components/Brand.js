import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useStarterLang } from '../i18n'
import { ZapIcon, BookOpenIcon, BotIcon, LockIcon } from './Icons'

// 清洗历史配置或 Notion 中残留的彩色 Emoji
const cleanEmoji = str => {
  if (!str) return ''
  return String(str)
    .replace(
      /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}⚡🎯🎮🧠🗂📖🤖💎✨🔥🚀🛡✔✕✖★🔒]/gu,
      ''
    )
    .trim()
}

/**
 * 生态兼容与集成组件 - 知行OS 赋能生态 (Apple 极简主义设计 · 深浅色自适应)
 * @returns
 */
export const Brand = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn } = useStarterLang()
  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  const rawTitle = starterConfig('STARTER_BRANDS_TITLE', '')
  const isDefaultTitle =
    !rawTitle ||
    rawTitle === '打通你的数字化碎片生态，把多端零散信息汇聚成单一中枢' ||
    rawTitle === '打通多端零散信息，构建无缝自运行的个人中枢' ||
    rawTitle === 'Connect fragmented apps into a single self-operating life hub'
  const title = isDefaultTitle
    ? t(
        'brandSection.title',
        isEn
          ? 'Connect fragmented apps into a single self-operating life hub'
          : '打通多端零散信息，构建无缝自运行的个人中枢'
      )
    : cleanEmoji(rawTitle)

  const brandItems = t('brandSection.items') || []

  const ecosystem = [
    {
      name: cleanEmoji(brandItems[0]?.name) || (isEn ? 'Instant Mobile Quick-Capture' : '手机闪念秒级入库'),
      desc: cleanEmoji(brandItems[0]?.desc) || (isEn ? 'Frictionless capture of fleeting inspiration anywhere' : '随时随地零摩擦捕获碎片灵感'),
      icon: <ZapIcon className='w-5 h-5' strokeWidth={1.75} />,
      badgeStyle: 'bg-amber-500/10 dark:bg-amber-400/10 text-amber-500 dark:text-amber-400 border border-amber-500/20'
    },
    {
      name: cleanEmoji(brandItems[1]?.name) || (isEn ? 'Auto Reading Notes Sync' : '微信读书自动沉淀'),
      desc: cleanEmoji(brandItems[1]?.desc) || (isEn ? 'Highlights and notes synced directly into personal assets' : '划线想法自动同步，转化为个人资产'),
      icon: <BookOpenIcon className='w-5 h-5' strokeWidth={1.75} />,
      badgeStyle: 'bg-emerald-500/10 dark:bg-emerald-400/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
    },
    {
      name: cleanEmoji(brandItems[2]?.name) || (isEn ? 'AI Assistant & Automation' : 'AI 智能助理与自动化'),
      desc: cleanEmoji(brandItems[2]?.desc) || (isEn ? 'Daily briefs and insights curated by your AI copilot' : '智能提炼每日简报，AI 时代专属外脑'),
      icon: <BotIcon className='w-5 h-5' strokeWidth={1.75} />,
      badgeStyle: 'bg-purple-500/10 dark:bg-purple-400/10 text-purple-500 dark:text-purple-400 border border-purple-500/20'
    },
    {
      name: cleanEmoji(brandItems[3]?.name) || (isEn ? '100% Private & Cross-Device' : '100% 数据私有与多端同步'),
      desc: cleanEmoji(brandItems[3]?.desc) || (isEn ? 'Pure native ownership, instantly accessible on mobile and desktop' : '纯原生安全掌控，电脑/手机随身调取'),
      icon: <LockIcon className='w-5 h-5' strokeWidth={1.75} />,
      badgeStyle: 'bg-blue-500/10 dark:bg-blue-400/10 text-blue-500 dark:text-blue-400 border border-blue-500/20'
    }
  ]

  return (
    <section className='pt-0 pb-16 transition-colors duration-300'>
      <div className='container mx-auto px-4'>
        <div className='text-center mb-8'>
          <p className='text-sm sm:text-base md:text-lg font-bold tracking-wide text-slate-700 dark:text-slate-300'>
            {title}
          </p>
        </div>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 max-w-3xl mx-auto'>
          {ecosystem.map((item, index) => (
            <div
              key={index}
              className='group flex items-center gap-3.5 sm:gap-4 px-4 sm:px-5 py-3.5 rounded-2xl bg-white/90 dark:bg-white/[0.04] backdrop-blur-md border border-slate-200/90 dark:border-white/10 hover:border-blue-500/50 dark:hover:border-blue-500/40 transition-all text-sm font-medium text-slate-800 dark:text-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_20px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 duration-200'>
              <div
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.badgeStyle}`}>
                {item.icon}
              </div>
              <div className='flex flex-col text-left'>
                <span className='font-bold text-slate-900 dark:text-white text-sm sm:text-[15px]'>
                  {item.name}
                </span>
                <span className='text-slate-600 dark:text-slate-300 text-xs mt-0.5'>
                  {item.desc}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
export default Brand

