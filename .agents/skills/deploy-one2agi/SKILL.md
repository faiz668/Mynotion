---
name: deploy-one2agi
description: Use when deploying or updating one2agi.com (app) / way.one2agi.com (way) / clipper.one2agi.com (clipper) on the Tencent Cloud VPS Docker, or troubleshooting those deployed sites — changing site title/description, rebuilding images, purging stale caches, Notion API Cloudflare Worker proxy acceleration/fallback/token rotation, content refresh failures, or title/canonical drift. Reach for this whenever work touches the three shared containers, the www+way+clipper split, or their Notion config/proxy.
---

# one2agi.com 部署与运维指南（deploy-one2agi）

`www.one2agi.com`（app 容器:3030）与 `way.one2agi.com`（way 容器:3031）共用同一 Notion 内容源与配置库，跑在腾讯云 VPS Docker，并通过专有 Cloudflare Worker 代理高速直连 Notion API。（注：端口 3032 的 clipper 为独立容器服务，独立维护）。

## 云端 agent 部署路线（2027-01-02 Ti 确认）
傻妞云机沙箱建不了 Docker 镜像，deploy.sh 本地构建路线走不通；云端部署走 GitHub Actions build-way 构建推 GHCR、SSH 直部署 VPS（只换 way），拉取走 ghcr.dockerproxy.net 加速回退直连。本地电脑仍用 deploy.sh。部署前先读本 skill。

## 核心原则

1. **共享缓存冲突防范**：容器共享 Redis 的 `global_data_*` 缓存（key 不含容器角色）→ **改站点身份配置后必须清缓存，否则容器间互相串值**。详情见 `references/caching.md`。
2. **Notion 加速通道安全**：Notion API 默认通过专用 Cloudflare Worker 代理直连。Worker 通信密钥防泄密（严禁提交 Git / 日志打印）；若通道抖动，系统会自动触发 60 秒熔断并降级为直连。
3. **运维与部署分支隔离**：严禁为了单纯修改运行时参数/环境变量而触发全量构建部署。

## GHCR 拉取加速（2027-01-02 实测）
VPS 直连 ghcr.io 拉取极慢且断连；南大镜像 ghcr.nju.edu.cn 连通快但拉层 EOF 失败。可用加速：`docker pull ghcr.dockerproxy.net/faiz668/mynotion-way:latest`（约 2 分钟，含部分层缓存），失败回退直连。build-way.yml 部署步已按此顺序。注意：停拉取要清 VPS 上残留的 docker pull 进程，多个并发会互抢带宽。

## 核心工作流

### 一键部署（仅业务代码/前端组件/新依赖变更时）
```bash
# 1. 默认部署双站（app + way，全量同步）
./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps

# 2. 仅部署官网落地页（www.one2agi.com / app 容器，省时 50%，风险隔离）
./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps app

# 3. 仅部署内容知识站（way.one2agi.com / way 容器，省时 50%，风险隔离）
./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps way
```
前置：改动已 commit、本地有 `.env.production`、VPS webhook/proxy env 齐全（脚本自动预检，缺则拒绝）。
**支持指定站点**：支持通过第 2 个入参指定目标服务（`app`、`way` 或默认的 `all`）。指定单个服务时，脚本仅构建该镜像、仅替换该容器、并自动跳过另一站点的专属校验/预热，大幅提升发布效率并隔离线上变更风险。

### 纯运行时环境变量微调（超时/开关/参数/密钥等，免重新部署）
**严禁为了单纯修改运行时参数/环境变量而触发全量部署。** 正确的三步闭环如下：
1. **线上热生效**：SSH 到 VPS 修改 `/opt/notionnext/.env.production`，执行热替换重启：
   ```bash
   ssh tencent-vps 'cd /opt/notionnext && set -a && . ./.env.image_tag && set +a && sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps --force-recreate app way'
   ```
2. **本地同步对齐**：本地 `.env.production`（或 `.env.local`）同步修改对应变量，杜绝本地与线上配置漂移。
3. **本地 Git 提交**：若涉及模板配置，提交对应 example 文件；密码/密钥严禁提交 Git。

### Notion API Cloudflare Worker 加速通道管理
* **一键启用 / 注入 VPS**：
  ```bash
  export NOTION_API_PROXY_URL="https://notion-api.faiz-world.com/api/v3"
  export NOTION_API_PROXY_TOKEN="<暗号Token>"
  ./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps
  ```
* **一键回滚为直连**：
  ```bash
  ./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps --disable
  ```
* **暗号遗忘 / 轮换处理**：
  暗号不持久化明文。若遗忘无需寻找，直接生成新暗号并通过 Wrangler 更新 Worker Secret：
  ```bash
  NEW_TOKEN=$(openssl rand -hex 32)
  printf '%s' "$NEW_TOKEN" | http_proxy= https_proxy= pnpm --prefix /home/morav/myblog/NotionNext dlx wrangler@4.110.0 secret put NOTION_PROXY_TOKEN --config /home/morav/myblog/NotionNext/cloudflare/notion-api-proxy/wrangler.jsonc
  ```
  然后运行上述启用命令注入 VPS。
  *注：若 Wrangler 提示登录过期，先在本地执行 `npx wrangler login -y`（带 `-y` 免非交互中断）。*

### 改站点身份配置（标题/描述等 per-容器 env，需构建期 Bake）
完整闭环，顺序不可乱：
1. `docker-compose.yml` 按容器改 env + `Dockerfile` 加 `ARG/ENV`（新键时）——见 `references/configuration.md`
2. 部署：`./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps`
3. 清共享 `global_data_*` 缓存——见 `references/caching.md`
4. **实测**站点各自正确——命令见 `references/commands.md`

### 故障排查
按症状在 `references/troubleshooting.md` 诊断表定位（F1-F7），每个含：症状 → 快速定位 → 根因 → 修复。

## 脚本工具箱索引（scripts/）

| 脚本 | 职责与作用 | 执行示例 |
|---|---|---|
| `scripts/deploy.sh` | 核心一键部署流水线（build 双镜像、打包传输、串行平滑升级、健康检查） | `./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps` |
| `scripts/configure-notion-proxy-vps.sh` | 注入 / 回滚 Cloudflare Worker 代理配置与 Token 至 VPS | `./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps` |
| `scripts/deploy-notion-worker.sh` | 部署海外直连 Notion API 的 Cloudflare Worker 反代通道 | `bash ./.agents/skills/deploy-one2agi/scripts/deploy-notion-worker.sh` |
| `scripts/configure-notion-webhook-vps.sh` | VPS 端 Notion Webhook 定时刷新任务配置、安装与状态监控 | `./.agents/skills/deploy-one2agi/scripts/configure-notion-webhook-vps.sh tencent-vps status` |
| `scripts/run-notion-refresh.sh` | VPS 端由 systemd 每分钟执行的主动内容刷新触发脚本 | 由 systemd 定时器调度运行 |
| `scripts/manual-refresh.sh` | 紧急全量清空 Redis 缓存并触发全站 ISR 预热刷新 | `./.agents/skills/deploy-one2agi/scripts/manual-refresh.sh` |
| `scripts/weekly-check.sh` | VPS 每周自动化巡检（API 响应、内存健康、页面延迟） | `./.agents/skills/deploy-one2agi/scripts/weekly-check.sh` |
| `scripts/deploy-way.sh` | 仅用于 way 主题文件的单站紧急构建更新 | `./.agents/skills/deploy-one2agi/scripts/deploy-way.sh tencent-vps` |

## 参考文档导航（references/）

| 文件 | 何时读取 | 内容 |
|---|---|---|
| `references/topology.md` | 不熟悉架构时、改域名/角色相关 | 容器与端口表、Worker 代理、共享 vs 区分、关键事实 |
| `references/commands.md` | 执行部署/缓存/验证/回滚/代理命令时 | 完整高频命令速查表（部署/缓存/验证/回滚/Worker 代理） |
| `references/configuration.md` | 改标题/描述/LINK/商业化等 per-容器配置时 | 注入点说明 + 完整闭环规约 |
| `references/caching.md` | 清缓存前、遇到串站/缓存问题时 | 共享 `global_data` 机制 + 缓存清理命令 |
| `references/troubleshooting.md` | 站点出现异常或访问卡顿时 | F1-F7 诊断表（含 Notion 代理高延迟、Wrangler 认证故障） |
