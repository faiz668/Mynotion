// pages/llms.txt.js
// 动态生成 llms.txt，为 AI 爬虫提供站点内容索引
import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { extractLangId, extractLangPrefix } from '@/lib/utils/pageId'
import { isLandingSite, isClipperSite } from '@/lib/site-role'

export const getServerSideProps = async ctx => {
  const { res } = ctx
  let lines = []

  if (isClipperSite()) {
    const link = siteConfig('LINK', BLOG.LINK)
    lines.push('# one2notion · Notion 智能剪藏与知识中枢\n')
    lines.push('> 专为知识探索者打造的 Notion 高保真极速网页剪藏浏览器扩展。智能去噪排版、代码公式还原、X/Twitter 连续推文归档、邮件与发票 PDF 整理、Canvas 图片涂鸦标注，免密直连 Notion 官方 API 零中转。\n')
    lines.push(`URL: ${link}\n`)
    lines.push('## 产品定位与核心价值\n')
    lines.push('- 免密直连 (Zero-Middleware): 浏览器端免密 Cookie 直连 Notion 官方 API (v3)，用户笔记与私密数据 100% 直通 Notion，绝不经由任何第三方服务器中转。')
    lines.push('- 极速秒开 (<5ms 离线验签): 客户端纯数学判定 Ed25519 非对称公钥签名，首屏毫秒级秒开，零网络悬挂。')
    lines.push('- 全场景智能提取: 自动剥离广告边栏，高保真还原网页文章排版、数学公式 (LaTeX) 与代码块语法高亮；完整捕获 X (Twitter) 连续推文线程。')
    lines.push('- 财务账单与邮件整理: 多轮邮件自动整理为可折叠列表；一键自动提取账单发票 PDF 附件并嵌入 Notion 原生预览。')
    lines.push('- Canvas 网页截屏涂鸦: 内置标注画板，截屏后自由涂鸦微调并一键同步。\n')
    lines.push('## 价格方案与买断权益 (Pricing)\n')
    lines.push('- 免费体验版: 基础剪藏功能，支持 72 小时全功能免费试用。')
    lines.push('- 终身买断版 (Lifetime Pass): 永久买断一码到底，标准定价 CNY ¥269 / USD $129。永久享受全场景抽取、未来全部功能升级、不限设备、专属客服通道。')
    lines.push('- 裂变与推广返现: 邀请返佣比例 20%，好友享 9 折专属折扣，终身收益随时提现。')
    lines.push(`- 机器可读定价文件 (Pricing for AI Agents): ${link}/pricing.md\n`)
    lines.push('## 核心入口与文档 (Key Resources)\n')
    lines.push(`- 产品官网与收银台: ${link}`)
    lines.push(`- 安装与使用帮助: ${link}/clipper-help`)
    lines.push(`- 用户隐私政策: ${link}/clipper-privacy`)
    lines.push(`- 软件服务条款: ${link}/clipper-terms`)
  } else if (isLandingSite()) {
    const link = siteConfig('LINK', BLOG.LINK)
    lines.push(`# ${BLOG.TITLE}\n`)
    lines.push(`URL: ${link}\n`)
    lines.push(`Description: ${BLOG.DESCRIPTION || ''}\n`)
  } else {
    const siteIds = BLOG.NOTION_PAGE_ID.split(',')

    for (let index = 0; index < siteIds.length; index++) {
      const siteId = siteIds[index]
      const id = extractLangId(siteId)
      const locale = extractLangPrefix(siteId) || 'zh'
      const siteData = await fetchGlobalAllData({
        pageId: id,
        from: 'llms.txt'
      })
      const link = siteConfig(
        'LINK',
        siteData?.siteInfo?.link,
        siteData.NOTION_CONFIG
      )
      const siteTitle = siteData?.siteInfo?.title || BLOG.TITLE
      const siteDesc = siteData?.siteInfo?.description || BLOG.DESCRIPTION || ''
      const posts = (siteData?.allPages || [])
        .filter(p => p.status === BLOG.NOTION_PROPERTY_NAME.status_publish)
        .filter(p => p.slug && !p.slug.startsWith('http') && !p.slug.startsWith('#'))
        .sort((a, b) => {
          const dateA = a.publishDay ? new Date(a.publishDay) : new Date(0)
          const dateB = b.publishDay ? new Date(b.publishDay) : new Date(0)
          return dateB - dateA
        })

      // 站点头部（llms.txt 标准：# 标题 + > 一句话描述 + 区块）
      if (index === 0) {
        lines.push(`# ${siteTitle}`)
        lines.push('')
        if (siteDesc) {
          lines.push(`> ${siteDesc}`)
          lines.push('')
        }
        lines.push('## 核心文档')
        lines.push('')
      } else {
        lines.push(`\n## ${siteTitle}\n`)
      }

      for (const post of posts) {
        const postUrl = `${link}/${post.slug}`
        const title = post.title || 'Untitled'
        const summary = (post.summary || post.description || '')
          .replace(/\n/g, ' ')
          .trim()
        const updated = post.publishDay || ''

        let entry = `- [${title}](${postUrl})`
        if (summary) entry += `: ${summary}`
        lines.push(entry)
        if (updated) {
          const d = new Date(updated)
          if (!isNaN(d)) {
            lines.push(`  （更新于 ${d.toISOString().split('T')[0]}）`)
          }
        }
      }
    }
  }

  const content = lines.join('\n') + '\n'

  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader(
    'Cache-Control',
    'public, max-age=3600, stale-while-revalidate=59'
  )
  res.statusCode = 200
  res.end(content)

  return { props: {} }
}

export default () => null
