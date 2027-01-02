# NotionNext `v4.11.1` Batch 2 Implementation Report

- **Repository**: `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main`
- **Branch**: `feat/upgrade-notionnext-4.11.1` (uncommitted working tree, not pushed)
- **Scope**: Dependency upgrade to Next `15.5.x` + `notion-client`/`notion-utils`/`react-notion-x` `7.12.1`, `patch-package` alignment, and verification gate.

---

## 1. CSS Sanity Check (`PostLock.js` & `themes/heo/style.js`)
- `themes/heo/style.js` lines 288–294 already define `.heo-accent-btn` (`background: var(--heo-accent); color: var(--heo-btn-on-accent);`) and `.heo-accent-btn:hover` (`background: var(--heo-accent-hover);`).
- `themes/heo/components/PostLock.js` line 57 already uses `heo-accent-btn`. No edit required.

---

## 2. `package.json` & Installed Versions
Updated `version` to `"4.11.1"` and bumped target packages while preserving all Mynotion custom scripts, `@edgeone/pages-blob`, `qrcode`, `react-force-graph-2d`, `patch-package`, `postinstall`, `overrides`, `jest@30`, and `@testing-library/react@16`, with **zero** `@clerk/*` or `gsap` dependencies added:

- `next`: `^14.2.30` -> `^15.5.27` (installed: `15.5.31`)
- `@next/bundle-analyzer`: `^12.3.7` -> `^15.5.27` (installed: `15.5.31`)
- `notion-client`: `7.10.0` -> `7.12.1` (installed: `7.12.1`)
- `notion-utils`: `7.10.0` -> `7.12.1` (installed: `7.12.1`)
- `react-notion-x`: `7.10.0` -> `7.12.1` (installed: `7.12.1`)
- `js-md5`: `^0.8.3` -> `^0.9.2` (installed: `0.9.2`)
- `axios`: `^1.18.1` -> `^1.20.0`
- `@supabase/supabase-js`: `^2.107.0` -> `^2.117.3`
- `@tabler/icons-react`: `^3.36.1` -> `^3.49.0`
- `@vercel/functions`: `^3.7.5` -> `^3.9.11`
- `p-limit`: `^7.3.0` -> `^7.3.3`

Verification:
- `node -p "'next=' + require('./node_modules/next/package.json').version + ' rnx=' + require('./node_modules/react-notion-x/package.json').version + ' js-md5=' + require('./node_modules/js-md5/package.json').version"` -> `next=15.5.31 rnx=7.12.1 js-md5=0.9.2`
- `grep -rn -i "clerk" package.json` -> `NO_CLERK_IN_PACKAGE_JSON`

---

## 3. `patch-package` Status & Fix
During `pnpm install --no-frozen-lockfile`, `postinstall: patch-package` failed with 2 errors:
1. `patches/notion-utils+7.10.0.patch` did not match installed `notion-utils@7.12.1` (and `node_modules/notion-utils/build/index.js` line 449 still has `const uuidToId = (uuid) => uuid.replaceAll("-", "");` without null safety).
2. `patches/vitepress-chat+0.0.3.patch` targeted `node_modules/vitepress-chat`, which is not present in `package.json`/`node_modules` (and was removed upstream in `v4.11.1`).

Fix applied:
- Removed `patches/notion-utils+7.10.0.patch` and `patches/vitepress-chat+0.0.3.patch`.
- Added `patches/notion-utils+7.12.1.patch` applying the same null-safe `uuidToId` patch (`const uuidToId = (uuid) => uuid?.replaceAll("-", "") ?? "";`).
- Verified `pnpm run postinstall` exits 0 with `notion-utils@7.12.1 ✔`.

---

## 4. Next.js 15 Compatibility Notes
- `tsconfig.json`: Next.js 15 automatically added `"target": "ES2017"` and reformatted `paths` / `lib` arrays during `next build`.
- `next-env.d.ts`: Restored via `git checkout -- next-env.d.ts` after removing the temporary `.next-heo-411` directory so no `.next-heo-411/types/routes.d.ts` reference remains tracked.
- `next.config.js`: Next 15 logs deprecation warnings for `swcMinify: true`, `experimental.swrDelta: 86400`, and `publicRuntimeConfig`. Both `swcMinify: true` and `swrDelta: 86400` were intentionally preserved because `scripts/final-validation.js` and `__tests__/lib/cache/publicContentCache.test.js` explicitly assert their presence.

---

## 5. Verification Gate Results
- **Jest Regression Suites** (actual paths `__tests__/pages/postUnlock.test.js` & `__tests__/lib/postAccess.test.js`):
  - `./node_modules/.bin/jest __tests__/auth-removal-boundary.test.js __tests__/config/auth-dependencies.test.js __tests__/themes/heo __tests__/lib/themeFilter.test.js __tests__/pages/postUnlock.test.js __tests__/lib/postAccess.test.js __tests__/hooks/useProtectedPost.test.js --runInBand` -> **10 suites passed, 98 tests passed**.
- **`pnpm test:notion-worker`**: -> **4 suites passed, 31 tests passed**.
- **Additional Cache / ISR / Redirect / Security Suites**:
  - `__tests__/lib/cache/publicContentCache.test.js`, `__tests__/lib/db/private-route-tombstone.test.js`, `__tests__/pages/public-isr-policy.test.js`, `__tests__/pages/stored-slug-redirect.test.js` -> **4 suites passed, 60 tests passed**.
  - `__tests__/pages/api/cache-security.test.js` -> **1 suite passed, 3 tests passed**.
- **Heo `next build`**:
  - `NEXT_DIST_DIR=.next-heo-411 NEXT_PUBLIC_THEME=heo NEXT_PUBLIC_SITE_ROLE=content BUILD_MODE=true timeout 180 ./node_modules/.bin/next build` -> **Exited 0** (`✓ Checking validity of types`, `✓ Compiled successfully in 20.2s`, full build + SSG/ISR generation in `1m27s`). Cleaned `.next-heo-411` afterward.
- **`pnpm verify:edgeone-build` / EdgeOne Build Contract**:
  - `pnpm verify:edgeone-build` failed against default `.next/BUILD_ID` (`ENOENT: no such file or directory, open '.../.next/BUILD_ID'`) because `.next` had no fresh build.
  - Evaluating `verifyBuildContract` directly against `.next-heo-411/BUILD_ID` and `.next-heo-411/prerender-manifest.json` + `edgeone.json` succeeded: `{"buildId":"MU13SJQidyUYf8z46kIf-","checkedRoutes":["/zh-CN","/zh-CN/archive"]}`.
- **`pnpm type-check`**:
  - Exited 2 with 26 pre-existing TypeScript errors in 4 `__tests__/*.ts` files (`__tests__/cloud-functions/knowledge-graph-bundle.test.ts`, `__tests__/lib/db/notion/RateLimiter.test.ts`, `__tests__/lib/knowledge-graph/refresh.test.ts`, `__tests__/pages/notion-webhook.test.ts`); `next build` type validation passed.
- **`git diff --stat`**: `33 files changed, 869 insertions(+), 320 deletions(-)` (combined Batch 1 + Batch 2 uncommitted tree).
