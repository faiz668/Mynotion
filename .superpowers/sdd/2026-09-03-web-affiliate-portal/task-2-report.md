# Task 2 Report: [Backend/Lib] 密码加密纯函数与账本提现核心加固 (lib/notion-clipper-ledger.js)

## 1. 任务概述
本任务完成了分销联盟与创作者门户（Web Affiliate Portal）后台核心账本模块的密码加密与提现流程加固：
1. 实现基于 Node.js 原生 `crypto.scryptSync` 的高强度密码哈希与防时序攻击验证纯函数（0 外部 npm 依赖）。
2. 加固 `applyWithdrawalUser` 核心提现管道：引入工单处理中互斥锁校验（防重复并发申请）、同步 Notion 写操作与实时返佣余额扣减、最低提现门槛（$30.00）校验、多渠道支持（支付宝 & Wise）、以及测试辅助旁路标识（`_skipTokenVerifyForTest`）。

## 2. 严格 TDD 执行过程
- **Step 1 (RED 测试设计)**:
  在 `__tests__/lib/ledgerWithdrawal.test.js` 中编写覆盖全部新特性的 13 个独立测试用例。
- **Step 2 (验证 RED)**:
  运行 `npm test __tests__/lib/ledgerWithdrawal.test.js`，确认 10 个测试用例失败（RED 态确立，包括函数未定义、提现并发锁未拦截、余额未扣减、Wise 不支持等）。
- **Step 3 (最简实现 & 加固)**:
  在 `lib/notion-clipper-ledger.js` 中实现：
  - `hashPasswordScrypt(password)`: 16-byte random salt + scryptSync(64 bytes, N=16384, r=8, p=1)，输出 `${salt}:${derivedKeyHex}`。
  - `verifyPasswordScrypt(password, storedHash)`: timingSafeEqual 防时序攻击，优雅降级容错。
  - `applyWithdrawalUser(...)`: 增加 `待打款` 状态拦截、实时余额扣减、Notion 同步原子更新、以及支付宝与 Wise 收款信息校验和截断保护。
  - 导出 `hashPasswordScrypt`, `verifyPasswordScrypt`, `getLedgerCache` 等。
- **Step 4 (验证 GREEN)**:
  运行 `npm test __tests__/lib/ledgerWithdrawal.test.js`，13/13 个用例全部通过（100% GREEN）。
  同时运行 `__tests__/lib/notion-clipper-ledger.test.js`（27/27 全部通过）和 `__tests__/lib/` 全量库测试（59 个测试套件，531 个测试用例 100% 通过），无任何回归问题。
- **Step 5 (代码提交)**:
  执行 Git 提交：
  `git add lib/notion-clipper-ledger.js __tests__/lib/ledgerWithdrawal.test.js`
  `git commit -m "feat(ledger): add scrypt password hashing and harden applyWithdrawalUser with mutex lock and balance deduction"`

## 3. 提交与测试汇总
- **Commit**: `21fcc9547 feat(ledger): add scrypt password hashing and harden applyWithdrawalUser with mutex lock and balance deduction`
- **Test Summary**: `__tests__/lib/ledgerWithdrawal.test.js` (13 passed), `__tests__/lib/notion-clipper-ledger.test.js` (27 passed), 全量 lib 测试 531 passed, 0 failures.

## 4. 架构与安全优势
1. **0 依赖与高安全密码学**：使用 Node.js 原生 `scryptSync` (N=16384, r=8, p=1) 抵抗 GPU 暴力破解，`timingSafeEqual` 杜绝侧信道时序探测。
2. **提现防重入与并发安全**：通过 `提现状态 === '待打款'` 状态机互斥锁阻止重复提现，并在提交瞬间同步扣减 Notion 与本地缓存的 `返佣余额`。
3. **跨境提现弹性扩展**：完美兼容国内支付宝与海外 Wise（支持 JSON 格式化与 1500 字符防御性截断）。
