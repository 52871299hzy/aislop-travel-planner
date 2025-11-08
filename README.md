# 警告：此仓库为纯 Vibe Coding 产物。任何情况下都不要使用。

# Atlas 行程助理

Atlas 行程助理是一套基于 Next.js + Supabase 的旅行规划工作台，支持 AI 行程生成、语音输入、预算管理以及高德地图导航，帮助团队快速落地旅行方案。

## 核心功能
- **AI 行程生成**：接入阿里云百炼（Aliyun Bailian）模型，根据自然语言需求生成多日行程、预算和摘要；当缺少凭证时自动回退模板方案。
- **实时旅行助手**：在行程详情页内置 AI 助手，可随时就路线、美食、备选计划等问题发问并获得上下文答案。
- **语音输入**：借助科大讯飞 WebSocket API 完成实时语音转写，可直接用于补充行程需求或记录开销。
- **预算与开销管理**：支持查看计划预算、分类对比实际花费，并通过表单或语音快速记录支出。
- **高德地图集成**：行程地图展示每日地点并提供一键跳转高德地图的导航链接。
- **行程历史**：自动保存生成记录，可在工作台中回顾、刷新或删除，支持查看原始 JSON 数据。

## 技术栈
- **前端**：Next.js 14（App Router）、TypeScript、Tailwind CSS
- **后端 / 数据库**：Supabase（Postgres + Auth + RLS）
- **AI 能力**：阿里云百炼文本生成、科大讯飞语音识别
- **地图服务**：高德地图 JSAPI
- **构建工具**：pnpm、ESLint、Prettier

## 快速开始
1. 克隆仓库并进入目录：
   ```bash
   git clone <your-fork-url> travel-planner
   cd travel-planner
   ```

2. 安装依赖：
   ```bash
   cd web
   pnpm install
   ```

3. 配置环境变量，复制 `.env.example` 为 `.env`，并填写下列关键项：
   ```bash
   # 阿里云百炼
   ALIYUN_BAILIAN_API_KEY=""
   ALIYUN_BAILIAN_MODEL="qwen-plus"
   
   # 科大讯飞语音识别
   IFLYTEK_APP_ID=""
   IFLYTEK_API_KEY=""
   IFLYTEK_API_SECRET=""
   
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=""
   NEXT_PUBLIC_SUPABASE_ANON_KEY=""
   SUPABASE_SERVICE_ROLE_KEY=""
   ```
   > 如需要启用语音和 AI 功能，请确保相应凭证有效。

4. 初始化数据库（可选）：
   ```bash
   supabase db reset
   # 或使用
   supabase db push
   ```

5. 运行开发服务器：
   ```bash
   pnpm dev
   ```
   浏览器访问 [http://localhost:3000](http://localhost:3000) 即可体验。

## 项目结构
```
.
├── web/                  # Next.js 前端应用
│   ├── src/
│   │   ├── app/          # App Router 路由与页面
│   │   ├── components/   # UI 组件（地图、语音、工作台等）
│   │   ├── hooks/        # 自定义 Hook，例如地图标记
│   │   └── lib/          # AI、Supabase、类型定义等工具
│   └── package.json
├── supabase/             # Supabase 配置、SQL 迁移
├── project-plan.md       # 功能规划
└── requirements.md       # 原始需求列表
```

## 开发脚本
在 `web` 目录下可使用以下命令：
- `pnpm dev`：启动开发服务器
- `pnpm build`：构建生产版本
- `pnpm lint`：运行 ESLint
- `pnpm typecheck`：运行 TypeScript 类型检查

## 通过 Docker 运行

项目已经包含多阶段构建的 `Dockerfile`，使用 pnpm 构建 Next.js 生产产物并生成精简镜像。

1. **构建镜像**
   ```bash
   docker build -t travel-planner .
   ```

2. **准备运行时环境变量**
   建议在主机创建一个 `runtime.env`（或复用 `web/.env`），填入必须的服务端密钥：
   ```bash
   NEXT_PUBLIC_SUPABASE_URL="..."
   NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
   SUPABASE_SERVICE_ROLE_KEY="..."
   ALIYUN_BAILIAN_API_KEY="..."
   ALIYUN_BAILIAN_MODEL="qwen-plus"
   IFLYTEK_APP_ID="..."
   IFLYTEK_API_KEY="..."
   IFLYTEK_API_SECRET="..."
   ```
   > 注意：所有 `NEXT_PUBLIC_*` 变量会在 `next build` 时被嵌入静态资源，如需运行时可变，请在构建镜像前写好对应值。

3. **启动容器**
   ```bash
   docker run --rm \
     --env-file runtime.env \
     -p 3000:3000 \
     travel-planner
   ```
   启动后可访问 [http://localhost:3000](http://localhost:3000)。如果需要挂载卷、配置 HTTPS 或反向代理，可按照部署环境进一步扩展。

## 注意事项
- 语音输入依赖浏览器 `MediaRecorder`，建议使用最新的 Chrome 或 Edge。
- 若缺少 AI 或语音凭证，相关功能会优雅降级并给出提示。
- Supabase 表（如 `trips`、`trip_budgets`、`trip_expenses`）需要应用对应迁移后方可使用预算和开销功能。

## 许可证
WTFPL