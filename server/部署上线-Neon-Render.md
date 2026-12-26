# 上线部署清单（免卡路线）：Netlify 前端 ＋ Render 后端 ＋ Neon Postgres 免费档

> 本文档取代 `部署上线-Render-AzureSQL.md`（Azure SQL 路线因账号无订阅、需绑卡已放弃）。
> 数据库由本地 SQL Server 改为托管 **PostgreSQL（Neon 免费档）**，后端仍为 Express，部署到 **Render 免费档**，前端仍在 **Netlify**。

## 进度（2026-12-26）

- [x] Neon 已注册并创建项目：`blue-meadow-76352321`（新加坡，PostgreSQL 18.7，免费档）。
- [x] 连接串已写入本机 `server/.env`（已被 `.gitignore` 忽略）；本机旧库连接备份在 `server/.env.local`。
- [x] 已执行 `npm run init`，11 张表与种子数据写入云端；本机后端连 Neon 接口验证通过。
- [ ] Render 部署：仓库根目录已加 `render.yaml` 蓝图。需在可访问 `render.com` 的网络下，用 Blueprint 关联 `Ford001/zhangjian-fe`，并在 `DATABASE_URL` 密钥项粘贴 Neon 连接串。
- [ ] 线上库初始化：Render 构建期不自动跑 init，可在 Render Shell 执行 `npm run init`，或在本机把 `server/.env` 指向 Neon 后执行（已执行过，可跳过）。
- [ ] 前端 `.env.production` 填 Render 地址并重新 build、发布 Netlify。

## 整体架构

```
浏览器
  └─ Netlify 静态前端（Vue2，已有 https://zhangjian-fe.netlify.app）
       └─ HTTPS → Render 免费后端（Express，Node 18+）
            └─ 加密连接 → Neon Postgres 免费档（PostgreSQL）
```

- 本地开发可先连本机库；线上连 Neon。表结构与接口口径保持一致。
- 后端代码在 `server/`，前端在项目根目录。

## 一、开通 Neon 免费库（免绑卡）

1. 打开 https://neon.com ，用 GitHub / Google 注册（无需银行卡）。
2. 新建项目：区域选就近区域，数据库名默认 `neondb` 即可。
3. 复制连接串 `DATABASE_URL`，形如：
   ```
   postgresql://<user>:<password>@ep-xxxx-xxxx-123.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. 连接串就是数据库钥匙，**不要提交进 Git、不要发到聊天群**；只填到平台环境变量或本地 `server/.env`。

> 免费额度：1GB 存储、每项目 100 CU 时/月、空闲 5 分钟缩容到零。

## 二、后端适配 PostgreSQL（代码侧）

- 驱动：`mssql` → `pg`；连接改为 `DATABASE_URL`。
- DDL 由 T-SQL 改为 PostgreSQL 方言：`BIGSERIAL` 主键、`BOOLEAN`、`TIMESTAMPTZ DEFAULT now()`、`CREATE TABLE IF NOT EXISTS`。
- 占位符 `@param` → `$1,$2…`；`OUTPUT INSERTED.Id` → `RETURNING id`；结果集 `recordset` → `rows`。
- 涉及文件：`config.js`、`db.js`、`init.js`、`ping.js`、`routes/` 下 8 个连库路由（`request-demo.js` 不连库，无需改）。
- 前端演示页技术标签与描述中的数据库标注由 SQL Server 改为 PostgreSQL；`src/data/profile.js` 属于真实工作经历，**保持不动**。

## 三、本地初始化并联调

1. 本地 `server/.env` 填入 Neon 的 `DATABASE_URL`（联调通过后本地可再切回本机库）。
2. `npm run ping`：确认可连、列出数据表（只读）。
3. `npm run init`：建表并写入种子数据（可重复执行）。
4. `npm run dev` 启动后端，前端 `npm run serve`，浏览器逐个 Demo 验证增删改查与回查。

## 四、部署后端到 Render

1. 打开 Render 登录（可用 GitHub 授权登录）；**New → Web Service**，关联 GitHub 仓库。
2. 基础配置：
   - **Root Directory**：`server`
   - **Build Command**：`npm install`
   - **Start Command**：`npm start`
   - 运行时：Node 18 或以上
3. **Environment Variables**：

| 变量名 | 值（示例） | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | Neon 连接串 | 含 `sslmode=require` |
| `CORS_ORIGIN` | `https://zhangjian-fe.netlify.app` | 前端来源白名单，多个用逗号分隔 |

> `PORT` 由 Render 自动注入，无需设置。

4. 保存部署，等待构建完成，拿到后端地址，形如 `https://zhangjian-demo.onrender.com`。
5. 浏览器访问 `https://zhangjian-demo.onrender.com/api/health`，返回 `{"code":200,...}` 即存活。
6. 线上库初始化：优先在本地 `npm run init` 指向 Neon 执行；或在 Render Shell 执行 `npm run init`。

## 五、前端接入线上后端并发布

1. 编辑根目录 `.env.production`：
   ```
   VUE_APP_API_BASE=https://zhangjian-demo.onrender.com
   ```
   末尾不带斜杠。
2. 重新构建：`npm run build`。
3. 把新的 `dist/` 重新部署到 Netlify（拖拽上传或触发自动部署）。
4. 打开线上站点，进入功能演示页逐 Demo 验证。

## 六、上线验证清单

- [ ] `GET /api/health` 返回 200
- [ ] 表格：人员列表、姓名搜索、状态过滤、分页、详情弹窗、二级模块表
- [ ] 表单：提交后提示写入成功，刷新后记录仍在
- [ ] 标签：新增、删除、重复校验，刷新后仍在
- [ ] 图表：站点 / 月份两维度切换，数据来自聚合接口
- [ ] 权限：矩阵勾选与菜单映射保存、刷新后回显
- [ ] 地图：区域从库读取渲染；上传：历史记录回查；状态：计数器与待办持久化
- [ ] 控制台无跨域报错、无 404 接口

## 七、注意事项

- **Render 免费档**：15 分钟无访问休眠，下次请求冷启动约几十秒，演示前可先访问一次后端唤醒。
- **Neon 免费档**：空闲缩容到零，冷启动同样有秒级延迟；当月 CU 时用尽后暂停到下月。
- **安全**：公开演示库不放真实敏感数据；连接串只放环境变量，`server/.env` 已在 `.gitignore` 排除。
- **国内访问**：Render / Neon 为海外机房，国内打开可能偏慢；面向国内稳定访问需改用国内云主机并备案。
