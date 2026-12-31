import { activateUserLicense } from '@/lib/notion-clipper-ledger'

/**
 * 激活码核销与升级接口
 * POST /api/license/activate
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

  const { invite_code, code, order, order_id, orderId, user_id, userId, email } = req.body || {}
  const cleanCode = invite_code || code || order || order_id || orderId
  const cleanUid = user_id || userId

  if (!cleanCode) {
    return res.status(400).json({ ok: false, error: '缺少 invite_code 或 order_id 参数' })
  }
  if (!cleanUid) {
    return res.status(400).json({ ok: false, error: '缺少 user_id 参数' })
  }

  try {
    const result = await activateUserLicense({
      inviteCode: cleanCode,
      userId: cleanUid,
      email
    })

    if (!result.ok) {
      return res.status(400).json(result)
    }

    return res.status(200).json(result)
  } catch (err) {
    console.error('[license/activate] 接口异常', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  }
}
