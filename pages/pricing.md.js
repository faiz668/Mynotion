// pages/pricing.md.js
// 机器可读定价文件，供 AI 智能体与采购代理直接提取结构化价格数据

export const getServerSideProps = async ctx => {
  const { res } = ctx

  const content = `# Pricing — one2notion Clipper

## Free Trial
- Price: ¥0 / $0
- Trial Duration: 72 hours full-feature trial
- Limits: Unlimited saves during trial, single user
- Features: Basic article capture, format preservation, inline highlights, zero server middleware

## Lifetime Pass (Recommended)
- Price: ¥269 (CNY) one-time | $129 (USD) one-time
- Billing: One-time purchase, lifetime license, no subscription
- Limits: Unlimited clips, unlimited devices, permanent software updates
- Features:
  - Pixel-perfect typography and noise stripping
  - X (Twitter) continuous thread capture
  - Markdown, GitHub code blocks, and LaTeX math equations
  - Toggle email threads and invoice/receipt PDF archival
  - Built-in Canvas screenshot markup and inline annotations
  - Ed25519 offline instant verification (<5ms)
  - Direct Notion API (v3) connection with 0 third-party server relay
  - 10% referral discount code support

## Affiliate & Referral
- Commission: 20% lifetime cash payout
- Friend Discount: 10% off for buyers using referral code
- Earnings: 20% cash rewards on every referral with no earning cap, withdraw anytime
- Payout: Automatic verification via Notion central ledger
`

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
  res.setHeader(
    'Cache-Control',
    'public, max-age=3600, stale-while-revalidate=59'
  )
  res.statusCode = 200
  res.end(content)

  return { props: {} }
}

export default () => null
