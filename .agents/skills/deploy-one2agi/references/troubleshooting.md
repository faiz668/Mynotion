# 故障参考（诊断表：症状 → 定位 → 根因 → 修复）

| # | 症状 | 快速定位 | 根因 | 修复 |
|---|---|---|---|---|
| F1 | SEO head 全空（canonical/title/verification 全丢） | `__NEXT_DATA__` 里 `NOTION_CONFIG` 变成 `{"0":"{","1":"\n",...}` 字符索引对象 | 配置表 `INLINE_CONFIG` 行是含真实换行的非法 JSON，被 `...notionConfig?.INLINE_CONFIG`（`getNotionConfig.js`）spread 成字符索引 | 关掉/改合法单行 JSON → 清 `global_data_*` → 重启 app/way |
| F2 | canonical/robots/sitemap 全指 www | `curl way/robots.txt`、首页 `<link rel=canonical>`、sitemap `<loc>` 是否 www | way 容器 volume 残留旧 `siteInfo.link=www`；取值优先级 **缓存 > NOTION_CONFIG.LINK > BLOG.LINK** | 清三层缓存：redis `global_data_*` → `stop way` → `rm -rf /var/lib/docker/volumes/notionnext_notion-cache-way/_data/*` → `start way`（app 同理 `notionnext_notion-cache`）。已**二次发生**，部署/改 LINK 后必清 |
| F3 | 两站标题相同 / 串站 | 对比两站 `__NEXT_DATA__` 的 `siteInfo.title` | 共享 `global_data_<locale>_<pageId>` 键写入彼此标题 | 清 `global_data_*` + 重启后重新验证；`fetchGlobalAllData` 覆写已兜底 |
| F4 | 内容不更新 | `x-nextjs-cache: HIT` 可能旧版；webhook 是否漏接 | webhook 漏接，dirty 队列未消费 | 手动兜底 `POST /api/revalidate {path}`（需 `REVALIDATION_TOKEN`）；`notionnext-notion-refresh.timer` 每分钟自动兜底 |
| F5 | 改配置库站点无变化 | 确认改的是不是 `14a4f4cf-...`（www+way）还是 `d4b4f4cf-...`（jichang.world） | **改错库不报错**，等 ISR 自然失效才意识到 | 确认配置库 ID → 清缓存 + revalidate |
| F6 | Notion 读取极慢 / 频繁超时（耗时 2~6s） | `sudo docker logs notionnext-app \| grep NotionTransport` 显示 `channel=direct` | VPS 缺少 Worker 环境变量导致退回海外直连，或 Worker 触发 60s 熔断 | 测探 Worker `curl https://notion-api.faiz-world.com/health`；运行 `./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps` 重新注入；若暗号遗忘，直接生成新 Token 并更新 Worker Secret |
| F7 | Wrangler 部署或 Secret 写入失败（405 / Not logged in） | 控制台报 `Not logged in` 或 `npm error 405 Method Not Allowed` | 本地 OAuth 凭证过期（~1个月），或本地代理端口（如 6984）拦截了 npm 请求 | 终端执行 `npx wrangler login -y`（必须带 `-y` 避免非交互取消）；清理代理前缀 `http_proxy= https_proxy=` 后重试 |

> 速记：F1=INLINE_CONFIG 非法 JSON；F2=volume 残留 link；F3=共享 global_data；F4=webhook 漏接；F5=改错库；F6=Notion 直连无代理；F7=Wrangler 授权过期。

