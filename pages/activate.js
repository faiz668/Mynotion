import React, { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import {
  IconCheck,
  IconSparkles,
  IconBrandChrome,
  IconHelpCircle,
  IconWorld,
  IconChevronDown,
  IconCopy,
  IconAlertCircle
} from '@tabler/icons-react'

const CHROME_STORE_URL =
  process.env.NEXT_PUBLIC_CHROME_STORE_URL ||
  'https://chromewebstore.google.com'

const EXTENSION_NAME = 'Clipper:one 2 notion'

const LOCALES = [
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'pt', label: 'Português' }
]

const I18N = {
  'zh-CN': {
    pageTitle: 'Notion Clipper - 支付成功与使用指南',
    title: '🎉 支付成功！',
    subtitle: '感谢您支持 Notion 智能剪藏。系统已通过云端为您全自动开通会员权限，无需任何手动激活码。',
    extReadyTitle: '✨ 剪藏插件已就绪',
    extReadyDesc: '已成功连接当前浏览器的 Notion 账号，会员权益已自动点亮！',
    boundAccount: '绑定账号：',
    inviteCode: '专属邀请码：',
    statusReady: '✅ 权限已开通，随时可用',
    canUseAllFeatures: '可以继续使用剪藏所有功能',
    canUseAllFeaturesDesc: '您的会员权益已与当前 Notion 账号深度绑定，在任意网页唤起插件即可畅享全套剪藏能力。',
    guideTitle: '只需两步，立即开启剪藏体验',
    noCodeNoticeTitle: '未检测到专属码？',
    noCodeNoticeDesc: '请在 Chrome 应用商店搜索扩展：',
    copyBtn: '复制名称',
    copiedText: '已复制',
    step1Title: '第 1 步：安装浏览器插件',
    step1Desc: '在应用商店搜索扩展「Clipper:one 2 notion」或点击下方按钮直接安装（支持 Chrome / Edge / Brave 等 Chromium 浏览器）。',
    installBtn: '前往 Chrome 应用商店安装',
    step2Title: '第 2 步：打开任意网页即可直接使用',
    step2Desc: '在当前浏览器登录 Notion 后，打开任意网页唤起剪藏插件，系统将自动识别账号并秒级点亮权益。',
    tipTitle: '温馨提示',
    tipDesc: '若在极少数情况下打开插件未立即同步，只需在插件弹窗界面点击「刷新」按钮即可秒级生效。',
    support: '遇到问题？官方支持：',
    footer: 'Notion 智能剪藏 (Notion Clipper) · 官方授权与履约中心'
  },
  'zh-TW': {
    pageTitle: 'Notion Clipper - 支付成功與使用指南',
    title: '🎉 支付成功！',
    subtitle: '感謝您支持 Notion 智能剪藏。系統已透過雲端為您全自動開通會員權限，無需任何手動啟用碼。',
    extReadyTitle: '✨ 剪藏外掛已就緒',
    extReadyDesc: '已成功連接當前瀏覽器的 Notion 帳號，會員權益已自動點亮！',
    boundAccount: '綁定帳號：',
    inviteCode: '專屬邀請碼：',
    statusReady: '✅ 權限已開通，隨時可用',
    canUseAllFeatures: '可以繼續使用剪藏所有功能',
    canUseAllFeaturesDesc: '您的會員權益已與當前 Notion 帳號深度綁定，在任意網頁喚起外掛即可暢享全套剪藏功能。',
    guideTitle: '只需兩步，立即開啟剪藏體驗',
    noCodeNoticeTitle: '未檢測到專屬碼？',
    noCodeNoticeDesc: '請在 Chrome 應用商店搜尋擴充功能：',
    copyBtn: '複製名稱',
    copiedText: '已複製',
    step1Title: '第 1 步：安裝瀏覽器外掛',
    step1Desc: '在應用商店搜尋擴充功能「Clipper:one 2 notion」或點擊下方按鈕直接安裝（支援 Chrome / Edge / Brave 等 Chromium 瀏覽器）。',
    installBtn: '前往 Chrome 應用商店安裝',
    step2Title: '第 2 步：打開任意網頁即可直接使用',
    step2Desc: '在當前瀏覽器登入 Notion 後，打開任意網頁喚起剪藏外掛，系統將自動識別帳號並秒級點亮權益。',
    tipTitle: '溫馨提示',
    tipDesc: '若在極少數情況下打開外掛未立即同步，只需在外掛彈窗界面點擊「重新整理」按鈕即可秒級生效。',
    support: '遇到問題？官方支援：',
    footer: 'Notion 智能剪藏 (Notion Clipper) · 官方授權與履約中心'
  },
  en: {
    pageTitle: 'Notion Clipper - Payment Successful & Getting Started',
    title: '🎉 Payment Successful!',
    subtitle: 'Thank you for supporting Notion Clipper. Your membership is automatically activated via cloud sync—no manual codes needed.',
    extReadyTitle: '✨ Extension Ready',
    extReadyDesc: 'Your browser Notion account has been detected and your Pro access is ready to use!',
    boundAccount: 'Account:',
    inviteCode: 'Invite Code:',
    statusReady: '✅ Active & Ready to use',
    canUseAllFeatures: 'You can continue using all clipping features',
    canUseAllFeaturesDesc: 'Your Pro access is now linked to your Notion account. Simply open the extension on any page to clip seamlessly.',
    guideTitle: 'Two Simple Steps to Get Started',
    noCodeNoticeTitle: 'Exclusive code not detected?',
    noCodeNoticeDesc: 'Please search the Chrome Web Store for:',
    copyBtn: 'Copy Name',
    copiedText: 'Copied',
    step1Title: 'Step 1: Install the Extension',
    step1Desc: 'Search for "Clipper:one 2 notion" in the store or click below to install directly (supports Chrome, Edge, Brave, etc.).',
    installBtn: 'Install from Chrome Web Store',
    step2Title: 'Step 2: Start Clipping on Any Web Page',
    step2Desc: 'Ensure you are logged into Notion in your browser, then open the extension on any page—your Pro access is already activated.',
    tipTitle: 'Quick Tip',
    tipDesc: 'If your Pro status does not display immediately, simply click the "Refresh" button inside the extension panel.',
    support: 'Need help? Contact support:',
    footer: 'Notion Clipper · Official License & Fulfillment Center'
  },
  ja: {
    pageTitle: 'Notion Clipper - お支払いが完了しました・ご利用ガイド',
    title: '🎉 お支払いが完了しました！',
    subtitle: 'Notion Clipper をご利用いただきありがとうございます。クラウド同期によりプロ機能が自動的に有効化されました。アクティベーションコードの入力は不要です。',
    extReadyTitle: '✨ 拡張機能の準備完了',
    extReadyDesc: '現在のブラウザの Notion アカウントを認識しました。プロ機能が自動的に有効化されています！',
    boundAccount: '連携アカウント：',
    inviteCode: '専用招待コード：',
    statusReady: '✅ 認証完了・いつでもご利用可能',
    canUseAllFeatures: 'すべてのクリッパー機能をご利用いただけます',
    canUseAllFeaturesDesc: 'Notion アカウントにプロ権限が紐づけられました。任意の Web ページで拡張機能を開いてすぐにクリップできます。',
    guideTitle: '2つのステップで今すぐ始める',
    noCodeNoticeTitle: '専用コードが検出されませんか？',
    noCodeNoticeDesc: 'Chrome ウェブストアで以下の拡張機能を検索してください：',
    copyBtn: '名前をコピー',
    copiedText: 'コピー済み',
    step1Title: 'ステップ 1：拡張機能をインストール',
    step1Desc: 'Chrome ウェブストアで「Clipper:one 2 notion」を検索するか、下のボタンをクリックして直接インストールしてください（Chrome / Edge / Brave 対応）。',
    installBtn: 'Chrome ウェブストアからインストール',
    step2Title: 'ステップ 2：任意のウェブページで今すぐ利用開始',
    step2Desc: 'ブラウザで Notion にログインした状態で任意のページを開いて拡張機能を起動すると、アカウントが自動認識され即座に有効化されます。',
    tipTitle: 'ヒント',
    tipDesc: '万が一ステータスが即座に反映されない場合は、拡張機能パネル内の「更新」ボタンをクリックしてください。',
    support: 'ご不明な点がありますか？サポート：',
    footer: 'Notion Clipper · 公式ライセンス・フルフィルメントセンター'
  },
  ko: {
    pageTitle: 'Notion Clipper - 결제 완료 및 사용 안내',
    title: '🎉 결제가 완료되었습니다!',
    subtitle: 'Notion Clipper를 이용해 주셔서 감사합니다. 클라우드 동기화를 통해 프로 멤버십이 자동 활성화되었습니다. 별도의 등록 코드가 필요 없습니다.',
    extReadyTitle: '✨ 확장 프로그램 준비 완료',
    extReadyDesc: '현재 브라우저의 Notion 계정이 인식되었으며, 프로 기능이 즉시 활성화되었습니다!',
    boundAccount: '연동 계정:',
    inviteCode: '전용 초대 코드:',
    statusReady: '✅ 활성화 완료 · 언제든 사용 가능',
    canUseAllFeatures: '모든 스크랩 기능을 계속 이용하실 수 있습니다',
    canUseAllFeaturesDesc: '프로 권한이 현재 Notion 계정에 성공적으로 연결되었습니다. 웹페이지 어디서든 확장 프로그램을 열어 자유롭게 스크랩하세요.',
    guideTitle: '간단한 두 단계로 바로 시작하기',
    noCodeNoticeTitle: '전용 코드가 감지되지 않았나요?',
    noCodeNoticeDesc: 'Chrome 웹 스토어에서 다음 확장 프로그램을 검색해 주세요:',
    copyBtn: '이름 복사',
    copiedText: '복사됨',
    step1Title: '1단계: 확장 프로그램 설치',
    step1Desc: '스토어에서 "Clipper:one 2 notion"을 검색하거나 아래 버튼을 클릭하여 설치하세요 (Chrome, Edge, Brave 지원).',
    installBtn: 'Chrome 웹 스토어에서 설치',
    step2Title: '2단계: 모든 웹페이지에서 즉시 사용 가능',
    step2Desc: '브라우저에서 Notion에 로그인한 후 아무 웹페이지에서 확장 프로그램을 실행하면 계정이 자동 감지되어 즉시 활성화됩니다.',
    tipTitle: '안내',
    tipDesc: '만약 프로 권한이 즉시 표시되지 않는다면, 확장 프로그램 패널 내 "새로고침" 버튼을 클릭해 주세요.',
    support: '도움이 필요하신가요? 고객지원:',
    footer: 'Notion Clipper · 공식 라이선스 및 결제 지원 센터'
  },
  pt: {
    pageTitle: 'Notion Clipper - Pagamento Concluído e Primeiros Passos',
    title: '🎉 Pagamento Concluído!',
    subtitle: 'Obrigado por apoiar o Notion Clipper. Sua assinatura foi ativada automaticamente pela nuvem—sem necessidade de códigos manuais.',
    extReadyTitle: '✨ Extensão Pronta',
    extReadyDesc: 'A conta do Notion no navegador foi detectada e seu acesso Pro está liberado!',
    boundAccount: 'Conta vinculada:',
    inviteCode: 'Código exclusivo:',
    statusReady: '✅ Ativo e pronto para uso',
    canUseAllFeatures: 'Você pode continuar usando todos os recursos de captura',
    canUseAllFeaturesDesc: 'Seu acesso Pro foi vinculado à sua conta do Notion. Abra a extensão em qualquer página para começar a capturar.',
    guideTitle: 'Apenas 2 passos para começar',
    noCodeNoticeTitle: 'Código exclusivo não detectado?',
    noCodeNoticeDesc: 'Pesquise na Chrome Web Store pela extensão:',
    copyBtn: 'Copiar nome',
    copiedText: 'Copiado',
    step1Title: 'Passo 1: Instalar a extensão',
    step1Desc: 'Pesquise "Clipper:one 2 notion" na loja ou clique abaixo para instalar diretamente (compatível com Chrome, Edge, Brave, etc.).',
    installBtn: 'Instalar pela Chrome Web Store',
    step2Title: 'Passo 2: Comece a capturar em qualquer página',
    step2Desc: 'Certifique-se de estar conectado ao Notion no navegador e abra a extensão em qualquer página—seu acesso Pro será liberado na hora.',
    tipTitle: 'Dica',
    tipDesc: 'Se o status Pro não aparecer imediatamente, basta clicar no botão "Atualizar" no painel da extensão.',
    support: 'Precisa de ajuda? Suporte:',
    footer: 'Notion Clipper · Centro Oficial de Licenciamento'
  }
}

// 语言标准化助手
function normalizeLocale(input) {
  if (!input) return 'zh-CN'
  const lower = input.toLowerCase()
  if (lower === 'zh-tw' || lower === 'zh-hk') return 'zh-TW'
  if (lower.startsWith('zh')) return 'zh-CN'
  if (lower.startsWith('en')) return 'en'
  if (lower.startsWith('ja')) return 'ja'
  if (lower.startsWith('ko')) return 'ko'
  if (lower.startsWith('pt')) return 'pt'
  return 'zh-CN'
}

export default function ActivatePage() {
  const router = useRouter()
  const { isReady, query } = router

  // 语言状态与检测
  const [lang, setLang] = useState('zh-CN')
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [extensionData, setExtensionData] = useState(null)
  const langMenuRef = useRef(null)

  useEffect(() => {
    if (!isReady) return
    if (query?.lang) {
      setLang(normalizeLocale(query.lang))
    } else if (typeof navigator !== 'undefined' && navigator.language) {
      setLang(normalizeLocale(navigator.language))
    }
  }, [isReady, query?.lang])

  // 点击外部关闭语言菜单
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setIsLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    let isMounted = true

    // 1. 监听来自 Chrome 扩展的 window.postMessage 握手广播
    const handleMessage = (event) => {
      if (!event || !event.data) return
      if (typeof window !== 'undefined') {
        if (event.source && event.source !== window) return
        if (event.origin && window.location?.origin && event.origin !== window.location.origin) return
      }
      const data = event.data

      if (data.source === 'ONE2NOTION_EXTENSION' && (data.type === 'IDENTITY_BROADCAST' || data.type === 'PONG')) {
        const payload = data.data || {}
        if (!isMounted) return

        if (payload.installed && payload.isLoggedIn && payload.uid) {
          setExtensionData(payload)
          // 收到有效握手回执，立即清理后续重试定时器，避免高频并发
          clearTimeout(timer1)
          clearTimeout(timer2)
          clearTimeout(timer3)
        }
      }
    }

    window.addEventListener('message', handleMessage)

    // 2. 主动向窗口广播 PING 与 PAYMENT_SUCCESS 指令（精准契合 bridgeProvider 规范，触发扩展本地强制刷新授权）
    const broadcastHandshake = () => {
      try {
        window.postMessage({ source: 'ONE2NOTION_CASHIER', type: 'PING' }, '*')
        window.postMessage({ source: 'ONE2NOTION_CASHIER', type: 'PAYMENT_SUCCESS' }, '*')
      } catch (_) {}
    }

    broadcastHandshake()
    const timer1 = setTimeout(broadcastHandshake, 300)
    const timer2 = setTimeout(broadcastHandshake, 800)
    const timer3 = setTimeout(broadcastHandshake, 1500)

    return () => {
      isMounted = false
      window.removeEventListener('message', handleMessage)
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [])

  const t = I18N[lang] || I18N['zh-CN']
  const currentLocaleObj = LOCALES.find((l) => l.code === lang) || LOCALES[0]

  // 是否已绑定邮箱与专属码
  const hasBoundCode = Boolean(extensionData?.userCode)

  const handleCopyName = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(EXTENSION_NAME)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (_) {}
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#121214] text-[#1D1D1F] dark:text-[#F5F5F7] flex flex-col justify-center items-center px-4 py-12 font-sans selection:bg-blue-500 selection:text-white relative">
      <Head>
        <title>{t.pageTitle}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      {/* 顶部多语言下拉切换 */}
      <div className="absolute top-6 right-6 z-20" ref={langMenuRef}>
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsLangMenuOpen((prev) => !prev)}
            aria-label="Language selector"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-zinc-800/80 backdrop-blur-md border border-black/10 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-zinc-700 transition-all shadow-sm cursor-pointer"
          >
            <IconWorld size={14} className="text-gray-500 dark:text-gray-400" />
            <span>{currentLocaleObj.label}</span>
            <IconChevronDown size={12} className={`transition-transform duration-200 ${isLangMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isLangMenuOpen && (
            <div className="absolute right-0 mt-2 w-36 py-1 bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl shadow-xl z-30 animate-in fade-in zoom-in-95 duration-150">
              {LOCALES.map((locale) => (
                <button
                  key={locale.code}
                  type="button"
                  onClick={() => {
                    setLang(locale.code)
                    setIsLangMenuOpen(false)
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors ${
                    lang === locale.code
                      ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-950/30'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span>{locale.label}</span>
                  {lang === locale.code && <IconCheck size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-[#1E1E20] border border-black/[0.08] dark:border-white/[0.08] rounded-3xl shadow-xl p-8 sm:p-10 flex flex-col items-center text-center relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* 背景氛围渐变 */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-36 bg-blue-500/10 blur-3xl pointer-events-none rounded-full" />

        {/* 顶部醒目成功徽章 */}
        <div className="w-16 h-16 rounded-2xl bg-green-500/10 text-green-500 flex items-center justify-center mb-5 ring-8 ring-green-500/5">
          <IconCheck size={36} stroke={2.5} />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold mb-2 tracking-tight">
          {t.title}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed max-w-md">
          {t.subtitle}
        </p>

        {/* 场景 A：已绑定邮箱与专属码 -> 直接展示权益已开通，可以继续使用剪藏所有功能，无需按钮 */}
        {hasBoundCode ? (
          <div className="w-full flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-full bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-2xl p-5 mb-4 text-left text-xs space-y-2">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold mb-1">
                <IconSparkles size={16} />
                <span>{t.extReadyTitle}</span>
              </div>
              <div className="flex justify-between items-center text-gray-600 dark:text-gray-300">
                <span>{t.boundAccount}</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100 truncate max-w-[200px]">
                  {extensionData?.email || extensionData?.uid}
                </span>
              </div>
              <div className="flex justify-between items-center text-gray-600 dark:text-gray-300">
                <span>{t.inviteCode}</span>
                <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  {extensionData.userCode}
                </span>
              </div>
              <div className="pt-1 text-green-600 dark:text-green-400 font-medium">
                {t.statusReady}
              </div>
            </div>

            {/* 核心改动：无需前往 Notion 按钮，直接说明可以继续使用剪藏所有功能 */}
            <div className="w-full p-4 rounded-2xl bg-green-50/80 dark:bg-green-950/20 border border-green-200 dark:border-green-900/40 text-left">
              <div className="flex items-center gap-2 text-green-700 dark:text-green-300 font-semibold text-sm">
                <IconCheck size={18} stroke={2.5} className="shrink-0" />
                <span>{t.canUseAllFeatures}</span>
              </div>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 pl-6 leading-relaxed">
                {t.canUseAllFeaturesDesc}
              </p>
            </div>
          </div>
        ) : (
          /* 场景 B：未显示专属码（未连接插件或未检测到码） -> 醒目提示搜索扩展 Clipper:one 2 notion 并引导安装 */
          <div className="w-full flex flex-col items-center">
            {/* 未检测到专属码提示条 */}
            <div className="w-full mb-5 p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 text-left text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-200">
                <IconAlertCircle size={17} className="shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{t.noCodeNoticeTitle}</span>
              </div>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed pl-6">
                {t.noCodeNoticeDesc}
              </p>
              <div className="ml-6 flex items-center justify-between gap-2 bg-white dark:bg-black/30 border border-amber-300/60 dark:border-amber-800/40 rounded-xl px-3 py-2">
                <span className="font-mono font-bold text-gray-900 dark:text-gray-100 text-sm tracking-wide select-all">
                  {EXTENSION_NAME}
                </span>
                <button
                  type="button"
                  onClick={handleCopyName}
                  className="shrink-0 text-xs px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-800/60 text-amber-800 dark:text-amber-200 transition-colors flex items-center gap-1 cursor-pointer font-medium"
                >
                  <IconCopy size={13} />
                  <span>{copied ? t.copiedText : t.copyBtn}</span>
                </button>
              </div>
            </div>

            {/* 2 步极简新手指南 */}
            <div className="w-full bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 mb-6 text-left text-xs space-y-4">
              <div className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                {t.guideTitle}
              </div>

              {/* 步骤 1 */}
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400 flex items-center justify-center shrink-0 font-bold text-xs">
                  1
                </span>
                <div className="flex-1 space-y-1">
                  <div className="font-semibold text-gray-800 dark:text-gray-200">
                    {t.step1Title}
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                    {t.step1Desc}
                  </p>
                </div>
              </div>

              {/* 步骤 2 */}
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400 flex items-center justify-center shrink-0 font-bold text-xs">
                  2
                </span>
                <div className="flex-1 space-y-1">
                  <div className="font-semibold text-gray-800 dark:text-gray-200">
                    {t.step2Title}
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                    {t.step2Desc}
                  </p>
                </div>
              </div>
            </div>

            <Link
              href={CHROME_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <IconBrandChrome size={20} stroke={2} />
              <span>{t.installBtn}</span>
            </Link>
          </div>
        )}

        {/* 底部温馨提示与支持 */}
        <div className="w-full mt-6 pt-5 border-t border-gray-100 dark:border-gray-800/80 text-left text-xs space-y-2">
          <div className="flex items-start gap-2 text-gray-500 dark:text-gray-400">
            <IconHelpCircle size={15} className="shrink-0 mt-0.5 text-blue-500" />
            <span>
              <strong>{t.tipTitle}：</strong>
              {t.tipDesc}
            </span>
          </div>
          <div className="text-gray-400 dark:text-gray-500 pl-6 text-[11px]">
            {t.support}{' '}
            <a href="mailto:support@one2agi.com" className="text-blue-500 hover:underline">
              support@one2agi.com
            </a>
          </div>
        </div>
      </div>

      <p className="mt-8 text-xs text-gray-400 dark:text-gray-500 text-center">
        {t.footer}
      </p>
    </div>
  )
}
