# Task 1 Brief: /api/pay/verify-ref 邀请码存在性与折扣预核验接口

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (在 `/home/morav/myblog/NotionNext/AGENTS.md` 或 `/home/morav/projects/notion-clipper/AGENTS.md`)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (重点关注 3.1, 4.1)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 1)
- **方法论技能**：`superpowers:test-driven-development` (严格先红后绿)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 涉及文件 (Files)
- Create: `/home/morav/myblog/NotionNext/pages/api/pay/verify-ref.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/pages/api/pay/verify-ref.test.js`

## 契约与功能规格 (Contract & Requirements)
1. **接口定义**: `POST /api/pay/verify-ref`
   - 请求 Body: `{ referralCode, buyerCode, buyerUid }`
   - 响应格式:
     - 成功: `{ valid: true, discountPercent: 10, originalPrice: 139, discountPrice: 125.10 }`
     - 邀请码不存在: `{ valid: false, error: '邀请码不存在，无优惠' }`
     - 自荐拦截: `{ valid: false, error: '无法使用自己的专属码（不享优惠）' }` (400 状态码)
     - 格式错误/缺少参数: `{ valid: false, error: '...' }` (400 状态码)
     - 非 POST 请求: 返回 405 Method Not Allowed
2. **折扣逻辑**:
   - 读取环境变量 `CLIPPER_REFERRAL_DISCOUNT_PERCENT`（默认 10）
   - 原价 139.0，折后价 `Math.round(139 * (1 - discountPercent / 100) * 100) / 100` -> `125.10`
3. **存在性与自荐校验**:
   - `isValidUserCode(cleanRef)` 校验格式 `^ONE-[A-Z0-9]{8}$`
   - 校验 `cleanRef !== cleanBuyerCode && cleanRef !== deriveUserCode(cleanBuyerUid)`
   - 查询 Central Notion 数据库 `lookupUserByCodeInNotion(cleanRef)`（支持 Redis 缓存 300s）

## TDD 执行步骤要求 (TDD Strict Workflow)
1. **RED**: 编写 `__tests__/pages/api/pay/verify-ref.test.js`，运行 `npm test __tests__/pages/api/pay/verify-ref.test.js` 验证红灯 (FAIL)。
2. **GREEN**: 编写 `pages/api/pay/verify-ref.js`，验证测试通过 (PASS)。
3. **REFACTOR & VERIFY**: 确保代码整洁无冗余。
4. **COMMIT**: 执行语义化 Git commit (`git commit -m "feat(pay): add /api/pay/verify-ref for referral code existence and live discount calculation"`).
5. **REPORT**: 编写报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-1-report.md`。
