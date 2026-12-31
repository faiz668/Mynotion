# Task 6 Brief: [Frontend/UI] 官网推广与提现中心独立大盘页面 (pages/affiliate.js)

## Target Codebase
Repository: `/home/morav/myblog/NotionNext`

## Files to touch
- Create: `/home/morav/myblog/NotionNext/pages/affiliate.js`

## Global Constraints
- React 18, Next.js page component with `Layout` or standalone clean layout.
- Icons: `@tabler/icons-react` (e.g. `IconShieldCheck`, `IconCreditCard`, `IconBuildingBank`, `IconLock`, `IconEye`, `IconEyeOff`, `IconCopy`, `IconCheck`, `IconAlertTriangle`, `IconWorld`, `IconArrowRight`, `IconRefresh`).
- Tailwind CSS with full dark mode support (`dark:...`).
- Global currency: USD (`$XX.XX`).
- Minimum withdrawal threshold: `$30.00 USD`.
- Live exchange rate banner & official disclaimer:
  `“USD为全局唯一核算本币。金额仅为申请时根据公开市场汇率计算的参考预估，最终打款以管理员在支付宝/银行出款时的实际清算汇率为准。”`
- Button loading & debounce protection: `disabled={loading}` on all form submissions.

## Detailed Requirements & State Machine
1. **Hash Token Extraction & Instant Clean**:
   - On page mount, parse `window.location.hash` for `token`.
   - If token found, store in `sessionStorage` and immediately call `window.history.replaceState(null, '', window.location.pathname + window.location.search)`.
2. **Region Selection Modal & Capsule Switcher**:
   - Check `localStorage.getItem('clipper_affiliate_region')`.
   - If missing, render centered modal:
     - 🇨🇳 中国大陆 (支付宝打款，人民币等值到账)
     - 🌐 国际海外 (Wise 本地银行打款，支持 USD/EUR/GBP/AUD 等)
   - Save choice to localStorage.
   - Persistent top-bar capsule switcher allows switching between Alipay and Wise modes anytime.
3. **Initial Password Setup Modal (Option A)**:
   - When authenticated via token and `has_password === false`, automatically pop up modal.
   - Shows user's Notion email & code (read-only), two password inputs (6-32 chars), and `[ 确认完成设置 ]` button.
   - Calls `POST /api/affiliate/password` with `action: 'init'`.
   - Once set, toast success and never show again.
4. **Public Card Mode vs Authenticated Dashboard**:
   - When no token/session is available, render handsome public card for the referral code (with benefits, download button, and `[ 推荐人登录 ]` button in header).
   - Clicking `[ 推荐人登录 ]` opens modal with Notion Email, User Code, Password.
   - Calls `POST /api/affiliate/password` with `action: 'login'`.
   - On success, stores session token and unlocks authenticated dashboard in-place.
5. **Progressive Password Change Modal**:
   - Normal mode: Old password + New password + Confirm password.
   - Submits `action: 'change_with_old'`.
   - If server returns `require_email_verify: true` (after 5 failed attempts), seamlessly transforms modal into:
     - 6-digit email OTP (with 60s cooldown resend button calling `/api/affiliate/send-verify-code`) + New password + Confirm password.
     - Submits `action: 'reset_with_code'`.
6. **Domestic Alipay Panel**:
   - Balance card: USD balance (`$XX.XX`) + Estimated CNY (`¥XXX.XX`) at live rate.
   - Disclaimer banner.
   - Alipay binding form with real-name warning banner.
   - Withdrawal submission form ($30 min threshold, single pending lock check).
   - When `is_locked === true` (status is `待打款`), button renders as `[ 审核打款中，完成后可发起下一笔 ]` (disabled, amber background).
7. **Overseas Wise Panel**:
   - Balance card: USD balance.
   - Cascading country & currency selector:
     - 🇪🇺 Europe (EUR) -> IBAN (real-time MOD-97 algorithm validation).
     - 🇺🇸 United States (USD) -> 9-digit Fedwire/ACH Routing (real-time weighted algorithm validation) + Account Number + Account Type + Street Address.
     - 🇬🇧 United Kingdom (GBP) -> 6-digit Sort Code (`XX-XX-XX`) + 8-digit Account Number.
     - 🇦🇺 Australia (AUD) -> 6-digit BSB (`XXX-XXX`) + Account Number.
     - 🇨🇦 Canada (CAD) -> Transit Number (5) + Institution (3) + Account.
     - 🌐 Other Countries -> SWIFT/BIC Code + Account Number.
   - Warning banner: *Wise 跨境手续费由用户承担，从实际出款中扣除*.
   - Withdrawal submission with live algorithm error highlights.

## Testing & Verification
- Compile without any Next.js/React errors.
- Test in browser.
