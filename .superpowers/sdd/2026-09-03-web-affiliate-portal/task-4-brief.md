# Task 4 Brief: [Backend/API] 密码初始设置、登录校验与渐进式重置接口 (pages/api/affiliate/password.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Create: `/home/morav/myblog/NotionNext/pages/api/affiliate/password.js`
- Create: `/home/morav/myblog/NotionNext/__tests__/pages/api/affiliate/password.test.js`

## Global Constraints
- Next.js API route handler: `export default async function handler(req, res)`
- CORS headers enabled for POST and OPTIONS.
- Use `hashPasswordScrypt`, `verifyPasswordScrypt`, `verifyServerToken`, `signLicenseToken`, `getNotionClient` from `@/lib/notion-clipper-ledger`.
- Password minimum length: 6 characters, maximum 32 characters.
- Strict TDD: Write failing tests in `__tests__/pages/api/affiliate/password.test.js` first, verify RED with `npm test __tests__/pages/api/affiliate/password.test.js`, implement in `pages/api/affiliate/password.js`, verify GREEN, commit.

## Detailed Requirements & Actions
`POST /api/affiliate/password` accepts `req.body`:

1. **`action: 'init'` (Initial Setup Modal from Extension with Token)**:
   - Body: `{ action: 'init', token, password, confirm_password }`
   - Validate token via `verifyServerToken(token)`.
   - Validate `password === confirm_password` and `password.length >= 6`.
   - Query Notion Central DB by `userId` / `userCode`.
   - If `page.properties?.提现密码?.rich_text?.[0]`, return `{ ok: false, error: '安全密码已设置过，无需重复初始化' }`.
   - Compute `hash = hashPasswordScrypt(password)`.
   - Update Notion Central DB property `提现密码: { rich_text: [{ type: 'text', text: { content: hash } }] }`.
   - Return `{ ok: true, message: '提现安全密码设置成功' }`.

2. **`action: 'login'` (Multi-Device Login with Email, UserCode, Password)**:
   - Body: `{ action: 'login', email, user_code, password }`
   - Query Notion Central DB by `专属码` and `邮箱` (or Notion用户ID).
   - Read `storedHash = page.properties?.提现密码?.rich_text?.[0]?.plain_text || ''`.
   - If `!storedHash`: return `{ ok: false, error: '该账号尚未设置提现密码，请先通过插件外跳设置' }`.
   - Check `verifyPasswordScrypt(password, storedHash)`:
     - If false: return `{ ok: false, error: '提现密码错误' }`.
   - If true: Sign a session token via `signLicenseToken({ userId: page.properties['Notion用户ID']?.rich_text?.[0]?.plain_text, userCode: user_code, status: 'active', clientTime: Math.floor(Date.now() / 1000) })`.
   - Return `{ ok: true, session_token: token, user_code, message: '登录成功' }`.

3. **`action: 'change_with_old'` (Normal Password Change)**:
   - Body: `{ action: 'change_with_old', token | { email, user_code }, old_password, new_password, confirm_password }`
   - Validate `new_password === confirm_password` and `new_password.length >= 6`.
   - Verify identity (via Token or email/code) and query Notion Central DB.
   - Read `storedHash`. Check error counter in Redis / memory (`cache:pwd_err:${userCode}`).
   - If error count >= 5, return `{ ok: false, require_email_verify: true, error: '原密码已连续输错 5 次，已触发安全保护，请通过邮箱验证码重置密码' }`.
   - Verify `verifyPasswordScrypt(old_password, storedHash)`:
     - If false: increment error count. Return `{ ok: false, error: '原密码错误，还可尝试 ' + (5 - count) + ' 次' }`.
   - If true: reset error counter to 0, compute `newHash = hashPasswordScrypt(new_password)`, update Notion `提现密码`, return `{ ok: true, message: '密码修改成功' }`.

4. **`action: 'reset_with_code'` (Progressive OTP Password Reset)**:
   - Body: `{ action: 'reset_with_code', email, user_code, verify_code, new_password, confirm_password }`
   - Validate `new_password === confirm_password` and `new_password.length >= 6`.
   - Verify `verify_code` (check Redis / memory `cache:verify_code:${email}`, increment attempts on wrong code, delete on 3 wrong attempts, delete immediately on match).
   - If code valid: update Notion `提现密码` to `hashPasswordScrypt(new_password)`, clear `cache:pwd_err:${userCode}`, return `{ ok: true, message: '密码重置成功' }`.

## Testing Command
`npm test __tests__/pages/api/affiliate/password.test.js` in `/home/morav/myblog/NotionNext`

## Git Commit
`git add pages/api/affiliate/password.js __tests__/pages/api/affiliate/password.test.js`
`git commit -m "feat(api): add affiliate password initialization, login, and progressive recovery API"`
