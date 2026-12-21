# 个人技术站后端（Express + SQL Server）

## 技术栈

- Node.js 22 + Express 4
- mssql（Tedious 驱动）连接池，对接本地 SQL Server 2022 Express
- REST 接口，统一返回 `{ code, message, data }`

## 目录

```
server/
├── src/
│   ├── index.js          # 入口：Express 实例、路由挂载、错误收口
│   ├── config.js         # 环境配置（端口、数据库连接）
│   ├── db.js             # 全局共享连接池
│   ├── init.js           # 建库 + 建表 + 种子数据（可重复执行）
│   └── routes/
│       ├── employees.js   # 人员列表/详情（搜索、分页、二级模块表）
│       ├── submissions.js# 表单记录提交与回查
│       ├── tags.js       # 标签增删查
│       └── stats.js      # 图表聚合统计
├── sql/init.sql          # 建库建表脚本（SSMS 可直接执行）
├── .env.example          # 连接配置模板
└── package.json
```

## 本地启动步骤

1. 确认 SQL Server Express 实例已启动，TCP 1433 可访问，已创建登录账号（见 `.env.example`）。本机安装脚本与说明在 `C:\SQLInstall\`。
2. 复制配置：`copy .env.example .env`，按实际连接信息修改。
3. 安装依赖：`npm install`
4. 连通性自检：`npm run ping`（打印数据库版本与现有表，不写入）
5. 初始化数据库（建库、建表、种子数据）：`npm run init`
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

## 说明

- 前端在 `vue.config.js` 中配置了 `/api` 代理到 `localhost:3000`，本地开发联调无需跨域处理。
- 前端线上地址通过 `VUE_APP_API_BASE` 环境变量指定后端完整地址（见根目录 `.env.production`）。
- 后端仅用于本地联调演示；线上发布方案见 `部署上线-Render-AzureSQL.md`（Netlify 前端 ＋ Render 后端 ＋ Azure SQL 免费档）。
- 环境变量：`CORS_ORIGIN` 跨域白名单、`DB_ENCRYPT` / `DB_TRUST_CERT` 加密连接、`DB_SKIP_CREATE_DB` 云端跳过建库，详见 `.env.example`。
