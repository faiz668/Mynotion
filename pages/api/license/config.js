import crypto from 'crypto'
import {
  getLedgerConfigAsync,
  getPricingPayloadAsync,
  setRuntimeConfig,
  clearRuntimeConfig
} from '@/lib/notion-clipper-ledger'

/**
 * 校验管理鉴权 Token (支持 ADMIN_API_SECRET 或 NOTION_API_PROXY_TOKEN)
 */
function isAuthorized(req) {
  const authHeader = req.headers?.authorization || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) return false

  const validTokens = [
    process.env.ADMIN_API_SECRET,
    process.env.NOTION_API_PROXY_TOKEN
  ].filter(Boolean)

  if (validTokens.length === 0) {
    return false
  }

  const tokenBuf = Buffer.from(token)
  return validTokens.some(v => {
    const vBuf = Buffer.from(v)
    if (vBuf.length !== tokenBuf.length) return false
    return crypto.timingSafeEqual(vBuf, tokenBuf)
  })
}

/**
 * 商业化与裂变动态运行时配置管理接口
 * GET    /api/license/config -> 查询当前生效配置与定价
 * POST   /api/license/config -> 动态热更新 Redis 配置 (需要 Bearer Token)
 * DELETE /api/license/config -> 清除 Redis 动态覆盖，恢复 .env 默认 (需要 Bearer Token)
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  try {
    if (req.method === 'GET') {
      const activeConfig = await getLedgerConfigAsync()
      const pricing = await getPricingPayloadAsync()
      return res.status(200).json({
        ok: true,
        active_config: activeConfig,
        pricing
      })
    }

    // 写操作强制鉴权
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      if (!isAuthorized(req)) {
        return res.status(401).json({
          ok: false,
          error: '未授权：缺少有效 Authorization Bearer Token'
        })
      }

      if (req.method === 'DELETE') {
        await clearRuntimeConfig()
        const restoredConfig = await getLedgerConfigAsync()
        const pricing = await getPricingPayloadAsync()
        return res.status(200).json({
          ok: true,
          message: '动态配置已重置，已恢复为 .env 环境变量基准',
          active_config: restoredConfig,
          pricing
        })
      }

      const body = req.body || {}
      const updatedConfig = await setRuntimeConfig(body)
      const pricing = await getPricingPayloadAsync()
      return res.status(200).json({
        ok: true,
        message: '运行时动态配置已更新成功，全网即时生效（无需重启容器）',
        active_config: updatedConfig,
        pricing
      })
    }

    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  } catch (err) {
    console.error('[license/config] 接口异常', err)
    return res.status(500).json({
      ok: false,
      error: err.message || '内部服务异常'
    })
  }
}
