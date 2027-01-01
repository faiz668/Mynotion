# Heo ui17 Theme E2E Verification Report

- **Branch**: `feat/heo-ui17-theme`
- **Target**: `http://localhost:3001` (`NEXT_DIST_DIR=.next-heo NEXT_PUBLIC_THEME=heo NEXT_PUBLIC_SITE_ROLE=content`)
- **Timestamp**: `2027-01-01T05:43:57.941Z`
- **Runner Script**: `/tmp/heo-e2e.mjs` (adjusted `waitUntil: 'networkidle'` → `'domcontentloaded'` + `document.readyState !== 'loading'` in `waitForPageSettled` to prevent 90s stalls on Next.js HMR / offline external CDN requests, and `#darkModeButton:visible` + restoring light mode before switching to the mobile viewport)
- **Raw Results**: `/tmp/heo-e2e-results.json`
- **Dev Server Log**: `/tmp/heo-dev.log`

---

## Scenario Summary

| Scenario | Status | Passed Assertions | Notes |
| --- | --- | --- | --- |
| 1. Console & Page Errors (`errors`) | **FAIL** | — | 0 fatal runtime crashes; 2 real React dev warnings (`appConsoleErrorCount: 2`); 12 `pageErrors` & 23 `sandboxNetworkErrors` are offline-sandbox / site-icon artifacts |
| 2. Homepage Light (`homeLight`) | **FAIL** | 4 / 5 | `meta[name="theme-color"]` stayed `#000000` on initial light load instead of `#f2eee4` |
| 3. Homepage Dark (`homeDark`) | **PASS** | 4 / 4 | `data-theme="dark"`, `--heo-bg: #121314`, `--heo-surface-solid: #18191b`, `meta[name="theme-color"]: #121314` |
| 4. Progressive 3-Step Flow (`progressiveFlow`) | **PASS** | 5 / 5 | Theme (`职业领域`) → Topic (`法务`, `?topic=法务`) → 3-step breadcrumb (`全部/职业领域/法务 · 共 1 篇`) → filtered post (`/article/lawyer?topic=%E6%B3%95%E5%8A%A1`) |
| 5. Article Detail Light & Dark (`articleDetail`) | **PASS** | 7 / 7 | `#notion-article` & `body.heo-is-article` present, light/dark token parity, readable nav links, `.heo-read-progress` (`135.5px` / `8.47%` after 500px scroll), wave fill `rgb(242, 238, 228)` |
| 6. Mobile Viewport 390×844 (`mobile`) | **PASS** | 3 / 3 | `scrollWidth === 390` (no horizontal overflow), drawer opened, no `归档`/`/archive` link |

---

## Detailed Findings

### Real App Bugs / Warnings Found
1. **Initial Light Mode `<meta name="theme-color">` remains `#000000` (`homeLight` failure)**
   - Observed: On `/` and `/article/lawyer` in initial light mode, `meta[name="theme-color"]` content was `#000000` instead of `#f2eee4`.
   - Root cause (inspected read-only): `components/SEO.js:188` renders `<meta name='theme-color' content={BACKGROUND_DARK} />` (`#000000`) inside `<Head>`, which overrides/races with `LayoutBase`'s `useEffect` in `themes/heo/index.js:72` on initial load. Manually toggling theme via `DarkModeButton` (`themes/heo/components/DarkModeButton.js:18`) updates it properly (`#121314` in dark mode).
2. **Missing React `key` prop in `BlogPostListPage` (`themes/heo/components/BlogPostListPage.js:26`)**
   - Observed in browser console on `/category/[category]`:
     `Warning: Each child in a list should have a unique "key" prop. Check the render method of BlogPostListPage.`
3. **Non-boolean `global` attribute on `<style>` in `components/LoadingCover.js:20`**
   - Observed in browser console (shared component):
     `Warning: Received true for a non-boolean attribute global ... at style ... at LoadingCover`.

### Benign Offline Sandbox / Environment Noise (Not ui17 Bugs)
- **External CDN `ERR_TUNNEL_CONNECTION_FAILED` (20 console errors) & `pageErrors` (12 rejections)**:
  - Offline sandbox blocked `cdnjs.cloudflare.com` (`animate.css`, `wow.min.js`, `webfontloader.js`), `images.unsplash.com` cover image, and Google Fonts. `loadExternalResource` rejected with pathname strings `/cdnjs.cloudflare.com/...`, triggering Playwright `pageerror`.
- **Site Icon 404 (`GET /✍️` / `GET /article/✍️`, 3 console 404s)**:
  - Notion site icon is the emoji `"✍️"` rather than an image URL, so `<LazyImage data-src="✍️">` resolves as a relative path returning `404`.
- **Redis route-state log in `/tmp/heo-dev.log`**:
  - `[stored-slug-redirect] route state unavailable: Error: Route state requires an initialized ioredis client. Check REDIS_URL.` — expected without local Redis; SSR falls back cleanly to published build fallback.

---

## Generated Screenshots

All 6 screenshots were generated and visually verified under `/home/hatch/workspace/shot/`:
- `/home/hatch/workspace/shot/heo-e2e-home-light.jpg` (84K)
- `/home/hatch/workspace/shot/heo-e2e-home-dark.jpg` (82K)
- `/home/hatch/workspace/shot/heo-e2e-topic-filter.jpg` (84K)
- `/home/hatch/workspace/shot/heo-e2e-article-light.jpg` (179K)
- `/home/hatch/workspace/shot/heo-e2e-article-dark.jpg` (172K)
- `/home/hatch/workspace/shot/heo-e2e-mobile.jpg` (14K)
