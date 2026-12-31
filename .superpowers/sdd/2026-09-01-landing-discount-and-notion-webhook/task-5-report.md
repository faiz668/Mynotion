# Task 5 交付报告：`ClipperPayModal.js` 收银台邀请码常驻输入与实时联动重构

## 1. 任务背景与目标
- 重构官网收银台组件 `themes/landing/components/ClipperPayModal.js`，实现好友邀请码常驻输入卡片、防自荐校验、防抖服务端核验及动态划线价联动。
- 支持从 URL `?ref=` 与 `localStorage['one2notion_ref']` 自动填充。
- 严密防自荐机制：若填入的邀请码与当前用户的 Notion 专属码 (`userCode` / `userUid` 派生码) 相同，立即拦截并提示 `无法使用自己的专属码（不享优惠）`。
- 实时联动计算：输入有效邀请码后，调用 `/api/pay/verify-ref`，核验通过后展示 `~~¥139.00~~ ¥125.10` 及 `✓ 已享 9 折优惠` 徽章；清除邀请码或校验失败自动恢复原价。

---

## 2. TDD 流程与测试验证

### 2.1 单元测试套件 (`__tests__/themes/landing/ClipperPayModalDiscount.test.js`)
涵盖 4 大核心测试场景：
1. **自动回填与折后价渲染**：`localStorage` 存在合法 `one2notion_ref` 时自动填充输入框，调用服务端校验并通过，渲染 `~~¥139.00~~`、`¥125.10` 及 `✓ 已享 9 折优惠`。
2. **防自荐拦截与提示**：当买家专属码（如扩展广播或 UUID 派生）与输入的邀请码一致时，拦截自荐、清除缓存并展示黄色自荐警告文案。
3. **无效邀请码错误提示与原价回退**：服务端返回不存在或无效邀请码时，提示错误文案并保持 ¥139.00 原价。
4. **一键清空按钮 (`✕`)**：点击清空按钮立即重置输入框、清空缓存并恢复原价。

### 2.2 测试执行结果
```bash
PASS __tests__/themes/landing/ClipperPayModalDiscount.test.js (4/4 passed)
PASS __tests__/themes/landing/ClipperPayModal.test.js (20/20 passed)
PASS __tests__/pages/api/pay/verify-ref.test.js (11/11 passed)
PASS __tests__/pages/api/pay/create-order-discount.test.js (7/7 passed)
PASS __tests__/pages/api/affiliate/send-verify-code.test.js (9/9 passed)
PASS __tests__/pages/api/affiliate/bind-alipay.test.js (9/9 passed)
PASS __tests__/pages/api/webhook/notion-payout.test.js (8/8 passed)
```

---

## 3. 实现细节与防腐设计

1. **防自荐与有效性多层核验**：
   - 客户端即时比对：`userCode` 或 `deriveUserCode(userUid)`。
   - 格式正则预检：`/^ONE-[A-Z0-9]{8}$/`。
   - 服务端 Debounced 核验：50ms 防抖请求 `/api/pay/verify-ref`，支持组件卸载时 `isCancelled` 中断机制。
2. **极简 UI 响应式设计**：
   - 常驻邀请码输入卡片，大写输入自适应，右侧快速 `✕` 清除按钮。
   - 价格区域：折扣生效时原价自动划线并缩小灰色展示，当前应付金额大字突出显示。
   - 支付请求 payload 自动注入 `referralCode`、`buyerCode` 与 `buyerUid`。

---

## 4. 交付门禁验证 (Quality Gates)
- **Gate 1 (Test Suites)**: 15/15 关联测试套件 177/177 用例 100% 通过。
- **Gate 2 (Type Checking)**: `Checking validity of types ✓` 0 报错。
- **Gate 3 (Production Build)**: `next build` 17/17 静态页面与所有 API 端点构建成功。
