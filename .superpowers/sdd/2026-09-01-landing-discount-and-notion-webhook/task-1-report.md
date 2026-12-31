# Task 1 执行报告: /api/pay/verify-ref 邀请码存在性与折扣预核验接口

## 1. 任务概述 (Overview)
- **任务目标**: 实现 Landing 收银台邀请码存在性核验与折扣预计算服务端端点 `POST /api/pay/verify-ref`，支持 Redis 缓存与 Central Notion 数据库直查，防自荐拦截与动态折扣百分比计算。
- **状态 (Status)**: `DONE`
- **Git Commit Hash**: `652703a892c20d86809ff4a72d67e94ef88ba18e`

## 2. 交付物清单 (Deliverables)
- 测试文件：[`__tests__/pages/api/pay/verify-ref.test.js`](file:///home/morav/myblog/NotionNext/__tests__/pages/api/pay/verify-ref.test.js)
- 接口实现：[`pages/api/pay/verify-ref.js`](file:///home/morav/myblog/NotionNext/pages/api/pay/verify-ref.js)
- 辅助函数与测试：[`lib/notion-clipper-ledger.js`](file:///home/morav/myblog/NotionNext/lib/notion-clipper-ledger.js) (`lookupUserByCodeInNotion`) 及 [`__tests__/lib/notion-clipper-ledger.test.js`](file:///home/morav/myblog/NotionNext/__tests__/lib/notion-clipper-ledger.test.js)

## 3. TDD 执行全流程 (TDD Execution Flow)
1. **RED 阶段**:
   - 编写完整的单元测试用例集 `__tests__/pages/api/pay/verify-ref.test.js`。
   - 运行 `npm test -- __tests__/pages/api/pay/verify-ref.test.js` 验证红灯，因目标模块 `pages/api/pay/verify-ref.js` 尚未创建而正确失败 (`Cannot find module`)。
2. **GREEN 阶段**:
   - 在 `lib/notion-clipper-ledger.js` 中新增并导出 `lookupUserByCodeInNotion` 方法。
   - 编写 `pages/api/pay/verify-ref.js`，包含：
     - `POST` 请求方法限制 (405)；
     - 邀请码格式校验 `isValidUserCode` (`^ONE-[A-Z0-9]{8}$`)；
     - 买家自荐拦截（匹配 `buyerCode` 或 `deriveUserCode(buyerUid)`，返回 400）；
     - Redis 双模缓存查询 (`clipper:code:${cleanRef}`，TTL 300s) 与 Central Notion 兜底查询；
     - 动态环境变量折扣计算 (`CLIPPER_REFERRAL_DISCOUNT_PERCENT`，默认 10%，折后价四舍五入精确到分)；
     - 异常处理机制 (500 优雅降级)。
   - 运行测试并验证绿灯通过。
3. **REFACTOR & VERIFY 阶段**:
   - 补充 `notion-clipper-ledger.test.js` 中对 `lookupUserByCodeInNotion` 的针对性单测。
   - 运行所有 pay 和 ledger 关联单测，全部 8 个测试套件（143 个用例）100% 通过。
4. **COMMIT 阶段**:
   - 提交信息：`feat(pay): add /api/pay/verify-ref for referral code existence and live discount calculation`。

## 4. 测试覆盖与结果 (Test Coverage)
- `__tests__/pages/api/pay/verify-ref.test.js` (11/11 用例通过):
  - `should reject non-POST request with 405 Method Not Allowed`
  - `should reject missing referralCode with 400`
  - `should reject invalid referralCode format with 400`
  - `should reject self-referral matching buyerCode with 400`
  - `should reject self-referral matching derived buyerUid with 400`
  - `should return valid=false when code does not exist in Redis or DB`
  - `should return valid=true with discount when code exists in Notion DB and cache in Redis`
  - `should return valid=true using Redis cache without querying Notion`
  - `should respect custom discount percentage from environment variable`
  - `should handle JSON string bodies gracefully`
  - `should handle unexpected server errors with 500`
- `__tests__/lib/notion-clipper-ledger.test.js` (27/27 用例通过，包含 `lookupUserByCodeInNotion` 3 个新用例)
