#!/usr/bin/env bash
set -euo pipefail

echo "==> 1. Purging all Redis Notion caches on VPS..."
ssh tencent-vps 'cd /opt/notionnext && sudo docker compose exec -T redis sh -c "
  redis-cli --scan --pattern \"global_data_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"fallback:global_data_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"site_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"fallback:site_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"page_block_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"fallback:page_block_*\" | xargs -r redis-cli del
  redis-cli --scan --pattern \"notion:refresh:*\" | xargs -r redis-cli del
"' || true

echo "==> 2. Fetching REVALIDATION_TOKEN from VPS..."
TOKEN=$(ssh tencent-vps "sudo awk -F= '/^REVALIDATION_TOKEN=/{print \$2}' /opt/notionnext/.env.production")

echo "==> 3. Bootstrapping route state from Notion..."
ssh tencent-vps "curl -s -X POST -H 'Authorization: Bearer $TOKEN' -H 'Content-Type: application/json' -d '{\"bootstrap\":true}' http://127.0.0.1:3031/api/revalidate"
echo ""

echo "==> 4. Triggering systemd notion refresh service..."
ssh tencent-vps 'sudo systemctl start notionnext-notion-refresh.service'

echo "==> 5. Full site revalidate..."
ssh tencent-vps "curl -s -X POST -H 'Authorization: Bearer $TOKEN' -H 'Content-Type: application/json' -d '{\"all\":true}' http://127.0.0.1:3031/api/revalidate"
echo ""

echo "==> 6. Revalidating specific path..."
ssh tencent-vps "curl -s -X POST -H 'Authorization: Bearer $TOKEN' -H 'Content-Type: application/json' -d '{\"paths\":[\"/xsrz\",\"/article/xsrz\"]}' http://127.0.0.1:3031/api/revalidate"
echo ""

echo "==> 7. Warming up homepages and article..."
curl -s -o /dev/null "https://www.one2agi.com/"
curl -s -o /dev/null "https://way.one2agi.com/"
curl -s -o /dev/null "https://way.one2agi.com/article/xsrz" || true

echo "==> Done!"
