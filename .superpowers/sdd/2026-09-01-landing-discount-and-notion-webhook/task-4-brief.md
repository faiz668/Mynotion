# Task 4 Brief: /api/webhook/notion-payout Notion 自动化 Webhook 自动核销端点

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (保证测试全绿、代码整洁、语义化 Commit)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (重点关注 3.6, 4.6)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 4)
- **方法论技能**：`superpowers:test-driven-development` (严格先红后绿)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 涉及文件 (Files)
- Create: `/home/morav/myblog/NotionNext/pages/api/webhook/notion-payout.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/pages/api/webhook/notion-payout.test.js`

## 契约与功能规格 (Contract & Requirements)
1. **接口定义**: `POST /api/webhook/notion-payout`
   - 请求认证：校验 `secret`（通过 Query `?secret=...` 或 Header `x-notion-webhook-secret` / `Authorization`），与 `process.env.NOTION_PAYOUT_WEBHOOK_SECRET` 使用 `crypto.timingSafeEqual` 安全比较，防时序攻击；不匹配返回 401。
   - 请求载荷：支持 Notion Automation Webhook Action Payload `{ data: { id: "page_id_xxx" } }` 或 `{ page_id: "..." }` 或 `{ id: "..." }`。
2. **防并发与幂等状态机**:
   - 使用 Redis 分布式排他锁（`lock:payout:${pageId}`，TTL 10s）防止重复触发。
   - 从 Central Notion 数据库 retrieve 目标 Page 属性：
     - 读取 `提现状态`（Select 属性，如 `已打款`）
     - 读取 `申请提现金额`（Number 属性）
     - 读取 `返佣余额`（Number 属性）
     - 读取 `Notion用户ID` / `专属邀请码`（用于刷新缓存）
   - **核销判定**:
     - 仅当 `提现状态 === '已打款'` 且 `申请提现金额 > 0` 时执行扣减：
       - `newBalance = Math.max(0, currentBalance - 申请提现金额)`
       - 调用 Notion Client 更新页面：`{ '返佣余额': { number: newBalance }, '申请提现金额': { number: 0 } }`
       - 刷新 Redis 中的 ledger 缓存与用户信息缓存
       - 释放锁并返回 `{ ok: true, message: '返佣余额核销成功', newBalance }`
     - 若 `申请提现金额 === 0` 或 `提现状态 !== '已打款'`：
       - 幂等安全返回 `{ ok: true, message: '无需核销或已处理' }`，不重复扣款。
3. **异常处理**:
   - 保证无论成功失败均释放 Redis 锁。
   - 捕捉网络异常并返回 500 优雅降级。

## TDD 执行步骤要求 (TDD Strict Workflow)
1. **RED**: 编写 `__tests__/pages/api/webhook/notion-payout.test.js`，运行 `npm test` 验证红灯 (FAIL)。
2. **GREEN**: 编写 `pages/api/webhook/notion-payout.js`，使测试通过 (PASS)。
3. **REFACTOR & VERIFY**: 运行全量 webhook 与 pay 单测套件。
4. **COMMIT**: 执行语义化 Git commit (`git commit -m "feat(webhook): implement /api/webhook/notion-payout for Notion Automation balance clearing"`).
5. **REPORT**: 编写报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-4-report.md`。
