# 命令参考

## 部署 / 运维

| 目的 | 命令 |
|---|---|
| 一键部署双站（默认：app + way） | `cd /home/morav/myblog/NotionNext && ./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps` |
| 仅部署官网落地页（app，约 1min，风险隔离） | `cd /home/morav/myblog/NotionNext && ./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps app` |
| 仅部署内容知识站（way，约 1min，风险隔离） | `cd /home/morav/myblog/NotionNext && ./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps way` |
| 纯运行时 env 微调（秒级生效，免部署） | `ssh tencent-vps 'cd /opt/notionnext && set -a && . ./.env.image_tag && set +a && sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps --force-recreate app way clipper'` |
| 单容器平滑热替换 | `ssh tencent-vps 'cd /opt/notionnext && set -a && . ./.env.image_tag && set +a && sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps --force-recreate <app\|way\|clipper>'` |
| 指定 tag 部署 | `DEPLOY_TAG=v1.2.3 ./.agents/skills/deploy-one2agi/scripts/deploy.sh tencent-vps` |
| 容器实时日志 | `ssh tencent-vps 'cd /opt/notionnext && sudo docker compose logs -f <app\|way\|clipper>'` |
| 容器状态与端口 | `ssh tencent-vps 'sudo docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"'` |
| 三站健康检查（**权威，绕过 HEALTHCHECK 误报**） | `ssh tencent-vps 'for p in 3030 3031 3032; do curl -s "127.0.0.1:$p/api/health"; echo ""; done'` |
| 构建缓存 | 改业务代码 ~2-3min；改 `package.json`/`Dockerfile` 全量重跑；怀疑异常加 `--no-cache` |

## Notion API Cloudflare Worker 代理加速

| 目的 | 命令 |
|---|---|
| 启用 Worker 代理 | `export NOTION_API_PROXY_URL="https://notion-api.faiz-world.com/api/v3" NOTION_API_PROXY_TOKEN="<Token>" && ./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps` |
| 禁用代理（回退直连） | `./.agents/skills/deploy-one2agi/scripts/configure-notion-proxy-vps.sh tencent-vps --disable` |
| 检查实时通道与耗时 | `ssh tencent-vps 'sudo docker logs --tail 30 notionnext-app \| grep -i NotionTransport'` |
| 测探 Worker 健康度 | `ssh tencent-vps 'curl -s https://notion-api.faiz-world.com/health'` |
| 轮换 / 更新 Worker Secret | `printf "%s" "$NEW_TOKEN" \| http_proxy= https_proxy= pnpm --prefix /home/morav/myblog/NotionNext dlx wrangler@4.110.0 secret put NOTION_PROXY_TOKEN --config /home/morav/myblog/NotionNext/cloudflare/notion-api-proxy/wrangler.jsonc` |
| Wrangler 终端授权刷新 | `npx wrangler login -y`（必须带 `-y` 避免非交互式被取消） |

## 缓存清理

| 目的 | 命令 |
|---|---|
| 清共享 `global_data` Redis 缓存 | `ssh tencent-vps 'cd /opt/notionnext && sudo docker compose exec -T redis sh -c "redis-cli --scan --pattern \"global_data_*\" \| xargs -r redis-cli del; redis-cli --scan --pattern \"fallback:global_data_*\" \| xargs -r redis-cli del"'` |
| 强制刷新三站首页再生 | `curl -s -o /dev/null https://www.one2agi.com/ && curl -s -o /dev/null https://way.one2agi.com/ && curl -s -o /dev/null https://clipper.one2agi.com/` |
| 清 volume 文件缓存（link 漂移时） | 见 `troubleshooting.md` 故障 F2 |

## 验证

| 目的 | 命令 |
|---|---|
| 验证 way 标题（SSR 可直接抓） | `curl -s https://way.one2agi.com/ \| grep -oE '<title>[^<]*</title>\|<meta name="description" content="[^"]*"'` |
| 验证 www 标题（在 `__NEXT_DATA__`） | `curl -s https://www.one2agi.com/ \| grep -oE '"(title\|description)":"[^"]*"'` |
| 验证 clipper 落地页 | `curl -s https://clipper.one2agi.com/ \| grep -oE '<title>[^<]*</title>'` |
| 验证三站健康状态 | `ssh tencent-vps 'curl -s 127.0.0.1:3030/api/health && curl -s 127.0.0.1:3031/api/health && curl -s 127.0.0.1:3032/api/health'` |

## 回滚

| 目的 | 命令 |
|---|---|
| 回滚到旧镜像版本 | `ssh tencent-vps 'cd /opt/notionnext && set -a && . ./.env.image_tag && set +a && sudo env IMAGE_TAG=<old-tag> docker compose --env-file .env.production up -d --no-deps --force-recreate app way clipper'` |
| 查看可用镜像 tag | `ssh tencent-vps 'sudo docker images --format "{{.Repository}}:{{.Tag}} {{.ID}} {{.Size}}" \| grep notionnext'` |

