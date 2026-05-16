# 极简上传器 (Electron + Vue Photo/Video Uploader)

一个现代化的全栈桌面端/Web端多媒体上传利器，支持大批量图片和视频的极速同步，提供完善的进度追踪与 MySQL 持久化。

## 🛠 技术栈
- **Frontend**: Vue 3 + Tailwind CSS + Lucide Icons + Vite
- **Backend**: Node.js (Express) + Prisma ORM
- **Desktop**: Electron (Native Wrapper)
- **Database**: MySQL 8.0
- **Container**: Docker + Docker Compose

## 🚀 启动指南 (How to Run)

### 1. 极简一键启动 (Docker + Electron)
在根目录下直接执行：
```bash
sh run.sh
```
该脚本将自动完成：安装本地依赖、启动 Docker 容器、等待后端就绪、开启 Electron 桌面应用。

### 2. 仅容器化启动
如果您只想启动 Web 全快，执行：
```bash
docker compose up --build
```
启动成功后：
- **Web前端**: [http://localhost:32402](http://localhost:32402)
- **后端API**: [http://localhost:8402](http://localhost:8402)
- **数据库**: `localhost:3306` (user: root / pass: root)

## 🔗 服务地址 (Services)
- **Frontend**: http://localhost:32402
- **Backend API**: http://localhost:8402/health
- **MySQL**: 127.0.0.1:3306 (Root密码: root)

## ✅ 功能验证 (Verification)

### 步骤 1: 启动服务
```bash
./run.sh
```
等待 Docker 容器启动完成，Electron 窗口将自动打开。

### 步骤 2: 选择文件
点击蓝色按钮"选择图片/视频文件"，或直接将文件拖入上传区域。

### 步骤 3: 验证文件列表
确认选中的文件出现在"待上传列表"中，显示文件名、大小和预览图。

### 步骤 4: 执行上传
点击"立即同步至云端"按钮，观察上传进度条和百分比实时更新。

### 步骤 5: 查看历史记录
上传成功后，右侧"最近上传记录"区域会显示刚上传的文件信息和时间戳。

---

## 🐳 Docker 镜像说明
项目使用官方 Node 20-slim 和 MySQL 8.0 镜像，结合多阶段构建技术，确保环境 100% 隔离。

## 📂 项目结构
- `/frontend`: Vue 3 源码与 Nginx 配置
- `/backend`: Node.js 上传逻辑与 Prisma Schema
- `/desktop`: Electron 主进程与预加载脚本
- `/uploads`: 默认上传文件存储目录 (已挂载卷)
