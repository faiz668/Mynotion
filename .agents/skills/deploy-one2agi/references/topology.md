# 拓扑参考

## 容器与端口

| 容器 | 域名 | 主题/角色 | 端口 | 路由说明 |
|---|---|---|---|---|
| `notionnext-app` | www.one2agi.com | starter / `landing` | 127.0.0.1:3030 | 品牌首页（只放行 `/`；其余路径 308 重定向至 way） |
| `notionnext-way` | way.one2agi.com | heo / `content` | 127.0.0.1:3031 | 内容与 SEO 主力（承载全量文章路由） |
| `notionnext-clipper` | clipper.one2agi.com | landing / `clipper` | 127.0.0.1:3032 | 剪藏落地页、`/affiliate` 推广中心、阶梯定价与收银台 |

## 外部加速与代理

| 节点 | 域名 | 作用 |
|---|---|---|
| Cloudflare Worker 代理 | `https://notion-api.faiz-world.com/api/v3` | 负责 VPS 访问 Notion 官方 API 的海外透明转发；带 token 鉴权与 60s 熔断 |

## 共享 vs 区分

| | 内容 | 说明 |
|---|---|---|
| 共享 | `NOTION_PAGE_ID` = `86f4f4cf-...`（内容源） | 三容器同一基础内容库 |
| 共享 | CONFIG-TABLE = `14a4f4cf-c8e2-837e-9590-0706ff83aa9b` | 三站共用同一配置库 |
| 共享 | Redis db0 (`redis:6379`) | 共享 `global_data_*` 缓存，需注意角色串站问题 |
| 共享 | Notion API Cloudflare Worker 代理通道 | 由 `lib/db/notion/notionTransport.js` 统一接管加速 |
| 区分 | `NEXT_PUBLIC_SITE_ROLE` / `LINK` / `TITLE` / `DESCRIPTION` | 构建时 bake + 运行时 env（app=landing, way=content, clipper=clipper） |
| 区分 | Docker volumes 运行时本地文件缓存 | `notion-cache` (app) / `notion-cache-way` (way) / `notion-cache-clipper` (clipper) |

## 关键事实

- **way = SEO/GEO 主力**；www = 品牌首页；clipper = 商业化闭环落地页。
- www（starter landing 主题）**客户端渲染**：SSR HTML 无 `<title>`，标题在 `__NEXT_DATA__`，浏览器 hydration 后正确显示。
- Notion API 优先使用 Worker 代理，Worker 抖动时自动 60 秒降级直连，不影响三站用户访问。
- 手册参考：`deploy/docs/SITE-OPS.md`、`deploy/docs/DEPLOY-LOG.md`。
