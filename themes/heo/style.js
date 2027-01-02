/* eslint-disable react/no-unknown-property */
/**
 * Heo 主题全局样式 — 迁移自 ui17 定案：
 * - 白天默认：暖纸米白 (#f2eee4 / #faf7f0 / #8f6418)
 * - 黑夜模式：中性石墨暖灰 (#121314 / #18191b / #dab55a，去棕气清透耐看)
 * - 首页与文章详情页共用同一套 token，仅切换昼夜才换色
 * - 文章详情页自动收敛背景光效与方格纹，嵌入视频自动套影院衬框
 */
const Style = () => {
  return (
    <style jsx global>{`
      :root,
      html.light,
      html[data-theme='light'] {
        color-scheme: light;
        --heo-bg: #f2eee4;
        --heo-bg-gradient: linear-gradient(160deg, #f5f1e8 0%, #f0ebe0 55%, #e9e3d6 100%);
        --heo-grid-line: rgba(34, 28, 18, 0.045);
        --heo-surface: #faf7f0;
        --heo-surface-solid: #faf7f0;
        --heo-surface-soft: #f4efe4;
        --heo-surface-subtle: #eae3d4;
        --heo-ink: #201c16;
        --heo-ink-secondary: #3c352b;
        --heo-ink-prose: #332d25;
        --heo-ink-muted: #6e6452;
        --heo-border: rgba(34, 28, 18, 0.10);
        --heo-border-strong: rgba(34, 28, 18, 0.18);
        --heo-accent: #8f6418;
        --heo-accent-hover: #734f10;
        --heo-accent-soft: rgba(143, 100, 24, 0.10);
        --heo-accent-border: rgba(143, 100, 24, 0.30);
        --heo-accent-text: #7d5612;
        --heo-btn-on-accent: #fdfaf3;
        --heo-copper-btn: linear-gradient(135deg, #b86736 0%, #9b4f26 100%);
        --heo-infocard-bg: radial-gradient(circle at 12% 10%, rgba(178, 92, 52, 0.24) 0%, transparent 52%),
          radial-gradient(circle at 92% 90%, rgba(218, 181, 90, 0.22) 0%, transparent 50%),
          linear-gradient(148deg, #1b1c1f 0%, #151618 100%);
        --heo-infocard-pill: rgba(255, 255, 255, 0.08);
        --heo-infocard-pill-border: rgba(218, 181, 90, 0.30);
        --heo-infocard-pill-hover: #dab55a;
        --heo-infocard-pill-hover-ink: #121314;
        --heo-header-bg: rgba(245, 241, 232, 0.86);
        --heo-footer-bg: #e5dfd1;
        --heo-footer-top-bg: #ece6d9;
        --heo-shadow-xs: 0 1px 2px rgba(24, 18, 10, 0.04), 0 8px 24px -14px rgba(24, 18, 10, 0.10);
        --heo-shadow-sm: 0 2px 8px rgba(24, 18, 10, 0.05), 0 20px 40px -16px rgba(24, 18, 10, 0.14);
        --heo-font-sans: 'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Noto Sans CJK SC',
          'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
        --heo-font-serif: 'Noto Serif SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'Songti SC', 'STSong',
          Georgia, 'Times New Roman', serif;
        --heo-font-mono: 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;
        --heo-icon-plate-bg: #ffffff;
        --heo-icon-plate-border: rgba(34, 28, 18, 0.10);
        --heo-icon-plate-shadow: 0 1px 2px rgba(24, 18, 10, 0.05);
      }

      html.dark,
      html[data-theme='dark'] {
        color-scheme: dark;
        --heo-bg: #121314;
        --heo-bg-gradient: linear-gradient(155deg, #141517 0%, #121314 52%, #0e0f11 100%);
        --heo-grid-line: rgba(255, 255, 255, 0.036);
        --heo-surface: rgba(24, 25, 27, 0.90);
        --heo-surface-solid: #18191b;
        --heo-surface-soft: rgba(31, 32, 35, 0.86);
        --heo-surface-subtle: rgba(39, 41, 45, 0.90);
        --heo-ink: #efede8;
        --heo-ink-secondary: #c5c3bd;
        --heo-ink-prose: #d2d0ca;
        --heo-ink-muted: #a3a29c;
        --heo-border: rgba(255, 255, 255, 0.085);
        --heo-border-strong: rgba(218, 181, 90, 0.28);
        --heo-accent: #dab55a;
        --heo-accent-hover: #e7c775;
        --heo-accent-soft: rgba(218, 181, 90, 0.12);
        --heo-accent-border: rgba(218, 181, 90, 0.34);
        --heo-accent-text: #e3c26e;
        --heo-btn-on-accent: #121314;
        --heo-copper-btn: linear-gradient(135deg, #b86736 0%, #9b4f26 100%);
        --heo-infocard-bg: radial-gradient(circle at 10% 10%, rgba(178, 92, 52, 0.22) 0%, transparent 52%),
          radial-gradient(circle at 92% 90%, rgba(218, 181, 90, 0.16) 0%, transparent 50%),
          linear-gradient(148deg, #1b1c1f 0%, #151618 100%);
        --heo-infocard-pill: rgba(255, 255, 255, 0.06);
        --heo-infocard-pill-border: rgba(218, 181, 90, 0.26);
        --heo-infocard-pill-hover: #dab55a;
        --heo-infocard-pill-hover-ink: #121314;
        --heo-header-bg: rgba(18, 19, 20, 0.80);
        --heo-footer-bg: rgba(13, 14, 15, 0.92);
        --heo-footer-top-bg: rgba(19, 20, 22, 0.86);
        --heo-shadow-xs: 0 2px 12px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.055);
        --heo-shadow-sm: 0 18px 40px -12px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(218, 181, 90, 0.16);
        --heo-icon-plate-bg: #f3f1ec;
        --heo-icon-plate-border: rgba(255, 255, 255, 0.14);
        --heo-icon-plate-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
      }

      html {
        overflow-x: clip;
      }

      html,
      body {
        background-color: var(--heo-bg);
        color: var(--heo-ink);
        font-family: var(--heo-font-sans);
        -webkit-font-smoothing: antialiased;
        transition: background-color 0.2s ease, color 0.2s ease;
      }

      #theme-heo {
        position: relative;
        isolation: isolate;
        background: transparent;
        color: var(--heo-ink);
        min-height: 100vh;
        overflow-x: clip;
      }

      /* ============ ui17 统一双角微光 + 46px 方格纸纹 + 细胶片噪点 ============ */
      .heo-ui17-stage {
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        overflow: hidden;
        background: var(--heo-bg-gradient);
      }
      .heo-ui17-glow {
        position: absolute;
        border-radius: 50%;
        will-change: transform, opacity;
        transition: opacity 0.35s ease;
      }
      .heo-ui17-glow-copper {
        width: 62vw;
        height: 62vw;
        left: -24vw;
        top: -22vw;
        background: radial-gradient(
          circle at 48% 52%,
          rgba(182, 98, 56, 0.20) 0%,
          rgba(168, 92, 52, 0.08) 44%,
          transparent 72%
        );
        animation: heoCopperBreathe 30s ease-in-out infinite alternate;
      }
      .heo-ui17-glow-brass {
        width: 58vw;
        height: 58vw;
        right: -20vw;
        bottom: -24vw;
        background: radial-gradient(
          circle at 52% 48%,
          rgba(196, 154, 56, 0.22) 0%,
          rgba(176, 138, 48, 0.09) 44%,
          transparent 72%
        );
        animation: heoBrassBreathe 36s ease-in-out infinite alternate;
      }
      html.dark .heo-ui17-glow-copper,
      html[data-theme='dark'] .heo-ui17-glow-copper {
        background: radial-gradient(
          circle at 48% 52%,
          rgba(184, 92, 50, 0.28) 0%,
          rgba(118, 64, 42, 0.13) 38%,
          rgba(72, 46, 36, 0.04) 60%,
          transparent 74%
        );
      }
      html.dark .heo-ui17-glow-brass,
      html[data-theme='dark'] .heo-ui17-glow-brass {
        background: radial-gradient(
          circle at 52% 48%,
          rgba(196, 158, 60, 0.23) 0%,
          rgba(108, 88, 38, 0.10) 40%,
          rgba(64, 54, 28, 0.03) 62%,
          transparent 75%
        );
      }
      .heo-ui17-grid {
        position: absolute;
        inset: 0;
        background-image: linear-gradient(to right, var(--heo-grid-line) 1px, transparent 1px),
          linear-gradient(to bottom, var(--heo-grid-line) 1px, transparent 1px);
        background-size: 46px 46px;
        -webkit-mask-image: radial-gradient(ellipse 96% 92% at 50% 48%, #000 58%, rgba(0, 0, 0, 0.30) 100%);
        mask-image: radial-gradient(ellipse 96% 92% at 50% 48%, #000 58%, rgba(0, 0, 0, 0.30) 100%);
        transition: opacity 0.35s ease;
      }
      .heo-ui17-grain {
        position: absolute;
        inset: 0;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
        background-size: 180px 180px;
      }
      @keyframes heoCopperBreathe {
        0% { transform: translate3d(0, 0, 0) scale(1); }
        100% { transform: translate3d(2vw, 5vh, 0) scale(1.04); }
      }
      @keyframes heoBrassBreathe {
        0% { transform: translate3d(0, 0, 0) scale(1); }
        100% { transform: translate3d(-3vw, -5vh, 0) scale(1.05); }
      }

      /* 文章页收敛：背景降噪，正文与视频独占视觉重心 */
      body.heo-is-article .heo-ui17-glow {
        opacity: 0.24;
      }
      body.heo-is-article .heo-ui17-grid {
        opacity: 0.26;
      }

      /* 影院关灯模式 */
      body.heo-cinema-mode #nav,
      body.heo-cinema-mode #sideRight,
      body.heo-cinema-mode footer,
      body.heo-cinema-mode #post-bg {
        opacity: 0.25;
        transition: opacity 0.28s ease;
      }
      body.heo-cinema-mode .heo-ui17-glow,
      body.heo-cinema-mode .heo-ui17-grid {
        opacity: 0.08;
      }

      /* 顶部细线阅读进度条 */
      .heo-read-progress {
        position: fixed;
        top: 63px;
        left: 0;
        height: 2px;
        z-index: 45;
        background: linear-gradient(90deg, var(--heo-accent), #b86736);
        pointer-events: none;
        transition: width 0.12s ease-out;
      }

      /* 字体分工：列表与 UI 无衬线，品牌名与文章标题衬线 */
      #theme-heo .heo-serif {
        font-family: var(--heo-font-serif);
        letter-spacing: -0.01em;
      }
      #theme-heo .heo-sans {
        font-family: var(--heo-font-sans);
        letter-spacing: -0.015em;
      }

      /* 主题提示脉冲（当用户未选主题却点了二级专题引导条） */
      @keyframes heoThemePulse {
        0% { box-shadow: 0 0 0 0 rgba(218, 181, 90, 0.55); border-color: var(--heo-accent); }
        100% { box-shadow: 0 0 0 8px rgba(218, 181, 90, 0); border-color: var(--heo-border); }
      }
      .heo-theme-pulse {
        animation: heoThemePulse 0.85s ease-out;
      }

      /* 文章沉浸式阅读容器与嵌入视频影院衬框 */
      #theme-heo .heo-article-sheet {
        background: var(--heo-surface-solid);
        border: 1px solid var(--heo-border);
        box-shadow: var(--heo-shadow-xs);
        color: var(--heo-ink-prose);
      }
      #theme-heo #notion-article {
        max-width: 720px;
        margin-left: auto;
        margin-right: auto;
      }
      #theme-heo #notion-article,
      #theme-heo #notion-article .notion {
        font-size: 16.8px;
        line-height: 1.92;
        color: var(--heo-ink-prose);
        --fg-color: var(--heo-ink-prose);
      }
      .heo-touchme-card .flip-card-front,
      .heo-touchme-card .flip-card-back {
        background: var(--heo-infocard-bg);
        border-color: var(--heo-border-strong);
        color: #f5f0e6;
      }
      .heo-hover-accent-text:hover,
      .group:hover .heo-group-hover-accent-text {
        color: var(--heo-accent-text) !important;
      }
      .heo-hover-accent-border:hover {
        border-color: var(--heo-accent-border) !important;
      }
      .heo-hover-accent-bg:hover {
        background: var(--heo-accent) !important;
        border-color: var(--heo-accent) !important;
        color: var(--heo-btn-on-accent) !important;
      }
      .heo-hover-accent-bg:hover .heo-pill-count {
        background: var(--heo-btn-on-accent) !important;
        color: var(--heo-accent-text) !important;
      }
      .heo-accent-btn {
        background: var(--heo-accent);
        color: var(--heo-btn-on-accent);
      }
      .heo-accent-btn:hover {
        background: var(--heo-accent-hover);
      }
      #theme-heo .heo-resource-icon-plate {
        isolation: isolate;
        background: var(--heo-icon-plate-bg);
        border-color: var(--heo-icon-plate-border);
        box-shadow: var(--heo-icon-plate-shadow);
      }
      #theme-heo .heo-resource-icon-img {
        mix-blend-mode: multiply;
      }
      #theme-heo .heo-report-cover-stage {
        background: var(--heo-surface-subtle);
        border-color: var(--heo-border);
      }
      #theme-heo .heo-report-booklet-frame {
        background: #ffffff;
        border: 1px solid rgba(34, 28, 18, 0.12);
        box-shadow: 0 6px 18px -6px rgba(0, 0, 0, 0.28);
      }
      html.dark #theme-heo .heo-report-booklet-frame,
      html[data-theme='dark'] #theme-heo .heo-report-booklet-frame {
        border-color: rgba(255, 255, 255, 0.14);
        box-shadow: 0 8px 22px -6px rgba(0, 0, 0, 0.58);
      }
      #theme-heo #notion-article h1,
      #theme-heo #notion-article h2,
      #theme-heo #notion-article h3 {
        font-family: var(--heo-font-serif);
        color: var(--heo-ink);
      }
      #theme-heo #notion-article p {
        color: var(--heo-ink-prose);
      }
      #theme-heo .notion-asset-wrapper-video,
      #theme-heo .notion-asset-wrapper-embed,
      #theme-heo #notion-article iframe,
      #theme-heo #notion-article video {
        border-radius: 12px;
        overflow: hidden;
        background: #0f1012;
        border: 1px solid rgba(32, 26, 18, 0.22);
        box-shadow: 0 14px 34px -14px rgba(0, 0, 0, 0.36);
      }
      html.dark #theme-heo .notion-asset-wrapper-video,
      html.dark #theme-heo .notion-asset-wrapper-embed,
      html.dark #theme-heo #notion-article iframe,
      html.dark #theme-heo #notion-article video {
        border-color: rgba(218, 181, 90, 0.22);
        box-shadow: 0 18px 40px -14px rgba(0, 0, 0, 0.65);
      }

      /* ui17 深色模式下 Notion callout / quote 融入中性石墨灰，覆盖 styles/notion.css 蓝紫色 */
      html.dark #theme-heo .notion-callout,
      html[data-theme='dark'] #theme-heo .notion-callout {
        background: var(--heo-surface-soft) !important;
        border: 1px solid var(--heo-border) !important;
        color: var(--heo-ink-prose) !important;
        border-radius: 10px;
      }
      html.dark #theme-heo .notion-callout .notion-callout-text,
      html.dark #theme-heo .notion-callout .notion-text,
      html[data-theme='dark'] #theme-heo .notion-callout .notion-callout-text,
      html[data-theme='dark'] #theme-heo .notion-callout .notion-text {
        color: var(--heo-ink-prose) !important;
      }
      html.dark #theme-heo .notion-quote,
      html[data-theme='dark'] #theme-heo .notion-quote {
        background: var(--heo-surface-soft) !important;
        border-color: var(--heo-border) !important;
        border-left-color: var(--heo-accent) !important;
        color: var(--heo-ink-prose) !important;
      }

      /* ui17 文章内 Notion 表格：横向滚动不裁切、单元格顶对齐、昼夜清晰对比 */
      #theme-heo #notion-article .notion-simple-table {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        -webkit-overflow-scrolling: touch;
        border-collapse: collapse;
        margin: 1.25rem 0;
        border: 1px solid var(--heo-border) !important;
        border-radius: 10px;
      }
      #theme-heo #notion-article .notion-simple-table tbody,
      #theme-heo #notion-article .notion-simple-table thead {
        display: table !important;
        width: 100% !important;
        min-width: 100% !important;
        border-collapse: collapse;
      }
      #theme-heo #notion-article .notion-simple-table tr {
        display: table-row !important;
      }
      #theme-heo #notion-article .notion-simple-table th,
      #theme-heo #notion-article .notion-simple-table td {
        display: table-cell !important;
        vertical-align: top !important;
        white-space: normal !important;
        word-break: break-word;
        min-width: 96px;
        max-width: 240px;
        padding: 10px 12px !important;
        border: 1px solid var(--heo-border) !important;
        color: var(--heo-ink-prose);
        font-size: 13.5px;
        line-height: 1.65;
        background: var(--heo-surface-solid);
      }
      #theme-heo #notion-article .notion-simple-table tr:first-child td,
      #theme-heo #notion-article .notion-simple-table th,
      #theme-heo #notion-article .notion-simple-table-header {
        background: var(--heo-surface-subtle) !important;
        color: var(--heo-ink) !important;
        font-weight: 600;
      }
      #theme-heo #notion-article .notion-inline-code {
        background: var(--heo-surface-subtle);
        color: var(--heo-accent-text);
      }

      /* 公告栏中的字体固定白色 */
      #theme-heo #announcement-content .notion {
        color: #f5f0e6;
      }

      ::-webkit-scrollbar-thumb {
        background: rgba(144, 143, 138, 0.42);
        border-radius: 8px;
        cursor: pointer;
      }
      ::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }

      #more {
        white-space: nowrap;
      }

      .today-card-cover {
        -webkit-mask-image: linear-gradient(to top, transparent 5%, black 70%);
        mask-image: linear-gradient(to top, transparent 5%, black 70%);
      }

      .recent-top-post-group::-webkit-scrollbar,
      .scroll-hidden::-webkit-scrollbar {
        display: none;
      }

      * {
        box-sizing: border-box;
      }

      .tags-group-wrapper {
        animation: rowup 60s linear infinite;
      }
      @keyframes rowup {
        0% { transform: translateX(0%); }
        100% { transform: translateX(-50%); }
      }

      @media (prefers-reduced-motion: reduce) {
        .heo-ui17-glow {
          animation: none !important;
        }
      }
    `}</style>
  )
}

export { Style }
