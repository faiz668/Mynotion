# Task 3 执行报告: Resend 邮件服务集成与 /api/affiliate/send-verify-code & bind-alipay 接口

## 1. 任务概述 (Overview)
- **任务目标**: 实现收款支付宝安全换绑与邮件验证码安全体系：
  1. 封装服务端 Resend SDK 客户端 (`lib/resend.js`)，严禁前端暴露密钥；
  2. 实现邮箱验证码发送端点 (`POST /api/affiliate/send-verify-code`)，提供 Bearer 鉴权、60 秒冷却倒计时、单日上限 5 次以及 SHA-256 哈希缓存；
  3. 实现收款账号绑定/换绑端点 (`POST /api/affiliate/bind-alipay`)，支持首次绑定免验码、换绑强制邮箱验码、5 次输错作废与字段脱敏返回。
- **状态 (Status)**: `DONE`
- **Git Commit Hash**: `10a810fb5237cba0a449f829b2de7c0aa8abd980`

## 2. 交付物清单 (Deliverables)
- 邮件客户端模块：[`lib/resend.js`](file:///home/morav/myblog/NotionNext/lib/resend.js)
- 验证码发送接口：[`pages/api/affiliate/send-verify-code.js`](file:///home/morav/myblog/NotionNext/pages/api/affiliate/send-verify-code.js)
- 收款人绑定接口：[`pages/api/affiliate/bind-alipay.js`](file:///home/morav/myblog/NotionNext/pages/api/affiliate/bind-alipay.js)
- 验证码单测：[`__tests__/pages/api/affiliate/send-verify-code.test.js`](file:///home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/send-verify-code.test.js)
- 绑定收款人单测：[`__tests__/pages/api/affiliate/bind-alipay.test.js`](file:///home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/bind-alipay.test.js)

## 3. TDD 执行全流程 (TDD Execution Flow)
1. **RED 阶段**:
   - 编写 `send-verify-code.test.js` 与 `bind-alipay.test.js`；
   - 运行测试验证红灯，因模块未创建而正确失败。
2. **GREEN 阶段**:
   - 编写 `lib/resend.js` 提供 `getResendClient()`；
   - 编写 `pages/api/affiliate/send-verify-code.js`：
     - Bearer Token 鉴权校验；
     - 60s 冷却校验 (`clipper:otp:cooldown:${userId}`) 与单日 5 次上限校验 (`clipper:otp:daily:${userId}`)；
     - `crypto.randomInt(100000, 1000000)` 生成 6 位随机验证码并存储 SHA-256 哈希 (TTL 300s)；
     - 调用 Resend API 发送邮件至 Notion 注册邮箱。
   - 编写 `pages/api/affiliate/bind-alipay.js`：
     - 查询 Notion DB 中用户已有绑定状态；
     - 首次绑定直接更新，免验证码；
     - 换绑强制比对验证码，错误累计 5 次立即作废验证码；
     - 验码成功后销毁缓存中的 OTP 并更新 Notion DB 属性 (`支付宝账号`, `真实姓名`)；
     - 返回脱敏账号 (`138****5678`) 与脱敏姓名 (`张*` / `张*三`)。
   - 运行测试并验证绿灯通过（18/18 测试通过）。
3. **REFACTOR & VERIFY 阶段**:
   - 全量回归运行所有 affiliate、pay 与 clipper ledger 测试套件（12 个测试套件，171 个测试用例全部 100% PASS）。
4. **COMMIT 阶段**:
   - 提交信息：`feat(affiliate): implement Resend email OTP service and secure Alipay binding API`。

## 4. 测试覆盖与结果 (Test Coverage)
- `__tests__/pages/api/affiliate/send-verify-code.test.js` (9/9 通过):
  - CORS OPTIONS 请求处理
  - 非 POST 请求拒绝 405
  - 缺失/非法 Bearer Token 拒绝 401
  - 过期/未验证 Token 拒绝 401
  - 用户身份 UID 不匹配拒绝 401
  - 60 秒冷却中拒绝 429
  - 超过单日 5 次上限拒绝 429
  - 正常发送 6 位验证码并通过 Resend 投递与 Redis 缓存
  - Token 内带邮箱时直发并跳过 Notion 查询
- `__tests__/pages/api/affiliate/bind-alipay.test.js` (9/9 通过):
  - CORS OPTIONS 请求处理
  - 非 POST 请求拒绝 405
  - 未鉴权请求拒绝 401
  - 缺少支付宝账号或真实姓名拒绝 400
  - 首次绑定（DB 中原账号为空）免验证码直接绑定并返回脱敏信息
  - 换绑（DB 中已有原账号）未传验证码拒绝 400
  - 换绑验证码错误递增失败计数拒绝 400
  - 换绑验证码错误达 5 次立即作废销毁 OTP
  - 换绑验证码正确时更新 Notion DB、删除 OTP 缓存并返回脱敏信息
