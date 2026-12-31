# Task 5 Report: [Backend/API] 大盘数据查询与实时汇率缓存接口 (pages/api/affiliate/info.js)

## 【背景】
Web 推广与提现中心（`pages/affiliate.js`）需要为两类用户场景提供数据服务：
1. **认证推广人**：通过 Chrome 扩展外跳带入 Ed25519 License Token 或已登录的 Session Token，需查询当前返佣余额、提现申请中金额、提现状态、提现密码设置状态、脱敏收款信息（支付宝/Wise）以及实时 USD-CNY 汇率。
2. **公开访客/名片查看**：通过推广链接携带 `code`（专属码）访问时，验证专属码在 Notion Central DB 中是否存在，并返回公开名片数据与实时汇率（杜绝泄露任何私密财务或个人信息）。

## 【现状与落地】
1. **接口实现** (`pages/api/affiliate/info.js`)：
   - 统一支持 `GET` / `POST` / `OPTIONS` 请求与 CORS 头；
   - **实时汇率缓存** (`fetchCachedExchangeRates`)：
     - 优先命中进程内存缓存；
     - 未命中读取 Redis / Ledger 共享缓存（Cache Key: `cache:exchange_rates:USD`，TTL 6 小时）；
     - 未命中或过期发起带 3 秒超时的 `https://open.er-api.com/v6/latest/USD` 抓取并回填缓存；
     - 网络超时或故障时自动优雅降级兜底 `7.2`（`{ USD_CNY: 7.2, fallback: true }`）；
   - **认证模式**：
     - 校验 `Authorization: Bearer <token>` 或 `req.query.token` / `req.body.token`；
     - 验签通过后回源查询 Central Notion DB；
     - 输出脱敏后的 `bound_alipay`（手机号/邮箱脱敏）、`bound_real_name`（姓名掩码）、`bound_wise`（反序列化 JSON 结构）、`commission_balance`、`pending_withdraw_amount`、`withdraw_status`、`is_locked`（`withdraw_status === '待打款'`）及 `has_password`；
   - **公开名片模式**：
     - 仅携带 `code` 入参时，在 Central Notion DB 中核验专属码；
     - 存在则返回 `{ ok: true, is_authenticated: false, user_code: code, exists: true, exchange_rates }`；
     - 不存在则返回 404 `{ ok: false, error: '专属码不存在' }`。

2. **单元测试与严格 TDD** (`__tests__/pages/api/affiliate/info.test.js`)：
   - Step 1: 编写包含 13 个用例的单元测试集；
   - Step 2: 验证 RED 状态（`Cannot find module pages/api/affiliate/info`）；
   - Step 3: 完成 `pages/api/affiliate/info.js` 业务代码实现；
   - Step 4: 验证 GREEN 状态（13/13 用例 100% 通过）；
   - Step 5: Git 提交。

## 【测试与验证结果】
- **测试指令**：`npm test __tests__/pages/api/affiliate/info.test.js`
- **测试结果**：
  ```text
  PASS __tests__/pages/api/affiliate/info.test.js
    GET /api/affiliate/info
      CORS and HTTP Methods
        ✓ should handle OPTIONS preflight request with 200 (7 ms)
        ✓ should reject unsupported methods with 405 (3 ms)
        ✓ should return 400 when neither token nor code is provided (4 ms)
      Public Card Mode (code query, no token)
        ✓ should return public card data when code exists in Notion DB (4 ms)
        ✓ should return 404/error when code does not exist in Notion DB (3 ms)
      Authenticated Mode (Bearer token or Query token)
        ✓ should reject invalid or expired token with 401 (3 ms)
        ✓ should return complete affiliate data for valid token with unlocked state (3 ms)
        ✓ should correctly indicate is_locked: true when withdraw_status is 待打款 (5 ms)
        ✓ should return 400 if authenticated user has no record in DB (2 ms)
      Exchange Rate Caching and Fallback
        ✓ should fetch and cache rates for 6 hours (3 ms)
        ✓ should use Redis cached rates if in-memory cache is empty (2 ms)
        ✓ should fallback to 7.2 on fetch failure or network timeout (34 ms)
      Database configuration error
        ✓ should return 500 when database ID is not configured (6 ms)

  Test Suites: 1 passed, 1 total
  Tests:       13 passed, 13 total
  Snapshots:   0 total
  Time:        0.842 s
  ```

## 【Commit 记录】
- `f2dc9efe6` feat(api): add affiliate info endpoint with 6-hour cached live exchange rates

## 【风险与关注点】
- 无。
