# Review Report: `feat/heo-ui17-theme` (`themes/heo/`)

- **Branch:** `feat/heo-ui17-theme` (working tree changes in `themes/heo/`)
- **Spec Verdict:** **FAIL** (4 Critical, 5 Important, 8 Minor)
- **Jest Verification (`./node_modules/.bin/jest __tests__/themes/heo __tests__/lib/themeFilter.test.js --runInBand`):**
  - Exit Code: `0`
  - Suites: `3 passed, 3 total` (`__tests__/lib/themeFilter.test.js`, `__tests__/themes/heo/LanguageButton.test.js`, `__tests__/themes/heo/InfoCard.test.js`)
  - Tests: `17 passed, 17 total`

---

## Requirement Verification Summary

| # | Requirement | Status | Notes |
|---|---|---|---|
| 1 | Unified `ui17` light/dark tokens + `body.heo-is-article` + `Inter` / `Noto Serif CJK SC` | Partial | Core tokens in `themes/heo/style.js` match exact hex values; however `Header.js` breaks light-mode article top nav contrast, `WavesArea.js` uses old `#f7f9fe`/`#18171d` colors, and `--heo-font-serif` omits `'Noto Serif SC'` loaded by `conf/font.config.js`. |
| 2 | Top nav `归档` removed (default + `CUSTOM_MENU` / `customNav`) | Pass (with minor hardening notes) | `HEO_MENU_ARCHIVE: false` and `MenuListTop.js` / `MenuListSide.js` strip `归档` / `archive` / `/archive`; `MenuItemDrop` `show` check should align with `MenuListTop`, and `.html` / recursive `subMenus` in `MenuListSide` can be hardened. |
| 3 | Progressive 3-step flow (`先选主题 → 再选专题 → 最后文章`) | Partial | `!currentCategory` prompt + `#category-bar` pulse works; `?topic=` filtering works for `<= 12` posts via `allNavPages`, but breaks pagination (`PaginationNumber` strips `?topic=`, `BlogPostListPage` does not slice) and drops `tagItems` on filtered cards. |
| 4 | Article reading UX (`720px`, `16.8px / 1.92`, `heo-read-progress`, cinema frame + `影院关灯`) | Partial | `#notion-article` `font-size: 16.8px; line-height: 1.92` is overridden by `.notion` (`16px / 1.5`) in `styles/notion.css`; `cinemaOn` state leaks across article navigations and `hasVideo` misses unlocked password posts. |
| 5 | React/JSX bugs, hydration, imports, `Card.js` style forwarding, leftover clashing colors | Fail | Duplicate `style` prop in `Catalog.js`; `TouchMeCard` `style` dropped by `FlipCard.js`; `Card.js` forwards `style` properly; leftover `indigo-`/`yellow-600`/`blue-600`/`#18171d`/`#f7f9fe` remain in `WavesArea`, `PostAdjacent`, `MenuItemDrop`, `SocialButton`, `SlideOver`, `CategoryGroup`, `LayoutCategoryIndex`, `LayoutTagIndex`, `LayoutArchive`, `BlogPostArchive`, `SearchNav`, `PostLock`, `Hero`, `LatestPostsGroup`, `MenuGroupCard`. |

---

## Critical Findings

### C1. Duplicate `style` prop in `Catalog.js` overwrites TOC indentation
- **Location:** `themes/heo/components/Catalog.js:84-88`
- **Issue:** `<span ...>` has two `style` attributes:
  ```jsx
  style={{
    display: 'inline-block',
    marginLeft: tocItem.indentLevel * 16
  }}
  style={activeSection === id ? { color: 'var(--heo-accent-text)' } : undefined}
  ```
  In JSX, the second `style` prop completely overwrites the first, discarding `display: 'inline-block'` and `marginLeft: tocItem.indentLevel * 16` (and violating `react/jsx-no-duplicate-props`).
- **Fix:** Merge into a single `style` object:
  ```jsx
  style={{
    display: 'inline-block',
    marginLeft: tocItem.indentLevel * 16,
    ...(activeSection === id ? { color: 'var(--heo-accent-text)' } : {})
  }}
  ```

### C2. `TouchMeCard` passes `style` to `FlipCard`, which drops `props.style`
- **Location:** `themes/heo/components/TouchMeCard.js:16-22` and `components/FlipCard.js:11-16`
- **Issue:** `TouchMeCard` removed `bg-[#4f65f0] dark:bg-yellow-600` and passed `style={{ background: 'var(--heo-infocard-bg)', borderColor: 'var(--heo-border-strong)' }}` to `<FlipCard>`. However, `components/FlipCard.js` only forwards `props.className` onto `.flip-card-front` / `.flip-card-back` and ignores `props.style`. When `HEO_SOCIAL_CARD` is enabled, `TouchMeCard` renders with a transparent background and `text-white`, making text invisible against `#f2eee4` in Light Mode.
- **Fix:** Either forward `style={props.style}` onto `.flip-card-front` and `.flip-card-back` in `components/FlipCard.js`, or if changes must remain strictly inside `themes/heo/`, add a wrapper class in `TouchMeCard.js` (e.g., `heo-touchme-card`) and target `.heo-touchme-card .flip-card-front, .heo-touchme-card .flip-card-back` in `themes/heo/style.js`.

### C3. Top nav on Article Detail Pages renders white text (`#ffffff`) over opaque cream paper in Light Mode
- **Location:** `themes/heo/components/Header.js:43-52, 162-167`
- **Issue:** At `scrollS <= 1` on article routes (`postBgRef.current` truthy), `Header.js` sets `textWhite = true` and `navBgWhite = false`. Previously, `#nav` used `bg-transparent` when `!navBgWhite` so the dark `#post-bg` cover showed behind `#ffffff` text. Now `#nav` always applies `background: 'var(--heo-header-bg)'` (even when `!navBgWhite`) while still applying `color: textWhite ? '#ffffff' : 'var(--heo-ink)'`. In Light Mode, `--heo-header-bg` is `rgba(245, 241, 232, 0.86)` — rendering `#ffffff` links/icons (`MenuListTop`, `LanguageButton`, `RandomPostButton`, `SearchButton`, mobile menu icon) on cream paper, while `Logo` and `DarkModeButton` override their own color to dark ink.
- **Fix:** Either:
  1. Restore transparent header over `#post-bg` when `!navBgWhite && textWhite` (`background: navBgWhite ? 'var(--heo-header-bg)' : 'transparent'`, `borderBottom: navBgWhite ? '1px solid var(--heo-border)' : 'none'`) and let `Logo`/`DarkModeButton` respect `textWhite`, **or**
  2. Keep the unified frosted `--heo-header-bg` bar and stop setting `textWhite = true` on article pages so header text is always `var(--heo-ink)`.

### C4. `#notion-article` `16.8px / 1.92` typography & color overridden by `.notion` in `styles/notion.css`
- **Location:** `themes/heo/style.js:267-273` vs `styles/notion.css:88-92` and `components/NotionPage.js:114-116`
- **Issue:** `NotionPage` renders `<NotionRenderer>` inside `#notion-article`, producing a child `<div class="notion notion-app ...">`. `styles/notion.css:88-92` explicitly declares `.notion { font-size: 16px; line-height: 1.5; color: var(--fg-color); }`. Because `.notion` matches that inner element directly, `#theme-heo #notion-article`'s `font-size: 16.8px; line-height: 1.92;` is not inherited and falls back to `16px / 1.5` (and `color: var(--fg-color)` on non-`<p>` elements such as lists/callouts).
- **Fix:** Target `#theme-heo #notion-article, #theme-heo #notion-article .notion` in `themes/heo/style.js` for `font-size: 16.8px; line-height: 1.92; color: var(--heo-ink-prose);`, and map `--fg-color` inside `#theme-heo #notion-article` to `var(--heo-ink-prose)`.

---

## Important Findings

### I1. `?topic=` filtering breaks pagination (> 12 posts) and drops `tagItems` on `BlogPostCard`
- **Location:** `themes/heo/index.js:228-248`, `themes/heo/components/BlogPostListPage.js:18-40`, `themes/heo/components/PaginationNumber.js:20-26, 48-57, 92-97, 157-161`, `themes/heo/components/BlogPostCard.js:107-115`, `lib/db/SiteDataApi.js:1175-1188`
- **Issues:**
  1. `LayoutPostList` filters `allNavPages` when `currentCategory && selectedTopic` and passes all `matched` posts to `BlogPostListPage` with `page: 1`. Because `BlogPostListPage` does not slice `posts` by `POSTS_PER_PAGE`, >12 matched posts render all at once on Page 1 while still showing `PaginationNumber`.
  2. `PaginationNumber` strips query params (`router.asPath.split('?')[0]`), only preserving `router.query.s`. Clicking Page 2 on `/category/<theme>?topic=<tag>` navigates to `/category/<theme>/page/2` and loses `?topic=`.
  3. `getNavPages` strips `tagItems` from `allNavPages` (keeping only `tags: string[]`). Because `BlogPostCard.js:107` reads `post.tagItems`, all tag pills disappear on `?topic=` filtered cards.
- **Fix:**
  - Slice `matched` in `LayoutPostList` by `POSTS_PER_PAGE` using a `?topic=...&page=N` (or client-side page state) when `selectedTopic` is active, and preserve `topic` in `PaginationNumber` links (or use an `onPageChange` callback for client-filtered views).
  - In `LayoutPostList` (or `BlogPostCard.js:107`), normalize `tagItems`: `post.tagItems || (Array.isArray(post.tags) ? post.tags.map(name => ({ name })) : [])`.

### I2. `WavesArea.js` still paints old `#f7f9fe` / `#18171d` colors on Article Detail Pages
- **Location:** `themes/heo/components/WavesArea.js:9` (rendered via `themes/heo/components/PostHeader.js:148`)
- **Issue:** `const color = isDarkMode ? '#18171d' : '#f7f9fe'` produces a visible cool-white / purple-black seam against `#f2eee4` / `#121314` at the bottom of `PostHeader` on desktop (`>= 800px`).
- **Fix:** Replace with `var(--heo-bg)` (or `isDarkMode ? '#121314' : '#f2eee4'`).

### I3. `LayoutSlug` cinema mode state leaks across article navigations & `hasVideo`/`hasCode` misses unlocked posts
- **Location:** `themes/heo/index.js:403-420`
- **Issues:**
  1. `useEffect` for `hasCode` and `hasVideo` only depends on `[post?.id]`. If an article starts locked (`lock === true`), `#notion-article` is unmounted; after unlocking, `hasVideo` / `hasCode` stay `false`.
  2. Navigating from one article (with `cinemaOn === true`) to another article keeps `LayoutSlug` mounted and `isArticleRoute === true`, so `cinemaOn` stays `true` and `heo-cinema-mode` remains on `document.body`.
- **Fix:** Change dependency array to `[post?.id, lock]`, and add an effect/cleanup on `[post?.id]` that resets `setCinemaOn(false)` and removes `heo-cinema-mode` from `document.body`.

### I4. Leftover clashing `indigo-` / `yellow-600` / `blue-600` / `#f7f9fe` / `#18171d` on visible & secondary components
- **Locations & Fixes:**
  - `themes/heo/components/PostAdjacent.js:70,79,93` (visible on Article Detail Pages): replace `bg-white dark:bg-[#1e1e1e] dark:border-gray-600 hover:text-blue-600 dark:hover:text-yellow-600` with `var(--heo-surface-solid)`, `var(--heo-border)`, `var(--heo-ink)`, and `var(--heo-accent-text)`.
  - `themes/heo/components/MenuItemDrop.js:39,46` (Top Nav dropdown): replace `bg-white dark:bg-[#1e1e1e]` and `hover:bg-blue-600 dark:hover:bg-yellow-600` with `var(--heo-surface-solid)`, `var(--heo-border)`, and `var(--heo-accent)` / `var(--heo-btn-on-accent)`.
  - `themes/heo/components/SocialButton.js:33-114` (Footer on Home & Article pages): replace `dark:hover:text-indigo-400 hover:text-indigo-600` with `var(--heo-accent-text)` / `hover:opacity-75`.
  - `themes/heo/components/SlideOver.js:85,139,161,179` (Mobile menu drawer): replace `bg-white dark:bg-[#18171d]`, `hover:bg-blue-600`, `dark:bg-[#ff953e]` with `ui17` CSS variables.
  - `themes/heo/components/CategoryGroup.js:17-18`: replace `bg-indigo-600` / `hover:bg-indigo-600` with `var(--heo-accent)` / `var(--heo-btn-on-accent)`.
  - `themes/heo/index.js:615-635` (`LayoutCategoryIndex`) & `themes/heo/index.js:660-680` (`LayoutTagIndex`): replace `bg-white` (which has no dark variant and renders stark white in dark mode), `hover:bg-indigo-600`, `bg-[#f1f3f8]`, `group-hover:text-indigo-600` with `var(--heo-surface-solid)`, `var(--heo-border)`, and `var(--heo-accent)`.
  - `themes/heo/index.js:375` (`LayoutArchive`) & `themes/heo/components/BlogPostArchive.js:42,66,77`: replace `bg-white dark:bg-[#1e1e1e]` and `indigo-`/`yellow-600` hover colors with `ui17` tokens.
  - `themes/heo/components/SearchNav.js:24,38,40,51`, `themes/heo/components/PostLock.js:55`, `themes/heo/components/LatestPostsGroup.js:40-41`, `themes/heo/components/Hero.js:262,266`, `themes/heo/components/MenuGroupCard.js:47`: replace remaining `indigo-` / `yellow-600` / `#1a191d` classes with `ui17` tokens.

### I5. Webfont stack mismatch (`Noto Serif SC` vs `Noto Serif CJK SC`)
- **Location:** `themes/heo/style.js:46-50` vs `conf/font.config.js:11-15`
- **Issue:** `conf/font.config.js` loads Google Fonts `'Inter'`, `'Noto Sans SC'`, and `'Noto Serif SC'`, but `--heo-font-serif` in `themes/heo/style.js` lists `'Noto Serif CJK SC', 'Source Han Serif SC', ...` without `'Noto Serif SC'` (and `--heo-font-sans` lists `'Noto Sans CJK SC'` without `'Noto Sans SC'`). Browsers without local CJK Noto/Source Han fonts will miss the loaded webfont.
- **Fix:** Add `'Noto Serif SC'` to `--heo-font-serif` and `'Noto Sans SC'` to `--heo-font-sans`.

---

## Minor Findings

1. **`MenuItemDrop.js:7` vs `MenuListTop.js:86` `show` check inconsistency:** `MenuListTop.js:86` uses `link.show !== false`, while `MenuItemDrop.js:7` and `MenuItemCollapse.js:24` use `if (!link || !link.show) return null` (dropping items where `show` is `undefined`). Align both to `link.show === false`.
2. **`MenuListSide.js` archive stripping:** `MenuListSide.js:55` only filters top-level `links` and does not recursively strip `subMenus` like `MenuListTop.js:25-33`. Also, `isArchiveLink` in both files does not match `/archive.html` when `PSEUDO_STATIC` is enabled (`href.replace(/\.html$/, '') === '/archive'`).
3. **`FloatDarkModeButton.js:18-20`:** Only toggles `html.classList` without updating `data-theme` and `meta[name="theme-color"]` like `DarkModeButton.js` (currently mitigated by `LayoutBase`'s `useEffect` on `isDarkMode`, but worth aligning).
4. **Category match discrepancy (`includes` vs `===`):** `pages/category/[category]/index.js:29` and `pages/category/[category]/page/[page].js:26` filter by `post.category.includes(category)` (substring), whereas `LayoutPostList` (`themes/heo/index.js:235`) and `TagFilterBar` (`themes/heo/components/TagFilterBar.js:31`) use strict equality `String(p.category).trim() === String(currentCategory).trim()`.
5. **`.heo-read-progress` fixed offset when `fullWidth` is `true`:** `themes/heo/style.js:228` uses `top: 63px`, which floats 63px down at `scrollY <= 1` if `PostHeader` (`#post-bg`) is hidden (`fullWidth` mode -> `Header.js` sets `fixedNav = false`).
6. **Direct load of `/category/<theme>?topic=<tag>`:** Because static/ISR pages don't know `?topic=` during SSR, `router.query.topic` hydrates after mount, causing a brief flash of unfiltered category posts on direct URL entry.
7. **`BlogPostListScroll.js:23`:** If `POST_LIST_STYLE === 'scroll'`, switching `?topic=` does not reset `page` state back to `1`.
8. **`PostRecommend.js:25`:** Heading uses `dark:text-gray-300` instead of `style={{ color: 'var(--heo-ink)' }}`.
