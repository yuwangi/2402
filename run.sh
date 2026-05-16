#!/usr/bin/env bash
set -e

# ANSI color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 正在启动全栈开发环境...${NC}"

# 1. 确保本地依赖已安装
if [ ! -d "node_modules" ]; then
    echo -e "${BLUE}📦 正在安装本地依赖 (Electron)...${NC}"
    npm install
fi

# 2. 启动 Docker 容器
echo -e "${BLUE}🐳 正在启动 Docker 容器 (MySQL, Backend, Frontend)...${NC}"
docker compose down
docker compose up --build -d

# 3. 等待后端就绪
echo -e "${BLUE}⏳ 等待后端服务就绪 (http://localhost:8402/health)...${NC}"
MAX_RETRIES=30
COUNT=0
until curl -s http://localhost:8402/health | grep "ok" > /dev/null || [ $COUNT -eq $MAX_RETRIES ]; do
  sleep 1
  COUNT=$((COUNT + 1))
done

if [ $COUNT -eq $MAX_RETRIES ]; then
  echo -e "\033[0;31m❌ 等待后端就绪超时，请检查 Docker 日志。\033[0m"
  exit 1
fi

echo -e "${GREEN}✅ 后端已就绪!${NC}"

# 4. 启动 Electron
echo -e "${GREEN}🖥️  正在启动 Electron 应用...${NC}"
npm run electron:dev

