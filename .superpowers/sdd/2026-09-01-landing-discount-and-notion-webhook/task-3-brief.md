# Task 3 Brief: Resend 邮件服务集成与 /api/affiliate/send-verify-code & bind-alipay 接口

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (保证测试全绿、代码整洁、语义化 Commit)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (重点关注 3.5.1, 3.5.3, 4.3, 4.4)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 3)
- **方法论技能**：`superpowers:test-driven-development` (严格先红后绿)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 涉及文件 (Files)
- Create: `/home/morav/myblog/NotionNext/lib/resend.js`
- Create: `/home/morav/myblog/NotionNext/pages/api/affiliate/send-verify-code.js`
- Modify: `/home/morav/myblog/NotionNext/pages/api/affiliate/bind-alipay.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/send-verify-code.test.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/bind-alipay.test.js`

## 契约与功能规格 (Contract & Requirements)
1. **Resend SDK 客户端封装 (`lib/resend.js`)**:
   - 导出 `getResendClient()`，使用 `process.env.RESEND_API_KEY` 初始化 `resend` 客户端（若缺少 API_KEY 或处于测试环境时可优雅 mock/降级）。
   - 严禁向前端暴露任何敏感 API 密钥。

2. **发送邮箱验证码端点 (`POST /api/affiliate/send-verify-code`)**:
   - 鉴权：使用 `verifyServerToken(token)` 校验 Bearer Token。
   - 频控与风控：
     - 同一用户/邮箱 **60 秒冷却倒计时**（若在 60s 内重复请求返回 429 或 400 提示冷却中）。
     - 单账号 **单日上限 5 次** 发信。
   - 生成 **6 位临时数字验证码**（如 `crypto.randomInt(100000, 1000000).toString()`）。
   - 缓存存储：将验证码的 SHA-256 哈希值与尝试失败计数存入 Redis/缓存（TTL 300s 即 5 分钟，尝试失败计数清零）。
   - 发件调用：通过 Resend 发送邮件至用户的 Notion 注册邮箱，发件人 `process.env.RESEND_FROM_EMAIL || 'noreply@one2agi.com'`，主题 `【one2notion】收款账户换绑验证码`。
   - 响应格式: `{ ok: true, message: '验证码已发送至您的 Notion 注册邮箱' }`。

3. **绑定/换绑收款支付宝端点 (`POST /api/affiliate/bind-alipay`)**:
   - 鉴权：校验 Bearer Token。
   - 业务逻辑：
     - 查询用户在 Central Notion DB 中是否已有绑定的支付宝账号。
     - **首次绑定（DB 中原支付宝为空）**：直接绑定，无需验证码。
     - **换绑场景（DB 中已有绑定的支付宝）**：强制要求传入 `verify_code`：
       - 若未传或验证码错误：失败计数 + 1。
       - **防暴力破解**：若失败次数超过 5 次，立即销毁/作废该验证码并返回错误。
       - 验证码匹配成功后销毁该验证码。
     - 更新 Central Notion 数据库中该用户的 `支付宝账号` 与 `真实姓名`。
     - 更新 Redis 缓存并返回脱敏信息：`{ ok: true, alipay_account_masked: '138****5678', real_name_masked: '张*三' }`。

## TDD 执行步骤要求 (TDD Strict Workflow)
1. **RED**: 编写/更新 `__tests__/pages/api/affiliate/send-verify-code.test.js` 和 `bind-alipay.test.js`，运行 `npm test` 验证红灯 (FAIL)。
2. **GREEN**: 编写 `lib/resend.js`、`send-verify-code.js` 并完善 `bind-alipay.js`，使测试通过 (PASS)。
3. **REFACTOR & VERIFY**: 运行全量 affiliate 与 pay 单测套件。
4. **COMMIT**: 执行语义化 Git commit (`git commit -m "feat(affiliate): implement Resend email OTP service and secure Alipay binding API"`).
5. **REPORT**: 编写报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-3-report.md`。
