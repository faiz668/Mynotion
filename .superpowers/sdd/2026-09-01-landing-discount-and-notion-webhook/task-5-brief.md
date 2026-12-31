# Task 5 Brief: ClipperPayModal.js 收银台邀请码常驻输入与实时联动重构

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (保证测试全绿、代码整洁、语义化 Commit)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (重点关注 3.1 节全款项)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 5)
- **方法论技能**：`superpowers:test-driven-development` (严格先红后绿)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 涉及文件 (Files)
- Modify: `/home/morav/myblog/NotionNext/themes/landing/components/ClipperPayModal.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/themes/landing/ClipperPayModalDiscount.test.js`

## 契约与功能规格 (Contract & Requirements)
1. **常驻邀请码输入框**:
   - 弹窗内常驻渲染「邀请码」输入框，占位符文案：`输入邀请码立享 9 折优惠`。
   - 提供快捷清空按钮 `[✕]`。
2. **URL / Cookie / 本地存储自动捕获**:
   - 若 URL 携带 `?ref=ONE-XXXXXX` 或 Cookie / localStorage 中已记录推荐人，打开弹窗自动预填充。
3. **前端防自荐与即时核验联动 (Debounced)**:
   - 提取买家自身 `userCode` 与 `uid`（来自握手/存储）。
   - 若填写的邀请码与买家自身的 `userCode` 或 `deriveUserCode(uid)` 一致：即时呈现琥珀色警示：`无法使用自己的专属码（不享优惠）`，实付价格恢复原价 ¥139.00。
   - 若非自荐且符合格式 `^ONE-[A-Z0-9]{8}$`，调用 `POST /api/pay/verify-ref`：
     - 若 `valid: true`：
       - 原价划线：`~~¥139.00~~`
       - 实付金额：`¥125.10`（或返回的 discountPrice）
       - 折扣徽标：`✓ 已享 9 折优惠`（绿色徽标）
     - 若 `valid: false`：
       - 提示：`该邀请码不存在，无优惠`（或后端返回的 error），实付恢复原价 ¥139.00。
4. **下单集成**:
   - 扫码下单向 `/api/pay/create-order` 发起请求时携带 `referralCode`、`buyerCode`、`buyerUid`。

## TDD 执行步骤要求 (TDD Strict Workflow)
1. **RED**: 编写 `__tests__/themes/landing/ClipperPayModalDiscount.test.js`，运行 `npm test` 验证红灯 (FAIL)。
2. **GREEN**: 重构 `ClipperPayModal.js`，使测试通过 (PASS)。
3. **REFACTOR & VERIFY**: 运行全量 landing 与 pay 单测套件。
4. **COMMIT**: 执行语义化 Git commit (`feat(landing): implement permanent referral input and live discount UI in ClipperPayModal`)。
5. **REPORT**: 编写报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-5-report.md`。
