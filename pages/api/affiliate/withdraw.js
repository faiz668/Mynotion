import { applyWithdrawalUser, verifyServerToken } from '@/lib/notion-clipper-ledger'

/**
 * 分销返佣提现申请接口
 * POST /api/affiliate/withdraw
 *
 * Headers: Authorization: Bearer <Ed25519_Token>
 * Body: { user_id, user_code, payout_type, alipay_account, real_name, wise_info, amount }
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

  const authHeader = req.headers?.authorization || req.headers?.Authorization || ''
  let token = ''
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (match && match[1]) {
      token = match[1].trim()
    }
  }

  if (!token) {
    return res.status(401).json({ ok: false, error: '未授权或 Token 无效' })
  }

  const body = req.body || {}
  let derivedUserId = body.user_id
  let derivedUserCode = body.user_code

  if (!derivedUserId || !derivedUserCode) {
    try {
      const verified = verifyServerToken(token)
      if (verified?.valid) {
        derivedUserId = derivedUserId || verified.userId
        derivedUserCode = derivedUserCode || verified.userCode
      }
    } catch (_) {}
  }

  const alipayAccount = body.alipay_account || body.alipay_info?.alipay_account
  const realName = body.real_name || body.alipay_info?.real_name
  const payoutType = body.payout_type || (body.wise_info ? 'wise' : 'alipay')
  const amount = body.amount
  const wiseInfo = body.wise_info

  if (payoutType === 'wise' && wiseInfo?.mode === 'email') {
    const recipientName = (wiseInfo.recipient_name || '').trim()
    const recipientEmail = (wiseInfo.recipient_email || '').trim()
    if (!recipientName) {
      return res.status(400).json({ ok: false, error: '缺少 Wise 收款人姓名' })
    }
    if (!recipientEmail || !recipientEmail.includes('@')) {
      return res.status(400).json({ ok: false, error: '缺少有效的 Wise 收款邮箱' })
    }
  }

  const password = typeof body.password === 'string'
    ? body.password.trim()
    : typeof body.withdraw_password === 'string'
      ? body.withdraw_password.trim()
      : ''

  if (!password) {
    return res.status(400).json({ ok: false, error: '请输入提现安全密码' })
  }

  const verifyCode = typeof body.verify_code === 'string'
    ? body.verify_code.trim()
    : typeof body.verifyCode === 'string'
      ? body.verifyCode.trim()
      : ''

  try {
    const withdrawParams = {
      userId: derivedUserId,
      userCode: derivedUserCode,
      payoutType,
      alipayAccount,
      realName,
      wiseInfo,
      amount,
      token,
      password
    }
    if (verifyCode) {
      withdrawParams.verifyCode = verifyCode
    }

    const result = await applyWithdrawalUser(withdrawParams)

    if (!result.ok) {
      if (result.error === '未授权或 Token 无效') {
        return res.status(401).json(result)
      }
      return res.status(400).json(result)
    }

    return res.status(200).json(result)
  } catch (err) {
    console.error('[withdraw] 接口异常', err)
    return res.status(500).json({ ok: false, error: err.message || '内部服务异常' })
  }
}
