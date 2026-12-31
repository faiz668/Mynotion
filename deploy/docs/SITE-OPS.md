# one2agi 双站维护手册（www + way）

> **架构解耦声明 (ADR-009)**：原 `clipper.one2agi.com`（3032 端口，Notion 剪藏官网与收银台）已物理级解耦为独立全栈工程 `notion-clipper-web`，由专属 Skill `clipper-ops` 负责运维。本手册仅涵盖 NotionNext 博客双容器（`www.one2agi.com` 与 `way.one2agi.com`）。
> 一句话心智模型：**同一个 NotionNext 项目 build 成双容器，共享 Redis 与底层配置，独立域名与主题**。域名靠构建时环境变量区分，配置靠键名前缀区分。
> 相关：拓扑定义 `deploy/docs/DOMAIN-ROLES.md` · 部署日志 `deploy/docs/DEPLOY-LOG.md`

---

## 1. 站点拓扑

| 域名 | 容器 | 主题 | 角色 | 内部端口 | 服务内容 |
|---|---|---|---|---|---|
| `www.one2agi.com` | `notionnext-app` | starter | `landing` | 127.0.0.1:3030 | 知行OS 品牌落地页（历史文章 308 永久重定向） |
| `way.one2agi.com` | `notionnext-way` | heo | `content` | 127.0.0.1:3031 | 博客与内容中心（**独占全站 SEO**） |

**nginx 路由**（宿主机 `/etc/nginx/sites-enabled/`）：

```
one2agi.com            → 301 → https://www.one2agi.com
www.one2agi.com/       → 3030（知行OS 品牌首页）
www.one2agi.com/*      → 308 → https://way.one2agi.com$uri   ← 历史内容入口永久迁移
way.one2agi.com        → 3031（内容站，独占 SEO）
```

---

## 2. 心智模型：域名靠构建时 env，内容/配置靠共享

| 维度 | 来源 | 是否共享 |
|---|---|---|
| 域名身份 `NEXT_PUBLIC_LINK` | 构建时 env（每镜像各一份） | 否（app=www，way=way） |
| 主题 `NEXT_PUBLIC_THEME` | 构建时 env | 否（starter / heo） |
| 内容 `NOTION_PAGE_ID` | `.env.production` | **是**（知行OS 主页面库） |
| 运行配置 `CONFIG-TABLE` | Notion 配置中心（`14a4f4cf`） | **是** |
| Redis 缓存 | 共享 redis 容器 (6379) | 是（原始 Block 与队列共享） |
| Next.js ISR 缓存卷 | Docker Volume | **否（独立挂载 notion-cache / notion-cache-way）** |

**关键规则：`NEXT_PUBLIC_*` 在构建时被烤进代码，运行时改容器 env 无效。** 改域名/主题必须重建镜像（见 §4）。

---

## 3. 配置数据库维护（CONFIG-TABLE）

- **入口**：`faiz-no-dream → 配置中心`（CONFIG-TABLE，`collection://14a4f4cf-c8e2-837e-9590-0706ff83aa9b`）
- **生效机制**：只有「启用」复选框**勾选**的行才进入站点配置（`lib/db/notion/getNotionConfig.js`，`=== 'Yes'` 才生效）
- **键名前缀决定生效域**（最重要）：

| 键名 | 生效于 | 说明 |
|---|---|---|
| 全局键（`LINK`/`KEYWORDS`/`SEO_*`/`REVALIDATION_TOKEN`…） | **三个域名同时** | 基础 SEO 与全局鉴权密钥 |
| `HEO_*` | **仅 way** | heo 主题消费（博客、公告、社交） |
| `STARTER_*` | **仅 www** | starter 主题消费（知行OS 特性、Pricing） |
| `LANDING_*` | **仅 clipper** | landing 主题消费（剪藏 Hero、收银台配置、功能特性） |

**常见操作**：
- 改 way 站名/首页文案：`HEO_HERO_TITLE_1/2/3`、`HEO_HERO_BANNER_LINK`
- 改 www 品牌文案：`STARTER_HERO_TITLE_*`、`STARTER_ABOUT_*`
- 改 clipper 剪藏官网文案：`LANDING_HERO_TITLE_*`、`LANDING_PRICING_*`
- 改全站 SEO 关键词：`KEYWORDS`（当前值 `AI赋能`）

**禁忌与坑**：
- ❌ **不要启用配置表的 `LINK` 行**。它是全局键，启用后三个域名会被同一个域名污染。域名身份一律走构建时 env。
- ❌ **改错库不会报错，但站点没变化**。one2agi 系改 `14a4f4cf`，别动 `d4b4f4cf`（那是 jichang.world / Vercel 的库）。

---

## 4. 部署与构建配置

**每个容器生效的核心 env**：

| env | app（www） | way | clipper |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://www.one2agi.com` | `https://way.one2agi.com` | `https://clipper.one2agi.com` |
| `NEXT_PUBLIC_LINK` | `https://www.one2agi.com` | `https://way.one2agi.com` | `https://clipper.one2agi.com` |
| `NEXT_PUBLIC_THEME` | `starter` | `heo` | `landing` |
| `NEXT_PUBLIC_SITE_ROLE` | `landing` | `content` | `landing` |
| `NEXT_PUBLIC_CONTENT_SITE_URL` | `https://way.one2agi.com` | `https://way.one2agi.com` | `https://way.one2agi.com` |
| `NEXT_PUBLIC_REVALIDATE_SECOND` | `300` | `300` | `300` |

**一键部署命令**：
```bash
# 本地双镜像 build → save tar.gz → scp → 服务器串行无停机热替换 → 冒烟测试
SKIP_PRECHECK=1 ./deploy/scripts/deploy.sh tencent-vps

# 实时看双站日志
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose logs -f app way'

# 容器运行状态（app/way 应 Up (healthy)，redis 必 Up）
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose ps'

# 健康检查验证
ssh tencent-vps 'curl 127.0.0.1:3030/api/health'   # app
ssh tencent-vps 'curl 127.0.0.1:3031/api/health'   # way
```

> 注：`clipper.one2agi.com`（3032 端口）的独立部署与运维请使用专属的 `clipper-ops` Skill。

---

## 5. 日常运维与缓存控制

**内容刷新链路（自动）**：Notion 改内容 → `POST /api/notion-webhook`（HMAC 签名）→ Redis dirty 队列 → 60s 去抖 → `consumeDirtyPages` → 写穿缓存 → `res.revalidate()`。

**定时兜底**：systemd timer 每分钟向 `127.0.0.1:3031/api/revalidate` POST `{dirty:true}`，webhook 漏接也能兜底。

**手动兜底 / 清缓存**（改配置、改域名、重建后必做）：
```bash
# 单路径失效
curl -X POST -H "Authorization: Bearer $REVALIDATION_TOKEN" \
  -d '{"path":"/..."}' https://way.one2agi.com/api/revalidate

# 全站 dirty 队列
curl -X POST -H "Authorization: Bearer $REVALIDATION_TOKEN" \
  -d '{"dirty":true}' https://way.one2agi.com/api/revalidate
```

> **详细手册**：关于 Notion Webhook 订阅握手、验证令牌配置及守护进程运维，请详阅 [`deploy/docs/NOTION-WEBHOOK.md`](./NOTION-WEBHOOK.md)；需确保本地与 VPS 的 `.env.production` 中均持久化配置了 `REVALIDATION_TOKEN` 与 `NOTION_WEBHOOK_VERIFICATION_TOKEN`。

---

## 6. 常见问题排查与避坑

| 症状 | 原因 | 处置 |
|---|---|---|
| 改了 Notion 内容，站点没变化 | ISR 缓存未失效 | revalidate 对应路径，或等 5min |
| robots.txt 显示 `tangly1024.com` | 镜像构建时 `NEXT_PUBLIC_LINK` 未注入，用了代码兜底 | 重新运行 `deploy.sh` 编译并注入 |
| way 文章 canonical 变成 www | 旧 ISR 缓存残留 | 清缓存后复测（`?cb=xxx` 可绕过验证） |
| `docker compose ps` 显示 unhealthy | HEALTHCHECK busybox wget 误报 | `curl 127.0.0.1:303x/api/health` 确认真实状态 |
| 改了配置没生效 | 改错库 / 未勾选「启用」 | 核对 `14a4f4cf` + checkbox |
| 某域名 5xx / 打不开 | 证书 / nginx / 容器 | 逐层查：`certbot certificates` → `nginx -t` → `docker compose ps` |

---

## 7. 关键参考

- **配置中心**：https://app.notion.com/p/one2agi/41f4f4cfc8e2838bb8450177a4c881fe
  - CONFIG-TABLE：`collection://14a4f4cf-c8e2-837e-9590-0706ff83aa9b`
- **jichang.world 配置库（别动）**：`collection://d4b4f4cf-c8e2-83df-b437-077635ef8c2a`（Vercel）
- **部署日志**：`deploy/docs/DEPLOY-LOG.md`
