import React from 'react'

/**
 * 知行OS 极简线性矢量图标库 (SF Symbols / Apple HIG 风格)
 * 统一 1.5px 细线笔触，纯净矢量，支持 currentColor
 */

export const TargetIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <circle cx='12' cy='12' r='10' />
    <circle cx='12' cy='12' r='6' />
    <circle cx='12' cy='12' r='2' fill='currentColor' />
  </svg>
)

export const BrainIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04zM14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04z' />
  </svg>
)

export const GamepadIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <line x1='6' y1='12' x2='10' y2='12' />
    <line x1='8' y1='10' x2='8' y2='14' />
    <circle cx='15' cy='13' r='1' fill='currentColor' />
    <circle cx='18' cy='11' r='1' fill='currentColor' />
    <rect x='2' y='6' width='20' height='12' rx='6' />
  </svg>
)

export const CalendarIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='3' y='4' width='18' height='18' rx='4' />
    <line x1='16' y1='2' x2='16' y2='6' />
    <line x1='8' y1='2' x2='8' y2='6' />
    <line x1='3' y1='10' x2='21' y2='10' />
  </svg>
)

export const SproutIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M7 20h10M12 20v-8' />
    <path d='M12 12c-3.5 0-6-2.5-6-6 3.5 0 6 2.5 6 6z' />
    <path d='M12 15c3.5 0 6-2.5 6-6-3.5 0-6 2.5-6 6z' />
  </svg>
)

export const ZapIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <polygon points='13 2 3 14 12 14 11 22 21 10 12 10 13 2' />
  </svg>
)

export const LayersIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <polygon points='12 2 2 7 12 12 22 7 12 2' />
    <polyline points='2 17 12 22 22 17' />
    <polyline points='2 12 12 17 22 12' />
  </svg>
)

export const DesktopIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='2' y='3' width='20' height='14' rx='3' />
    <line x1='8' y1='21' x2='16' y2='21' />
    <line x1='12' y1='17' x2='12' y2='21' />
  </svg>
)

export const MobileIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='5' y='2' width='14' height='20' rx='4' />
    <line x1='12' y1='18' x2='12.01' y2='18' strokeWidth={2} />
  </svg>
)

export const FocusIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <circle cx='12' cy='12' r='3' />
    <path d='M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2' />
  </svg>
)

export const SparklesIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z' />
  </svg>
)

export const ShieldCheckIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' />
    <path d='M9 12l2 2 4-4' />
  </svg>
)

export const DatabaseIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <ellipse cx='12' cy='5' rx='9' ry='3' />
    <path d='M21 12c0 1.66-4 3-9 3s-9-1.34-9-3' />
    <path d='M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5' />
  </svg>
)

export const CheckIcon = ({ className = 'w-4 h-4', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <polyline points='20 6 9 17 4 12' />
  </svg>
)

export const BookOpenIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z' />
    <path d='M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z' />
  </svg>
)

export const WorkflowIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='3' y='3' width='6' height='6' rx='2' />
    <rect x='15' y='3' width='6' height='6' rx='2' />
    <rect x='9' y='15' width='6' height='6' rx='2' />
    <path d='M6 9v3a3 3 0 0 0 3 3h3m3-6v3a3 3 0 0 1-3 3' />
  </svg>
)

export const ArrowRightIcon = ({ className = 'w-4 h-4', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <line x1='5' y1='12' x2='19' y2='12' />
    <polyline points='12 5 19 12 12 19' />
  </svg>
)

export const TrendingUpIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <polyline points='23 6 13.5 15.5 8.5 10.5 1 18' />
    <polyline points='17 6 23 6 23 12' />
  </svg>
)

export const CpuIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='4' y='4' width='16' height='16' rx='3' />
    <rect x='9' y='9' width='6' height='6' rx='1' />
    <path d='M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3' />
  </svg>
)

export const StarIcon = ({ className = 'w-4 h-4', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <polygon points='12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' />
  </svg>
)

export const BotIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M12 2v3' />
    <rect x='4' y='5' width='16' height='13' rx='4' />
    <path d='M2 11.5h2M20 11.5h2' />
    <circle cx='9' cy='11' r='1.25' fill='currentColor' />
    <circle cx='15' cy='11' r='1.25' fill='currentColor' />
    <path d='M9 14.5c1 .6 5 .6 6 0' />
  </svg>
)

export const LockIcon = ({ className = 'w-5 h-5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <rect x='4' y='11' width='16' height='10' rx='3' />
    <path d='M8 11V7a4 4 0 0 1 8 0v4' />
    <circle cx='12' cy='16' r='1.25' fill='currentColor' />
  </svg>
)

export const EyeIcon = ({ className = 'w-4 h-4', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z' />
    <circle cx='12' cy='12' r='3' />
  </svg>
)

export const ExternalLinkIcon = ({ className = 'w-3.5 h-3.5', strokeWidth = 1.5 }) => (
  <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={strokeWidth} strokeLinecap='round' strokeLinejoin='round'>
    <path d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' />
    <polyline points='15 3 21 3 21 9' />
    <line x1='10' y1='14' x2='21' y2='3' />
  </svg>
)

