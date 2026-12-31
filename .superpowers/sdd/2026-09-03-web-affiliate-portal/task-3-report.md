# Task 3 Report: [Backend/API] 提现接口升级支持 Wise 与单笔独占 (pages/api/affiliate/withdraw.js)

## 1. 任务概述与背景
升级分销返佣提现申请接口 `POST /api/affiliate/withdraw`，支持接收并传递多通道出金参数（支付宝 `alipay` 与 Wise 跨境出金 `wise`），对接 `applyWithdrawalUser` 核心底层方法，实现单笔独占互斥保护、未授权 Token 鉴权防护及完整的业务错误码透传。

## 2. 代码变更详情

### 2.1 业务实现 (`pages/api/affiliate/withdraw.js`)
- 从 `req.body` 中解构支持：
  - `user_id`: Notion 用户 UUID
  - `user_code`: 专属推广邀请码
  - `payout_type`: 出金通道 (`alipay` 或 `wise`，默认 `alipay`)
  - `alipay_account`: 支付宝账号
  - `real_name`: 真实姓名
  - `wise_info`: Wise 收款详情对象 (`recipient_email`, `account_holder_name`, `currency` 等)
  - `amount`: 提现金额
- 将 `payoutType`, `alipayAccount`, `realName`, `wiseInfo`, `amount`, `token` 等完整参数透传至 `applyWithdrawalUser`
- 响应与错误处理：
  - `result.error === '未授权或 Token 无效'` -> 401
  - 其他业务校验失败（如“当前已有提现申请正在处理中”、“未达到起提门槛”等） -> 400
  - 成功 -> 200
  - 非 POST 请求 -> 405 Method Not Allowed
  - OPTIONS 请求 -> 200 (CORS 头配置)
  - 异常捕获 -> 500

### 2.2 测试覆盖 (`__tests__/pages/api/affiliate/withdraw.test.js`)
- `handles OPTIONS request with CORS headers` (200 + CORS headers)
- `rejects non-POST methods with 405`
- `rejects missing Authorization header with 401`
- `submits Alipay withdrawal successfully with default payout_type`
- `submits Wise withdrawal successfully with wise_info and payout_type=wise`
- `handles mutex status error when a pending withdrawal exists` (400)
- `handles business errors from applyWithdrawalUser` (400)
- `handles unauthorized error from applyWithdrawalUser with 401` (401)
- `handles server exceptions with 500` (500)

## 3. TDD 流程验证
1. **RED 阶段**：编写测试用例覆盖 Wise 提现参数及默认出金通道校验，运行 `npm test __tests__/pages/api/affiliate/withdraw.test.js`，验证测试失败（2 failed, 7 passed）。
2. **GREEN 阶段**：在 `pages/api/affiliate/withdraw.js` 中补充 `payout_type` 与 `wise_info` 参数解构及参数传递，重新运行 `npm test __tests__/pages/api/affiliate/withdraw.test.js`，全部 9 个用例 100% 绿色通过。
3. **全量回归**：运行 `npm test __tests__/pages/api/affiliate`，全部 3 个测试套件（27 个用例）全部通过。

## 4. Git 提交记录
- Commit: `e324bef68` (`feat(api): upgrade withdraw API to support Wise payout and mutex status checking`)
- Files touched:
  - `pages/api/affiliate/withdraw.js`
  - `__tests__/pages/api/affiliate/withdraw.test.js`

## 5. 验收状态
- **Status:** DONE
- **Concerns:** None
