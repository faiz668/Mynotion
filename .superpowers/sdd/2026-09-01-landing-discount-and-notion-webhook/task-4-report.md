# Task 4 执行报告: /api/webhook/notion-payout Notion 自动化 Webhook 自动核销端点

## 1. 任务概述 (Overview)
- **任务目标**: 实现响应 Notion 官方 Automation Webhook Action 的佣金自动核销端点 `POST /api/webhook/notion-payout`，通过 `crypto.timingSafeEqual` 校验 Secret、基于 Redis 分布式排他锁（TTL 10s）防并发重复触发，并结合 Central Notion 数据库状态机实现佣金余额原子扣减与申请金额清零。
- **状态 (Status)**: `DONE`
- **Git Commit Hash**: `46a45352aafd3c0091c09eec3f5020f3ed00bd22`

## 2. 交付物清单 (Deliverables)
- 测试文件：[`__tests__/pages/api/webhook/notion-payout.test.js`](file:///home/morav/myblog/NotionNext/__tests__/pages/api/webhook/notion-payout.test.js)
- 接口代码：[`pages/api/webhook/notion-payout.js`](file:///home/morav/myblog/NotionNext/pages/api/webhook/notion-payout.js)

## 3. TDD 执行全流程 (TDD Execution Flow)
1. **RED 阶段**:
   - 编写单元测试用例集 `__tests__/pages/api/webhook/notion-payout.test.js`；
   - 运行测试验证红灯，确认未创建模块时测试正确失败。
2. **GREEN 阶段**:
   - 编写 `pages/api/webhook/notion-payout.js`：
     - `POST` 请求方法限制；
     - 使用 `crypto.timingSafeEqual` 对比 Secret（支持 Query `?secret=...`、Header `x-notion-webhook-secret` 或 `Authorization: Bearer`），防时序攻击；
     - 提取 `pageId`（支持 `{ data: { id } }`、`{ page_id }` 等格式）；
     - Redis 分布式排他锁 (`lock:payout:${pageId}`) 防止同一打款事件被多次 Webhook 重复触发；
     - 从 Central Notion 读取目标 Page 属性，判断 `提现状态 === '已打款'` 且 `申请提现金额 > 0` 时：
       - `newBalance = Math.max(0, currentBalance - 申请提现金额)`
       - 调用 Notion Client 更新属性：`返佣余额 = newBalance`，`申请提现金额 = 0`；
       - 主动清除 Redis / ledger 缓存；
     - 幂等性防护：若 `申请提现金额 === 0` 或状态非 `已打款`，返回 `{ ok: true, message: '无需核销或已处理' }`，不产生多扣；
     - 在 `finally` 块中确保 Redis 锁被可靠释放。
   - 运行测试并验证绿灯通过（8/8 通过）。
3. **REFACTOR & VERIFY 阶段**:
   - 运行全量关联的 Webhook、Affiliate、Pay 和 Ledger 单测（13 个测试套件，179 个测试用例 100% 全部通过）。
4. **COMMIT 阶段**:
   - 提交信息：`feat(webhook): implement /api/webhook/notion-payout for Notion Automation balance clearing`。

## 4. 测试覆盖与结果 (Test Coverage)
- `__tests__/pages/api/webhook/notion-payout.test.js` (8/8 通过):
  - 非 POST 请求返回 405
  - 非法 Secret 返回 401
  - 支持从 Header `x-notion-webhook-secret` 读取 Secret 验签通过
  - 缺失 pageId 参数返回 400
  - 正常已打款工单正确扣减返佣余额、清零申请金额并清除缓存
  - 申请金额为 0 时幂等忽略不重复扣款
  - 状态非已打款时幂等忽略
  - Notion API 异常时 500 优雅降级并释放分布式锁
