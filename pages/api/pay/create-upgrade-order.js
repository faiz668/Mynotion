/**
 * POST /api/pay/create-upgrade-order
 * 站内知行OS行动先锋版补差价（¥70）升级超级个体版收银台下单接口
 *
 * 核心流程：
 * 1. 校验 token 合法性；
 * 2. 查验 Token 是否存在及是否已开通同步权限（防止重复购买）；
 * 3. 构造 70.00 元固定差价预订单，调用 Z-Pay 生成微信扫码支付二维码；
 * 4. 支持跨域 CORS（方便 nync.one2agi.com 注册页弹窗直接发起请求）。
 */

import { createNativeOrder } from '@/lib/zpay'
import { lookupTokenDetails } from '@/lib/notion-token'
import { siteConfig } from '@/lib/config'
import starterConfig from '@/themes/starter/config'

function generateUpgradeOutTradeNo() {
  return `UPG${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`
}

export default async function handler(req, res) {
  // CORS 响应头配置，支持 nync 注册页原生唤起
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' })
  }

  try {
    const { token } = req.body || {}
    const cleanToken = token ? String(token).trim() : ''

    if (!cleanToken) {
      return res.status(400).json({
        success: false,
        error: '缺少 token 参数',
        code: 'MISSING_TOKEN'
      })
    }

    // 1. 校验 Token 是否存在
    const tokenInfo = await lookupTokenDetails(cleanToken)
    if (!tokenInfo) {
      return res.status(404).json({
        success: false,
        error: 'Token 不存在',
        code: 'TOKEN_NOT_FOUND'
      })
    }

    // 2. 校验该 Token 是否已被使用（防止未售出的闲置资源池码被低价激活）
    if (!tokenInfo.used) {
      return res.status(400).json({
        success: false,
        error: '该专属码尚未激活或未发售，无法进行补差价升级',
        code: 'TOKEN_NOT_ACTIVATED'
      })
    }

    // 3. 校验 Token 是否已经拥有同步权限
    if (tokenInfo.syncEnabled) {
      return res.status(400).json({
        success: false,
        error: '当前 Token 已拥有同步权限，无需补差价',
        code: 'ALREADY_UNLOCKED'
      })
    }

    // 4. 构建升级差价订单
    const UPGRADE_AMOUNT = 70
    const outTradeNo = generateUpgradeOutTradeNo()
    const amount = UPGRADE_AMOUNT
    const channel = req.body?.channel || 'wechat'
    const productName = '知行OS·先锋版升级超级个体版差价'
    const customerEmail =
      req.body?.email && typeof req.body.email === 'string' && req.body.email.includes('@')
        ? req.body.email.trim()
        : `upgrade-${cleanToken.toLowerCase()}@one2agi.com`
    const customerName = '知行OS先锋版用户'

    const notifyUrl = siteConfig('STARTER_PAYMENT_NOTIFY_URL', process.env.ZPAY_NOTIFY_URL, starterConfig)

    const param = JSON.stringify({
      email: customerEmail,
      name: customerName,
      product: 'starter-upgrade-pro',
      product_id: 'starter-upgrade-pro',
      token: cleanToken
    })

    const order = await createNativeOrder({
      outTradeNo,
      name: productName,
      money: amount,
      notifyUrl,
      param
    })

    return res.status(200).json({
      success: true,
      data: {
        outTradeNo,
        qrcode: order.qrcode,
        amount,
        productName,
        token: cleanToken
      }
    })
  } catch (error) {
    console.error('[create-upgrade-order] 创建补差价订单失败:', error)
    return res.status(500).json({
      success: false,
      error: '订单创建失败',
      code: 'INTERNAL_ERROR'
    })
  }
}
