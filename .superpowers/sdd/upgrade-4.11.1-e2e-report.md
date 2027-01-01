# Next.js 15.5 / NotionNext 4.11.1 E2E Verification Report

- **Branch**: `feat/upgrade-notionnext-4.11.1`
- **Repository**: `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main`
- **Runtime**: `Next.js 15.5.31` (verified in `/tmp/heo-411-dev.log`), `NEXT_DIST_DIR=.next-heo NEXT_PUBLIC_THEME=heo NEXT_PUBLIC_SITE_ROLE=content` on `http://localhost:3001`
- **Timestamp**: `2027-01-01T06:31:26.647Z`
- **Playwright Script**: `/tmp/heo-411-e2e.mjs` (run from `/home/hatch/workspace/shot`, raw results `/tmp/heo-411-e2e-results.json`)

---

## 1. API Security Smoke Tests (`curl`)

| Endpoint | Request | HTTP Status | Response Body | Result |
| --- | --- | --- | --- | --- |
| `POST /api/post/unlock` | No `Origin`, bad body `{"bad":"body"}` | `400 Bad Request` | `{"error":"Invalid request"}` | **PASS** (no unlocked content) |
| `POST /api/post/unlock` | No `Origin`, valid-shaped body (`postId` 32-hex, wrong password) | `404 Not Found` | `{"error":"Article not found"}` | **PASS** (no unlocked content) |
| `POST /api/post/unlock` | Cross-origin `Origin: https://evil.example` | `403 Forbidden` | `{"error":"Forbidden"}` | **PASS** (CSRF/origin guard active) |
| `POST /api/post/unlock` | Same-origin `http://localhost:3001`, bad body | `400 Bad Request` | `{"error":"Invalid request"}` | **PASS** |
| `GET /api/cache` | No auth token | `405 Method Not Allowed` | `{"status":"error","message":"Method not allowed"}` | **PASS** (method check precedes auth) |
| `POST /api/cache` | No auth token | `503 Service Unavailable` | `{"status":"error","message":"Cache cleaning is disabled: Token not configured"}` | **PASS** (fail-closed) |

---

## 2. Playwright E2E Scenario Summary

| Scenario | Status | Key Verified Assertions |
| --- | --- | --- |
| 1. Homepage Light (`homeLight`) | **PASS** | No `归档`/`/archive` in `<nav id="nav">`; `#category-bar` visible (`全部`, `职业领域 1`); `#tag-filter-bar` shows `请先在上方选择「主题」，再展开对应二级专题`; clicking guidance button adds `heo-theme-pulse`; `data-theme="light"`, `--heo-bg: #f2eee4`, `--heo-surface-solid: #faf7f0`, `--heo-accent: #8f6418`. *(Pre-existing SSR note: initial light `meta[name="theme-color"]` starts as `#000000` from `components/SEO.js` until toggled.)* |
| 2. Homepage Dark (`homeDark`) | **PASS** | Toggled `#darkModeButton:visible`; `data-theme="dark"`, `--heo-bg: #121314`, `--heo-surface-solid: #18191b`, `meta[name="theme-color"]: #121314`. |
| 3. Progressive 3-Step Flow (`progressiveFlow`) | **PASS** | Light mode → clicked `职业领域` (`/category/%E8%81%8C%E4%B8%9A%E9%A2%86%E5%9F%9F`) → clicked `法务` (`?topic=%E6%B3%95%E5%8A%A1`) → breadcrumb `全部 / 职业领域 / 法务 · 共 1 篇`, card tag pill `法务` visible; **0 React `key` warnings** (`BlogPostListPage` key warning is **GONE**). |
| 4. Article Detail Light & Dark (`articleDetail`) | **PASS** | Route `/article/lawyer?topic=%E6%B3%95%E5%8A%A1`; `#notion-article` & `body.heo-is-article` present. Light: `--heo-bg: #f2eee4`, `--heo-surface-solid: #faf7f0`, `#nav` ink `rgb(32, 28, 22)`, `WavesArea` fill `rgb(242, 238, 228)`, `.heo-read-progress` grew `2%` (`32px`) → `6.93289%` (`110.921875px`) after 500px scroll. Dark: `data-theme="dark"`, `--heo-bg: #121314`, `--heo-surface-solid: #18191b`, `WavesArea` fill `rgb(18, 19, 20)`. |
| 5. Dark Callout / Quote Tint Check | **PASS** | On `/article/lawyer`, DOM contains `0` `.notion-callout` blocks and `2` `.notion-quote` blocks. Inspected `.notion-quote` computed style in dark mode: `backgroundColor: rgba(31, 32, 35, 0.86)`, `borderLeftColor: rgb(218, 181, 90)`, `color: rgb(210, 208, 202)` — neutral graphite override is active with zero navy-blue tint (`themes/heo/style.js` applies the identical `background: var(--heo-surface-soft) !important` rule to both `.notion-callout` and `.notion-quote`). |
| 6. Mobile `390×844` (`mobile`) | **PASS** | `scrollWidth === 390 <= innerWidth (390)`; mobile drawer opened with links `主页 (/)`, `关于 (/about)`, `法务1 (/tag/%E6%B3%95%E5%8A%A1)`; no `归档` or `/archive`. |

---

## 3. Console & Page Errors Breakdown

- **`BlogPostListPage` missing `key` warning**: **0** (FIXED — confirmed absent on `/category/...`).
- **`pageerror` (6 total / 0 real app crashes)**: All 6 were offline-sandbox `loadExternalResource` rejections for `cdnjs.cloudflare.com` (`wow.min.js`, `webfontloader.js`, `animate.css`).
- **Real app `console.error` (3 of 17)**:
  1. `legacyBehavior` deprecation notice (`@next/codemod new-link`, 2 occurrences: `homeLight`, `mobile`) — Next.js 15.5 deprecation warning on `next/link` `legacyBehavior`.
  2. `Warning: Received true for a non-boolean attribute global ... at LoadingCover (./components/LoadingCover.js:20:95)` (1 occurrence: `progressiveFlow`) — pre-existing shared component warning.
- **Real app `console.warn` (8 total)**:
  - 2× Next.js 15 deprecation warning: `Runtime config is deprecated and will be removed in Next.js 16. Please remove the usage of "next/config" from your project.`
  - 6× `Load Error https://cdnjs.cloudflare.com/...` (offline sandbox CDN block).
- **Benign offline-sandbox / site-icon noise (14 `console.error` + 2 HTTP 404s)**:
  - 12× `Failed to load resource: net::ERR_TUNNEL_CONNECTION_FAILED` (blocked external CDNs/fonts/images).
  - 2× `404` on `/✍️` and `/article/✍️` (Notion emoji site icon resolved as relative URL).

---

## 4. Screenshots & Cleanup

All 6 screenshots generated and visually inspected under `/home/hatch/workspace/shot/`:
- `/home/hatch/workspace/shot/heo-411-home-light.jpg` (87K)
- `/home/hatch/workspace/shot/heo-411-home-dark.jpg` (86K)
- `/home/hatch/workspace/shot/heo-411-topic-filter.jpg` (86K)
- `/home/hatch/workspace/shot/heo-411-article-light.jpg` (151K)
- `/home/hatch/workspace/shot/heo-411-article-dark.jpg` (148K)
- `/home/hatch/workspace/shot/heo-411-mobile.jpg` (15K)

Dev server stopped, temporary `.next-heo` removed, `next-env.d.ts` restored, and port `3001` verified free.
