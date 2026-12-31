import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useState } from 'react'
import { useStarterLang } from '../i18n'
import {
  DesktopIcon,
  MobileIcon,
  FocusIcon
} from './Icons'

/**
 * 3 大场景工作台即时交互联动 (Apple 极简主义设计 · 深浅色自适应)
 */
export const Modules = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn } = useStarterLang()

  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  if (!starterConfig('STARTER_MODULES_ENABLE', true)) {
    return null
  }

  const [activeScene, setActiveScene] = useState(0)

  const cleanStr = str =>
    String(str || '')
      .replace(
        /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}⚡🎯🎮🧠🗂📖🤖💎✨🔥🚀🛡🖥️]/gu,
        ''
      )
      .trim()

  const rawBadge = starterConfig('STARTER_MODULES_BADGE', '')
  const isDefaultBadge =
    !rawBadge ||
    cleanStr(rawBadge) === '多端协同 · 专境专用' ||
    cleanStr(rawBadge) === 'Multi-Device · Context-Specific'
  const badge = isDefaultBadge
    ? t(
        'modules.badge',
        isEn ? 'Multi-Device · Context-Specific' : '多端协同 · 专境专用'
      )
    : cleanStr(rawBadge)

  const rawTitle = starterConfig('STARTER_MODULES_TITLE', '')
  const isDefaultTitle =
    !rawTitle ||
    cleanStr(rawTitle) === '3 大场景工作台：无论身在何处，永远只看当下所需' ||
    cleanStr(rawTitle) ===
      '3 Contextual Workspaces: Always see only what matters right now'
  const title = isDefaultTitle
    ? t(
        'modules.title',
        isEn
          ? '3 Contextual Workspaces: Always see only what matters right now'
          : '3 大场景工作台：无论身在何处，永远只看当下所需'
      )
    : cleanStr(rawTitle)

  const rawDesc = starterConfig('STARTER_MODULES_DESCRIPTION', '')
  const isDefaultDesc =
    !rawDesc ||
    cleanStr(rawDesc).includes('桌面全景指挥、手机轻量随身') ||
    cleanStr(rawDesc).includes('Panoramic command on Desktop')
  const description = isDefaultDesc
    ? t(
        'modules.desc',
        isEn
          ? 'Panoramic command on Desktop, lightweight capture on Mobile, zero-distraction Focus mode. Seamless context switching.'
          : '桌面全景指挥、手机轻量随身、专注模式屏蔽干扰。同一套底层体系，按场景随时无缝切换。'
      )
    : cleanStr(rawDesc)

  const formatModulesHeader = titleStr => {
    const cleaned = cleanStr(titleStr)
    if (cleaned.includes('：') || cleaned.includes(':')) {
      const parts = cleaned.split(/[:：]/)
      const separator = cleaned.includes('：') ? '：' : ': '
      return {
        prefix: parts[0].trim(),
        main: parts.slice(1).join(separator).trim()
      }
    }
    return {
      prefix: '',
      main: cleaned
    }
  }

  const { prefix: titlePrefix, main: titleMain } = formatModulesHeader(title)

  const entryModes = [
    {
      id: 'desktop',
      icon: <DesktopIcon className='w-4 h-4' />,
      title: t('modules.desktop.title', isEn ? 'Desktop Command' : '桌面全景'),
      desc: t(
        'modules.desktop.desc',
        isEn
          ? 'Left navigation · Center execution arena · Right feedback mirror. Full-featured command console.'
          : '左栏目录导航 · 中栏今日战场 · 右栏状态反馈镜。电脑前的全功能作战面。'
      )
    },
    {
      id: 'mobile',
      icon: <MobileIcon className='w-4 h-4' />,
      title: t('modules.mobile.title', isEn ? 'Mobile Capture' : '移动随身'),
      desc: t(
        'modules.mobile.desc',
        isEn
          ? '9 one-tap actions. Capture thoughts, check off today’s todos, and track habits in 1 second.'
          : '9 组一键快捷动作，单手大拇指 1 秒记录闪念、勾选今日任务、打卡好习惯。'
      )
    },
    {
      id: 'focus',
      icon: <FocusIcon className='w-4 h-4' />,
      title: t('modules.focus.title', isEn ? 'Deep Focus' : '心流专注'),
      desc: t(
        'modules.focus.desc',
        isEn
          ? 'Mute all distraction. Single-task execution mode to protect your deep flow state.'
          : '屏蔽一切多余侧边干扰，只留今日任务单核推进，守护深度心流状态。'
      )
    }
  ]

  return (
    <section
      id='modules'
      className='relative overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
      {/* 背景光斑 */}
      <div className='absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[160px] pointer-events-none rounded-full' />
      <div className='absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-500/[0.02] dark:bg-purple-600/10 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10 max-w-7xl'>
        {/* Section 头部 - Apple 级层次排版 */}
        <div className='text-center max-w-3xl mx-auto mb-10 sm:mb-16'>
          <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 sm:mb-5 backdrop-blur-md'>
            <DesktopIcon className='w-3.5 h-3.5 text-blue-500 dark:text-blue-400' />
            <span>{badge}</span>
          </div>

          <h2 className='text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-3 sm:mb-5 leading-[1.3] max-w-2xl mx-auto text-balance'>
            {titlePrefix && (
              <span className='block text-sm sm:text-lg md:text-xl font-medium text-[#86868b] dark:text-[#a1a1a6] mb-1.5 sm:mb-2 tracking-normal'>
                {titlePrefix}
              </span>
            )}
            <span>{titleMain}</span>
          </h2>

          <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] leading-[1.6] max-w-xl mx-auto text-balance'>
            {description}
          </p>
        </div>

        {/* 场景工作台容器 */}
        <div className='rounded-[20px] sm:rounded-[24px] bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-8 lg:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-colors duration-300'>
          {/* iOS 原生胶囊分段控制器 (Segmented Control) */}
          <div className='flex justify-center mb-6 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-1'>
            <div className='inline-flex p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] backdrop-blur-xl border border-black/[0.04] dark:border-white/[0.06] max-w-full'>
              {entryModes.map((mode, idx) => {
                const isSelected = activeScene === idx
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveScene(idx)}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 md:px-7 py-2 rounded-full text-xs sm:text-[13px] font-medium transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer select-none whitespace-nowrap ${
                      isSelected
                        ? 'bg-white dark:bg-[#1C1C1E] text-[#1d1d1f] dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]'
                        : 'text-[#86868b] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white'
                    }`}>
                    <span className={isSelected ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}>
                      {mode.icon}
                    </span>
                    <span>{mode.title}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 场景简介说明 */}
          <div className='text-center max-w-2xl mx-auto mb-6 sm:mb-8 min-h-[32px] flex items-center justify-center'>
            <p className='text-[12px] sm:text-[14px] text-[#86868b] dark:text-[#a1a1a6] font-normal leading-relaxed px-2'>
              {entryModes[activeScene].desc}
            </p>
          </div>

          {/* 场景工作台真实设备实机视图 */}
          <div className='relative w-full min-h-[460px] sm:min-h-[690px] flex items-center justify-center transition-all duration-300'>
            {activeScene === 0 && (
              <div className='w-full max-w-5xl mx-auto rounded-2xl bg-white dark:bg-slate-950 backdrop-blur-2xl border border-black/[0.08] dark:border-white/10 shadow-[0_30px_60px_-12px_rgba(50,50,93,0.12),0_18px_36px_-18px_rgba(0,0,0,0.16)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-300 animate-fadeIn'>
                {/* macOS 极简顶栏 */}
                <div className='flex items-center justify-between px-4 py-2.5 bg-slate-100/90 dark:bg-slate-900/90 border-b border-black/[0.05] dark:border-white/10 select-none'>
                  <div className='flex items-center gap-2'>
                    <span className='w-2.5 h-2.5 rounded-full bg-[#FF5F56]/80 inline-block' />
                    <span className='w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/80 inline-block' />
                    <span className='w-2.5 h-2.5 rounded-full bg-[#27C93F]/80 inline-block' />
                  </div>
                  <div className='text-[12px] font-medium text-slate-600 dark:text-slate-400'>
                    {t(
                      'modules.desktop.windowTitle',
                      isEn ? 'Desktop Panoramic Console' : '桌面三栏全景'
                    )}
                  </div>
                  {/* 顶栏右侧滑动提示微胶囊 */}
                  <div className='flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.06] text-[11px] font-medium text-slate-600 dark:text-slate-300 tracking-tight'>
                    <svg
                      className='w-3 h-3 text-blue-500 dark:text-blue-400'
                      fill='none'
                      viewBox='0 0 24 24'
                      stroke='currentColor'
                      strokeWidth='1.75'
                      strokeLinecap='round'
                      strokeLinejoin='round'>
                      <path d='M7 15l5 5 5-5M7 9l5-5 5 5' />
                    </svg>
                    <span>
                      {t(
                        'modules.desktop.scrollTip',
                        isEn ? 'Scroll window up & down' : '视窗可上下滑动'
                      )}
                    </span>
                  </div>
                </div>

                {/* 电脑视窗内部：严格 16:9 宽屏比例 */}
                <div className='relative w-full aspect-video overflow-y-auto bg-slate-100 dark:bg-slate-950 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700/80 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 dark:hover:[&::-webkit-scrollbar-thumb]:bg-slate-600'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src='/images/starter/workspace/desktop/1.png'
                    alt={
                      isEn
                        ? '01 · Desktop Panoramic Command'
                        : '01 · 桌面三栏全景总控台'
                    }
                    className='w-full h-auto block align-top select-none'
                    loading='eager'
                  />
                </div>
              </div>
            )}

            {activeScene === 1 && (
              <div className='w-[285px] sm:w-[295px] mx-auto transition-all duration-300 select-none animate-fadeIn'>
                {/* 官方 Apple iPhone 15/16 Pro 钛金属原生真机模型 */}
                <div className='relative rounded-[50px] p-[8px] bg-gradient-to-b from-slate-200 via-slate-300 to-slate-200 dark:from-slate-700 dark:via-slate-800 dark:to-slate-700 ring-1 ring-black/10 dark:ring-white/10 shadow-[0_25px_70px_rgba(0,0,0,0.18)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.85)]'>
                  {/* 屏幕超窄黑边四等边 */}
                  <div className='relative rounded-[42px] overflow-hidden bg-black p-[2px] shadow-inner'>
                    {/* 手机屏幕主视窗：严格锁定 9:19.5 苹果官方黄金比例 */}
                    <div className='relative w-full aspect-[9/19.5] rounded-[40px] overflow-hidden bg-white dark:bg-slate-900'>
                      {/* 内部实机长图 */}
                      <div className='w-full h-full overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src='/images/starter/workspace/mobile/1.jpg'
                          alt={
                            isEn
                              ? 'LifeOS Mobile Command Console'
                              : '知行OS 手机随身指挥台完整实机界面'
                          }
                          className='w-full h-auto block select-none align-top'
                          loading='lazy'
                        />
                      </div>

                      {/* 手机内底部滑动提示微胶囊 */}
                      <div className='absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 dark:bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-medium text-white/80 pointer-events-none z-30 shadow-xs'>
                        <svg
                          className='w-2.5 h-2.5 text-blue-400'
                          fill='none'
                          viewBox='0 0 24 24'
                          stroke='currentColor'
                          strokeWidth='2'
                          strokeLinecap='round'
                          strokeLinejoin='round'>
                          <path d='M7 15l5 5 5-5M7 9l5-5 5 5' />
                        </svg>
                        <span>{isEn ? 'Scroll up & down' : '可上下滑动'}</span>
                      </div>

                      {/* iOS 底部 Home Indicator 触控指示条 */}
                      <div className='absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-[4px] bg-slate-900/30 dark:bg-white/40 rounded-full z-30 pointer-events-none' />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeScene === 2 && (
              <div className='w-full max-w-5xl mx-auto rounded-2xl bg-white dark:bg-slate-950 backdrop-blur-2xl border border-black/[0.08] dark:border-white/10 shadow-[0_30px_60px_-12px_rgba(50,50,93,0.12),0_18px_36px_-18px_rgba(0,0,0,0.16)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-300 animate-fadeIn'>
                {/* macOS 极简顶栏 */}
                <div className='flex items-center justify-between px-4 py-2.5 bg-slate-100/90 dark:bg-slate-900/90 border-b border-black/[0.05] dark:border-white/10 select-none'>
                  <div className='flex items-center gap-2'>
                    <span className='w-2.5 h-2.5 rounded-full bg-[#FF5F56]/80 inline-block' />
                    <span className='w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/80 inline-block' />
                    <span className='w-2.5 h-2.5 rounded-full bg-[#27C93F]/80 inline-block' />
                  </div>
                  <div className='text-[12px] font-medium text-slate-600 dark:text-slate-400'>
                    {isEn ? 'Single-Task Focus' : '单核心流专注'}
                  </div>
                  {/* 顶栏右侧滑动提示微胶囊 */}
                  <div className='flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.06] text-[11px] font-medium text-slate-600 dark:text-slate-300 tracking-tight'>
                    <svg
                      className='w-3 h-3 text-blue-500 dark:text-blue-400'
                      fill='none'
                      viewBox='0 0 24 24'
                      stroke='currentColor'
                      strokeWidth='1.75'
                      strokeLinecap='round'
                      strokeLinejoin='round'>
                      <path d='M7 15l5 5 5-5M7 9l5-5 5 5' />
                    </svg>
                    <span>
                      {t(
                        'modules.desktop.scrollTip',
                        isEn ? 'Scroll window up & down' : '视窗可上下滑动'
                      )}
                    </span>
                  </div>
                </div>

                {/* 电脑视窗内部：严格 16:9 宽屏比例 */}
                <div className='relative w-full aspect-video overflow-y-auto bg-slate-100 dark:bg-slate-950 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700/80 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 dark:hover:[&::-webkit-scrollbar-thumb]:bg-slate-600'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src='/images/starter/workspace/focus/1.png'
                    alt={
                      isEn
                        ? '01 · Single-Task Focus Execution'
                        : '01 · 单核专注执行界面'
                    }
                    className='w-full h-auto block align-top select-none'
                    loading='eager'
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Modules
