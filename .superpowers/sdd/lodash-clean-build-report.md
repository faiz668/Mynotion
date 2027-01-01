# Lodash & Clean Vercel-Style Install / Build Verification Report

- **Target Repo**: `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main`
- **Branch**: `feat/upgrade-notionnext-4.11.1` (uncommitted `package.json` change with `"lodash": "^4.18.1"` in `dependencies`)
- **Date**: 2027-01-01

---

## 1. Bare-Import Dependency Audit

Scanned `themes/starter/`, `themes/heo/`, `components/`, `lib/`, and `pages/` for bare npm `import`/`export ... from`/`require()` specifiers (ignoring `@/*`, `./*`, `../*`, and Node built-ins), compared against `package.json` `dependencies`, `devDependencies`, and upstream tag `v4.11.1`.

### 1.1 Present in `package.json` `dependencies` (26)
`@headlessui/react`, `@notionhq/client`, `@supabase/supabase-js`, `@tabler/icons-react`, `@vercel/analytics`, `@waline/client`, `algoliasearch`, `feed`, `ioredis`, `js-md5`, `js-sha256`, `lodash`, `memory-cache`, `next`, `next-sitemap`, `notion-client`, `notion-utils`, `p-limit`, `qrcode`, `react`, `react-dom`, `react-facebook`, `react-force-graph-2d`, `react-hotkeys-hook`, `react-notion-x`, `react-tweet-embed`.

### 1.2 In `devDependencies` Only (0)
None.

### 1.3 Missing from `package.json` `dependencies` (6)

| Package | Where Imported | Status in Clean Install / `v4.11.1` | Risk / Action |
|---|---|---|---|
| `lodash.throttle` | `themes/heo/components/Catalog.js`, `themes/heo/components/Header.js` | Aliased in `next.config.js` (`webpack`) to `lib/utils/throttle.js` | Safe (aliased; `lodash` is also installed) |
| `@fisch0920/medium-zoom` | `components/NotionPage.js` | Not in `v4.11.1` `package.json`; transitive dep of `react-notion-x@7.12.1`, hoisted to top-level `node_modules` by both npm and pnpm (`shamefully-hoist=true`) | Works under npm & pnpm today; consider declaring directly if strict isolation is ever enabled |
| `katex` | `components/KatexReact.js`, `components/NotionPage.js`, `lib/plugins/mhchem.js` | Not in `v4.11.1` `package.json`; transitive dep of `react-notion-x@7.12.1`, hoisted | Works under npm & pnpm today |
| `prismjs` | `components/PrismMac.js` | Not in `v4.11.1` `package.json`; transitive dep of `react-notion-x@7.12.1`, hoisted | Works under npm & pnpm today |
| `prop-types` | `components/FacebookMessenger.js`, `pages/[prefix]/index.js` | Not in `v4.11.1` `package.json`; transitive dep of `react-facebook@8.1.4` (`react-spinner-children@1.0.8`), `react-force-graph-2d@1.29.4`, and `react-notion-x@7.12.1` (`react-modal@3.16.3`), hoisted | Works under npm & pnpm today |
| `web-vitals` | `components/PerformanceMonitor.js` (`import('web-vitals')`) | Not in `v4.11.1` `package.json` and **not installed** in `node_modules` | Non-blocking: `PerformanceMonitor` is unused (zero references across `pages/`, `components/`, `themes/`, `lib/`) and uses a caught dynamic `import()` |

---

## 2. Clean Vercel Install Simulation (`scripts/vercel-install.sh`)

### 2.1 Disk Space Constraint on `/tmp`
- `df -h /tmp` reported a `512M` `tmpfs` (`512M` available).
- Copying the repo excluding `node_modules`, `.next*`, `.git`, `.superpowers` used `207M` (`docs/` alone is `174M`, though `.vercelignore` excludes `docs/` on real Vercel uploads), leaving `306M` free.
- Initial `bash scripts/vercel-install.sh` in `/tmp/vercel-clean-build` failed with `ENOSPC: no space left on device` during `npm install`.
- Cleaned `/tmp/vercel-clean-build` and re-ran the exact same clean `tar` extraction + install/build workflow in `/var/tmp/vercel-clean-build` (`2.0G` `tmpfs`, `2.0G` available).

### 2.2 Install Result in `/var/tmp/vercel-clean-build`
- Command: `bash scripts/vercel-install.sh`
- Result: **Exit 0** (`28s` total; `added 414 packages in 22s`)
- `patch-package 8.0.1`: `notion-utils@7.12.1 ✔` applied cleanly
- Original `package.json` restored cleanly (`[vercel-install] Restored original package.json`)
- Disk usage after install: `867M` used on `/var/tmp`
- Verified files & versions:
  - `/var/tmp/vercel-clean-build/node_modules/lodash/throttle.js` (`2709` bytes)
  - `/var/tmp/vercel-clean-build/node_modules/lodash/escapeRegExp.js` (`871` bytes)
  - `lodash`: `4.18.1`
  - `next`: `15.5.31`
  - Hoisted transitive deps verified present: `@fisch0920/medium-zoom`, `katex`, `prismjs`, `prop-types`

---

## 3. Clean `starter` Vercel Build

- Command:
  ```bash
  NEXT_DIST_DIR=.next-starter NEXT_PUBLIC_THEME=starter NEXT_PUBLIC_SITE_ROLE=landing BUILD_MODE=true NOTION_BUILD_RATE_MAX_PER_MINUTE=50 NOTION_BUILD_RATE_MIN_INTERVAL_MS=1200 ./node_modules/.bin/next build
  ```
- Exit code: **0**
- Webpack compile time: **19.7s** (`✓ Compiled successfully in 19.7s`)
- Total command wall time: **66.2s** (`66243 ms`)
- Static pages generated: **13/13** (`[ThemeFilter] Building with 1/25 themes: [starter]`)
- `Module not found` errors: **0**

---

## 4. Clean `heo` Content Build

- Command:
  ```bash
  NEXT_DIST_DIR=.next-heo NEXT_PUBLIC_THEME=heo NEXT_PUBLIC_SITE_ROLE=content BUILD_MODE=true ./node_modules/.bin/next build
  ```
- Exit code: **0**
- Webpack compile time: **18.6s** (`✓ Compiled successfully in 18.6s`)
- Total command wall time: **78.1s** (`78111 ms`)
- Static pages generated: **17/17** (`[ThemeFilter] Building with 1/25 themes: [heo]`)
- `Module not found` errors: **0**

---

## 5. Cleanup, Main Repo Sync, and Jest Verification

- Cleaned `/var/tmp/vercel-clean-build` (`1.3G` total with both `.next-*` artifacts) and temporary logs.
- Main repo sync: `pnpm install --no-frozen-lockfile` in `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main` succeeded in `10.9s` (`patch-package 8.0.1` -> `notion-utils@7.12.1 ✔`).
- Jest command:
  ```bash
  ./node_modules/.bin/jest __tests__/auth-removal-boundary.test.js __tests__/config/auth-dependencies.test.js __tests__/themes/heo __tests__/lib/themeFilter.test.js --runInBand
  ```
- Result: **Test Suites: 7 passed, 7 total | Tests: 45 passed, 45 total | Time: 3.059 s**
