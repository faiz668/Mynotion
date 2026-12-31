import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useStarterLang } from '../i18n'
import {
  TargetIcon,
  BrainIcon,
  GamepadIcon,
  CalendarIcon,
  SproutIcon,
  ZapIcon,
  LayersIcon,
  SparklesIcon
} from './Icons'

// 清洗历史配置或 Notion 中残留的彩色 Emoji
const cleanEmoji = str => {
  if (!str) return ''
  return String(str)
    .replace(
      /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}⚡🎯🎮🧠🗂📖🤖💎✨🔥🚀🛡✔✕✖★]/gu,
      ''
    )
    .trim()
}

/**
 * 知行OS 核心特性 Bento Grid (Apple HIG 极简便当盒非对称布局)
 */
export const Features = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn } = useStarterLang()

  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  const rawTitle = starterConfig('STARTER_FEATURE_TITLE', '')
  const isDefaultBadge =
    !rawTitle ||
    cleanEmoji(rawTitle) === 'AI 时代 · 认知行动闭环' ||
    cleanEmoji(rawTitle) === 'Turn Knowledge into Action'
  const title = isDefaultBadge
    ? t(
        'features.badge',
        isEn ? 'Turn Knowledge into Action' : 'AI 时代 · 认知行动闭环'
      )
    : cleanEmoji(rawTitle)

  const rawText1 = starterConfig('STARTER_FEATURE_TEXT_1', '')
  const isDefaultText1 =
    !rawText1 ||
    cleanEmoji(rawText1) ===
      'AI 时代信息早已过剩，最稀缺的是把认知转化为行动的闭环能力' ||
    cleanEmoji(rawText1) === 'Turn Knowledge into Disciplined Execution'
  const text1 = isDefaultText1
    ? t(
        'features.title',
        isEn
          ? 'Turn Knowledge into Disciplined Execution'
          : 'AI 时代信息早已过剩，最稀缺的是把认知转化为行动的闭环能力'
      )
    : cleanEmoji(rawText1)

  const rawText2 = starterConfig('STARTER_FEATURE_TEXT_2', '')
  const isDefaultText2 =
    !rawText2 ||
    cleanEmoji(rawText2).includes('当别人在海量 AI 资讯中焦虑囤积') ||
    cleanEmoji(rawText2).includes('Information is overloaded in the AI era')
  const text2 = isDefaultText2
    ? t(
        'features.subtitle',
        isEn
          ? 'Information is overloaded in the AI era. What matters is the ability to turn insights into disciplined execution.'
          : '当别人在海量 AI 资讯中焦虑囤积，你用知行OS 将灵感与思考秒级转化为落地项目。做少而精、有结果的超级个体。'
      )
    : cleanEmoji(rawText2)

  // Feature 1
  const rawF1Title = starterConfig('STARTER_FEATURE_1_TITLE_1', '')
  const isDefaultF1Title =
    !rawF1Title ||
    cleanEmoji(rawF1Title).includes('弹性执行体系') ||
    cleanEmoji(rawF1Title).includes('Adaptive Execution')
  const f1Title = isDefaultF1Title
    ? t(
        'features.feature1.title',
        '弹性执行体系：大到年度战役，小到突发待办，自由按需 1~4 层伸缩'
      )
    : cleanEmoji(rawF1Title)

  const rawF1Desc = starterConfig('STARTER_FEATURE_1_TEXT_1', '')
  const isDefaultF1Desc =
    !rawF1Desc ||
    cleanEmoji(rawF1Desc).includes('不逼你每件事都大动干戈') ||
    cleanEmoji(rawF1Desc).includes('Never forces overhead')
  const f1Desc = isDefaultF1Desc
    ? t(
        'features.feature1.desc',
        '不逼你每件事都大动干戈。临时琐事 1 层直办，短期计划 2 层项目推进，重大攻坚才开启 3~4 层里程碑门控。按需伸缩，拒绝流程内耗。'
      )
    : cleanEmoji(rawF1Desc)

  const defaultLevels = isEn
    ? [
        {
          level: '1',
          title: 'Ad-hoc Todos',
          desc: 'Capture & execute in seconds'
        },
        {
          level: '2',
          title: 'Short Projects',
          desc: 'Project → Tasks auto-roll'
        },
        {
          level: '3',
          title: 'Milestone Focus',
          desc: 'Goal → Projects staged breakdown'
        },
        {
          level: '4',
          title: 'Strategic Campaigns',
          desc: 'Gated milestones through completion'
        }
      ]
    : [
        { level: '1', title: '临时待办', desc: '闪念即记即办' },
        { level: '2', title: '短期交付', desc: '项目 → 任务自动推进' },
        { level: '3', title: '阶段攻坚', desc: '目标 → 项目分阶拆解' },
        { level: '4', title: '战略战役', desc: '里程碑门控穿透执行' }
      ]
  const levels = t('features.feature1.levels', defaultLevels) || defaultLevels

  // Feature 2
  const rawF2Title = starterConfig('STARTER_FEATURE_2_TITLE_1', '')
  const isDefaultF2Title =
    !rawF2Title ||
    cleanEmoji(rawF2Title).includes('多巴胺即时反馈') ||
    cleanEmoji(rawF2Title).includes('Dopamine Instant Feedback')
  const f2Title = isDefaultF2Title
    ? t(
        'features.feature2.title',
        '多巴胺即时反馈：做完任务当场“爆金币”，击碎拖延'
      )
    : cleanEmoji(rawF2Title)

  const rawF2Desc = starterConfig('STARTER_FEATURE_2_TEXT_1', '')
  const isDefaultF2Desc =
    !rawF2Desc ||
    cleanEmoji(rawF2Desc).includes('告别苦行僧式自律') ||
    cleanEmoji(rawF2Desc).includes('Say goodbye to ascetic willpower')
  const f2Desc = isDefaultF2Desc
    ? t(
        'features.feature2.desc',
        '告别苦行僧式自律。任务与习惯打卡即时结算经验与代币，兑换真实犒劳，形成良性自驱动力。'
      )
    : cleanEmoji(rawF2Desc)

  // Feature 3
  const rawF3Title = starterConfig('STARTER_FEATURE_3_TITLE_1', '')
  const isDefaultF3Title =
    !rawF3Title ||
    cleanEmoji(rawF3Title).includes('活水第二大脑') ||
    cleanEmoji(rawF3Title).includes('Living Second Brain')
  const f3Title = isDefaultF3Title
    ? t(
        'features.feature3.title',
        '活水第二大脑：从信息死水，到支撑行动的知识资产'
      )
    : cleanEmoji(rawF3Title)

  const rawF3Desc = starterConfig('STARTER_FEATURE_3_TEXT_1', '')
  const isDefaultF3Desc =
    !rawF3Desc ||
    cleanEmoji(rawF3Desc).includes('基于 PARA 架构') ||
    cleanEmoji(rawF3Desc).includes('Dual-linked PARA')
  const f3Desc = isDefaultF3Desc
    ? t(
        'features.feature3.desc',
        '基于 PARA 架构与卡片盒双链体系。闪念速记、手写笔记与微信划线深度互联，让知识真正流动起来。'
      )
    : cleanEmoji(rawF3Desc)

  const defaultPipeline = isEn
    ? [
        { title: 'Auto-capture fleeting thoughts & reading notes' },
        { title: 'PARA bi-directional linked graph powering projects' },
        { title: 'Spaced repetition for active recall' }
      ]
    : [
        { title: '闪念与微信划线自动捕获' },
        { title: 'PARA 网状双链支撑行动' },
        { title: '艾宾浩斯间隔重复主动复习' }
      ]
  const pipeline =
    t('features.feature3.pipeline', defaultPipeline) || defaultPipeline
  const pipelineIcons = [
    <ZapIcon
      key='zap'
      className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400'
    />,
    <LayersIcon
      key='layers'
      className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400'
    />,
    <CalendarIcon
      key='cal'
      className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400'
    />
  ]

  // Feature 4
  const rawF4Title = starterConfig('STARTER_FEATURE_4_TITLE_1', '')
  const isDefaultF4Title =
    !rawF4Title ||
    cleanEmoji(rawF4Title).includes('告别数字碎片化') ||
    cleanEmoji(rawF4Title).includes('End Digital Fragmentation')
  const f4Title = isDefaultF4Title
    ? t(
        'features.feature4.title',
        '告别数字碎片化：把散落的人生，拼成一张完整地图'
      )
    : cleanEmoji(rawF4Title)

  const rawF4Desc = starterConfig('STARTER_FEATURE_4_TEXT_1', '')
  const isDefaultF4Desc =
    !rawF4Desc ||
    cleanEmoji(rawF4Desc).includes('告别各类孤岛软件') ||
    cleanEmoji(rawF4Desc).includes('Stop jumping across siloed apps')
  const f4Desc = isDefaultF4Desc
    ? t(
        'features.feature4.desc',
        '告别各类孤岛软件间的来回搬运与割裂。目标行动、知识库、成就奖励、时间复盘与习惯健康 5 大支柱有机共生，构建陪伴终身的人生地图。'
      )
    : cleanEmoji(rawF4Desc)

  const defaultPillars = isEn
    ? [
        {
          title: 'Goals & Action',
          desc: 'Clear direction broken down step by step'
        },
        { title: 'Knowledge Base', desc: 'Lifelong wisdom ready to deploy' },
        {
          title: 'Achievements & Rewards',
          desc: 'Visible progress and meaningful rewards'
        },
        {
          title: 'Time & Retrospectives',
          desc: 'Capture traces and compound insights'
        },
        {
          title: 'Habits & Wellness',
          desc: 'Solid daily foundation for long-term health'
        }
      ]
    : [
        { title: '目标与行动', desc: '看清前进方向，步步拆解推进' },
        { title: '知识库', desc: '思想持续沉淀，随时调用赋能' },
        { title: '成就与奖励', desc: '成长清晰可见，犒劳犒赏自己' },
        { title: '时间与复盘', desc: '走过必留足迹，定期深度迭代' },
        { title: '习惯与健康', desc: '稳固日常底盘，长效自律生长' }
      ]
  const pillars =
    t('features.feature4.pillars', defaultPillars) || defaultPillars
  const pillarIcons = [
    <TargetIcon key='target' className='w-4 h-4' />,
    <BrainIcon key='brain' className='w-4 h-4' />,
    <GamepadIcon key='gamepad' className='w-4 h-4' />,
    <CalendarIcon key='calendar' className='w-4 h-4' />,
    <SproutIcon key='sprout' className='w-4 h-4' />
  ]

  return (
    <section
      id='features'
      className='relative overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
      {/* 极简环境光晕 */}
      <div className='absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[160px] pointer-events-none rounded-full' />
      <div className='absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-indigo-500/[0.02] dark:bg-purple-600/10 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10 max-w-7xl'>
        {/* Section Header */}
        <div className='mx-auto mb-12 sm:mb-20 max-w-3xl text-center'>
          <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 backdrop-blur-md'>
            <ZapIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
            <span>{title}</span>
          </div>
          <h2 className='mb-4 text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] leading-[1.2]'>
            {cleanEmoji(text1)}
          </h2>
          <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] leading-[1.6] max-w-2xl mx-auto text-balance'>
            {cleanEmoji(text2)}
          </p>
        </div>

        {/* Bento Grid 容器 (8:4 错落便当盒网格) */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 max-w-7xl mx-auto'>
          {/* 🍱 Bento 1: 弹性执行体系 (占据 2 列 - 8/12 宽大卡片) */}
          <div className='lg:col-span-2 relative group overflow-hidden rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] flex flex-col justify-between'>
            <div className='relative z-10'>
              <div className='flex items-center justify-between mb-5'>
                <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] font-medium'>
                  <TargetIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
                  {t(
                    'features.feature1.tag',
                    isEn ? 'Adaptive Execution · On Demand' : '弹性执行 · 随需伸缩'
                  )}
                </span>
                <span className='text-[12px] font-medium text-[#86868b] dark:text-[#a1a1a6] font-mono'>
                  {t('features.feature1.index', '01 / EXECUTION')}
                </span>
              </div>
              <h3 className='text-xl sm:text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight mb-3 leading-snug'>
                {f1Title}
              </h3>
              <p className='text-[15px] text-[#86868b] dark:text-[#a1a1a6] mb-8 max-w-xl leading-[1.6]'>
                {f1Desc}
              </p>

              {/* 1~4 层弹性可视化矩阵 */}
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl'>
                {levels.map((item, idx) => (
                  <div
                    key={idx}
                    className='p-3.5 rounded-[16px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] flex items-center gap-3'>
                    <span className='w-6 h-6 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-[#f5f5f7] flex items-center justify-center font-mono font-semibold text-[11px] shrink-0'>
                      {item.level || idx + 1}
                    </span>
                    <div>
                      <span className='text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] block leading-tight'>
                        {item.title}
                      </span>
                      <span className='text-[11px] text-[#86868b] dark:text-[#a1a1a6] block mt-0.5'>
                        {item.desc}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 🍱 Bento 2: 多巴胺即时反馈 (占据 1 列 - 4/12 侧边小卡片) */}
          <div className='lg:col-span-1 relative group overflow-hidden rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] flex flex-col justify-between'>
            <div className='relative z-10'>
              <div className='flex items-center justify-between mb-5'>
                <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] font-medium'>
                  <GamepadIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
                  {t(
                    'features.feature2.tag',
                    isEn ? 'Gamified Motivation' : '自律游戏化'
                  )}
                </span>
                <span className='text-[12px] font-medium text-[#86868b] dark:text-[#a1a1a6] font-mono'>
                  {t('features.feature2.index', '02 / MOTIVATION')}
                </span>
              </div>
              <h3 className='text-xl sm:text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight mb-3 leading-snug'>
                {f2Title}
              </h3>
              <p className='text-[15px] text-[#86868b] dark:text-[#a1a1a6] mb-8 leading-[1.6]'>
                {f2Desc}
              </p>

              {/* 游戏化代币卡片 */}
              <div className='p-4 rounded-[18px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] space-y-3.5'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2.5'>
                    <span className='w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-sm'>
                      <ZapIcon className='w-4 h-4' />
                    </span>
                    <div>
                      <div className='text-[11px] font-medium text-[#86868b] dark:text-[#a1a1a6]'>
                        {t(
                          'features.feature2.expTitle',
                          isEn ? 'Action Energy (EXP)' : '行动能量 (EXP)'
                        )}
                      </div>
                      <div className='text-[15px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]'>
                        850 / 1000
                      </div>
                    </div>
                  </div>
                  <span className='text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full'>
                    {t(
                      'features.feature2.expToday',
                      isEn ? '+15 Earned Today' : '+15 今日达成'
                    )}
                  </span>
                </div>
                <div className='w-full bg-black/[0.06] dark:bg-white/[0.1] h-1.5 rounded-full overflow-hidden'>
                  <div className='bg-amber-500 h-full rounded-full w-[85%]' />
                </div>
                <div className='pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <span className='w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-sm'>
                      <SparklesIcon className='w-4 h-4 text-amber-500' />
                    </span>
                    <div>
                      <div className='text-[11px] font-medium text-[#86868b] dark:text-[#a1a1a6]'>
                        {t(
                          'features.feature2.coinTitle',
                          isEn ? 'Knowledge Coins' : '认知代币 (Coin)'
                        )}
                      </div>
                      <div className='text-[15px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]'>
                        {isEn ? '128 Coins' : '128 枚'}
                      </div>
                    </div>
                  </div>
                  <span className='text-[12px] font-medium text-blue-600 dark:text-blue-400'>
                    {t(
                      'features.feature2.coinMall',
                      isEn
                        ? 'Redeem in Wish Store →'
                        : '心愿商城随时兑换 →'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 🍱 Bento 3: 活水第二大脑 (占据 1 列 - 4/12 侧边小卡片) */}
          <div className='lg:col-span-1 relative group overflow-hidden rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] flex flex-col justify-between'>
            <div className='relative z-10'>
              <div className='flex items-center justify-between mb-5'>
                <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] font-medium'>
                  <BrainIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
                  {t(
                    'features.feature3.tag',
                    isEn ? 'Living Knowledge Assets' : '活水知识资产'
                  )}
                </span>
                <span className='text-[12px] font-medium text-[#86868b] dark:text-[#a1a1a6] font-mono'>
                  {t('features.feature3.index', '03 / SECOND BRAIN')}
                </span>
              </div>
              <h3 className='text-xl sm:text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight mb-3 leading-snug'>
                {f3Title}
              </h3>
              <p className='text-[15px] text-[#86868b] dark:text-[#a1a1a6] mb-8 leading-[1.6]'>
                {f3Desc}
              </p>

              {/* 知识流动管线 */}
              <div className='space-y-2.5'>
                {pipeline.map((row, i) => (
                  <div
                    key={i}
                    className='p-3 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06]'>
                    <div className='text-[13px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] flex items-center gap-2.5'>
                      {pipelineIcons[i] || pipelineIcons[0]}
                      <span>{row.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 🍱 Bento 4: 一生中枢 · 人生 5 大支柱 (占据 2 列 - 8/12 宽大卡片) */}
          <div className='lg:col-span-2 relative group overflow-hidden rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.12] dark:hover:border-white/[0.18] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 shadow-[0_4px_24px_rgba(0,0,0,0.02)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] flex flex-col justify-between'>
            <div className='relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center'>
              {/* 左侧：核心价值 */}
              <div className='lg:col-span-5 flex flex-col justify-center h-full'>
                <div>
                  <div className='flex items-center justify-between mb-5'>
                    <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] font-medium'>
                      <LayersIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
                      {t(
                        'features.feature4.tag',
                        isEn
                          ? 'Single Life Hub · Lifelong Mastery'
                          : '一生中枢 · 终身自控'
                      )}
                    </span>
                    <span className='text-[12px] font-medium text-[#86868b] dark:text-[#a1a1a6] font-mono'>
                      {t('features.feature4.index', '04 / LIFE OS')}
                    </span>
                  </div>
                  <h3 className='text-xl sm:text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-4 tracking-tight leading-snug'>
                    {f4Title}
                  </h3>
                  <p className='text-[15px] text-[#86868b] dark:text-[#a1a1a6] leading-[1.6]'>
                    {f4Desc}
                  </p>
                </div>
              </div>

              {/* 右侧：5大人生支柱全景矩阵 */}
              <div className='lg:col-span-7 space-y-2.5'>
                {pillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className='group/item flex items-center justify-between p-3.5 rounded-[16px] bg-black/[0.02] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] hover:border-black/[0.1] dark:hover:border-white/[0.12] transition-all duration-200'>
                    <div className='flex items-center gap-3'>
                      <div className='w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 group-hover/item:text-blue-600 dark:group-hover/item:text-blue-400 flex items-center justify-center shrink-0 transition-colors'>
                        {pillarIcons[idx] || pillarIcons[0]}
                      </div>
                      <div>
                        <div className='text-[14px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]'>
                          {pillar.title}
                        </div>
                        <p className='text-[12px] font-normal text-[#86868b] dark:text-[#a1a1a6] mt-0.5'>
                          {pillar.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
export default Features

