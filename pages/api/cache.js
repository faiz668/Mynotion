import { cleanCache } from '@/lib/cache/local_file_cache'
import BLOG from '@/blog.config'
import crypto from 'crypto'

function constantTimeTokenEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

/**
 * 清理缓存
 * @param {*} req
 * @param {*} res
 */
export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', message: 'Method not allowed' })
  }

  // Fail-Closed: 未配置 Token 时强制关闭接口，绝不允许匿名放行
  const token =
    process.env.CACHE_REVALIDATION_TOKEN ||
    process.env.REVALIDATION_TOKEN ||
    BLOG.REVALIDATION_TOKEN

  if (!token) {
    return res.status(503).json({
      status: 'error',
      message: 'Cache cleaning is disabled: Token not configured'
    })
  }

  const authHeader = req.headers.authorization || ''
  const receivedToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''

  if (!constantTimeTokenEqual(receivedToken, token)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' })
  }

  try {
    cleanCache()
    res.status(200).json({ status: 'success', message: 'Clean cache successful!' })
  } catch (error) {
    console.error('Cache clean error:', error)
    res.status(400).json({ status: 'error', message: 'Clean cache failed!' })
  }
}
