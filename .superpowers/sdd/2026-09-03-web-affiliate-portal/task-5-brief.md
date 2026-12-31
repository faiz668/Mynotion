# Task 5 Brief: [Backend/API] 大盘数据查询与实时汇率缓存接口 (pages/api/affiliate/info.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Create: `/home/morav/myblog/NotionNext/pages/api/affiliate/info.js`
- Create: `/home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/info.test.js`

## Global Constraints
- Next.js API route handler: `export default async function handler(req, res)`
- CORS headers enabled for GET, POST, and OPTIONS.
- 6-hour memory/Redis cached live exchange rate fetching from `https://open.er-api.com/v6/latest/USD`, fallback to `7.2` on network error.
- Strict TDD: Write failing tests in `__tests__/pages/api/affiliate/info.test.js` first, verify RED with `npm test __tests__/pages/api/affiliate/info.test.js`, implement in `pages/api/affiliate/info.js`, verify GREEN, commit.

## Detailed Requirements
`GET /api/affiliate/info` accepts:
- Header: `Authorization: Bearer <token>` (optional)
- Query: `code` (optional) or `token` (optional)

### 1. Live Exchange Rate Helper
- `fetchCachedExchangeRates()`:
  - Cache key: `cache:exchange_rates:USD` (TTL 6 hours).
  - Fetches `https://open.er-api.com/v6/latest/USD` with 3-second timeout.
  - Returns `{ USD_CNY: rates.CNY || 7.2, rates }`.
  - On error / timeout, returns `{ USD_CNY: 7.2, fallback: true }`.

### 2. Request Handling
- If Bearer Token provided:
  - Verify token via `verifyServerToken(token)`.
  - If valid: query Notion Central DB by `userId` / `userCode`.
  - Extract:
    - `commission_balance`: `page.properties?.返佣余额?.number || 0`
    - `pending_withdraw_amount`: `page.properties?.申请提现金额?.number || 0`
    - `withdraw_status`: `page.properties?.提现状态?.select?.name || ''`
    - `is_locked`: `withdraw_status === '待打款'`
    - `has_password`: `!!page.properties?.提现密码?.rich_text?.[0]`
    - `bound_alipay`: masked Alipay string (e.g. `138****0000`)
    - `bound_real_name`: masked real name (e.g. `*三`)
    - `bound_wise`: parsed JSON object from `page.properties?.Wise收款信息?.rich_text?.[0]?.plain_text`
    - `exchange_rates`: cached rates
  - Return `{ ok: true, is_authenticated: true, user_code: cleanCode, user_id: cleanUid, commission_balance, pending_withdraw_amount, withdraw_status, is_locked, has_password, bound_alipay, bound_real_name, bound_wise, exchange_rates }`.
- If NO valid token, but `code` provided in query:
  - Query Notion Central DB to check if `专属码` exists.
  - If exists, return `{ ok: true, is_authenticated: false, user_code: code, exists: true, exchange_rates }` (PUBLIC CARD MODE: NO balance or private data exposed).
  - If not exists, return `{ ok: false, error: '专属码不存在' }`.

## Testing Command
`npm test __tests__/pages/api/affiliate/info.test.js` in `/home/morav/myblog/NotionNext`

## Git Commit
`git add pages/api/affiliate/info.js __tests__/pages/api/affiliate/info.test.js`
`git commit -m "feat(api): add affiliate info endpoint with 6-hour cached live exchange rates"`
