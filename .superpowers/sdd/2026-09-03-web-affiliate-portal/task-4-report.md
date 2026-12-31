# Task 4 Report: [Backend/API] 密码初始设置、登录校验与渐进式重置接口 (pages/api/affiliate/password.js)

## Overview
- **Status:** DONE
- **Date:** 2026-09-03
- **Commit:** `fea26803a` - `feat(api): add affiliate password initialization, login, and progressive recovery API`

---

## Implemented Deliverables

### 1. Endpoint: `pages/api/affiliate/password.js`
Implemented a unified Next.js API route handler handling 4 critical password management lifecycle actions:
- **CORS & Preflight**: Full support for `OPTIONS` preflight with `Access-Control-Allow-Origin`, `Methods`, and `Headers`.
- **`action: 'init'`**:
  - Validates Bearer Token from Request Body (`req.body.token`) or Authorization header (`req.headers.authorization`).
  - Verifies token validity using Ed25519 `verifyServerToken`.
  - Enforces password length (6-32 chars) and matching confirmation.
  - Queries Notion Central DB by `Notion用户ID` or `专属码`.
  - Rejects with 400 if `提现密码` property is already present.
  - Generates Node.js native `scrypt` hash via `hashPasswordScrypt(password)` and updates Notion Central DB.
  - Invalidates user cache on change.
- **`action: 'login'`**:
  - Validates `email`, `user_code`, and `password`.
  - Queries Notion Central DB by `专属码` (title) and matches Notion user email.
  - Reads stored scrypt hash; rejects if password not set yet or scrypt verification fails.
  - Issues Ed25519 session token via `signLicenseToken` and returns `session_token`, `user_code`, and success message.
- **`action: 'change_with_old'`**:
  - Validates identity (via Bearer token or `{ email, user_code }`).
  - Queries Notion Central DB and retrieves user record.
  - Checks Redis/memory error counter (`cache:pwd_err:${userCode}`). If $\ge 5$, triggers progressive defense returning `{ ok: false, require_email_verify: true }`.
  - Verifies `old_password` with `verifyPasswordScrypt`. If invalid, increments error counter and returns remaining tries (or activates OTP requirement when reaching 5).
  - If valid, resets error counter, hashes `new_password` with `hashPasswordScrypt`, and updates Notion DB.
- **`action: 'reset_with_code'`**:
  - Validates `email`, `user_code`, `verify_code`, `new_password`, `confirm_password`.
  - Verifies user in Notion Central DB.
  - Checks 6-digit OTP in Redis / cache (`cache:verify_code:${email}`, `clipper:otp:${email}`, etc.).
  - Increments failure attempt on wrong code; burns/deletes OTP on 3rd wrong attempt.
  - On valid OTP match, immediately destroys OTP, clears `cache:pwd_err:${userCode}`, hashes `new_password` with `hashPasswordScrypt`, updates Notion DB, and returns 200.

### 2. Comprehensive Test Suite: `__tests__/pages/api/affiliate/password.test.js`
- 32 thorough unit and integration test cases covering:
  - CORS OPTIONS and non-POST 405 guards.
  - Invalid action rejection (400).
  - `init`: Token validation, password mismatch/length constraints, existing password protection, Notion DB update.
  - `login`: Missing fields, user not found, email mismatch, uninitialized password, wrong password, successful session token signing.
  - `change_with_old`: Password validations, identity resolution, lock status when error count $\ge 5$, error incrementation and remaining attempt calculation, lock activation at 5th error, correct password update and counter reset, Bearer token authorization.
  - `reset_with_code`: Input validations, Notion user lookup, expired OTP, wrong OTP attempt incrementing, 3-attempt OTP burn/self-destruct, successful password reset, cache clearing, and Notion DB update.

---

## Test Execution Summary
- Command: `npm test __tests__/pages/api/affiliate/password.test.js`
- Result: **32 passed, 32 total (100% PASS)**
- Full affiliate suite command: `npm test __tests__/pages/api/affiliate/`
- Result: **72 passed, 72 total (100% PASS)**

---

## Quality & Security Checks
- **Timing Safe Equal**: Uses constant-time buffer comparison to prevent timing attacks.
- **Cryptographic Hashing**: Scrypt derivation (Node.js built-in `crypto.scryptSync`) with high memory/work factor ($N=16384, r=8, p=1$).
- **Anti-Brute-Force & OTP Self-Destruction**: 5-attempt threshold for old password, 3-attempt hard burn for OTP verification code.
- **Zero New Dependencies**: Reuses existing `@/lib/notion-clipper-ledger` and Node standard libraries.
