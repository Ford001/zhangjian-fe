# 个人技术站后端（Express + PostgreSQL）

## 技术栈

- Node.js 18+ + Express 4
- `pg` 驱动连接池，对接 PostgreSQL（本地 Postgres 或 Neon 免费档）
- REST 接口，统一返回 `{ code, message, data }`

## 目录

```
server/
├── src/
│   ├── index.js          # 入口：Express 实例、路由挂载、错误收口
│   ├── config.js         # 环境配置（端口、跨域、DATABASE_URL）
│   ├── db.js             # 全局共享 pg 连接池 + query 助手
│   ├── init.js           # 建表 + 种子数据（可重复执行）
│   ├── ping.js           # 连通性自检（只读）
│   └── routes/
│       ├── employees.js   # 人员列表/详情（搜索、分页、二级模块表）
│       ├── submissions.js # 表单记录提交与回查
│       ├── tags.js       # 标签增删查
│       ├── stats.js      # 图表聚合统计
│       ├── permissions.js# 按钮矩阵 + 角色菜单
│       ├── uploads.js    # 上传记录登记与回查
│       ├── map-regions.js# 地图区域增删查
│       ├── state.js      # 计数器 + 待办持久化
│       └── request-demo.js # 成功/500/401 场景演示（不连库）
├── sql/init.sql          # 建表 DDL 参考脚本
├── .env.example          # 连接配置模板
└── package.json
```

## 本地启动步骤

1. 准备一个 PostgreSQL 实例（本机 Postgres 或 Neon 免费档），拿到连接串。
2. 复制配置：`copy .env.example .env`，填入 `DATABASE_URL`（Neon 连接串带 `?sslmode=require`）。
3. 安装依赖：`npm install`
4. 连通性自检：`npm run ping`（打印数据库版本与现有表，不写入）
5. 初始化数据库（建表、种子数据）：`npm run init`
6. 启动后端：`npm run dev`（默认 http://localhost:3000）

## 接口一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/employees?keyword=&status=&page=&pageSize=` | 人员分页列表（含模块） |
| GET | `/api/employees/:id` | 人员详情 |
| GET | `/api/submissions` | 最近表单记录 |
| POST | `/api/submissions` | 表单提交入库 |
| GET | `/api/tags` | 标签列表 |
| POST | `/api/tags` | 新增标签（重复校验） |
| DELETE | `/api/tags/:id` | 删除标签 |
| GET | `/api/stats?dimension=site\|month` | 图表聚合统计 |
| GET | `/api/permissions` | 按钮矩阵 + 角色菜单 |
| PUT | `/api/permissions/action` | 保存按钮矩阵 |
| PUT | `/api/permissions/menu` | 保存角色菜单 |
| GET/POST | `/api/uploads` | 上传记录回查 / 登记 |
| GET/POST/DELETE | `/api/map-regions` | 地图区域查询 / 新增 / 删除 |
| GET | `/api/state` | 计数器 + 待办 |
| POST/PUT/DELETE | `/api/state/todos/:id` | 待办增改删 |
| PUT | `/api/state/counter` | 保存计数器 |
| GET | `/api/request-demo?case=success\|fail\|unauthorized` | 请求拦截场景演示 |

## 说明

- 前端在 `vue.config.js` 中配置了 `/api` 代理到 `localhost:3000`，本地开发联调无需跨域处理。
- 前端线上地址通过 `VUE_APP_API_BASE` 环境变量指定后端完整地址（见根目录 `.env.production`）。
- 线上发布方案见 `部署上线-Neon-Render.md`（Netlify 前端 ＋ Render 后端 ＋ Neon Postgres 免费档）。
- 环境变量：`CORS_ORIGIN` 跨域白名单、`DATABASE_URL` 连接串，详见 `.env.example`。
