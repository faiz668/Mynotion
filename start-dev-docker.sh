#!/usr/bin/env bash
set -e

# ==============================================================================
# NotionNext Docker 本地开发环境启动脚本 (Linux / WSL2 / macOS)
# ==============================================================================

echo "================================================================="
echo " 🐳 NotionNext 本地 Docker 开发环境启动器 (双站热重载模式)"
echo "================================================================="

# 1. 检查环境配置文件
if [ ! -f ".env.local" ] && [ ! -f ".env" ]; then
  echo "ℹ️  未检测到 .env.local 配置文件，正在根据模板创建 .env.local..."
  cp .env.dev.example .env.local
  echo "✅ 已生成 .env.local。"
fi

echo ""
echo "请选择启动模式："
echo "1) 启动默认主站 (Starter 品牌站, 端口 3000)"
echo "2) 启动内容站 (Way 知识与文章, 端口 3001)"
echo "3) 启动双站点协同 (Starter:3000 + Way:3001)"
echo "4) 停止并退出所有开发容器 (docker compose down)"
echo "================================================================="
read -p "请输入选项 [1-4] (默认 1): " choice
choice=${choice:-1}

case "$choice" in
  1)
    echo "🚀 正在启动默认主站 (http://localhost:3000)..."
    docker compose -f docker-compose.dev.yml up
    ;;
  2)
    echo "🚀 正在启动内容站 (http://localhost:3001)..."
    docker compose -f docker-compose.dev.yml --profile way up
    ;;
  3)
    echo "🚀 正在启动双站点协同模式 (Starter:3000 + Way:3001)..."
    docker compose -f docker-compose.dev.yml --profile dual up
    ;;
  4)
    echo "🛑 正在停止所有开发容器..."
    docker compose -f docker-compose.dev.yml down
    echo "✅ 容器已停止。"
    ;;
  *)
    echo "❌ 无效选项，退出。"
    exit 1
    ;;
esac
