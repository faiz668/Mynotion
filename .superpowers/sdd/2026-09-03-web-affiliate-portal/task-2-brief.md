# Task 2 Brief: [Backend/Lib] 密码加密纯函数与账本提现核心加固 (lib/notion-clipper-ledger.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Modify: `/home/morav/myblog/NotionNext/lib/notion-clipper-ledger.js`
- Test: `/home/morav/myblog/NotionNext/__tests__/lib/ledgerWithdrawal.test.js`

## Global Constraints
- Node.js native `crypto.scryptSync` (0 npm dependencies).
- Strict TDD: Write failing tests in `__tests__/lib/ledgerWithdrawal.test.js` first, verify RED with `npm test __tests__/lib/ledgerWithdrawal.test.js`, implement in `lib/notion-clipper-ledger.js`, verify GREEN, commit.
- Preserve existing functions and exports (`verifyServerToken`, `signLicenseToken`, `checkHeartbeatUser`, etc.).

## Detailed Requirements
1. **Scrypt Password Functions**:
   - `hashPasswordScrypt(password: string): string`
     - Salt: `crypto.randomBytes(16).toString('hex')`
     - DerivedKey: `crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })`
     - Return: `${salt}:${derivedKey.toString('hex')}`
   - `verifyPasswordScrypt(password: string, storedHash: string): boolean`
     - Extract `[salt, key] = storedHash.split(':')`
     - DerivedKey: `crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })`
     - Timing-safe comparison: `crypto.timingSafeEqual(Buffer.from(key, 'hex'), derivedKey)`
   - Export both functions in `module.exports`.

2. **Harden `applyWithdrawalUser`**:
   - Signature: `async function applyWithdrawalUser({ userId, userCode, payoutType = 'alipay', alipayAccount = '', realName = '', wiseInfo = null, amount, token = '', client = null, _skipTokenVerifyForTest = false })`
   - If `!_skipTokenVerifyForTest`, perform existing `verifyServerToken(token)` checks.
   - Query Notion Central DB by `Notion用户ID` and `专属码`.
   - Check `page.properties?.提现状态?.select?.name === '待打款'`:
     - If true, return `{ ok: false, error: '当前已有提现申请正在处理中，打款完成后方可发起下一笔' }`.
   - Check available commission: `currentCommission = page.properties?.返佣余额?.number || 0`.
   - Check withdrawal amount:
     - `withdrawAmount = amount !== undefined && amount !== null && !isNaN(Number(amount)) ? Math.round(Number(amount) * 100) / 100 : currentCommission`
     - If `withdrawAmount <= 0`, return `{ ok: false, error: '提现金额必须大于 0' }`.
     - If `withdrawAmount > currentCommission`, return `{ ok: false, error: '提现金额超过可用返佣余额' }`.
     - If `withdrawAmount < 30`, return `{ ok: false, error: '提现金额 ($' + withdrawAmount + ') 未达到最低起提门槛 $30.00' }`.
   - Payment method specific validation:
     - If `payoutType === 'alipay'`: check `boundAlipay` and `boundName`.
     - If `payoutType === 'wise'`:
       - Check `wiseInfo && (wiseInfo.recipient_name || wiseInfo.email)`.
       - Stringify and truncate: `JSON.stringify(wiseInfo).slice(0, 1500)`.
   - Update Notion properties:
     - `提现状态`: `{ select: { name: '待打款' } }`
     - `申请提现金额`: `{ number: withdrawAmount }`
     - `返佣余额`: `{ number: currentCommission - withdrawAmount }` (立即同步扣减)
     - `提现申请时间`: `{ rich_text: [{ type: 'text', text: { content: new Date().toISOString() } }] }`
     - If `alipay`: `支付宝账号`, `真实姓名`
     - If `wise`: `Wise收款信息`: `{ rich_text: [{ type: 'text', text: { content: wisePayloadStr } }] }`
   - Synchronous write: `await withRetry(() => notion.pages.update({ page_id: pageId, properties: updateProperties }))`
   - Update in-memory / cache so immediate subsequent reads reflect the new balance and pending status.
   - Return `{ ok: true, message: '提现申请已提交，预计 5 个工作日内审核打款', withdraw_amount: withdrawAmount }`.

## Testing Command
`npm test __tests__/lib/ledgerWithdrawal.test.js` in `/home/morav/myblog/NotionNext`

## Git Commit
`git add lib/notion-clipper-ledger.js __tests__/lib/ledgerWithdrawal.test.js`
`git commit -m "feat(ledger): add scrypt password hashing and harden applyWithdrawalUser with mutex lock and balance deduction"`
