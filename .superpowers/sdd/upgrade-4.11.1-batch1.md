# NotionNext `v4.11.1` Batch 1 Implementation Report

- **Repository**: `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main`
- **Branch**: `feat/upgrade-notionnext-4.11.1` (uncommitted working tree, ready for review/Batch 2)
- **Strict Boundaries**: Zero Clerk files/imports (`NO_CLERK_FOUND` across `hooks/`, `components/`, `lib/`, `pages/`, `themes/heo/`, `next.config.js`), all Mynotion custom code preserved (EdgeOne, Cloudflare Notion API worker transport, Notion webhook consumer/routeState, KnowledgeGraph, Starter/Landing commercialization), `Heo ui17` visual tokens preserved.

---

## 1. Files Added (from `v4.11.1`)

### Core Security, Unlock, and Helpers
- `lib/server/postAccess.js` — constant-time SHA-256 / legacy MD5 password verification (`verifyPostPassword`) and UUID ancestor access check (`resolveUuidPostAccess`).
- `lib/server/requestSecurity.js` — same-origin validation (`isSameOriginRequest`) and 60s/20-attempt IP rate limiter (`allowPasswordAttempt`).
- `lib/server/revalidation.js` — path normalization (`normalizeRevalidationPath`) rejecting traversal, external URLs, and `/api/*` targets, plus `collectRevalidationPaths` / `revalidatePaths`.
- `lib/utils/publicPost.js` — `redactPost`, `redactSiteData`, `redactProtectedBlocks`, `getPublicPostBlockMap`.
- `lib/utils/comments.js` — `isCommentProviderEnabled`, `hasEnabledComments` (used by `themes/heo/index.js`).
- `pages/api/post/unlock.js` — `POST /api/post/unlock` endpoint with `no-store` headers, origin check, rate limit, and server-side `resolvePostProps` verification.
- `hooks/useProtectedPost.js` — client hook for server-side post unlock + legacy URL/localStorage credential migration.
- `components/ArticleLock.js` — shared fallback lock UI (used by `pages/[prefix]/index.js` when `props.postUnlockUnavailable` is true, e.g. static export).

### New Unit Tests Added (Jest 30 Verified)
- `__tests__/pages/postUnlock.test.js`
- `__tests__/lib/postAccess.test.js` (removed unused `@/lib/utils/originalityProofManifest` mock since `lib/utils/post.js` is not yet upgraded in Batch 1)
- `__tests__/lib/publicPostBlocks.test.js`
- `__tests__/lib/requestSecurity.test.js`
- `__tests__/lib/revalidationPaths.test.js`
- `__tests__/lib/uuidPostAccess.test.js`
- `__tests__/hooks/useProtectedPost.test.js`
- `__tests__/lib/notion/mapImageExternalImage.test.js`
- `__tests__/themes/heo/PostHeader.test.js`
- `__tests__/themes/heo/LayoutSlugComments.test.js`
- *(Note: `__tests__/lib/db/notion/convertFileCdnUrl.test.js` already existed in `HEAD`.)*

---

## 2. Files Modified (3-Way Merges & `Heo ui17` Compat)

### Core Server, Cache, Data, and Routes
- `pages/api/cache.js` — added `config = { maxDuration: 60 }`, `Cache-Control: no-store`, async `clearDataCache()` invocation; retained `CACHE_REVALIDATION_TOKEN || REVALIDATION_TOKEN || BLOG.REVALIDATION_TOKEN` fail-closed Bearer check (`503` unconfigured, `401` mismatch) for `cache-security.test.js` & VPS compatibility.
- `pages/api/revalidate.js` — added `config` (`sizeLimit: '32kb'`, `maxDuration: 60`), `Cache-Control: no-store`, `Allow: POST` on 405, `normalizeRevalidationPath` path safety validation, `invalidateData` / `all` / `batchSize` type guards, and `clearDataCache()`; preserved Mynotion `dirty` / `bootstrap` / `warmAll` webhook operations and existing response shapes.
- `lib/cache/memory_cache.js` & `lib/cache/cache_manager.js` — added `cleanCache()` and `clearDataCache()` (clearing local file + memory caches without breaking unprefixed `cache_manager.test.js` keys or purging Redis fallback/routeState keys).
- `lib/db/notion/mapImage.js` — merged `isExternalHttpImage` Notion `/image/` proxy forwarding, pre-proxy `compressImage`, `sourceUrl` matching for `RANDOM_IMAGE_REPLACE_TEXT`, and `proxyPrefix` Unsplash resize support (keeping existing `convertFileCdnUrl` support).
- `lib/db/notion/getPostBlocks.js` — merged `hasExpiredSignedUrls`, `refreshSignedUrls`, `getNotionFileInstances`, `getNotionFileSource`, `isNotionHostedFileUrl`, `preferStablePdfSignedUrls`, `normalizeNotionTabsBlock`, and `normalizeCalloutBlock` while keeping Mynotion `forceSource`, `allowCacheFallback`, `fetchInBatches(..., { strict })`, `addHtmlArtifactSignedUrls`, and `normalizeExternalMediaBlock`.
- `lib/db/notion/getNotionPost.js` — merged `getBlogSpaceIds` / `deriveBlogSpaceIds` workspace ownership guard and `{ throwOnUnavailable }` option.
- `lib/db/SiteDataApi.js` — 3-way merged `fetchGlobalAllData` (`includePasswordHashes`, `requireAvailableData`, `__notionDataUnavailable`, `redactProtectedBlocks`, `redactSiteData`) and `resolvePostProps` (`password` verification before `ensureBlockMap`, `resolveUuidPostAccess`, `matchedByUuidAlias` guard, `allowPublicFallback` via `isExport() || revalidateReason === 'build'`, `redactProtectedBlocks`, `redactSiteData`) while preserving Mynotion `fetchFreshConfiguredGlobalData`, `EmptyData` fallback, `NEXT_PUBLIC_TITLE`/`DESCRIPTION`/`LINK` overrides, `isPageExplicitlyPrivate` tombstone checks, `fetchMembersFromOfficialAPI`, and `getAllMembers`/`getAllEvents`.
- `lib/build/staticPaths.js` — filtered `!page.password` during `isExport()` prefetch.
- `pages/index.js`, `pages/page/[page].js` — wrapped preview `blockMap` with `getPublicPostBlockMap(...)`, preserving `getPublicContentRevalidateSeconds` and `getLandingOnlyStaticPaths`.
- `pages/[prefix]/index.js`, `pages/[prefix]/[slug]/index.js`, `pages/[prefix]/[slug]/[...suffix].js` — replaced client-side `md5`/`sha256Digest`/`localStorage` unlock with `useProtectedPost` + `ArticleLock` (`postUnlockUnavailable`) and forwarded `revalidateReason` into `resolvePostProps`, preserving `getStoredRedirect`, `isExplicitlyPrivate`, `isLegacyNotionId`, and `getPublicContentRevalidateSeconds`.
- `lib/lang/{en-US,zh-CN,zh-HK,zh-TW,fr-FR,ja-JP,tr-TR}.js` — added `POST_UNLOCK_RATE_LIMIT`, `POST_UNLOCK_UNAVAILABLE`, `POST_UNLOCK_NETWORK_ERROR`, `POST_UNLOCK_STATIC` keys under `COMMON`.
- `next.config.js` — updated `isVersionedPageBlockCacheKey` to strip optional generation prefix and added `navigation.js` `useContext` `ignoreWarnings` entry; preserved all Mynotion `themeFilter`, `distDir`, `getOutput`, `headers`, `rewrites`, `experimental`.
- `__tests__/lib/db/private-route-tombstone.test.js` — updated mock `blockMap` fixtures to include a valid root page block and tested UUID fallback with a child UUID (`directChildId`) whose ancestor is in `allPages`.

### `themes/heo/` (`ui17` Preserved)
- `themes/heo/components/PostLock.js` — made `submitPassword` `async` (`await validPassword(value)`), updated input to `flex-1 min-w-0` and button `onClick={() => { void submitPassword() }}`; kept `heo-accent-btn` and all `ui17` tokens.
- `themes/heo/components/PostHeader.js` — accepted `lock` prop and hid `<WordCount />` while `lock` is true; kept all `ui17` tokens.
- `themes/heo/index.js` — passed `lock={props.lock}` to `<PostHeader />`, integrated `hasEnabledComments(siteConfig)` + `post?.comment !== 'Hide'` in `LayoutSlug`; kept all `ui17` stage/grid/progress/cinema-mode/filter bars.
- `themes/heo/components/BlogPostListPage.js` & `themes/heo/components/BlogPostListScroll.js` — used `(post, index)` with `key={post.id || post.slug || index}` to eliminate missing-key React warnings.
- `themes/heo/style.js` — added warm-graphite dark-mode overrides for `#theme-heo .notion-callout` and `#theme-heo .notion-quote` using `var(--heo-surface-soft)`, `var(--heo-border)`, `var(--heo-accent)`, and `var(--heo-ink-prose)`.

---

## 3. Verification Results

- **Clerk Boundary Check**: `rg -n -i "clerk" hooks/ components/ lib/ pages/ themes/heo/ next.config.js` -> `NO_CLERK_FOUND`.
- **Batch 1 + Core Regression Suites (20 suites)**: `20 passed, 234 passed` (`__tests__/auth-removal-boundary.test.js`, `auth-dependencies.test.js`, `cache-security.test.js`, `stored-slug-redirect.test.js`, `public-isr-policy.test.js`, `cache_manager.test.js`, `private-route-tombstone.test.js`, `freshSiteData.test.js`, `convertFileCdnUrl.test.js`, `getPostBlocks.test.js`, `postUnlock.test.js`, `postAccess.test.js`, `publicPostBlocks.test.js`, `requestSecurity.test.js`, `revalidationPaths.test.js`, `uuidPostAccess.test.js`, `useProtectedPost.test.js`, `mapImageExternalImage.test.js`, `heo/PostHeader.test.js`, `heo/LayoutSlugComments.test.js`).
- **`pnpm test:notion-worker` (4 suites)**: `4 passed, 31 passed`.
- **`__tests__/themes/heo/` (4 suites)**: `4 passed, 22 passed`.
- **Data Format & Strict Batch Suites (3 suites)**: `3 passed, 43 passed` (`notion-data-format.test.js`, `freshSiteDataStrictBatches.test.js`, `freshPostBlocks.test.js`).

---

## 4. Deferred / Skipped Items for Later Batches

1. **`__tests__/themes/asyncArticleLocks.test.js`**: Deferred to the themes batch — tests every theme in `themes/` for async `ArticleLock`/`PostLock`, and non-Heo themes are not updated in Batch 1.
2. **`__tests__/pages/cacheMaintenance.test.js`**: Deferred / conflicted — `v4.11.1` asserts `/api/cache` rejects `REVALIDATION_TOKEN` and `/api/revalidate` returns `complete`/`remainingPaths` fields, whereas Mynotion's `cache-security.test.js` and `revalidate-dirty.test.ts` require `REVALIDATION_TOKEN` fallback on `/api/cache` and legacy response shapes on `/api/revalidate`.
3. **Cache generation prefixing (`lib/cache/invalidation.js`, `lib/cache/namespace.js`, `redis_cache.js`)**: Deferred — `HEAD`'s `cache_manager.test.js` and `redis_fallback.js` use unprefixed keys; adding prefixing requires updating Mynotion's cache tests and `redis_fallback` keys together.
4. **`lib/utils/post.js` (`originalityProof`), `lib/db/notion/getCustomMenu.js`, `lib/pwa.server.js`**: Outside Batch 1 scope.
5. **Pre-existing `revalidate-dirty.test.ts` ESM issue**: Fails on baseline `HEAD` as well due to `notion-utils` ESM import via `warmAll.ts -> SiteDataApi.js -> getAllPageIds.js` in Jest 30 without ESM transform/mock.
