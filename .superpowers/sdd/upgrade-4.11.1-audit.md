# NotionNext `v4.10.6` -> `v4.11.1` 安全审计与升级兼容性报告

- **目标仓库**: `/home/hatch/workspace/projects/Mynotion-full/Mynotion-main`
- **当前分支**: `feat/upgrade-notionnext-4.11.1` (基于 `feat/heo-ui17-theme` 提交 `49266b07b87e27398b43e2f7d39e2b8966cfa05d`)
- **升级目标**: `refs/tags/v4.11.1` (commit `60c640eb8b0a5496398a81c6f86488a2be62c0b9`)
- **基线版本**: `refs/tags/v4.10.6` (commit `f4e72f1caafc5403bc79294ba498eda045243a36`)
- **审计性质**: 只读代码与依赖审计（未修改仓库源码、未执行 merge）

---

## Part A — 7 步开源代码安全审计（实测输出与结论）

### 1. 来源核实（Source Verification）
- `git remote -v`:
  - `origin`: `https://github.com/faiz668/Mynotion.git`
  - `upstream`: `https://github.com/tangly1024/NotionNext.git`
- `git show -s --format=fuller v4.11.1`:
  - **Tag**: `NotionNext v4.11.1`
  - **Tagger**: `tangly1024 <mail@tangly1024.com>` (`Wed Oct 21 16:24:19 2026 +0800`)
  - **Commit**: `60c640eb8b0a5496398a81c6f86488a2be62c0b9` (`grafted, tag: v4.11.1`)
  - **Author / Commit**: `tangly1024 <mail@tangly1024.com>` / `GitHub <noreply@github.com>` (`Sat Oct 17 20:49:04 2026 +0800`)
  - **Title**: `Merge pull request #4591 from 88lin/fix/endspace-unlock-controls`
- `.git/shallow` 检查：`v4.10.6` (`f4e72f1...`) 与 `v4.11.1` (`60c640e...`) 均为 `--depth=1` 拉取的 grafted 提交，确认来自官方 `upstream`。

### 2. 清单审查（`package.json` Diff）
`git diff v4.10.6 v4.11.1 -- package.json` 关键变更：
- **元信息**: `version` 为 `"4.11.0"`（upstream tag v4.11.1 未 bump package.json）；`homepage`/`repository`/`bugs` 由 `tangly1024/NotionNext` 迁至 `notionnext-org/NotionNext`；`packageManager` 为 `yarn@1.22.22`。
- **Scripts / 安装钩子**:
  - **移除** `"postinstall": "patch-package"`。
  - **无新增** `preinstall`、`postinstall`、`prepare` 等任何安装期生命周期脚本。
- **Dependencies 变更（对比 `v4.10.6`）**:
  - **唯一新增运行时依赖**: `gsap` (`^3.15.0`) — 经 `git grep -n 'gsap' v4.11.1` 确认仅用于 `.vitepress/theme/components/HomeMotion.vue`（官方文档站，非博客运行时），主流动画库。
  - **常规升级**:
    - `next`: `^14.2.30` -> `^15.5.27`
    - `@next/bundle-analyzer`: `^12.3.7` -> `^15.5.27`
    - `notion-client` / `notion-utils` / `react-notion-x`: `7.10.0` -> `7.12.1`
    - `axios`: `^1.18.1` -> `^1.20.0`
    - `@supabase/supabase-js`: `^2.107.0` -> `^2.117.3`
    - `@tabler/icons-react`: `^3.36.1` -> `^3.49.0`
    - `@vercel/functions`: `^3.7.5` -> `^3.9.11`
    - `@clerk/localizations`: `^3.37.6` -> `^3.37.9`（**注意：HEAD 已刻意移除 Clerk，见 Part B**）
    - `js-md5`: `^0.8.3` -> `^0.9.2`
    - `p-limit`: `^7.3.0` -> `^7.3.3`
- **DevDependencies & Resolutions**: 均为主流包常规版本更新（`@ai-sdk/*`、`@netlify/plugin-nextjs`、`@testing-library/user-event`、`@types/node`、`@waline/client`、`autoprefixer`、`eslint-plugin-prettier`、`highlight.js`、`marked`、`postcss`、`prettier`、`sharp`、`vitepress-chat`、`zod`），`resolutions` 增加 `postcss`、`nanoid`、`source-map-js`、`sharp`、`webpack-bundle-analyzer/ws`、`form-data` 安全补丁。无陌生/可疑包。

### 3. 锁文件审查（Lockfile Check）
- `git ls-tree v4.11.1 | grep -iE 'lock|npmrc|yarn'`：上游追踪 `.npmrc`、`.yarnrc.yml`、`yarn.lock`（`yarn.lock` 在 `v4.10.6..v4.11.1` 变更为 `1867 insertions(+), 1050 deletions(-)`）。
- `git show v4.11.1:yarn.lock` 的 tarball 解析源仅包含：`registry.npmjs.org`、`registry.npmmirror.com`、`registry.yarnpkg.com`。
- `git ls-tree HEAD | grep -iE 'lock|npmrc|yarn'`：`HEAD` 仅追踪 `.npmrc`（`package-lock=false`、`engine-strict=true`、`shamefully-hoist=true`），已删除 `yarn.lock`，`.gitignore` 忽略 `/pnpm-lock.yaml` 与 `package-lock.json`。

### 4. 静态扫描（`v4.10.6..v4.11.1` 新增行 `^+[^+]`)
扫描 `lib/`、`pages/`、`components/`、`themes/`、`scripts/`、`tools/`、`blog.config.js`、`conf/`、`next.config.js` 中 `curl|wget|\bnc\b|/dev/tcp|\beval\b|new Function|child_process|execSync|spawn|base64|Buffer\.from` 全部命中结果如下：

1. `lib/server/notionOAuth.js`:
   - `randomBytes(32).toString('base64url')`
   - `!timingSafeEqual(Buffer.from(state), Buffer.from(expected))`
   - `Authorization: Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`
   - **判定**: 标准 Notion OAuth2 CSRF `state` 校验与 Basic Auth 头构造，良性。
2. `lib/server/postAccess.js`:
   - `timingSafeEqual(actual, Buffer.from(expected, 'hex'))`
   - **判定**: 服务端文章密码哈希常量时间比对，良性。
3. `tools/notionnext-content-mcp/smoke-test.js`:
   - `const { spawn } = require('child_process')` / `spawn(process.execPath, [serverPath], ...)`
   - **判定**: 本地开发工具 MCP server 冒烟测试脚本，非运行时代码，良性。
4. 运行时外其他文件命中（`.vitepress/config.mts` 调用 `execFileSync('git', ...)` 获取文档时间戳；`__tests__/components/NotionCollectionGallery.test.js` 调用 `execFileSync`；docs 中的 `curl` 示例）：均属于构建文档与单元测试，良性。

**新增外部 `https://` 域名清单（运行时目录 `lib/ pages/ components/ themes/ scripts/ tools/ blog.config.js conf/ next.config.js`）**:
- `api.notion.com`、`app.notion.com`、`notion.so`、`www.notion.so`（Notion 官方 API 与页面链接）
- `notionnext.tangly1024.com`、`github.com`、`vercel.com`（项目/文档/平台域名）
- `blog.csdn.net`、`juejin.cn`、`orcid.org`、`twitter.com`（社交图标链接域名）
- `events.vercount.one`、`vercount.your-domain.com`、`utteranc.es`（统计与评论插件）
- `images.unsplash.com`（默认图源）
- **判定**: 全部为已知或预期功能域名，无陌生数据外传域名。

### 5. 漏洞扫描（实测结果 — 受限如实报告）
- `pnpm audit`: 失败退出，实际输出：
  `ERR_PNPM_AUDIT_NO_LOCKFILE  No pnpm-lock.yaml found: Cannot audit a project without a lockfile`
- `timeout 10 npm audit`: 10 秒超时退出（`exit=124`，受当前环境缺失 `package-lock.json` 及沙箱网络限制影响，无法完成在线漏洞库查询）。
- **人工核对**: 已在 Step 2/3 对 `package.json` 全部变更及 `yarn.lock` 解析源逐项核对，均为主流官方包且含 `postcss`/`nanoid`/`form-data`/`sharp`/`ws` 安全补丁升级。

### 6. 运行时行为与新增路由评估
`v4.10.6..v4.11.1` 新增/修改的关键服务端与工具文件：
- **服务端文章解锁（安全增强）**:
  - `pages/api/post/unlock.js`（新增）：`POST` 接口，限制 `sizeLimit: '4kb'`，强制 `isSameOriginRequest(req)` 与 `allowPasswordAttempt(req)`（单 IP 60 秒 20 次限流），调用 `resolvePostProps({ password })` 返回解锁后 `post` / `prev` / `next` / `recommendPosts`。
  - `lib/server/postAccess.js` & `lib/utils/publicPost.js`（新增）：移除前端直接比对密码哈希的漏洞，`redactPost`/`redactSiteData`/`redactProtectedBlocks` 仅返回 `password: 'protected'` 占位符并裁剪受保护 block，服务端通过 `timingSafeEqual` 校验 SHA-256 / legacy MD5(`slug + password`)。
  - `lib/server/requestSecurity.js` & `lib/server/revalidation.js`（新增）：同源校验、IP 限流、路径标准化防穿越。
- **Notion OAuth（注意与 Mynotion 冲突）**:
  - `pages/api/auth/notion.js`（新增）、`pages/api/auth/callback/notion.ts`（修改）、`lib/server/notionOAuth.js`（新增）。
- **PWA 与原创证明**:
  - `lib/pwa.js`、`lib/pwa.server.js`、`pages/_app.js`（新增 `<PWAInstaller />`）、`lib/utils/originalityProof.js`、`lib/utils/originalityProofManifest.js`。
- **缓存与 Notion 数据层**:
  - `lib/cache/invalidation.js`、`lib/cache/namespace.js`、`lib/db/notion/convertFileCdnUrl.js`、`lib/db/notion/getCustomMenu.js`、`lib/db/notion/getPostBlocks.js`、`pages/api/cache.js`、`pages/api/revalidate.js`。
- **MCP 工具**: `tools/notionnext-content-mcp/server.js`（仅对接 `https://api.notion.com/v1` 及可选本地 `http://localhost:3000`）。

### 7. 安全审计结论
- **Verdict: `PASS`（上游代码本身安全干净，无恶意钩子或外传后门）**
- 需向 Ti 说明的限制：`pnpm audit` 因无 `pnpm-lock.yaml` 无法执行、`npm audit` 超时（exit 124），未能自动跑通在线漏洞扫描。此外，进入合并前必须处理 Part B 中的**功能与依赖兼容性冲突**（特别是 Clerk 禁用边界与 Next.js 15 升级影响）。

---

## Part B — 升级冲突与 Heo `ui17` 兼容性分析

### 1. 环境与依赖兼容性（`v4.11.1` vs 当前环境 & `HEAD`）
- **当前环境**: `node v24.22.1`、`pnpm 9.15.9`、`npm 10.9.4`。`v4.11.1` `engines.node` 为 `">=22 <25"`，Node 版本兼容。
- **关键依赖差异与 `node_modules` 状态**:
  - `next`: `HEAD` 为 `^14.2.30`（`node_modules`: `14.2.35`）-> `v4.11.1` 跨大版本升至 `^15.5.27`（`@next/bundle-analyzer` 同步升至 `^15.5.27`）。`node_modules` 尚无 Next 15，升级若采用 Next 15 需联网 `pnpm install` 并验证 EdgeOne / `next.config.js` / Jest / Pages Router 兼容性（且 `v4.11.1` 在 `next.config.js` 添加了对 `next/dist/esm/client/components/navigation.js` 的 webpack warning ignore）。
  - `notion-client` / `notion-utils` / `react-notion-x`: `7.10.0` -> `7.12.1`（`node_modules` 当前为 `7.10.0`）。
  - `js-md5`: `^0.8.3` -> `^0.9.2`（`node_modules` 当前为 `0.8.3`）。
  - **Auth 边界冲突（严禁直接覆盖 `package.json`）**: `HEAD` 包含 `__tests__/auth-removal-boundary.test.js` 与 `__tests__/config/auth-dependencies.test.js`，明确断言 `package.json` 不得出现 `clerk`，且以下路径必须保持移除状态：`middleware.ts`、`pages/sign-in/[[...index]].js`、`pages/sign-up/[[...index]].js`、`pages/dashboard/[[...index]].js`、`pages/api/user.ts`、`pages/auth/index.js`、`pages/auth/result.js`、`pages/api/auth/callback/notion.ts`。因此升级时**绝不可**引入 `@clerk/nextjs`、`@clerk/localizations`，也**不可**恢复 `pages/api/auth/callback/notion.ts`、`pages/auth/*`、`pages/dashboard/*`。
  - **Mynotion 定制包保留**: `package.json` 必须保留 `HEAD` 的 `@edgeone/pages-blob`、`qrcode`、`react-force-graph-2d`、`@waline/client`（在 dependencies 中）、`patch-package` + `"postinstall": "patch-package"`、`overrides`、自定义 scripts（`dev:starter`、`dev:way`、`verify:edgeone-build`、`test:notion-worker`、`test:notion-webhook` 等）。
  - **devDependencies 差异**: `HEAD` 使用 `jest@^30.4.2`、`@testing-library/react@^16.3.2`、`@testing-library/jest-dom@^7.0.1`（均已安装），而 `v4.11.1` 为 `jest@^29.7.0`、`@testing-library/react@^14.1.2` —— **切勿降级 `HEAD` 的测试依赖**。

### 2. `(v4.10.6..HEAD)` 与 `(v4.10.6..v4.11.1)` 重叠文件清单
总体改动规模：`v4.10.6..v4.11.1` 共 648 文件；`v4.10.6..HEAD` 剔除 `.agents`/`.superpowers`/`.serena`/`docs` 后共 590 文件（含大量 Mynotion 独有能力：EdgeOne 部署、Cloudflare Notion API proxy、Notion webhook 异步队列、KnowledgeGraph、Affiliate/ZPay/Creem 支付、Starter/Landing 商业化改造、Heo `ui17` 改版）。

**核心重叠文件（必须逐一三方合并/裁决，不可直接覆盖）**:
- **配置与构建**: `package.json`、`next.config.js`、`blog.config.js`、`conf/font.config.js`、`conf/layout-map.config.js`、`vercel.json`、`scripts/update.sh`、`.env.example`、`.gitignore`、`styles/notion.css`
- **全局与核心路由**: `pages/_app.js`、`pages/index.js`、`pages/page/[page].js`、`pages/[prefix]/index.js`、`pages/[prefix]/[slug]/index.js`、`pages/[prefix]/[slug]/[...suffix].js`、`pages/search/index.js`、`pages/search/[keyword]/index.js`、`pages/search/[keyword]/page/[page].js`、`pages/api/cache.js`、`pages/api/revalidate.js`
- **Auth 退场冲突路由（HEAD 已删除，v4.11.1 有修改，应保持删除）**: `pages/api/auth/callback/notion.ts`、`pages/auth/index.js`、`pages/auth/result.js`、`pages/dashboard/[[...index]].js`
- **核心 Lib/组件**: `lib/config.js`、`lib/global.js`、`lib/build/staticPaths.js`、`lib/cache/cache_manager.js`、`lib/cache/redis_cache.js`、`lib/db/SiteDataApi.js`、`lib/db/notion/convertFileCdnUrl.js`、`lib/db/notion/getNotionAPI.js`、`lib/db/notion/getNotionConfig.js`、`lib/db/notion/getNotionPost.js`、`lib/db/notion/getPageContentText.js`、`lib/db/notion/getPostBlocks.js`、`lib/db/notion/mapImage.js`、`lib/plugins/algolia.js`、`lib/plugins/busuanzi.js`、`lib/utils/index.js`、`components/ExternalPlugins.js`、`components/SEO.js`、`components/ThemeSwitch.js`、`themes/theme.js`
- **主题重叠**:
  - `themes/heo/`: **30 个文件同时被 `HEAD` 和 `v4.11.1` 修改**（详见第 3 节）
  - `themes/starter/`: `Footer.js`、`Header.js`、`Hero.js`、`MenuItem.js`、`MenuList.js`、`config.js`、`style.js`（HEAD 有深度双语+支付商业化改造，应以 HEAD 为主，仅按需摘取安全/unlock 修复）
  - `themes/landing/`: `Footer.js`、`Newsletter.js`、`config.js`、`index.js`（同上，以 HEAD 为主）
  - 其他主题零星重叠：`themes/hexo/*`、`themes/nav/*`、`themes/proxio/index.js`、`themes/commerce/components/AnalyticsCard.js`、`themes/matery/components/AnalyticsCard.js`、`themes/fukasawa/components/Announcement.js`、`themes/magzine/*`。

### 3. `themes/heo/` 重叠详情与 `PostLock` / 服务端解锁兼容性
`v4.10.6..v4.11.1` 修改了 `themes/heo/` 下 **36 个文件**（+449 / -203），`v4.10.6..HEAD` 修改了 `themes/heo/` 下 **42 个文件**（+1564 / -474），两者重叠 **30 个文件**：
- `themes/heo/config.js`, `index.js`, `style.js`
- `themes/heo/components/` 下 27 个文件：`AnalyticsCard.js`, `BlogPostArchive.js`, `BlogPostCard.js`, `Catalog.js`, `CategoryBar.js`, `CategoryGroup.js`, `DarkModeButton.js`, `Footer.js`, `Header.js`, `Hero.js`, `InfoCard.js`, `LatestPostsGroup.js`, `LatestPostsGroupMini.js`, `Logo.js`, `MenuGroupCard.js`, `MenuItemCollapse.js`, `MenuItemDrop.js`, `NoticeBar.js`, `PaginationNumber.js`, `PostAdjacent.js`, `PostCopyright.js`, `PostHeader.js`, `PostLock.js`, `SearchNav.js`, `SideRight.js`, `SlideOver.js`, `SocialButton.js`, `TagGroups.js`, `TagItemMini.js`, `TouchMeCard.js`, `WavesArea.js`（注：共 27+3=30 个重叠，另外 `v4.11.1` 删除了 `JumpToCommentButton.js` 并重构了 `FloatTocButton.js`，而 `HEAD` 的 `themes/heo/index.js` 未使用 `JumpToCommentButton`、仅用 `FloatTocButton`）。

**为什么 `themes/heo/` 会大面积冲突（双套 CSS 变量体系碰撞）**:
- `v4.11.1` 在 `themes/heo/config.js` / `style.js` / `index.js` / 组件中引入了 `--heo-color-*`（如 `--heo-color-primary: #4f65f0`、`--heo-color-bg`、`--heo-color-card`）以支持动态调色盘；
- `HEAD` (`ui17 warm paper graphite theme`) 已经在 `themes/heo/style.js` 中建立了一整套 `--heo-bg` / `--heo-surface` / `--heo-ink` / `--heo-accent` / `heo-accent-btn` / `heo-ui17-stage` 视觉体系！
- **结论**: `themes/heo/` 绝不能直接用 `v4.11.1` 覆盖或无脑合并，**视觉层必须保留 `HEAD` 的 `ui17` 体系**，仅从 `v4.11.1` 精确移植**功能与安全修复**（异步 `PostLock`、`PostHeader` 的 `!lock` 隐藏字数、`comment !== 'Hide'`、可选 `FloatTocButton` 无障碍改进、以及按需的 `HEO_INFO_CARD_AVATAR_BLUR` / `ORCID`/`CSDN`/`Juejin` 图标）。

**`PostLock.js` 与服务端解锁链路的精确差异**:
- **当前 `HEAD` (`themes/heo/components/PostLock.js`)**:
  - `submitPassword` 是同步函数：`if (!validPassword(value))`；
  - 按钮使用 `ui17` 样式类：`className='px-3 whitespace-nowrap cursor-pointer items-center justify-center py-2 heo-accent-btn rounded-r duration-300'`。
- **上游 `v4.11.1` (`themes/heo/components/PostLock.js`)**:
  - `submitPassword` 改为 `async`：`if (!(await validPassword(value)))`；
  - 输入框 `w-full` -> `flex-1 min-w-0`；
  - 按钮 `onClick={() => { void submitPassword() }}`，图标与文字分离为 `<i ... />` + `<span className='ml-1'>{locale.COMMON.SUBMIT}</span>`，样式改为了 `bg-[var(--heo-color-primary)] ...`（注：`HEAD` 没有定义 `--heo-color-primary`，若直接合入会导致按钮背景透明！）。
- **整条服务端解锁链路（若要保留服务端密码校验，需成套移植）**:
  1. `pages/api/post/unlock.js` + `lib/server/postAccess.js` + `lib/server/requestSecurity.js` + `lib/utils/publicPost.js`
  2. `lib/db/SiteDataApi.js`（`resolvePostProps` 中支持 `password` 验证与 `redactSiteData` / `redactProtectedBlocks`）与 `lib/db/notion/getPostBlocks.js`
  3. `hooks/useProtectedPost.js`（或 `v4.11.1` 中在 `pages/[prefix]/[slug]/index.js`、`pages/[prefix]/[slug]/[...suffix].js` 使用的 `useProtectedPost`）与 `components/ArticleLock.js`
  4. `themes/heo/components/PostLock.js`：**保留 `HEAD` 的 `heo-accent-btn` 类名与 `ui17` 配色**，仅将 `submitPassword` 改为 `async` + `await validPassword(value)` + `onClick={() => { void submitPassword() }}` + `flex-1 min-w-0`。
  5. `themes/heo/components/PostHeader.js`：引入 `lock` prop，在 `{!lock && <WordCount ... />}` 避免加密文章未解锁前暴露字数/阅读时长。

---

## 推荐的安全合并策略

由于 `v4.10.6` 与 `v4.11.1` 在本地均是 `--depth=1` 的 grafted 浅克隆提交（`git merge-base HEAD v4.11.1` 返回 `1`，无公共祖先），**严禁直接运行 `git merge v4.11.1 --allow-unrelated-histories`** —— 那会退化成无共同祖先的两方碰撞，触发数百个文件冲突，并极易把 Clerk 依赖、被删的 auth 路由、覆盖 Mynotion EdgeOne/Webhook/KnowledgeGraph/Starter/Heo ui17 的改动直接带入。

**推荐采用「以 `v4.10.6` 为合成基线（Synthetic Merge Base）的分层 3-Way 精准合入策略」**：

1. **先做基线对比、不直接 `git merge`**:
   利用 `git diff v4.10.6 v4.11.1 -- <path>` 提取上游相对 `v4.10.6` 的纯增量补丁，或对非定制文件使用 `git merge-file <HEAD-file> <(git show v4.10.6:file)> <(git show v4.11.1:file)>` 执行真实三方合并。
2. **明确排除清单（直接跳过）**:
   - `@clerk/nextjs`、`@clerk/localizations`、`middleware.ts`、`pages/sign-in`、`pages/sign-up`、`pages/dashboard`、`pages/auth/*`、`pages/api/auth/callback/notion.ts`（`pages/api/auth/notion.js` 亦按 `auth-free` 架构决定是否不合入）。
   - `yarn.lock`（维持 `HEAD` 的 `pnpm` 体系）、`.github/workflows/*`（按 Mynotion 现状保留）。
   - `gsap`（仅 VitePress 文档站使用，无需污染主依赖）。
3. **分批合入与验证顺序**:
   - **Batch 1 — 依赖评估与升级**: 先决策是否本轮升 `next@^15.5.27` + `notion-client@7.12.1` + `react-notion-x@7.12.1`（需可联网 `pnpm install` 并跑通 `verify:edgeone-build` 与全量 `jest`）；若需先稳妥落地功能与安全补丁，也可将 `next 15` 与功能补丁拆开或先装齐依赖跑构建验证。
   - **Batch 2 — 核心安全与服务端解锁链路**: 合入 `lib/server/postAccess.js`、`lib/server/requestSecurity.js`、`lib/server/revalidation.js`、`lib/utils/publicPost.js`、`pages/api/post/unlock.js`，并与 `HEAD` 的 `lib/db/SiteDataApi.js`、`lib/db/notion/getPostBlocks.js`、`pages/[prefix]/[slug]/*`、`pages/index.js`、`pages/api/revalidate.js`、`pages/api/cache.js` 做三方合并（**保留 Mynotion 的 Notion worker transport、webhook 缓存失效、EdgeOne 容错逻辑**）。
   - **Batch 3 — 主题与 `Heo ui17` 兼容移植**:
     - `themes/heo/*`: **保留 `HEAD` 的 `ui17` 样式、双语/筛选与配色变量**，仅精准移植 `PostLock.js` 异步解锁（保留 `heo-accent-btn`）、`PostHeader.js` `!lock` 字数隐藏、`LayoutSlug` `post?.comment !== 'Hide'` 等功能修复。
     - `themes/starter/*` & `themes/landing/*`: 以 `HEAD` 商业化双语版本为准，仅同步 `ArticleLock`/`PayModal` 之外的异步 `ArticleLock` 兼容（若有）。
     - 其他未定制主题（含 `themes/xuhome/` 新增主题、各主题 `ArticleLock.js`/`PostLock.js` 异步化）：可直接从 `v4.11.1` 合入。
   - **Batch 4 — 回归门禁**: 合入后在 `feat/upgrade-notionnext-4.11.1` 执行 `pnpm test`（特别关注 `auth-removal-boundary.test.js`、`auth-dependencies.test.js`、`postUnlock.test.js`、`asyncArticleLocks.test.js`、`test:notion-worker`、`test:notion-webhook`）与 `pnpm build` / `pnpm verify:edgeone-build`。
