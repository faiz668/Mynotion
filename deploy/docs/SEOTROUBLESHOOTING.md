# NotionNext 双站 SEO/GEO 排查记录（2026-08-13）

> 定位：www.one2agi.com + way.one2agi.com 在 SEO/GEO 优化过程中的**问题排查手册**。
> 记录 2026-08-13 一次完整排查中踩过的所有坑与解法，供再次出现时快速定位。
> 相关：`deploy/docs/SITE-OPS.md`（运维手册）· `deploy/docs/DEPLOY-LOG.md`（部署日志）

---

## 0. 一句话背景

同项目 build 成两个容器（`notionnext-app`=www/starter/landing，`notionnext-way`=way/heo/content），共用同一 Notion 配置库（`collection://14a4f4cf-...`）。SEO/GEO 主力是 way。本次完成：搜索引擎验证、文章摘要去重、llms.txt + Breadcrumb、以及排掉一批缓存/配置雷。

---

## 1. INLINE_CONFIG spread bug（最严重）

**症状**：清 redis + 重启容器后，way/www 两个站 SEO head 全空（canonical/title/verification meta 全丢）。`__NEXT_DATA__` 里 `NOTION_CONFIG` 变成字符索引对象 `{"0":"{","1":"\n","2":"\"","3":"S",...}`。

**根因**：`lib/db/notion/getNotionConfig.js` 原代码：
```js
return { ...deepClone(notionConfig), ...notionConfig?.INLINE_CONFIG }
```
配置表 `INLINE_CONFIG` 启用行的值是**多行 JSON 文本**（含真实换行，非合法 JSON）→ `JSON.parse` 失败 → 字符串原样存进 `notionConfig.INLINE_CONFIG` → `...字符串` 把每个字符 spread 成索引键 → 整个 NOTION_CONFIG 报废。

**为什么潜伏**：INLINE_CONFIG 行启用已久，但两站一直用 redis 缓存（好数据）从不重拉；**任何一次配置缓存失效（清 redis / 重启）就触发**。

**修复**（commit `c87a7ffd6`）：INLINE_CONFIG 合并改为安全解析——字符串先 `JSON.parse`，失败则 `console.warn` 并忽略，绝不 spread 字符串。

**止血方法**（未改代码时）：① Notion 配置表禁用 INLINE_CONFIG 启用行 → ② 清 redis `global_data_*` → ③ 重启 way+app（清进程内存）→ ④ revalidate 两站 `/`。

**预防**：配置表里 JSON 字符串键（INLINE_CONFIG）值必须是合法 JSON；Notion 多行文本会让 `JSON.parse` 失败。

---

## 2. siteInfo.link 漂移 → canonical/robots/sitemap 全指 www

**症状**：way 首页 canonical、robots.txt Host/Sitemap、sitemap 里所有 URL **全部变成 www**。SEO 权重会被导给 www（灾难）。

**根因**：way 容器的**本地文件缓存**（`notion-cache-way` volume）残留旧 `siteInfo.link = www`。部署 `docker compose up` 不清理 volume，新容器继续读旧缓存。`getSiteInfo()`（SiteDataApi.js:1021）`link = NOTION_CONFIG?.LINK || BLOG.LINK`——配置表 LINK 行禁用后应回退到 BLOG.LINK（way 构建时），但缓存里直接存了 www。

**修复**：彻底清 way 缓存——① 清 redis `global_data_*` ② `docker compose stop way` ③ `rm -rf /var/lib/docker/volumes/notionnext_notion-cache-way/_data/*` ④ start + revalidate。

**预防**：**部署后必须清 way 的 volume 缓存**（建议写进 deploy.sh 部署流程）；改域名类配置后验证 canonical/robots/sitemap 三个都要查。

---

## 3. www 是 CSR，curl 看 SSR 壳会误判"空白页"

**症状**：curl `https://www.one2agi.com/` 返回 `head` 只有 3 个元素、`<div id="__next">` 空、无 title/canonical → 误判"www 空白页/回归"。

**真相**：www（starter 主题，`'use client'`）是**客户端渲染（CSR）**：SSR 只输出空壳 + `__NEXT_DATA__`，浏览器加载 JS 后完整渲染。用无头 chromium 实测：head=45、theme-starter 布局、title/canonical/三个验证 meta 全在 → **www 一切正常**。

**验证方法**（判断 CSR 还是真坏）：
```bash
# 无头 chromium 渲染（snap chromium 需要这些参数 + 首次启动慢）
cd /tmp && timeout 180 chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --user-data-dir=./prof --virtual-time-budget=20000 --dump-dom "https://www.one2agi.com/" | grep -oP 'next-head-count" content="[0-9]*'
```
`__NEXT_DATA__` 里 `isFallback:false` + `gsp:true` + 数据完整 = SSR 壳，浏览器正常；页面 JS bundle（`/_next/static/.../pages/index-*.js`）全部 200 也佐证。

---

## 4. 知识图谱 API 返回 202，deploy.sh 冒烟测试误报

**症状**：deploy.sh 冒烟测试失败（`❌ 冒烟测试失败!不清理,保留旧镜像以便回滚`），但所有检查项日志都显示 OK。

**根因**：`pages/api/knowledge-graph.ts` 冷启动时（图未生成/刷新中）返回 **202 + `initializing`**（异步初始化，正常设计）。deploy.sh 断言 `!= "200" && SMOKE_FAIL=1`，过时。

**修复**（commit `fa5b03c11`）：deploy.sh 知识图谱断言改为接受 200 **或** 202。

---

## 5. GSC 域名属性 vs 网址前缀（验证方式不同）

**症状**：GSC 域名属性验证报"找不到 TXT 记录"，但 HTML meta 已部署。

**根因**：GSC 资源分两种：
- **域名（Domain）属性**：只能用 **DNS TXT/CNAME** 验证，**永远没有 HTML 标签选项**
- **网址前缀（URL prefix）属性**：才支持 **HTML 标签**验证

**解决**：① 快速路线——新建"网址前缀"资源 + HTML 标签（meta 已上线，秒过）；② DNS 路线——在 DNSPod 加 TXT 记录后点"重新验证"。

**关键**：在"域名"属性界面找不到"HTML 标签"是正常的，它不是 bug。

---

## 6. GSC sitemap 提交报"请输入指向您网站中站点地图的有效路径"

**症状**：域名属性资源里填 `sitemap.xml` 报"无效路径"。

**根因**：① **输入框里带了 `https://` 前缀**（GSC 域名属性只接受纯路径，如 `sitemap.xml`，不能带协议/域名）——去掉后成功；② 另一个潜在原因：sitemap 内容 URL 全指 www（见问题 #2），与资源域名不符，GSC 会拒绝。

**解决**：清空输入框，手动敲 `sitemap.xml`（不粘贴带隐藏字符）；先确认 sitemap 内容 URL 域名正确。

---

## 7. DNS TXT 与 CNAME 互斥

**症状**：DNSPod 里 `way` 是 CNAME 记录（→ one2agi.com），无法直接加同名 TXT。

**解决**（用 tccli 操作 DNSPod）：
```bash
# 1. way CNAME → A（解析结果不变：124.220.65.87）
tccli dnspod ModifyRecord --Domain one2agi.com --RecordId <id> --SubDomain way --RecordType A --RecordLine "默认" --Value "124.220.65.87"
# 2. 加 TXT
tccli dnspod CreateRecord --Domain one2agi.com --SubDomain way --RecordType TXT --RecordLine "默认" --Value "google-site-verification=xxxx"
```
**注意**：CNAME 与 TXT 不能共存于同一主机名，必须先降级为 A。

---

## 8. 备案只覆盖根域 + www，子域名要单独加

**症状**：百度验证报"检测不到"——站点已备案但百度找不到 way.one2agi.com。

**根因**：ICP 备案通常只有 `one2agi.com`（根域），`www` 是主域名默认别名自动覆盖，但 **`way.one2agi.com` 这个子域不在备案记录里**，百度检测不到。

**解决**：腾讯云备案控制台 → **"新增/接入服务"**（不是"变更备案"——变更备案不能新增域名，官方明确"已备案的网站域名不支持新增及替换"）→ 域名填 `way.one2agi.com` → 初审 1-2 工作日 + 管局 20 工作日。审核通过前百度验证做不了，Google/Bing 不受影响。

---

## 9. 百度"无法连接服务器"多为平台暂态

**症状**：百度验证报"无法连接到您网站的服务器"，但服务器侧一切正常。

**证据链**：DNS 解析正常（way→124.220.65.87）、80 端口 301→https、443 正常、**nginx 日志里有百度蜘蛛 `117.188.124.205` Baiduspider 抓取 200 记录** → 服务器没问题，是百度平台抓取暂态/线路问题。

**解决**：等 30 分钟~2 小时重试；反复失败再抓 nginx access.log 确认。

---

## 10. 环境坑（WSL 调试）

| 坑 | 说明 / 解法 |
|---|---|
| Chrome DevTools MCP 报 `Target closed` | MCP server 在跑但浏览器没起来；重启/换无头 chromium |
| snap chromium 无头超时 | 需 `--no-sandbox --disable-dev-shm-usage --user-data-dir=新目录`，首次启动慢（60-180s）；`rm -rf` 会被 saferm 拦截，改用全新目录名 |
| `rm -rf` 被 saferm 拦截 | `rm -rf` 触发 saferm 拒绝；用全新目录名绕开 |
| 部署后 way 首页 head 空 | ISR 缓存 volume 持久化，重启不清；revalidate `/` 触发完整重渲染 |

---

## 11. 排雷顺序速查（遇到"SEO head 空"按此排查）

1. **NOTION_CONFIG 结构**：`__NEXT_DATA__` 里是不是字符索引对象 → 是 = INLINE_CONFIG spread bug（问题 #1）
2. **siteInfo.link**：是不是 www → 是 = volume 缓存残留（问题 #2）
3. **isFallback/gsp**：false/true + 数据完整 = SSR 壳，浏览器可能正常（问题 #3）
4. **缓存三层**：redis `global_data_*` / 容器 `.next/cache`（volume）/ 进程内存，清 + 重启 + revalidate

---

## 12. 关键命令速查

```bash
# 清 redis global_data
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose exec -T redis redis-cli KEYS "global_data_*" | xargs -r sudo docker compose exec -T redis redis-cli DEL'

# 清 way volume 缓存
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose stop way && sudo rm -rf /var/lib/docker/volumes/notionnext_notion-cache-way/_data/* && sudo docker compose start way'

# revalidate way 首页
ssh tencent-vps 'cd /opt/notionnext && TOKEN=$(sudo docker compose exec -T way printenv REVALIDATION_TOKEN | tr -d "\r\n"); curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"path\":\"/\"}" https://way.one2agi.com/api/revalidate'

# 验证三件套（canonical / robots / sitemap 域名一致性）
curl -s https://way.one2agi.com/ | grep -oP 'rel="canonical" href="[^"]*"'
curl -s https://way.one2agi.com/robots.txt | grep -i sitemap
curl -s https://way.one2agi.com/sitemap.xml | grep -oP '<loc>[^<]*</loc>' | head -3

# DNS 查询（公共 DNS，验证 TXT 传播）
curl -s "https://dns.google/resolve?name=way.one2agi.com&type=TXT"
```

---

## 附：本次完成的优化清单（commit 参考）

| commit | 内容 |
|---|---|
| `c87a7ffd6` | fix: INLINE_CONFIG 安全解析（spread bug 根治） |
| `fa5b03c11` | fix: deploy.sh 接受知识图谱 202 |
| `473aa2480` | feat: llms.txt 站点头部 + 文章页 BreadcrumbList |
| `fdf7b311e` | refactor: BreadcrumbList name 用纯文章标题（待下次部署） |
