# Task 2 Brief: 服务端支付下单接口防篡改与价格安全重算

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (保证 Jest 测试全过、代码整洁、语义化 Commit)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (重点关注 3.1.2, 3.1.3, 4.2)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 2)
- **方法论技能**：`superpowers:test-driven-development` (严格先红后绿)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 涉及文件 (Files)
- Modify: `/home/morav/myblog/NotionNext/pages/api/pay/create-order.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/pages/api/pay/create-order-discount.test.js`

## 契约与功能规格 (Contract & Requirements)
1. **服务端绝对价格主权（防篡改）**:
   - 彻底废弃/忽略前端传入的 `req.body.amount`。
   - 基准价格：
     - `clipper-pro` (永久买断版): 基础原价 `139.00`
     - `clipper-month` (月度版): 基础原价 `29.00`
     - 若为其他产品 ID 则按默认规则处理。
2. **折扣触发与核验规则**:
   - **仅限 `clipper-pro` 享受折扣**，月度会员等其他产品强制不打折。
   - 当传入 `referralCode` 时：
     - 校验格式 `isValidUserCode`。
     - 校验非自荐：`cleanRef !== cleanBuyerCode && cleanRef !== deriveUserCode(cleanBuyerUid)`。
     - 查询数据库 `lookupUserByCodeInNotion(cleanRef)`（支持 Redis 缓存）是否存在。
     - 若验证通过：计算折扣价格 `finalAmount = Math.round(139 * (1 - discountPercent / 100) * 100) / 100`（默认 10% 即 `125.10`）。
     - 若验证失败（不存在/自荐/格式错）：不予打折，恢复原价 `139.00`。
   - 调用 Z-Pay 发起订单时，金额强制使用服务端计算的 `finalAmount.toFixed(2)`。
   - 记录订单附加元数据（如 `referral_code`）。

## TDD 执行步骤要求 (TDD Strict Workflow)
1. **RED**: 编写 `__tests__/pages/api/pay/create-order-discount.test.js`，运行 `npm test __tests__/pages/api/pay/create-order-discount.test.js` 验证红灯 (FAIL)。
2. **GREEN**: 修改 `pages/api/pay/create-order.js`，使测试通过 (PASS)。
3. **REFACTOR & VERIFY**: 运行全量支付测试套件保证无回归。
4. **COMMIT**: 执行语义化 Git commit (`git commit -m "feat(pay): enforce server-side price recalculation and discount verification in create-order"`).
5. **REPORT**: 编写报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-2-report.md`。
