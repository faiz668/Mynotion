# Task 3 Brief: [Backend/API] 提现接口升级支持 Wise 与单笔独占 (pages/api/affiliate/withdraw.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Modify: `/home/morav/myblog/NotionNext/pages/api/affiliate/withdraw.js`
- Modify: `/home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/withdraw.test.js`

## Global Constraints
- Next.js API route handler: `export default async function handler(req, res)`
- CORS headers: `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization`
- Check Authorization header `Bearer <token>`
- Strict TDD: Write failing tests in `__tests__/pages/api/affiliate/withdraw.test.js` first, verify RED with `npm test __tests__/pages/api/affiliate/withdraw.test.js`, implement in `pages/api/affiliate/withdraw.js`, verify GREEN, commit.

## Detailed Requirements
1. `req.body` parameters:
   - `user_id`: string
   - `user_code`: string
   - `payout_type`: `'alipay' | 'wise'` (defaults to `'alipay'`)
   - `alipay_account`: string
   - `real_name`: string
   - `wise_info`: object containing recipient details
   - `amount`: number
2. Call `applyWithdrawalUser`:
   ```javascript
   const result = await applyWithdrawalUser({
     userId: user_id,
     userCode: user_code,
     payoutType: payout_type,
     alipayAccount: alipay_account,
     realName: real_name,
     wiseInfo: wise_info,
     amount,
     token
   })
   ```
3. Error handling:
   - If `!result.ok`:
     - If `result.error === '未授权或 Token 无效'`, return `401`.
     - Otherwise return `400` with `result`.
   - If `result.ok`, return `200` with `result`.

## Testing Command
`npm test __tests__/pages/api/affiliate/withdraw.test.js` in `/home/morav/myblog/NotionNext`

## Git Commit
`git add pages/api/affiliate/withdraw.js __tests__/pages/api/affiliate/withdraw.test.js`
`git commit -m "feat(api): upgrade withdraw API to support Wise payout and mutex status checking"`
