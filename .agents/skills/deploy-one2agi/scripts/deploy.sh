#!/usr/bin/env bash
# 一键部署双站:本地 build → 推送 → 服务器 load + 替换 → 冒烟测试 → 清理
#
# 用法: ./deploy/scripts/deploy.sh user@server
#   或: DEPLOY_TAG=v1.2.3 ./deploy/scripts/deploy.sh user@server
#
# 版本策略:
#   默认:git describe --tags --abbrev=0(项目最新 tag,如 v4.10.5)
#   覆盖:DEPLOY_TAG 环境变量(支持任意 tag 名)
#   fallback:无 git tag 时用 'latest'
#
# 同时打两个 tag: <DEPLOY_TAG> 和 latest
#
# 前置:
#   - 改完代码,已 commit
#   - .env.production 在本地(如有更新,会单独 scp)
#   - 服务器已初始化(参考 deploy/docs/SERVER-DEPLOY.md § 0)
#
# 流程(先验证后清理):
#   1) 本地 build (IMAGE_TAG=$DEPLOY_TAG)
#   2) tag → latest
#   3) docker save (所有 tag) | gzip
#   4) scp 推送
#   5) SSH 服务器: load → down → up(IMAGE_TAG 传给 compose)
#   6) 冒烟测试 → OK 才继续
#   7) 清理(本地 tar.gz + 服务器除当前 tag/latest 外的 notionnext 镜像)
#
# 不会推送 .env.production(secrets 单独控制,避免误覆盖)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "用法: $0 <user@server> [SERVICE]" >&2
  echo "示例: $0 root@1.2.3.4       # 默认部署双站 (app + way)" >&2
  echo "      $0 root@1.2.3.4 app   # 仅部署 www (app 容器, starter 主题)" >&2
  echo "      $0 root@1.2.3.4 way   # 仅部署 way (way 容器, heo 主题)" >&2
  exit 1
fi

SERVER="$1"
TARGET_SERVICE="${2:-${TARGET_SERVICE:-all}}"

if [ "$TARGET_SERVICE" != "app" ] && [ "$TARGET_SERVICE" != "way" ] && [ "$TARGET_SERVICE" != "all" ]; then
  echo "❌ 错误: 无效的目标服务 '$TARGET_SERVICE'，必须为 app、way 或 all" >&2
  exit 1
fi
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd))"

# === 解析 IMAGE_TAG ===
# 优先级:DEPLOY_TAG 环境变量 > git describe > 'latest'
if [ -n "${DEPLOY_TAG:-}" ]; then
  IMAGE_TAG="$DEPLOY_TAG"
  SOURCE="环境变量 DEPLOY_TAG"
elif cd "$PROJECT_DIR" && GIT_TAG=$(git describe --tags --abbrev=0 2>/dev/null); then
  IMAGE_TAG="$GIT_TAG"
  SOURCE="git describe (项目最新 tag)"
else
  IMAGE_TAG="latest"
  SOURCE="fallback (无 git tag)"
fi

cd "$PROJECT_DIR"
ARCHIVE="/tmp/notionnext-${IMAGE_TAG}-$(date +%Y%m%d-%H%M%S).tar.gz"
ARCHIVE_NAME="$(basename "$ARCHIVE")"

echo "==> 0.5/7 VPS webhook 状态预检"
ssh -o StrictHostKeyChecking=accept-new "$SERVER" "SKIP_PRECHECK='${SKIP_PRECHECK:-0}' bash -s" <<'REMOTE'
set -euo pipefail

assert_webhook_not_in_setup_mode() {
  local env_file=/opt/notionnext/.env.production
  if sudo awk -F= '$1 == "NOTION_WEBHOOK_SETUP_MODE" && $2 == "true" { found=1 } END { exit !found }' "$env_file"; then
    echo "❌ VPS 仍处于 NOTION_WEBHOOK_SETUP_MODE=true；请先完成 Notion webhook finish 后再部署" >&2
    echo "   webhook 地址: https://www.one2agi.com/api/notion-webhook" >&2
    exit 1
  fi
  if ! sudo awk -F= '$1 == "NOTION_WEBHOOK_VERIFICATION_TOKEN" && length($2) > 0 { found=1 } END { exit !found }' "$env_file"; then
    echo "❌ VPS 缺少 NOTION_WEBHOOK_VERIFICATION_TOKEN；请先完成 Notion webhook 配置" >&2
    echo "   webhook 地址: https://www.one2agi.com/api/notion-webhook" >&2
    exit 1
  fi
}

assert_notion_proxy_env_configured() {
  local env_file=/opt/notionnext/.env.production
  local proxy_url proxy_origin

  proxy_url=$(sudo awk -F= '$1 == "NOTION_API_PROXY_URL" && length($2) > 0 { print $2; exit }' "$env_file")
  if [ -z "$proxy_url" ]; then
    echo "❌ VPS 缺少 NOTION_API_PROXY_URL；Notion Worker 反代未启用" >&2
    echo "   先运行: $SCRIPT_DIR/configure-notion-proxy-vps.sh tencent-vps" >&2
    exit 1
  fi
  if ! sudo awk -F= '$1 == "NOTION_API_PROXY_TOKEN" && length($2) > 0 { found=1 } END { exit !found }' "$env_file"; then
    echo "❌ VPS 缺少 NOTION_API_PROXY_TOKEN；Notion Worker 反代未启用" >&2
    echo "   先运行: $SCRIPT_DIR/configure-notion-proxy-vps.sh tencent-vps" >&2
    exit 1
  fi

  proxy_origin="${proxy_url%/api/v3}"
  if [ "$proxy_origin" != "$proxy_url" ]; then
    if ! curl -fsS --max-time 8 "$proxy_origin/health" | grep -q '"ok":true'; then
      echo "❌ Notion Worker health check failed: $proxy_origin/health" >&2
      exit 1
    fi
  fi
}

if [ "${SKIP_PRECHECK:-0}" != "1" ]; then
  assert_webhook_not_in_setup_mode
  echo "    webhook env: ok"
  assert_notion_proxy_env_configured
  echo "    notion proxy env: ok"
else
  echo "    (跳过 webhook & proxy 前置预检)"
fi
REMOTE

echo "==> 0/7 版本解析"
echo "    IMAGE_TAG: $IMAGE_TAG (来源: $SOURCE)"

echo "==> 1/7 本地 build (IMAGE_TAG=$IMAGE_TAG, SERVICE=$TARGET_SERVICE)"
# 不带 --no-cache:复用 Docker layer cache。改代码 ~2-3 min,改 package.json 自动失效 pnpm install,改 Dockerfile 自动全重。
# 怀疑缓存异常时临时加 --no-cache 排查。
if [ "$TARGET_SERVICE" = "app" ]; then
  IMAGE_TAG="$IMAGE_TAG" docker compose --env-file .env.production build app
elif [ "$TARGET_SERVICE" = "way" ]; then
  IMAGE_TAG="$IMAGE_TAG" docker compose --env-file .env.production build way
else
  IMAGE_TAG="$IMAGE_TAG" docker compose --env-file .env.production build app way
fi

echo "==> 2/7 打 latest tag"
if [ "$IMAGE_TAG" != "latest" ]; then
  if [ "$TARGET_SERVICE" != "way" ]; then
    docker tag "notionnext:$IMAGE_TAG" notionnext:latest
    echo "    notionnext:$IMAGE_TAG → notionnext:latest"
  fi
  if [ "$TARGET_SERVICE" != "app" ]; then
    docker tag "notionnext-way:$IMAGE_TAG" notionnext-way:latest
    echo "    notionnext-way:$IMAGE_TAG → notionnext-way:latest"
  fi
else
  echo "    (已是 latest,跳过)"
fi

echo "==> 3/7 导出镜像 (gzip 压缩)"
if [ "$TARGET_SERVICE" = "app" ]; then
  TAGS_TO_SAVE="notionnext:$IMAGE_TAG"
  [ "$IMAGE_TAG" != "latest" ] && TAGS_TO_SAVE="$TAGS_TO_SAVE notionnext:latest"
elif [ "$TARGET_SERVICE" = "way" ]; then
  TAGS_TO_SAVE="notionnext-way:$IMAGE_TAG"
  [ "$IMAGE_TAG" != "latest" ] && TAGS_TO_SAVE="$TAGS_TO_SAVE notionnext-way:latest"
else
  # 列出所有要 save 的 tag(当前 tag + latest)
  TAGS_TO_SAVE="notionnext:$IMAGE_TAG notionnext-way:$IMAGE_TAG"
  [ "$IMAGE_TAG" != "latest" ] && TAGS_TO_SAVE="$TAGS_TO_SAVE notionnext:latest notionnext-way:latest"
fi
docker save $TAGS_TO_SAVE | gzip > "$ARCHIVE"
echo "    tar.gz: $(du -h "$ARCHIVE" | cut -f1)"
echo "    包含 tags: $TAGS_TO_SAVE"

echo "==> 4/7 scp 推送镜像与双站路由配置到 $SERVER"
scp "$ARCHIVE" "${SERVER}:/tmp/$ARCHIVE_NAME"
scp docker-compose.yml deploy/nginx/notionnext-cache.conf deploy/nginx/www.one2agi.com.conf deploy/nginx/way.one2agi.com.conf "${SERVER}:/tmp/"
scp "$SCRIPT_DIR/run-notion-refresh.sh" \
  deploy/systemd/notionnext-notion-refresh.service \
  deploy/systemd/notionnext-notion-refresh.timer \
  "${SERVER}:/tmp/"

# 记录部署前的版本标签(供异常时自动回滚)
PREV_IMAGE_TAG=$(ssh -o StrictHostKeyChecking=accept-new "$SERVER" "cat /opt/notionnext/.env.image_tag 2>/dev/null || echo ''")

echo "==> 5/7 SSH 服务器: 加载 + 串行平滑替换容器(Redis常驻/无大停机)"
ssh -o StrictHostKeyChecking=accept-new "$SERVER" "IMAGE_TAG='$IMAGE_TAG' ARCHIVE_NAME='$ARCHIVE_NAME' CLEAR_NGINX_CACHE='${CLEAR_NGINX_CACHE:-0}' TARGET_SERVICE='$TARGET_SERVICE' bash -s" <<'REMOTE'
set -euo pipefail
ARCHIVE_REMOTE="/tmp/$ARCHIVE_NAME"

assert_image_exists() {
  local image="$1"
  if ! sudo docker image inspect "$image" >/dev/null 2>&1; then
    echo "Expected image $image not found after docker load; aborting instead of building or pulling" >&2
    exit 1
  fi
}

test -f "$ARCHIVE_REMOTE"
echo "    镜像: $ARCHIVE_REMOTE"
echo "    IMAGE_TAG: $IMAGE_TAG"
echo "    TARGET_SERVICE: $TARGET_SERVICE"

echo "    [1/5] docker load 加载新镜像"
sudo docker load -i "$ARCHIVE_REMOTE"
if [ "$TARGET_SERVICE" != "way" ]; then
  assert_image_exists "notionnext:$IMAGE_TAG"
fi
if [ "$TARGET_SERVICE" != "app" ]; then
  assert_image_exists "notionnext-way:$IMAGE_TAG"
fi

cd /opt/notionnext
sudo cp /tmp/docker-compose.yml /opt/notionnext/docker-compose.yml
sudo install -o root -g root -m 755 /tmp/run-notion-refresh.sh /usr/local/sbin/run-notion-refresh
sudo install -o root -g root -m 644 /tmp/notionnext-notion-refresh.service /etc/systemd/system/notionnext-notion-refresh.service
sudo install -o root -g root -m 644 /tmp/notionnext-notion-refresh.timer /etc/systemd/system/notionnext-notion-refresh.timer
sudo systemctl daemon-reload

# 早期部署使用 0-notionnext.conf 承载完整 www vhost；新版配置接管后必须先退役，
# 否则会重复声明 server/upstream。保留备份，便于人工回滚。
if [ -e /etc/nginx/sites-enabled/0-notionnext.conf ]; then
  LEGACY_NGINX_BACKUP="/etc/nginx/sites-available/0-notionnext.conf.disabled-$(date +%Y%m%d-%H%M%S)"
  sudo mkdir -p /etc/nginx/sites-available
  sudo mv /etc/nginx/sites-enabled/0-notionnext.conf "$LEGACY_NGINX_BACKUP"
  echo "    已退役旧 nginx vhost: $LEGACY_NGINX_BACKUP"
fi

if [ -f /etc/nginx/conf.d/notionnext-cache.conf ]; then
  sudo cp /etc/nginx/conf.d/notionnext-cache.conf /tmp/notionnext-cache.conf.bak
fi
if [ -f /etc/nginx/sites-enabled/www.one2agi.com.conf ]; then
  sudo cp /etc/nginx/sites-enabled/www.one2agi.com.conf /tmp/www.one2agi.com.conf.bak
fi
if [ -f /etc/nginx/sites-enabled/way.one2agi.com.conf ]; then
  sudo cp /etc/nginx/sites-enabled/way.one2agi.com.conf /tmp/way.one2agi.com.conf.bak
fi

sudo mkdir -p /var/cache/nginx/notionnext
sudo chown -R www-data:www-data /var/cache/nginx/notionnext 2>/dev/null || true
sudo mkdir -p /etc/nginx/conf.d
sudo cp /tmp/notionnext-cache.conf /etc/nginx/conf.d/notionnext-cache.conf
sudo cp /tmp/www.one2agi.com.conf /etc/nginx/sites-enabled/www.one2agi.com.conf
sudo cp /tmp/way.one2agi.com.conf /etc/nginx/sites-enabled/way.one2agi.com.conf

reload_nginx() {
  if sudo systemctl is-active --quiet nginx; then
    sudo systemctl reload nginx
  else
    local master_pid
    master_pid=$(pgrep -f "nginx: master process" | head -n 1 || true)
    if [ -n "$master_pid" ]; then
      sudo kill -HUP "$master_pid"
    else
      sudo systemctl restart nginx
    fi
  fi
}

if sudo nginx -t; then
  reload_nginx
  if [ "${CLEAR_NGINX_CACHE:-0}" = "1" ] || [ "${PURGE_CACHE:-0}" = "1" ]; then
    echo "    清理 Nginx 代理缓存 /var/cache/nginx/notionnext ..."
    sudo find /var/cache/nginx/notionnext -mindepth 1 -delete 2>/dev/null || true
  fi
  sudo rm -f /tmp/www.one2agi.com.conf.bak /tmp/way.one2agi.com.conf.bak /tmp/notionnext-cache.conf.bak
else
  echo "❌ Nginx 配置语法测试失败，正在恢复原配置..." >&2
  if [ -f /tmp/notionnext-cache.conf.bak ]; then
    sudo cp /tmp/notionnext-cache.conf.bak /etc/nginx/conf.d/notionnext-cache.conf
  else
    sudo rm -f /etc/nginx/conf.d/notionnext-cache.conf
  fi
  if [ -f /tmp/www.one2agi.com.conf.bak ]; then
    sudo cp /tmp/www.one2agi.com.conf.bak /etc/nginx/sites-enabled/www.one2agi.com.conf
  else
    sudo rm -f /etc/nginx/sites-enabled/www.one2agi.com.conf
  fi
  if [ -f /tmp/way.one2agi.com.conf.bak ]; then
    sudo cp /tmp/way.one2agi.com.conf.bak /etc/nginx/sites-enabled/way.one2agi.com.conf
  else
    sudo rm -f /etc/nginx/sites-enabled/way.one2agi.com.conf
  fi
  sudo nginx -t && reload_nginx
  sudo rm -f /tmp/www.one2agi.com.conf.bak /tmp/way.one2agi.com.conf.bak /tmp/notionnext-cache.conf.bak
  exit 1
fi

echo "IMAGE_TAG=$IMAGE_TAG" | sudo tee .env.image_tag > /dev/null

echo "    [2/5] 确保 Redis 缓存常驻运行 (不重启避免冷启动震荡)"
sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d redis

if [ "$TARGET_SERVICE" != "way" ]; then
  echo "    [3/5] 串行热替换 app 容器 (知行OS落地页)"
  sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps app
  echo "        等待 app healthy (最多 45s)..."
  for i in $(seq 1 22); do
    sleep 2
    APP_STATUS=$(sudo docker inspect --format='{{.State.Health.Status}}' notionnext-app 2>/dev/null || echo "starting")
    if [ "$APP_STATUS" = "healthy" ]; then
      echo "        app=healthy (${i}*2s)"
      break
    fi
  done
else
  echo "    [3/5] 跳过 app 容器替换 (目标服务: $TARGET_SERVICE)"
fi

if [ "$TARGET_SERVICE" != "app" ]; then
  echo "    [4/5] 串行热替换 way 容器 (内容站)"
  sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps way
  echo "        等待 way healthy (最多 45s)..."
  for i in $(seq 1 22); do
    sleep 2
    WAY_STATUS=$(sudo docker inspect --format='{{.State.Health.Status}}' notionnext-way 2>/dev/null || echo "starting")
    if [ "$WAY_STATUS" = "healthy" ]; then
      echo "        way=healthy (${i}*2s)"
      break
    fi
  done
else
  echo "    [4/5] 跳过 way 容器替换 (目标服务: $TARGET_SERVICE)"
fi
REMOTE

echo "==> 6/7 冒烟测试(确认新服务 OK 才继续清理)"
SMOKE_FAIL=0

if [ "$TARGET_SERVICE" != "way" ]; then
  CHECK=$(ssh "$SERVER" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3030/')
  echo "    starter 主页(3030): HTTP $CHECK"
  [ "$CHECK" != "200" ] && SMOKE_FAIL=1

  CHECK=$(ssh "$SERVER" 'curl -s http://127.0.0.1:3030/api/health | head -c 150')
  echo "    app /api/health: $CHECK..."
  echo "$CHECK" | grep -q '"ok":true' || SMOKE_FAIL=1

  CHECK=$(ssh "$SERVER" 'curl -s -o /dev/null -w "%{http_code}" https://www.one2agi.com/archive')
  echo "    www 历史内容 308: HTTP $CHECK"
  [ "$CHECK" != "308" ] && SMOKE_FAIL=1
fi

if [ "$TARGET_SERVICE" != "app" ]; then
  CHECK=$(ssh "$SERVER" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3031/')
  echo "    heo 内容站(3031): HTTP $CHECK"
  [ "$CHECK" != "200" ] && SMOKE_FAIL=1

  CHECK=$(ssh "$SERVER" 'curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:3031/api/knowledge-graph?lang=zh-CN"')
  echo "    知识图谱: HTTP $CHECK"
  # 200=有图且未过期;202=首次启动正在 refresh(异步初始化,正常设计)
  [ "$CHECK" != "200" ] && [ "$CHECK" != "202" ] && SMOKE_FAIL=1
fi

assert_webhook_runtime_ready() {
  CHECK=$(ssh "$SERVER" 'cd /opt/notionnext && sudo docker compose exec -T app node -e '"'"'process.exit(process.env.NOTION_WEBHOOK_VERIFICATION_TOKEN ? 0 : 1)'"'"'')
  echo "    webhook 容器环境: ok"
}

assert_webhook_public_contract() {
  WEBHOOK_HTTP=$(curl -sS -o /dev/null -w "%{http_code}" -X POST https://www.one2agi.com/api/notion-webhook -H 'content-type: application/json' --data '{}')
  echo "    webhook 未签名 POST: HTTP $WEBHOOK_HTTP"
  [ "$WEBHOOK_HTTP" = "401" ] || SMOKE_FAIL=1
}

assert_refresh_timer_active() {
  TIMER_ENABLED=$(ssh "$SERVER" 'systemctl is-enabled notionnext-notion-refresh.timer 2>/dev/null || true')
  TIMER_STATUS=$(ssh "$SERVER" 'systemctl is-active notionnext-notion-refresh.timer 2>/dev/null || true')
  echo "    notion refresh timer: enabled=$TIMER_ENABLED active=$TIMER_STATUS"
  [ "$TIMER_ENABLED" = "enabled" ] && [ "$TIMER_STATUS" = "active" ] || SMOKE_FAIL=1
  ssh "$SERVER" "sudo grep -q '127.0.0.1:3031/api/revalidate' /usr/local/sbin/run-notion-refresh"
  echo "    notion refresh target: way(3031)"
}

assert_notion_proxy_runtime_ready() {
  local check_services="app way"
  [ "$TARGET_SERVICE" = "app" ] && check_services="app"
  [ "$TARGET_SERVICE" = "way" ] && check_services="way"
  ssh "$SERVER" "cd /opt/notionnext && for service in $check_services; do sudo docker compose exec -T \"\$service\" node -e 'process.exit(process.env.NOTION_API_PROXY_URL && process.env.NOTION_API_PROXY_TOKEN ? 0 : 1)'; done"
  echo "    notion proxy 容器环境: ok"
}

warm_all_content_paths() {
  WARM_RESULT=$(ssh "$SERVER" 'cd /opt/notionnext && TOKEN=$(sudo awk -F= '"'"'$1 == "REVALIDATION_TOKEN" { print $2; exit }'"'"' /opt/notionnext/.env.production); curl -sS --max-time 900 -X POST http://127.0.0.1:3031/api/revalidate -H "Authorization: Bearer ${TOKEN}" -H "Content-Type: application/json" --data '"'"'{"warmAll":true}'"'"'')
  echo "    部署后内容预热: $(printf "%s" "$WARM_RESULT" | head -c 240)..."
  printf "%s" "$WARM_RESULT" | grep -q '"ok":true' || return 1
  printf "%s" "$WARM_RESULT" | grep -q '"failed":0' || return 1
}

if [ "${SKIP_PRECHECK:-0}" != "1" ]; then
  if [ "$TARGET_SERVICE" != "way" ]; then
    assert_webhook_runtime_ready || SMOKE_FAIL=1
    assert_webhook_public_contract
  fi
  assert_refresh_timer_active
  assert_notion_proxy_runtime_ready || SMOKE_FAIL=1
  if [ "$TARGET_SERVICE" != "app" ]; then
    warm_all_content_paths || SMOKE_FAIL=1
  else
    echo "    (仅部署 app，跳过 way 内容预热)"
  fi
else
  echo "    (跳过高级 webhook/proxy/warm 冒烟检查)"
fi

if [ "$SMOKE_FAIL" -ne 0 ]; then
  echo ""
  echo "❌ 冒烟测试失败! 正在自动捕获崩溃现场日志..."
  ssh "$SERVER" 'cd /opt/notionnext && sudo docker compose logs --tail 100 app way' > /tmp/failed-deploy.log 2>&1 || true
  echo "--- [崩溃现场最近 30 行容器日志] ---"
  tail -n 30 /tmp/failed-deploy.log 2>/dev/null || true
  echo "------------------------------------"

  if [ -n "$PREV_IMAGE_TAG" ] && [ "$PREV_IMAGE_TAG" != "$IMAGE_TAG" ]; then
    echo "🚨 正在自动安全回滚至上一稳定版本: $PREV_IMAGE_TAG ..."
    ROLLBACK_SERVICES="app way"
    [ "$TARGET_SERVICE" = "app" ] && ROLLBACK_SERVICES="app"
    [ "$TARGET_SERVICE" = "way" ] && ROLLBACK_SERVICES="way"
    ssh "$SERVER" "cd /opt/notionnext && echo 'IMAGE_TAG=$PREV_IMAGE_TAG' | sudo tee .env.image_tag > /dev/null && sudo --preserve-env=IMAGE_TAG docker compose --env-file .env.production up -d --no-deps $ROLLBACK_SERVICES"
    echo "✅ 已完成自动回滚至 $PREV_IMAGE_TAG (生产已恢复正常)"
  else
    echo "⚠️ 无有效的前置稳定版本记录，未执行自动回滚，请根据上方日志排查"
  fi
  exit 1
fi

echo "==> 7/7 清理(只清本项目,不动其他服务)"
echo "    [1/3] 清理本地临时 tar.gz"
rm -f "$ARCHIVE"

echo "    [2/3] SSH 服务器: 保留目标镜像当前 tag + latest,删其他旧 hash"
ssh "$SERVER" "IMAGE_TAG='$IMAGE_TAG' ARCHIVE_NAME='$ARCHIVE_NAME' TARGET_SERVICE='$TARGET_SERVICE' bash -s" <<'REMOTE'
set -euo pipefail
echo "      IMAGE_TAG: $IMAGE_TAG"
echo "      TARGET_SERVICE: $TARGET_SERVICE"

cleanup_repository() {
  local repository="$1"
  local current_hash latest_hash all_ids remove_ids=""
  declare -A keep_hash=()

  current_hash=$(sudo docker images "$repository:$IMAGE_TAG" --format "{{.ID}}" | head -1)
  [ -n "$current_hash" ] && keep_hash[$current_hash]=1 && echo "      保留($repository:$IMAGE_TAG): $current_hash"

  latest_hash=$(sudo docker images "$repository:latest" --format "{{.ID}}" | head -1)
  [ -n "$latest_hash" ] && keep_hash[$latest_hash]=1 && echo "      保留($repository:latest): $latest_hash"

  all_ids=$(sudo docker images "$repository" --format "{{.ID}}" | sort -u)
  for id in $all_ids; do
    if [ -z "${keep_hash[$id]:-}" ]; then
      remove_ids="$remove_ids $id"
    fi
  done

  if [ -n "$remove_ids" ]; then
    echo "      删除 $repository 旧 hash:$remove_ids"
    echo "$remove_ids" | xargs -r sudo docker rmi -f
  else
    echo "      $repository 无旧 hash 可删"
  fi
}

if [ "$TARGET_SERVICE" != "way" ]; then
  cleanup_repository notionnext
fi
if [ "$TARGET_SERVICE" != "app" ]; then
  cleanup_repository notionnext-way
fi

# 只删本次上传的 notionnext 临时 tar.gz
rm -f "/tmp/$ARCHIVE_NAME"

echo "      当前镜像列表:"
sudo docker images --format "        {{.Repository}}:{{.Tag}} {{.ID}} {{.Size}}" | grep -E '^        notionnext(-way)?:' || true
echo "      (其他服务的镜像未触碰)"
REMOTE

echo ""
echo "✅ 部署完成 → $SERVER (IMAGE_TAG=$IMAGE_TAG)"
echo ""
echo "后续可选:"
echo "  推送 .env.production(如改了): scp .env.production ${SERVER}:/opt/notionnext/.env.production && ssh ${SERVER} 'cd /opt/notionnext && sudo env IMAGE_TAG=$IMAGE_TAG docker compose --env-file .env.production restart app way'"
echo "  实时日志: ssh ${SERVER} 'cd /opt/notionnext && sudo docker compose logs -f app way'"
echo "  回滚到上一版: ssh ${SERVER} 'cd /opt/notionnext && sudo docker compose --env-file .env.production down && sudo env IMAGE_TAG=<old-tag> docker compose --env-file .env.production up -d'"
echo "  查看双站镜像: ssh ${SERVER} 'sudo docker images --format \"{{.Repository}}:{{.Tag}} {{.ID}} {{.Size}}\" | grep notionnext'"
