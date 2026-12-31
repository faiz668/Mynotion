# 配置参考（per-容器 env）

三容器（app/way/clipper）共用基础内容库与配置表，**针对各站点的差异键必须在 `docker-compose.yml` 按容器分别注入**，不要直接改 Notion 共享配置库——否则无法区分三站身份。

## 新增键需同步 4 处

| 位置 | 内容 |
|---|---|
| `docker-compose.yml` → service.build.args | `NEXT_PUBLIC_TITLE: "..."` / `NEXT_PUBLIC_SITE_ROLE`（build 期 bake） |
| `docker-compose.yml` → service.environment | 运行时环境变量（如 `NEXT_PUBLIC_SITE_ROLE`、`REDIS_URL`） |
| `Dockerfile` builder 阶段 | `ARG NEXT_PUBLIC_XXX` + `ENV NEXT_PUBLIC_XXX=$NEXT_PUBLIC_XXX`——若为前端变量不声明则无法 bake |
| 代码读取点（改 env 语义时核对） | `lib/db/SiteDataApi.js`：`getSiteInfo()` + `fetchGlobalAllData()`（**读缓存后**再按 env 覆写 siteInfo——共享缓存防串站的关键修复，严禁移除） |

## 环境变量分类与修改规范

1. **构建期烘焙变量（站点标题/描述/主题角色）**：
   * 需改 `docker-compose.yml` + 全量 `./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps` 重建镜像并清除共享 Redis 缓存。
2. **纯运行时环境变量（Worker 代理/超时/支付/推广定价等）**：
   * **禁止全量部署**：直接修改 VPS 的 `/opt/notionnext/.env.production`；
   * 热替换重启：`ssh tencent-vps 'cd /opt/notionnext && set -a && . ./.env.image_tag && set +a && sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps --force-recreate <services>'`；
   * 本地同步：更新本地 `/home/morav/myblog/NotionNext/.env.production`，确保两端对齐。

## 改站点身份配置的完整闭环

顺序不可乱，缺一步会串站/漂移：

1. `docker-compose.yml` 按容器改 env + `Dockerfile` 加 `ARG/ENV`（若是新键）
2. `./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps`
3. 清共享 `global_data_*` 缓存（见 `caching.md`）
4. 用 `commands.md`「验证」命令**实测**三站各自正确

