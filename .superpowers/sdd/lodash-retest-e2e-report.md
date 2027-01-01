# Dual-Theme E2E Retest Report (`87261b7`)

- **Branch / Commit**: `feat/upgrade-notionnext-4.11.1` @ `87261b7` (`fix(deps): add lodash to dependencies for Vercel build`)
- **Tooling**: Playwright (`playwright-core` + `@sparticuz/chromium`) against live `next dev` servers on isolated ports (`3000` & `3001`)

---

## Part 1: `starter` Theme E2E (Port 3000 — `lodash/throttle` Scroll Verification)

- **Status**: **PASS**
- **Readiness**: `http://localhost:3000/` returned HTTP `200`.
- **Header & Logo**: `<header class="ud-header ...">` (`1600×57`) and `.navbar-logo` rendered cleanly on `1600×1000`.
- **`lodash/throttle` Scroll Exercise**:
  - Initial (`scrollY = 0`): `sticky` class absent.
  - Scrolled (`window.scrollTo(0, 400)`): `sticky` class added (`ud-header ... sticky`).
  - Returned to top (`window.scrollTo(0, 0)`): `sticky` class removed.
- **Desktop Overflow (`1600×1000`)**: `scrollWidth = 1600 <= innerWidth = 1600` (0 overflow).
- **Errors**:
  - `Module not found` / `lodash` / `throttle` errors: **0** (browser & server log).
  - Real `pageerror`: **0** (3 offline noise entries from `cdnjs.cloudflare.com`).
  - Real `console.error`: **0** (3 offline noise errors from `cdnjs.cloudflare.com` `net::ERR_TUNNEL_CONNECTION_FAILED`).
- **Screenshot**: [`/home/hatch/workspace/shot/starter-411-lodash-e2e.jpg`](file:///home/hatch/workspace/shot/starter-411-lodash-e2e.jpg)

---

## Part 2: `heo` Theme E2E Retest (Port 3001)

- **Status**: **PASS**
- **Readiness**: `http://localhost:3001/` returned HTTP `200`.
- **API Smoke Checks**:
  - `POST /api/post/unlock` (cross-origin `Origin: https://evil.example`) → **HTTP `403`** (`{"error":"Forbidden"}`).
  - `POST /api/cache` (no token) → **HTTP `503`** (`{"status":"error","message":"Cache cleaning is disabled: Token not configured"}`).
- **Homepage Light (`1600×1000`)**:
  - `data-theme="light"`, `body` background `rgb(242, 238, 228)` (`--heo-bg: #f2eee4`, `--heo-surface: #faf7f0`).
  - `<nav id="nav">` contains no `归档`.
  - `#tag-filter-bar` displays guidance prompt: `专题: 请先在上方选择「主题」，再展开对应二级专题 ① 主题 → ② 专题 → ③ 文章`.
  - Screenshot: [`/home/hatch/workspace/shot/heo-411-retest-home-light.jpg`](file:///home/hatch/workspace/shot/heo-411-retest-home-light.jpg)
- **Progressive Navigation Flow**:
  - Clicked `职业领域` → `/category/职业领域` (`#tag-filter-bar` showed `专题: 全部专题 法务 1`).
  - Clicked `法务` → `/category/职业领域?topic=法务`, breadcrumb displayed `全部 / 职业领域 / 法务 · 共 1 篇`.
  - Clicked `/article/lawyer?topic=%E6%B3%95%E5%8A%A1` → loaded `法律skill | NotionNext BLOG`.
- **Article Dark Mode (`1600×1000`)**:
  - Toggled via `#darkModeButton` → `data-theme="dark"`, `body` background `rgb(18, 19, 20)` (`--heo-bg: #121314`).
  - `.notion-quote` computed background: `rgba(31, 32, 35, 0.86)` (warm graphite).
  - Screenshot: [`/home/hatch/workspace/shot/heo-411-retest-article-dark.jpg`](file:///home/hatch/workspace/shot/heo-411-retest-article-dark.jpg)
- **Mobile Overflow (`390×844`)**:
  - Article (`/article/lawyer?topic=...`): `scrollWidth = 390 <= innerWidth = 390` (0 overflow).
  - Homepage (`/`): `scrollWidth = 390 <= innerWidth = 390` (0 overflow).
- **Errors**:
  - `Module not found` / `lodash` / `throttle` / uncaught JS errors in `/tmp/heo-retest.log`: **0**.
  - Real `pageerror`: **0** (5 offline noise entries from `cdnjs.cloudflare.com`).
  - `console.error` total: **15** — **10** offline network noise (`ERR_TUNNEL_CONNECTION_FAILED` on `cdnjs.cloudflare.com` & `images.unsplash.com`), **5** non-tunnel dev console messages (2× Next.js `legacyBehavior` deprecation warning, 1× React `LoadingCover` `<style jsx global>` warning, 2× local `404` on `/article/%E2%9C%8D%EF%B8%8F` emoji asset path).

---

## Cleanup Verification

- `.next-starter` and `.next-heo` removed.
- Ports `3000` and `3001` confirmed free.
- `next-env.d.ts` restored; workspace clean apart from untracked `.superpowers/sdd/` reports.
