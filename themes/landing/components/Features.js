'use client'

import { useState } from 'react'
import { useRouter } from 'next/router'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import ImageLightbox from './ImageLightbox'
import {
  checkIsEnglish,
  resolveLandingLocale,
  getLandingTranslations,
  getMultiLangText
} from '../utils/i18n'

export default function Features() {
  const [activeImage, setActiveImage] = useState(null)
  const router = useRouter()
  const currentLocale = resolveLandingLocale(router)
  const isEn = checkIsEnglish(router)
  const t = getLandingTranslations(currentLocale)
  const tFeat = t?.features || {}

  const openLightbox = (src, alt) => {
    setActiveImage({ src, alt })
  }

  const closeLightbox = () => {
    setActiveImage(null)
  }

  const getText = (key, keyEn, fallbackVal) => getMultiLangText(currentLocale, key, keyEn, fallbackVal)

  const previewText = tFeat?.preview || ({
    'zh-CN': '预览',
    'zh-TW': '預覽',
    en: 'Preview',
    ja: 'プレビュー',
    ko: '미리보기',
    pt: 'Visualizar'
  }[currentLocale] || (isEn ? 'Preview' : '预览'))

  const getUiText = (key) => {
    const dict = {
      emailThreadToggle: {
        'zh-CN': '3 层 Toggle 折叠树',
        'zh-TW': '3 層 Toggle 折疊樹',
        en: '3-Tier Toggle Thread',
        ja: '3階層トグル展開',
        ko: '3단계 토글 펼침',
        pt: 'Toggle em 3 Níveis'
      },
      emailThreadLightbox: {
        'zh-CN': '邮箱多轮对话 3 层 Toggle 折叠展开',
        'zh-TW': '信箱多輪對話 3 層 Toggle 折疊展開',
        en: 'Email 3-Tier Toggle Thread',
        ja: 'メール会話 3階層トグル展開',
        ko: '이메일 대화 3단계 토글 펼침',
        pt: 'Conversas de e-mail com toggles em 3 níveis'
      },
      pdfEmbed: {
        'zh-CN': '发票 PDF 嵌入',
        'zh-TW': '發票 PDF 嵌入',
        en: 'PDF Embed',
        ja: '領収書 PDF 埋め込み',
        ko: '영수증 PDF 임베드',
        pt: 'Fatura em PDF'
      },
      pdfEmbedLightbox: {
        'zh-CN': '电子发票 PDF 嵌入',
        'zh-TW': '電子發票 PDF 嵌入',
        en: 'Invoice PDF Embed',
        ja: '電子領収書 PDF 埋め込み',
        ko: '전자 영수증 PDF 임베드',
        pt: 'Fatura Eletrônica em PDF'
      },
      cleanLayout: {
        'zh-CN': '优雅排版',
        'zh-TW': '優雅排版',
        en: 'Clean Layout',
        ja: 'クリーンレイアウト',
        ko: '깔끔한 레이아웃',
        pt: 'Layout Limpo'
      },
      cleanLayoutLightbox: {
        'zh-CN': '邮件优雅归档',
        'zh-TW': '郵件優雅歸檔',
        en: 'Clean Email Archive',
        ja: 'メールのスマートアーカイブ',
        ko: '이메일 정리 보관',
        pt: 'Arquivo Limpo de E-mails'
      },
      canvasStudioTitle: {
        'zh-CN': '内置画板无需切外置工具：',
        'zh-TW': '內建畫板無需切外置工具：',
        en: 'Built-in Canvas Studio: ',
        ja: '内蔵キャンバス機能：',
        ko: '내장 캔버스 스튜디오: ',
        pt: 'Canvas Studio Integrado: '
      },
      canvasStudioDesc: {
        'zh-CN': '直接框选打标、添加指示箭头与步骤序号。',
        'zh-TW': '直接框選打標、新增指示箭頭與步驟序號。',
        en: 'Directly crop, add red boxes, arrows, and step numbers.',
        ja: '枠線マーキング、矢印や手順番号の追加がその場で可能。',
        ko: '영역 표시, 지시 화살표, 단계별 번호를 즉시 삽입.',
        pt: 'Recorte, desenhe caixas, setas e números de passos diretamente.'
      },
      privacyMosaicTitle: {
        'zh-CN': '敏感隐私一键打码：',
        'zh-TW': '敏感隱私一鍵打碼：',
        en: 'Privacy Mosaic Blur: ',
        ja: 'プライバシー保護モザイク：',
        ko: '민감 정보 모자이크 처리: ',
        pt: 'Desfoque de Privacidade: '
      },
      privacyMosaicDesc: {
        'zh-CN': '账号、金额、个人敏感信息一键模糊脱敏。',
        'zh-TW': '帳號、金額、個人敏感資訊一鍵模糊脫敏。',
        en: 'Instantly blur accounts, balances, and personal information.',
        ja: 'アカウントや金額、個人情報をワンクリックでぼかし脱敏。',
        ko: '계정, 잔액, 개인 정보를 원클릭으로 블러 처리.',
        pt: 'Desfoque contas, saldos e informações pessoais instantaneamente.'
      },
      imageSwapTitle: {
        'zh-CN': '正文图片即时重选替换：',
        'zh-TW': '正文圖片即時重選替換：',
        en: 'Inline Image Swap & Crop: ',
        ja: '本文画像の即時置換・トリミング：',
        ko: '본문 이미지 즉시 교체 및 크롭: ',
        pt: 'Substituição e Corte de Imagens: '
      },
      imageSwapDesc: {
        'zh-CN': '剪藏前随时微调正文插图，入库即最佳排版。',
        'zh-TW': '剪藏前隨時微調正文插圖，入庫即最佳排版。',
        en: 'Re-select, flip, or re-crop any inline article images before saving.',
        ja: '保存前に挿入画像を調整し、最適なレイアウトでNotionへ。',
        ko: '저장 전 본문 이미지를 미세 조정하여 최적의 레이아웃으로 보관.',
        pt: 'Reescolha ou recorte imagens do artigo antes de salvar.'
      },
      canvasMarkupStudio: {
        'zh-CN': '截图标注与隐私马赛克',
        'zh-TW': '截圖標註與隱私馬賽克',
        en: 'Canvas Markup Studio',
        ja: '注釈マークアップ＆モザイク',
        ko: '스크린샷 마크업 & 모자이크',
        pt: 'Markup Studio e Desfoque'
      },
      instantImageReplacement: {
        'zh-CN': '正文原图即时替换',
        'zh-TW': '正文原圖即時替換',
        en: 'Instant Image Replacement',
        ja: '本文画像の即時差し替え',
        ko: '본문 이미지 즉시 교체',
        pt: 'Substituição de Imagem'
      },
      portraitRatio: {
        'zh-CN': '竖图原生比例',
        'zh-TW': '豎圖原生比例',
        en: '3:5 Portrait',
        ja: '3:5 縦長比率',
        ko: '3:5 세로 비율',
        pt: 'Proporção 3:5'
      },
      livePreview: {
        'zh-CN': '无需跳出，剪藏内即改即显',
        'zh-TW': '無需跳出，剪藏內即改即顯',
        en: 'Live preview before save',
        ja: '保存前にリアルタイム確認',
        ko: '저장 전 실시간 미리보기',
        pt: 'Pré-visualização em tempo real'
      },
      s3Upload: {
        'zh-CN': '官方 S3 直传，永久高保真',
        'zh-TW': '官方 S3 直傳，永久高保真',
        en: '100% loss-free S3 upload',
        ja: '公式S3直伝送 · 永久保存',
        ko: '공식 S3 직접 업로드 · 영구 보관',
        pt: 'Upload direto S3 · Permanente'
      },
      videoPlayerTitle: {
        'zh-CN': '页面内直接交互播放：',
        'zh-TW': '頁面內直接互動播放：',
        en: 'In-Notion Interactive Player: ',
        ja: 'Notion内でそのまま再生：',
        ko: 'Notion 내 즉시 재생: ',
        pt: 'Player Interativo no Notion: '
      },
      videoPlayerDesc: {
        'zh-CN': '生成 16:9 原生视频播放块，无需跳出外部网站直接点播。',
        'zh-TW': '生成 16:9 原生影片播放塊，無需跳出外部網站直接點播。',
        en: 'Embedded Video block with 16:9 ratio; no need to open external tabs.',
        ja: '16:9の動画ブロックを生成。別タブを開かずにNotion内で再生。',
        ko: '16:9 영상 블록을 생성하여 외부 탭 없이 Notion에서 직접 재생.',
        pt: 'Bloco de vídeo em 16:9; sem precisar abrir abas externas.'
      },
      videoCoverTitle: {
        'zh-CN': '4K 高清大图设为顶部头图：',
        'zh-TW': '4K 高畫質大圖設為頂部封面：',
        en: 'HD Cover Auto-Extraction: ',
        ja: 'HDカバー画像の自動抽出：',
        ko: '고화질 커버 자동 추출: ',
        pt: 'Extração Automática de Capa HD: '
      },
      videoCoverDesc: {
        'zh-CN': '自动抓取官方高清视频封面，一键同步设为 Notion 页面头图。',
        'zh-TW': '自動抓取官方高畫質影片封面，一鍵同步設為 Notion 頁面封面。',
        en: 'Auto-retrieves full-res video thumbnails and applies as Notion Header Cover.',
        ja: '高解像度の動画サムネイルを取得し、Notionページのカバーに設定。',
        ko: '공식 고화질 썸네일을 가져와 Notion 페이지 커버로 자동 지정.',
        pt: 'Extrai a capa do vídeo e define como cabeçalho da página no Notion.'
      },
      videoEpisodeTitle: {
        'zh-CN': '多集教程分P智能识别：',
        'zh-TW': '多集教學分P智慧識別：',
        en: 'Multi-Part Episode Tracking: ',
        ja: '複数エピソードの自動識別：',
        ko: '시리즈 강의 에피소드 자동 인식: ',
        pt: 'Identificação de Episódios Múltiplos: '
      },
      videoEpisodeDesc: {
        'zh-CN': '自动识别 B站多集教程具体选集，存入 Notion 精准对齐当前分集，系列网课归档整洁不串集。',
        'zh-TW': '自動識別 B站多集教學具體選集，存入 Notion 精準對齊當前分集，系列線上課歸檔整潔不串集。',
        en: 'Automatically locks onto specific tutorial episodes for clean course archiving.',
        ja: 'シリーズ動画の該当エピソードを正確に特定し、整理してNotionに保存。',
        ko: '시리즈 강의의 회차를 정확히 인식하여 정리 보관.',
        pt: 'Bloqueia episódios específicos para manter cursos organizados.'
      },
      videoPlayerBlock: {
        'zh-CN': 'Notion 内嵌可播放视频块',
        'zh-TW': 'Notion 內嵌可播放影片塊',
        en: 'Embedded Video Player',
        ja: 'Notion埋め込み動画プレイヤー',
        ko: 'Notion 임베디드 비디오 플레이어',
        pt: 'Player de Vídeo Integrado no Notion'
      },
      headerCoverCustomizer: {
        'zh-CN': '视频封面智能选取',
        'zh-TW': '影片封面智慧選取',
        en: 'Header Cover Customizer',
        ja: '動画カバー自動設定',
        ko: '동영상 커버 자동 지정',
        pt: 'Capa Automática de Vídeo'
      },
      scenarioDetectionTitle: {
        'zh-CN': '多场景智能探测：',
        'zh-TW': '多場景智慧探測：',
        en: 'Scenario Auto-Detection: ',
        ja: 'マルチシーン自動検出：',
        ko: '시나리오 자동 감지: ',
        pt: 'Detecção Automática de Cenário: '
      },
      scenarioDetectionDesc: {
        'zh-CN': '自动识别文章、视频、邮件、书签与推文，精准匹配最优结构。',
        'zh-TW': '自動識別文章、影片、郵件、書籤與推文，精準匹配最佳結構。',
        en: 'Intelligently identifies articles, videos, emails, bookmarks, and tweets.',
        ja: '記事、動画、メール、ブックマーク、ツイートを識別し最適構造化。',
        ko: '기사, 영상, 이메일, 북마크, 트윗을 자동 분류하여 최적 형태로 저장.',
        pt: 'Identifica artigos, vídeos, e-mails, favoritos e tweets com precisão.'
      },
      scenarioMemoryTitle: {
        'zh-CN': '目标库自动记忆：',
        'zh-TW': '目標庫自動記憶：',
        en: 'Target DB Memory: ',
        ja: 'データベース自動記憶：',
        ko: '대상 데이터베이스 자동 기억: ',
        pt: 'Memória do Banco de Dados: '
      },
      scenarioMemoryDesc: {
        'zh-CN': '每个场景独立记忆上次所选数据库，下次剪藏自动命中。',
        'zh-TW': '每個場景獨立記憶上次所選資料庫，下次剪藏自動命中。',
        en: 'Remembers the database used for each scenario; auto-routes next time.',
        ja: '各シーンごとに保存先DBを記憶し、次回から自動で選択。',
        ko: '각 시나리오별 최근 데이터베이스를 기억하여 다음 저장 시 자동 지정.',
        pt: 'Lembra o banco de dados de cada cenário para roteamento automático.'
      },
      scenarioZeroConfigTitle: {
        'zh-CN': '开箱即用零配置：',
        'zh-TW': '開箱即用零配置：',
        en: 'Zero Config Setup: ',
        ja: '初期設定不要：',
        ko: '설정 없이 즉시 사용: ',
        pt: 'Zero Configuração: '
      },
      scenarioZeroConfigDesc: {
        'zh-CN': '一键智能绑定，无需繁琐设置，小白用户即可上手。',
        'zh-TW': '一鍵智慧綁定，無需繁瑣設定，新手即可輕鬆上手。',
        en: 'One-click smart binding without complex manual configuration.',
        ja: '複雑な設定は不要。ワンクリックで直感的に使い始められます。',
        ko: '복잡한 설정 없이 원클릭으로 쉽게 시작 가능.',
        pt: 'Vinculação inteligente com um clique, sem configurações manuais.'
      },
      autoSceneRouting: {
        'zh-CN': '多场景路由分流',
        'zh-TW': '多場景路由分流',
        en: 'Auto Scene Routing',
        ja: 'シーン別自動ルーティング',
        ko: '시나리오별 자동 라우팅',
        pt: 'Roteamento Automático de Cenários'
      },
      imageReplacePanelDesc: {
        'zh-CN': '鼠标悬浮任意文章配图即可唤出微调面板，入库前自由旋转、裁切或替换高质量图源。',
        'zh-TW': '滑鼠懸浮任意文章配圖即可喚出微調面板，入庫前自由旋轉、裁切或替換高質量圖源。',
        en: 'Hover over any article image to trigger the precision replacement panel. Crop, flip, or re-select before Notion sync.',
        ja: '記事の画像にマウスを合わせるだけで調整パネルを呼び出し。保存前にトリミングや高品質画像への差し替えが可能。',
        ko: '기사 이미지에 마우스를 올리면 미세 조정 패널이 표시됩니다. 저장 전 자유롭게 회전, 자르기 또는 고화질 이미지로 교체할 수 있습니다.',
        pt: 'Passe o mouse sobre qualquer imagem do artigo para abrir o painel de ajuste. Corte, gire ou substitua por imagens em alta resolução antes de salvar.'
      },
      coverSelectDesc: {
        'zh-CN': '剪藏时自由挑选多帧高清视频缩略图，一键同步设为 Notion 顶部头图，看板视图美观整洁。',
        'zh-TW': '剪藏時自由挑選多幀高畫質影片縮略圖，一鍵同步設為 Notion 頂部封面，看板檢視美觀整潔。',
        en: 'Select from full-res video stills or custom cover image. Automatically sets as Notion Header Cover with one click.',
        ja: '動画の高画質サムネイルを自由に選択し、ワンクリックでNotionページのカバーに設定。ボードビューもすっきり整います。',
        ko: '고화질 영상 썸네일을 자유롭게 선택하여 원클릭으로 Notion 페이지 커버로 지정할 수 있어 보드 보기가 깔끔해집니다.',
        pt: 'Selecione miniaturas em alta resolução ou imagens personalizadas e defina como capa da página do Notion com um clique.'
      },
      autoHdRes: {
        'zh-CN': '自动提取 1080P/4K 高清图',
        'zh-TW': '自動提取 1080P/4K 高畫質圖',
        en: 'Auto 1080P/4K resolution',
        ja: '1080P/4K高解像度画像を自動抽出',
        ko: '1080P/4K 고화질 이미지 자동 추출',
        pt: 'Resolução automática 1080P/4K'
      },
      syncNotionCover: {
        'zh-CN': '直传作为页面 Header Cover',
        'zh-TW': '直傳作為頁面 Header Cover',
        en: 'Synced to Notion Page Cover',
        ja: 'Notionページカバーに直接設定',
        ko: 'Notion 페이지 커버로 직접 동기화',
        pt: 'Sincronizado como Capa da Página no Notion'
      },
      smartDatabaseMatching: {
        'zh-CN': '智能数据库匹配',
        'zh-TW': '智慧資料庫匹配',
        en: 'Smart Database Matching',
        ja: 'Notion DBスマートマッチ',
        ko: 'Notion DB 스마트 매칭',
        pt: 'Combinação Inteligente de Banco de Dados'
      }
    }
    return dict[key]?.[currentLocale] || dict[key]?.['en'] || ''
  }

  const getCategoryName = (index) => {
    return tFeat.categories?.[index] || ({
      0: { 'zh-CN': '深度文章与长推文', 'zh-TW': '深度文章與長推文', en: 'Articles & Threads', ja: '記事＆スレッド', ko: '기사 & 스레드', pt: 'Artigos e Threads' },
      1: { 'zh-CN': '邮件与发票归档', 'zh-TW': '郵件與發票歸檔', en: 'Email & Invoices', ja: 'メール＆請求書', ko: '이메일 & 영수증', pt: 'E-mails e Faturas' },
      2: { 'zh-CN': '截图画板与隐私脱敏', 'zh-TW': '截圖畫板與隱私脫敏', en: 'Canvas & Privacy', ja: 'キャンバス＆プライバシー', ko: '캔버스 & 개인정보 보호', pt: 'Canvas e Privacidade' },
      3: { 'zh-CN': '行内划线与原位批注', 'zh-TW': '行內劃線與原位批註', en: 'Inline Highlights', ja: 'ハイライト＆コメント', ko: '하이라이트 & 코멘트', pt: 'Destaques e Comentários' },
      4: { 'zh-CN': '音视频内嵌与高清头图', 'zh-TW': '音影片內嵌與高畫質封面', en: 'Video & Header Cover', ja: '動画＆カバー画像', ko: '동영상 & 커버 이미지', pt: 'Vídeo e Capa' },
      5: { 'zh-CN': '数据库属性双向映射', 'zh-TW': '資料庫屬性雙向映射', en: 'Database Mapping', ja: 'データベース属性マッピング', ko: '데이터베이스 매핑', pt: 'Mapeamento de Banco de Dados' }
    }[index]?.[currentLocale] || tFeat.categories?.[index] || '')
  }

  const featureList = [
    {
      title: getText('LANDING_FEATURE_1_TITLE', 'LANDING_FEATURE_1_TITLE_EN', tFeat.items?.[0]?.title),
      desc: getText('LANDING_FEATURE_1_DESC', 'LANDING_FEATURE_1_DESC_EN', tFeat.items?.[0]?.desc),
      imageKey: 'LANDING_FEATURE_1_IMAGE',
      imageDefault: '/images/one2notion/x-post-clip.webp',
      extraImageKey: 'LANDING_FEATURE_1_IMAGE_EXTRA',
      extraImageDefault: '/images/one2notion/markdown-github-clip.webp',
      badge: getText('LANDING_FEATURE_1_BADGE', 'LANDING_FEATURE_1_BADGE_EN', tFeat.items?.[0]?.badge)
    },
    {
      title: getText('LANDING_FEATURE_2_TITLE', 'LANDING_FEATURE_2_TITLE_EN', tFeat.items?.[1]?.title),
      desc: getText('LANDING_FEATURE_2_DESC', 'LANDING_FEATURE_2_DESC_EN', tFeat.items?.[1]?.desc),
      imageKey: 'LANDING_FEATURE_2_IMAGE',
      imageDefault: '/images/one2notion/email-receipt-pdf.webp',
      extraImageKey: 'LANDING_FEATURE_2_IMAGE_EXTRA',
      extraImageDefault: '/images/one2notion/email-perfect-layout.webp',
      badge: getText('LANDING_FEATURE_2_BADGE', 'LANDING_FEATURE_2_BADGE_EN', tFeat.items?.[1]?.badge)
    },
    {
      title: getText('LANDING_FEATURE_3_TITLE', 'LANDING_FEATURE_3_TITLE_EN', tFeat.items?.[2]?.title),
      desc: getText('LANDING_FEATURE_3_DESC', 'LANDING_FEATURE_3_DESC_EN', tFeat.items?.[2]?.desc),
      imageKey: 'LANDING_FEATURE_3_IMAGE',
      imageDefault: '/images/one2notion/image-markup.webp',
      extraImageKey: 'LANDING_FEATURE_3_IMAGE_EXTRA',
      extraImageDefault: '/images/one2notion/image-replace.webp',
      badge: getText('LANDING_FEATURE_3_BADGE', 'LANDING_FEATURE_3_BADGE_EN', tFeat.items?.[2]?.badge)
    },
    {
      title: getText('LANDING_FEATURE_4_TITLE', 'LANDING_FEATURE_4_TITLE_EN', tFeat.items?.[3]?.title),
      desc: getText('LANDING_FEATURE_4_DESC', 'LANDING_FEATURE_4_DESC_EN', tFeat.items?.[3]?.desc),
      imageKey: 'LANDING_FEATURE_4_IMAGE',
      imageDefault: '/images/one2notion/sentence-comment.webp',
      extraImageKey: null,
      extraImageDefault: null,
      badge: getText('LANDING_FEATURE_4_BADGE', 'LANDING_FEATURE_4_BADGE_EN', tFeat.items?.[3]?.badge)
    },
    {
      title: getText('LANDING_FEATURE_5_TITLE', 'LANDING_FEATURE_5_TITLE_EN', tFeat.items?.[4]?.title),
      desc: getText('LANDING_FEATURE_5_DESC', 'LANDING_FEATURE_5_DESC_EN', tFeat.items?.[4]?.desc),
      imageKey: 'LANDING_FEATURE_5_IMAGE',
      imageDefault: '/images/one2notion/video-clip.webp',
      extraImageKey: 'LANDING_FEATURE_5_IMAGE_EXTRA',
      extraImageDefault: '/images/one2notion/cover-select.webp',
      badge: getText('LANDING_FEATURE_5_BADGE', 'LANDING_FEATURE_5_BADGE_EN', tFeat.items?.[4]?.badge)
    },
    {
      title: getText('LANDING_FEATURE_6_TITLE', 'LANDING_FEATURE_6_TITLE_EN', tFeat.items?.[5]?.title),
      desc: getText('LANDING_FEATURE_6_DESC', 'LANDING_FEATURE_6_DESC_EN', tFeat.items?.[5]?.desc),
      imageKey: 'LANDING_FEATURE_6_IMAGE',
      imageDefault: '/images/one2notion/custom-database.webp',
      extraImageKey: 'LANDING_FEATURE_6_IMAGE_EXTRA',
      extraImageDefault: '/images/one2notion/custom-form-sort.webp',
      badge: getText('LANDING_FEATURE_6_BADGE', 'LANDING_FEATURE_6_BADGE_EN', tFeat.items?.[5]?.badge)
    }
  ]

  const bentoGridList = [
    {
      title: getText('LANDING_BENTO_1_TITLE', 'LANDING_BENTO_1_TITLE_EN', tFeat.bentoItems?.[0]?.title),
      desc: getText('LANDING_BENTO_1_DESC', 'LANDING_BENTO_1_DESC_EN', tFeat.bentoItems?.[0]?.desc),
      img: siteConfig('LANDING_BENTO_1_IMAGE', '/images/one2notion/async-silent-save.webp', CONFIG)
    },
    {
      title: getText('LANDING_BENTO_2_TITLE', 'LANDING_BENTO_2_TITLE_EN', tFeat.bentoItems?.[1]?.title),
      desc: getText('LANDING_BENTO_2_DESC', 'LANDING_BENTO_2_DESC_EN', tFeat.bentoItems?.[1]?.desc),
      img: siteConfig('LANDING_BENTO_2_IMAGE', '/images/one2notion/template-select.webp', CONFIG)
    },
    {
      title: getText('LANDING_BENTO_3_TITLE', 'LANDING_BENTO_3_TITLE_EN', tFeat.bentoItems?.[2]?.title),
      desc: getText('LANDING_BENTO_3_DESC', 'LANDING_BENTO_3_DESC_EN', tFeat.bentoItems?.[2]?.desc),
      img: siteConfig('LANDING_BENTO_3_IMAGE', '/images/one2notion/history-cache.webp', CONFIG)
    },
    {
      title: getText('LANDING_BENTO_4_TITLE', 'LANDING_BENTO_4_TITLE_EN', tFeat.bentoItems?.[3]?.title),
      desc: getText('LANDING_BENTO_4_DESC', 'LANDING_BENTO_4_DESC_EN', tFeat.bentoItems?.[3]?.desc),
      img: siteConfig('LANDING_BENTO_4_IMAGE', '/images/one2notion/scene-database.webp', CONFIG)
    }
  ]

  const featuresBadge = getText('LANDING_FEATURES_BADGE', 'LANDING_FEATURES_BADGE_EN', tFeat.badge)
  const featuresTitle = getText('LANDING_FEATURES_TITLE', 'LANDING_FEATURES_TITLE_EN', tFeat.title)
  const featuresSubtitle = getText('LANDING_FEATURES_SUBTITLE', 'LANDING_FEATURES_SUBTITLE_EN', tFeat.subtitle)

  const bentoBadge = getText('LANDING_BENTO_BADGE', 'LANDING_BENTO_BADGE_EN', tFeat.bentoBadge)
  const bentoTitle = getText('LANDING_BENTO_TITLE', 'LANDING_BENTO_TITLE_EN', tFeat.bentoTitle)
  const bentoSubtitle = getText('LANDING_BENTO_SUBTITLE', 'LANDING_BENTO_SUBTITLE_EN', tFeat.bentoSubtitle)


  return (
    <section id="features" className="py-20 bg-white dark:bg-black transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center pb-16 md:pb-20">
          <div className="inline-block bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border border-emerald-200 dark:border-emerald-800/60">
            {featuresBadge}
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-4 tracking-tight">
            {featuresTitle}
          </h2>
          <p className="text-xl text-gray-600 dark:text-neutral-400 max-w-3xl mx-auto">
            {featuresSubtitle}
          </p>
        </div>

        <div className="space-y-28 mb-24">
          {/* Feature 1: 文章精简与社交长推文高保真收录 */}
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(0)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Content Extraction</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[0].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-4">
                {featureList[0].desc}
              </p>
              {featureList[0].badge && (
                <span className="inline-block bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
                  {featureList[0].badge}
                </span>
              )}
            </div>
            <div className="md:w-1/2 w-full">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 dark:bg-neutral-900/60 p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800">
                {/* 1.1: X (Twitter) 动态长帖剪藏 */}
                <div
                  className="space-y-2 cursor-zoom-in group"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_1_IMAGE', '/images/one2notion/x-post-clip.webp', CONFIG), 'X Post Clip')}
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-wide flex items-center space-x-1">
                      <span>𝕏</span>
                      <span>Post Thread</span>
                    </span>
                    <span className="text-[9px] bg-gray-900 dark:bg-neutral-800 text-white dark:text-gray-300 px-1.5 py-0.5 rounded">Dark</span>
                  </div>
                  <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-neutral-700 bg-gray-900">
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_1_IMAGE', '/images/one2notion/x-post-clip.webp', CONFIG)}
                      alt="X Post Clip"
                      className="w-full h-auto object-cover"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* 1.2: Markdown & Code 语法保真剪藏 */}
                <div
                  className="space-y-2 cursor-zoom-in group"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_1_IMAGE_EXTRA', '/images/one2notion/markdown-github-clip.webp', CONFIG), 'Markdown GitHub Clip')}
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-wide flex items-center space-x-1">
                      <span>📄</span>
                      <span>Markdown & Code</span>
                    </span>
                    <span className="text-[9px] bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded border border-gray-200 dark:border-neutral-700">Light</span>
                  </div>
                  <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_1_IMAGE_EXTRA', '/images/one2notion/markdown-github-clip.webp', CONFIG)}
                      alt="Markdown GitHub Clip"
                      className="w-full h-auto object-cover"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 2: 邮件多轮折叠与发票收据 PDF 沉浸归档 */}
          <div className="flex flex-col md:flex-row-reverse items-center gap-10 md:gap-16">
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(1)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Archive & Finance</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[1].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-4">
                {featureList[1].desc}
              </p>
              {featureList[1].badge && (
                <span className="inline-block bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
                  {featureList[1].badge}
                </span>
              )}
            </div>
            <div className="md:w-1/2 w-full">
              <div className="flex flex-col gap-3 bg-gray-50 dark:bg-neutral-900/60 p-3 sm:p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800">
                {/* 主图：邮箱多轮对话展开 3 层 Toggle 树 */}
                <div
                  className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative"
                  onClick={() => openLightbox('/images/one2notion/email-thread-expand.webp', getUiText('emailThreadLightbox'))}
                >
                  <div className="absolute top-2 left-2 z-20">
                    <span className="bg-indigo-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow backdrop-blur-sm">
                      {getUiText('emailThreadToggle')}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img
                    src="/images/one2notion/email-thread-expand.webp"
                    alt="Email 3-Tier Toggle Thread Expand"
                    className="w-full h-auto object-cover max-h-56 object-top"
                    loading="lazy"
                  />
                </div>

                {/* 副图双列：电子发票 PDF 原生嵌入 + 邮件优雅排版归档 */}
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative"
                    onClick={() => openLightbox(siteConfig('LANDING_FEATURE_2_IMAGE', '/images/one2notion/email-receipt-pdf.webp', CONFIG), getUiText('pdfEmbedLightbox'))}
                  >
                    <div className="absolute top-1.5 left-1.5 z-20">
                      <span className="bg-gray-900/80 text-white text-[9px] font-medium px-1.5 py-0.5 rounded shadow">
                        {getUiText('pdfEmbed')}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_2_IMAGE', '/images/one2notion/email-receipt-pdf.webp', CONFIG)}
                      alt="Email Receipt PDF"
                      className="w-full h-24 object-cover object-top"
                      loading="lazy"
                    />
                  </div>

                  <div
                    className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative"
                    onClick={() => openLightbox(siteConfig('LANDING_FEATURE_2_IMAGE_EXTRA', '/images/one2notion/email-perfect-layout.webp', CONFIG), getUiText('cleanLayoutLightbox'))}
                  >
                    <div className="absolute top-1.5 left-1.5 z-20">
                      <span className="bg-gray-900/80 text-white text-[9px] font-medium px-1.5 py-0.5 rounded shadow">
                        {getUiText('cleanLayout')}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_2_IMAGE_EXTRA', '/images/one2notion/email-perfect-layout.webp', CONFIG)}
                      alt="Email Perfect Layout"
                      className="w-full h-24 object-cover object-top"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 3: 内置 Canvas 截图修剪与图片涂鸦打标 (比例自适应·零留白排版) */}
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            {/* 左侧：文字价值阐述 + 3 大要点 Checkpoint */}
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-950/70 border border-purple-200/80 dark:border-purple-800/60 text-purple-600 dark:text-purple-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(2)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Markup Studio</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[2].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-6">
                {featureList[2].desc}
              </p>

              {/* 3 个要点 Checkpoint 填实左侧 */}
              <div className="space-y-3.5 pt-2 border-t border-gray-100 dark:border-neutral-800">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('canvasStudioTitle')}</span>
                    {getUiText('canvasStudioDesc')}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('privacyMosaicTitle')}</span>
                    {getUiText('privacyMosaicDesc')}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('imageSwapTitle')}</span>
                    {getUiText('imageSwapDesc')}
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧：契合真实长宽比的无缝工作台组合 (横图 5:3 + 竖图 3:5 比例自适应容器) */}
            <div className="md:w-1/2 w-full">
              <div className="flex flex-col gap-4 bg-gray-50 dark:bg-neutral-900/60 p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800">
                {/* 1. 横屏 16:10 / 5:3 宽图容器 (Canvas 标注修剪，原生比例完整展示) */}
                <div
                  className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative aspect-[16/10]"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_3_IMAGE', '/images/one2notion/image-markup.webp', CONFIG), 'Canvas Image Markup')}
                >
                  <div className="absolute top-2 left-2 z-20">
                    <span className="bg-purple-600/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow backdrop-blur-sm">
                      {getUiText('canvasMarkupStudio')}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img
                    src={siteConfig('LANDING_FEATURE_3_IMAGE', '/images/one2notion/image-markup.webp', CONFIG)}
                    alt="Canvas Image Markup"
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                </div>

                {/* 2. 竖屏 3:5 竖图专属卡片 (左侧 3:5 竖图 + 右侧微调说明卡片，零留白紧凑对称) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center bg-white dark:bg-neutral-900 p-3.5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm">
                  {/* 3:5 真实比例竖图缩略卡片 (4 列) */}
                  <div
                    className="sm:col-span-4 rounded-lg overflow-hidden border border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-black cursor-zoom-in group relative aspect-[3/5] w-full"
                    onClick={() => openLightbox(siteConfig('LANDING_FEATURE_3_IMAGE_EXTRA', '/images/one2notion/image-replace.webp', CONFIG), 'Image Replace')}
                  >
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[10px] font-medium px-2 py-0.5 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_3_IMAGE_EXTRA', '/images/one2notion/image-replace.webp', CONFIG)}
                      alt="Image Replace"
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                  </div>

                  {/* 针对 3:5 竖图的即时替换微调说明与操作步骤 (8 列舒展展开) */}
                  <div className="sm:col-span-8 flex flex-col justify-between space-y-2 py-1 px-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-[15px] font-bold text-gray-900 dark:text-white flex items-center gap-1.5 tracking-tight">
                        <span>🔄</span>
                        <span>{getUiText('instantImageReplacement')}</span>
                      </span>
                      <span className="text-[11px] bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold px-2 py-0.5 rounded-md border border-blue-200/80 dark:border-blue-800/60">
                        {getUiText('portraitRatio')}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-gray-600 dark:text-gray-300 leading-relaxed">
                      {getUiText('imageReplacePanelDesc')}
                    </p>

                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center gap-2 text-xs sm:text-[13px] text-gray-700 dark:text-gray-200">
                        <span className="flex-shrink-0 w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[11px] font-bold">✓</span>
                        <span className="font-medium">{getUiText('livePreview')}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs sm:text-[13px] text-gray-700 dark:text-gray-200">
                        <span className="flex-shrink-0 w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[11px] font-bold">✓</span>
                        <span className="font-medium">{getUiText('s3Upload')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 4: 划词高亮与原生行内批注 */}
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/60 text-amber-600 dark:text-amber-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(3)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Discussion Sync</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[3].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-4">
                {featureList[3].desc}
              </p>
              {featureList[3].badge && (
                <span className="inline-block bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
                  {featureList[3].badge}
                </span>
              )}
            </div>
            <div className="md:w-1/2 w-full">
              <div
                className="bg-gray-50 dark:bg-neutral-900/60 p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800 cursor-zoom-in group relative"
                onClick={() => openLightbox(siteConfig('LANDING_FEATURE_4_IMAGE', '/images/one2notion/sentence-comment.webp', CONFIG), 'Sentence Comment')}
              >
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none rounded-2xl z-10">
                  <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-xs font-medium px-3 py-1.5 rounded-full shadow backdrop-blur-sm flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                    <span>{previewText}</span>
                  </div>
                </div>
                <img
                  src={siteConfig('LANDING_FEATURE_4_IMAGE', '/images/one2notion/sentence-comment.webp', CONFIG)}
                  alt="Sentence Comment"
                  className="rounded-xl shadow w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          {/* Feature 5: 多平台视频原生可播与封面智能提取 (原生比例·零留白排版) */}
          <div className="flex flex-col md:flex-row-reverse items-center gap-10 md:gap-16">
            {/* 左侧文字区：标题 + 描述 + 3 大核心优势 Checkpoint */}
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/70 border border-rose-200/80 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(4)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Multimedia Block</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[4].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-6">
                {featureList[4].desc}
              </p>

              {/* 3 个要点 Checkpoint 填实左侧 */}
              <div className="space-y-3.5 pt-2 border-t border-gray-100 dark:border-neutral-800">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('videoPlayerTitle')}</span>
                    {getUiText('videoPlayerDesc')}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('videoCoverTitle')}</span>
                    {getUiText('videoCoverDesc')}
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">✓</div>
                  <div className="text-sm text-gray-700 dark:text-neutral-300 leading-snug">
                    <span className="font-semibold text-gray-900 dark:text-white">{getUiText('videoEpisodeTitle')}</span>
                    {getUiText('videoEpisodeDesc')}
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧：契合真实长宽比的无缝工作台 (横图 4:3 播放器 + 竖图 3:5 封面选择器) */}
            <div className="md:w-1/2 w-full">
              <div className="flex flex-col gap-4 bg-gray-50 dark:bg-neutral-900/60 p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800">
                {/* 1. 横屏 4:3 宽图容器 (视频在 Notion 内直接播放实况) */}
                <div
                  className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative aspect-[16/11]"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_5_IMAGE', '/images/one2notion/video-clip.webp', CONFIG), 'Video Clip')}
                >
                  <div className="absolute top-2 left-2 z-20">
                    <span className="bg-rose-600/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow backdrop-blur-sm">
                      🎬 {getUiText('videoPlayerBlock')}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img
                    src={siteConfig('LANDING_FEATURE_5_IMAGE', '/images/one2notion/video-clip.webp', CONFIG)}
                    alt="Video Clip"
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                </div>

                {/* 2. 竖屏 3:5 竖图专属卡片 */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center bg-white dark:bg-neutral-900 p-3.5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm">
                  <div
                    className="sm:col-span-4 rounded-lg overflow-hidden border border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-black cursor-zoom-in group relative aspect-[3/5] w-full"
                    onClick={() => openLightbox(siteConfig('LANDING_FEATURE_5_IMAGE_EXTRA', '/images/one2notion/cover-select.webp', CONFIG), 'Cover Select')}
                  >
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[10px] font-medium px-2 py-0.5 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                        <span>{previewText}</span>
                      </div>
                    </div>
                    <img
                      src={siteConfig('LANDING_FEATURE_5_IMAGE_EXTRA', '/images/one2notion/cover-select.webp', CONFIG)}
                      alt="Cover Select"
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                  </div>

                  <div className="sm:col-span-8 flex flex-col justify-between space-y-2 py-1 px-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-[15px] font-bold text-gray-900 dark:text-white flex items-center gap-1.5 tracking-tight">
                        <span>🖼️</span>
                        <span>{getUiText('headerCoverCustomizer')}</span>
                      </span>
                      <span className="text-[11px] bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-semibold px-2 py-0.5 rounded-md border border-rose-200/80 dark:border-rose-800/60">
                        {getUiText('portraitRatio')}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-gray-600 dark:text-gray-300 leading-relaxed">
                      {getUiText('coverSelectDesc')}
                    </p>

                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center gap-2 text-xs sm:text-[13px] text-gray-700 dark:text-gray-200">
                        <span className="flex-shrink-0 w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[11px] font-bold">✓</span>
                        <span className="font-medium">{getUiText('autoHdRes')}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs sm:text-[13px] text-gray-700 dark:text-gray-200">
                        <span className="flex-shrink-0 w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[11px] font-bold">✓</span>
                        <span className="font-medium">{getUiText('syncNotionCover')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 6: 数据库字段与标签智能填充 */}
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <div className="md:w-1/2">
              <div className="flex items-center space-x-2.5 mb-3">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 text-xs font-semibold tracking-wide">
                  {getCategoryName(5)}
                </span>
                <span className="text-xs uppercase font-medium text-neutral-400 dark:text-neutral-500 tracking-wider">Dynamic Form</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-snug">
                {featureList[5].title}
              </h3>
              <p className="text-base md:text-lg text-gray-600 dark:text-neutral-300 leading-relaxed mb-4">
                {featureList[5].desc}
              </p>
              {featureList[5].badge && (
                <span className="inline-block bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
                  {featureList[5].badge}
                </span>
              )}
            </div>
            <div className="md:w-1/2 w-full">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 dark:bg-neutral-900/60 p-4 rounded-2xl shadow-xl border border-gray-100 dark:border-neutral-800">
                <div
                  className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_6_IMAGE', '/images/one2notion/custom-database.webp', CONFIG), 'Custom Database')}
                >
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img
                    src={siteConfig('LANDING_FEATURE_6_IMAGE', '/images/one2notion/custom-database.webp', CONFIG)}
                    alt="Custom Database"
                    className="w-full h-auto object-cover"
                    loading="lazy"
                  />
                </div>
                <div
                  className="rounded-xl overflow-hidden shadow border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-zoom-in group relative"
                  onClick={() => openLightbox(siteConfig('LANDING_FEATURE_6_IMAGE_EXTRA', '/images/one2notion/custom-form-sort.webp', CONFIG), 'Custom Form Sort')}
                >
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-[11px] font-medium px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img
                    src={siteConfig('LANDING_FEATURE_6_IMAGE_EXTRA', '/images/one2notion/custom-form-sort.webp', CONFIG)}
                    alt="Custom Form Sort"
                    className="w-full h-auto object-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 进阶极客能力 Bento 四宫格 (支持点击放大与双语智能自适应) */}
        <div className="pt-16">
          <div className="text-center pb-12">
            <div className="inline-block bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2 border border-purple-200 dark:border-purple-800/60">
              {bentoBadge}
            </div>
            <h3 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
              {bentoTitle}
            </h3>
            <p className="text-gray-600 dark:text-neutral-400 text-sm md:text-base">
              {bentoSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {bentoGridList.map((item, index) => (
              <div
                key={index}
                className="bg-white dark:bg-neutral-900/70 p-5 rounded-2xl border border-gray-100 dark:border-neutral-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-zoom-in group"
                onClick={() => openLightbox(item.img, item.title)}
              >
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{item.title}</h4>
                  <p className="text-gray-600 dark:text-neutral-300 text-xs sm:text-[13px] leading-relaxed mb-4">{item.desc}</p>
                </div>
                <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-neutral-700 shadow-sm bg-white dark:bg-neutral-900 mt-auto relative">
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 dark:group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center pointer-events-none z-10">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100 bg-neutral-900/85 dark:bg-white/90 text-white dark:text-neutral-900 text-xs font-semibold px-2.5 py-1 rounded-full shadow backdrop-blur-sm flex items-center gap-1">
                      <span>{previewText}</span>
                    </div>
                  </div>
                  <img src={item.img} alt={item.title} className="w-full h-32 object-cover object-top" loading="lazy" />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 全局图片灯箱弹窗组件 */}
      <ImageLightbox
        visible={!!activeImage}
        src={activeImage?.src}
        alt={activeImage?.alt}
        onClose={closeLightbox}
      />
    </section>
  )
}
