/**
 * GET/POST /api/affiliate/info
 * 推广与提现中心大盘数据查询与实时汇率缓存端点
 *
 * 规格：
 * 1. 鉴权：支持 Header (Authorization: Bearer <token>) 或 Query/Body 中的 token
 * 2. 汇率缓存：从 https://open.er-api.com/v6/latest/USD 抓取并缓存 6 小时 (TTL 21600s)，网络故障兜底 7.2
 * 3. 认证态：根据 Token 校验查询 Central Notion DB，返回脱敏收款信息、余额、提现状态及锁定标志
 * 4. 公开名片态：无 Token 仅带 code 时，核验专属码是否存在，返回纯公开数据 (不泄露余额与隐私)
 */

import { verifyServerToken, getNotionClient, getLedgerCache, setLedgerCache, deriveUserCode } from '@/lib/notion-clipper-ledger'

import { fetchCachedExchangeRates, resetExchangeRatesCacheForTest } from '@/lib/exchange-rate'

export { fetchCachedExchangeRates, resetExchangeRatesCacheForTest }

function maskAlipayAccount(account) {
  if (!account || typeof account !== 'string') return ''
  const clean = account.trim()
  if (/^1\d{10}$/.test(clean)) {
    return `${clean.slice(0, 3)}****${clean.slice(7)}`
  }
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@')
    const maskedLocal = local.length <= 2 ? `${local[0]}*` : `${local[0]}***${local.slice(-1)}`
    return `${maskedLocal}@${domain}`
  }
  if (clean.length > 6) {
    return `${clean.slice(0, 3)}****${clean.slice(-3)}`
  }
  return clean
}

function maskRealName(name) {
  if (!name || typeof name !== 'string') return ''
  const clean = name.trim()
  if (clean.length <= 1) return clean
  if (clean.length === 2) return `${clean[0]}*`
  if (clean.length === 3) return `${clean[0]}*${clean[2]}`
  return `${clean[0]}${'*'.repeat(clean.length - 2)}${clean[clean.length - 1]}`
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  let token = ''
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (match && match[1]) {
      token = match[1].trim()
    }
  }
  if (!token) {
    token = req.query?.token || req.body?.token || ''
  }

  const queryCode = (req.query?.code || req.body?.code || '').trim()

  if (!token && !queryCode) {
    return res.status(400).json({ ok: false, error: '缺少专属码或授权凭证' })
  }

  // 认证态：携带 Token
  if (token) {
    const verified = verifyServerToken(token)
    if (!verified || !verified.valid || !verified.active) {
      return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
    }

    const targetUserId = verified.userId || ''
    const targetUserCode = (verified.userCode || '').toUpperCase()

    try {
      const notion = getNotionClient()
      const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
      if (!databaseId) {
        return res.status(500).json({ ok: false, error: '数据库配置异常' })
      }

      let filter
      if (targetUserId) {
        filter = {
          property: 'Notion用户ID',
          rich_text: { equals: targetUserId }
        }
      } else if (targetUserCode) {
        filter = {
          property: '专属码',
          title: { equals: targetUserCode }
        }
      }

      const queryRes = await notion.databases.query({
        database_id: databaseId,
        filter,
        page_size: 1
      })

      if (!queryRes.results || queryRes.results.length === 0) {
        return res.status(400).json({ ok: false, error: '未找到对应用户记录' })
      }

      const page = queryRes.results[0]
      const commissionBalance =
        page.properties?.返佣余额?.number ??
        page.properties?.Commission_Balance?.number ??
        0
      const pendingWithdrawAmount =
        page.properties?.申请提现金额?.number ??
        page.properties?.Pending_Withdraw_Amount?.number ??
        0
      const withdrawStatus =
        page.properties?.提现状态?.select?.name ||
        page.properties?.Withdraw_Status?.select?.name ||
        ''
      const isLocked = withdrawStatus === '待打款'

      const rawPassword =
        page.properties?.提现密码?.rich_text?.[0]?.plain_text ||
        page.properties?.提现密码?.rich_text?.[0]?.text?.content ||
        ''
      const hasPassword = Boolean(rawPassword && rawPassword.trim() !== '')

      const rawAlipay =
        page.properties?.支付宝账号?.rich_text?.[0]?.plain_text ||
        page.properties?.支付宝账号?.rich_text?.[0]?.text?.content ||
        ''
      const rawRealName =
        page.properties?.真实姓名?.rich_text?.[0]?.plain_text ||
        page.properties?.真实姓名?.rich_text?.[0]?.text?.content ||
        ''

      const boundAlipay = maskAlipayAccount(rawAlipay)
      const boundRealName = maskRealName(rawRealName)

      const pageEmail =
        page.properties?.邮箱?.email ||
        page.properties?.Email?.email ||
        page.properties?.邮箱?.rich_text?.[0]?.plain_text ||
        page.properties?.邮箱?.rich_text?.[0]?.text?.content ||
        page.properties?.Email?.rich_text?.[0]?.plain_text ||
        page.properties?.Email?.rich_text?.[0]?.text?.content ||
        ''

      let boundWise = null
      const rawWise =
        page.properties?.Wise收款信息?.rich_text?.[0]?.plain_text ||
        page.properties?.Wise收款信息?.rich_text?.[0]?.text?.content ||
        ''
      if (rawWise && typeof rawWise === 'string' && rawWise.trim() !== '') {
        try {
          boundWise = JSON.parse(rawWise)
        } catch (_) {
          boundWise = rawWise
        }
      }

      const exchangeRates = await fetchCachedExchangeRates()

      const cleanCode =
        page.properties?.专属码?.title?.[0]?.plain_text ||
        page.properties?.专属码?.title?.[0]?.text?.content ||
        targetUserCode ||
        (targetUserId ? deriveUserCode(targetUserId) : '')

      const cleanUid =
        page.properties?.Notion用户ID?.rich_text?.[0]?.plain_text ||
        page.properties?.Notion用户ID?.rich_text?.[0]?.text?.content ||
        targetUserId

      return res.status(200).json({
        ok: true,
        is_authenticated: true,
        user_code: cleanCode,
        user_id: cleanUid,
        email: pageEmail,
        commission_balance: commissionBalance,
        pending_withdraw_amount: pendingWithdrawAmount,
        withdraw_status: withdrawStatus,
        is_locked: isLocked,
        has_password: hasPassword,
        bound_alipay: boundAlipay,
        bound_real_name: boundRealName,
        bound_wise: boundWise,
        exchange_rates: exchangeRates
      })
    } catch (err) {
      console.error('[affiliate/info] 查询用户数据异常:', err)
      return res.status(500).json({ ok: false, error: '查询用户数据失败，请稍后重试' })
    }
  }

  // 公开名片态：仅携带 code
  try {
    const notion = getNotionClient()
    const databaseId = process.env.NOTION_CLIPPER_DATABASE_ID || process.env.NOTION_TOKEN_DATABASE_ID
    if (!databaseId) {
      return res.status(500).json({ ok: false, error: '数据库配置异常' })
    }

    const queryRes = await notion.databases.query({
      database_id: databaseId,
      filter: {
        property: '专属码',
        title: { equals: queryCode }
      },
      page_size: 1
    })

    if (!queryRes.results || queryRes.results.length === 0) {
      return res.status(404).json({ ok: false, error: '专属码不存在' })
    }

    const exchangeRates = await fetchCachedExchangeRates()

    return res.status(200).json({
      ok: true,
      is_authenticated: false,
      user_code: queryCode,
      exists: true,
      exchange_rates: exchangeRates
    })
  } catch (err) {
    console.error('[affiliate/info] 查询名片数据异常:', err)
    return res.status(500).json({ ok: false, error: '查询名片数据失败，请稍后重试' })
  }
}
