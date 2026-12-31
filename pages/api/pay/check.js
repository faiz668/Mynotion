/**
 * GET /api/pay/check
 * 订单支付状态查询别名接口
 * 兼容处理历史/存量前端传入的 ?out_trade_no= 与标准的 ?outTradeNo= 参数
 * 委托至核心 query-order 处理器
 */
import queryOrderHandler from './query-order'

export default async function handler(req, res) {
  if (req.query && !req.query.outTradeNo && req.query.out_trade_no) {
    req.query.outTradeNo = req.query.out_trade_no
  }
  return queryOrderHandler(req, res)
}
