# Fix Report: `feat/heo-ui17-theme` (`themes/heo/`)

- **Branch:** `feat/heo-ui17-theme`
- **Scope:** Strictly inside `themes/heo/` (no edits to `components/FlipCard.js` or `pages/`; no commits or pushes)

## Fixes Implemented

### Critical
- **C1 (`themes/heo/components/Catalog.js`)**: Merged duplicate `style` props on the TOC `<span>` into a single `style` object preserving `display: 'inline-block'`, `marginLeft: tocItem.indentLevel * 16`, and active color `var(--heo-accent-text)`.
- **C2 (`themes/heo/components/TouchMeCard.js`, `themes/heo/style.js`)**: Wrapped `<FlipCard>` in `<div className='heo-touchme-card relative h-28 text-white flex flex-col'>`, removed the ignored `style` prop on `<FlipCard>`, and added `.heo-touchme-card .flip-card-front, .heo-touchme-card .flip-card-back` rules in `themes/heo/style.js` (`background: var(--heo-infocard-bg); border-color: var(--heo-border-strong); color: #f5f0e6;`).
- **C3 (`themes/heo/components/Header.js`)**: Removed `textWhite` state and white text override on article routes; `#nav` now consistently uses `background: 'var(--heo-header-bg)'`, `borderBottom: '1px solid var(--heo-border)'`, and `color: 'var(--heo-ink)'`.
- **C4 (`themes/heo/style.js`)**: Updated `#theme-heo #notion-article, #theme-heo #notion-article .notion` to set `font-size: 16.8px; line-height: 1.92; color: var(--heo-ink-prose); --fg-color: var(--heo-ink-prose);`.

### Important
- **I1 (`themes/heo/index.js`, `themes/heo/components/PaginationNumber.js`, `themes/heo/components/BlogPostCard.js`)**:
  - `LayoutPostList`: When `currentCategory && selectedTopic`, computes `topicPage = Math.max(1, parseInt(router?.query?.page, 10) || 1)`, slices `matched` by `POSTS_PER_PAGE` when `POST_LIST_STYLE === 'page'`, passes `page: topicPage` and `postCount: matched.length`, and normalizes `tagItems` from `tags`.
  - `PaginationNumber`: Preserves `router.query.topic` across pagination links and `jumpToPage` using `/category/${encodeURIComponent(category)}?topic=${encodeURIComponent(topic)}${p > 1 ? '&page=' + p : ''}`, and updates mobile pagination buttons to use `ui17` CSS variables.
  - `BlogPostCard`: Computes `cardTags = post.tagItems || (Array.isArray(post.tags) ? post.tags.map(name => ({ name })) : [])` for rendering `TagItemMini`.
- **I2 (`themes/heo/components/WavesArea.js`)**: Replaced `isDarkMode ? '#18171d' : '#f7f9fe'` with `isDarkMode ? '#121314' : '#f2eee4'`.
- **I3 (`themes/heo/index.js`)**: Updated `LayoutSlug` `hasCode`/`hasVideo` effect dependency array to `[post?.id, lock]` and added an effect on `[post?.id]` to reset `setCinemaOn(false)` and remove `heo-cinema-mode` from `document.body`.
- **I4 (`themes/heo/style.js`, `themes/heo/index.js`, and components)**: Replaced leftover `indigo-*`, `yellow-600`, `blue-600`, `blue-500`, `#4f65f0`, `#f7f9fe`, `#18171d`, `#f1f3f8`, `#1e1e1e`, `#1a191d`, `#2c2b30`, `#ff953e` classes/colors across `PostAdjacent.js`, `MenuItemDrop.js`, `MenuItemCollapse.js`, `SocialButton.js`, `SlideOver.js`, `CategoryGroup.js`, `LayoutCategoryIndex`/`LayoutTagIndex`/`LayoutArchive`/`Layout404` in `themes/heo/index.js`, `BlogPostArchive.js`, `SearchNav.js`, `PostLock.js`, `LatestPostsGroup.js`, `Hero.js`, `MenuGroupCard.js`, `PostRecommend.js`, and `PaginationNumber.js` with `ui17` CSS variables and `.heo-*` helper classes.
- **I5 (`themes/heo/style.js`)**: Added `'Noto Sans SC'` to `--heo-font-sans` and `'Noto Serif SC'` to `--heo-font-serif`.

### Minor Quick Wins
- **M1 (`themes/heo/components/MenuItemDrop.js`, `themes/heo/components/MenuItemCollapse.js`)**: Aligned `show` check to `link.show === false`.
- **M2 (`themes/heo/components/MenuListTop.js`, `themes/heo/components/MenuListSide.js`)**: Updated `isArchiveLink` to match `/archive.html` (stripping `.html` and query/hash) and added recursive `subMenus` stripping (`stripArchiveRecursive`) in `MenuListSide.js`.
- **M3 (`themes/heo/components/FloatDarkModeButton.js`)**: Aligned `handleChangeDarkMode` to also update `data-theme` and `meta[name="theme-color"]`.
- **M7 (`themes/heo/components/BlogPostListScroll.js`)**: Added `useEffect` to reset `page` to `1` when `posts` changes.

## Verification Results

- **Jest (`./node_modules/.bin/jest __tests__/themes/heo __tests__/lib/themeFilter.test.js --runInBand`)**: Exit code `0`, `3 passed, 3 total` suites, `17 passed, 17 total` tests.
- **Leftover color grep (`grep -rn "indigo-\|#4f65f0\|#f7f9fe\|#18171d" themes/heo/ || true`)**: `0` matches.
- **Extended color grep (`grep -rn "indigo-\|yellow-600\|blue-600\|#4f65f0\|#f7f9fe\|#18171d\|#f1f3f8\|#1e1e1e\|#1a191d\|#ff953e\|#2c2b30" themes/heo/ || true`)**: `0` matches.
- **`git status --short`**: Only files under `themes/heo/` modified (plus untracked review/fix report files under `.superpowers/sdd/`).
