import { checkHeartbeatUser } from '@/lib/notion-clipper-ledger'

/**
 * 客户端强心跳与状态同步接口
 * POST /api/license/heartbeat
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  }

  const { user_id, email, user_code, userCode, force } = req.body || {}

  if (!user_id) {
    return res.status(400).json({ ok: false, error: '缺少 user_id 参数' })
  }

  try {
    const heartbeatParams = {
      userId: user_id,
      email,
      userCode: user_code || userCode
    }
    if (force) {
      heartbeatParams.force = true
    }
    const result = await checkHeartbeatUser(heartbeatParams)
    return res.status(200).json(result)
  } catch (err) {
    console.error('[heartbeat] 接口异常', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  }
}
