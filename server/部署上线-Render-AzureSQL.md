# 上线部署清单：Netlify 前端 ＋ Render 后端 ＋ Azure SQL 免费档

> ⚠️ 本路线已放弃：当前 Azure 账号无订阅、免费 SQL 档仍需开通订阅并绑卡验证。免卡方案见 `部署上线-Neon-Render.md`（Neon Postgres）。

## 整体架构

```
浏览器
  └─ Netlify 静态前端（Vue2，已有 https://zhangjian-fe.netlify.app）
       └─ HTTPS → Render 免费后端（Express，Node 18+）
            └─ 加密连接 → Azure SQL Database 免费档（T-SQL，与 SQL Server 同源）
```

- 本地开发仍连本机 SQL Server Express；线上连 Azure SQL，两者表结构与查询口径一致。
- 后端代码在 `server/`，前端在项目根目录。

## 一、准备 Azure SQL 免费档数据库

1. 登录 Azure 门户，进入 **SQL 数据库**（可打开 https://aka.ms/azuresqlhub ），选择 **创建**，计费档位选 **免费档（General Purpose 免费）**。
2. 新建 SQL 服务器：
   - 服务器名称全局唯一，形如 `zhangjian-db`；
   - 管理员登录名、管理员密码记下来（对应后端 `DB_USER` / `DB_PASSWORD`）；
   - 区域选就近区域。
3. 数据库名填 `PortfolioDemo`。
4. **网络 / 防火墙**：
   - 勾选"允许 Azure 服务和资源访问此服务器"；
   - Render 不在 Azure 内网，需要把客户端 IP 范围放开（演示库可临时放行 `0.0.0.0 ~ 255.255.255.255`，正式环境再收窄到 Render 出口 IP）；
   - 本地要初始化数据库时，把当前公网 IP 也加入防火墙规则。
5. 创建完成后记录：
   - 服务器地址：`xxx.database.windows.net`
   - 端口：`1433`
   - 数据库名：`PortfolioDemo`
   - 管理员账号 / 密码

> 免费额度：每库每月 10 万 vCore 秒、32GB 数据、32GB 备份；到额度可自动暂停到下月。免费档无 SLA，仅用于演示。

## 二、部署后端到 Render

1. 打开 Render，**New → Web Service**，连接代码仓库（或按 Render 指引上传）。
2. 基础配置：
   - **Root Directory（根目录）**：`server`
   - **Build Command**：`npm install`
   - **Start Command**：`npm start`
   - 运行时：Node 18 或以上
3. **Environment Variables（环境变量）**按下表填写（不要把密码写进代码或提交 Git）：

| 变量名 | 值（示例） | 说明 |
| --- | --- | --- |
| `CORS_ORIGIN` | `https://zhangjian-fe.netlify.app` | 允许的前端来源，多个用逗号分隔 |
| `DB_SERVER` | `xxx.database.windows.net` | Azure SQL 服务器地址 |
| `DB_PORT` | `1433` | 数据库端口 |
| `DB_NAME` | `PortfolioDemo` | 数据库名 |
| `DB_USER` | 管理员登录名 | SQL 认证账号 |
| `DB_PASSWORD` | 管理员密码 | SQL 认证密码 |
| `DB_ENCRYPT` | `true` | Azure SQL 要求加密 |
| `DB_TRUST_CERT` | `false` | 不信任自签证书 |
| `DB_SKIP_CREATE_DB` | `true` | 云端库已存在，跳过建库语句 |

> `PORT` 由 Render 自动注入，无需手动设置。

4. 保存并部署，等待构建完成，拿到后端地址，形如 `https://zhangjian-demo.onrender.com`。
5. 浏览器访问 `https://zhangjian-demo.onrender.com/api/health`，返回 `{"code":200,...}` 即后端存活。

## 三、初始化线上库（建表 ＋ 种子数据）

Azure SQL 库已提前建好，初始化只建表、写种子，不执行 `CREATE DATABASE`。

方式一：本地一次性初始化（推荐）

1. 临时把本机 `server/.env` 改为指向 Azure SQL：
   - `DB_SERVER` / `DB_USER` / `DB_PASSWORD` 填 Azure 信息；
   - `DB_ENCRYPT=true`，`DB_TRUST_CERT=false`，`DB_SKIP_CREATE_DB=true`；
   - 本机公网 IP 已加入 Azure 防火墙。
2. 在 `server/` 目录执行：
   ```
   npm run ping
   npm run init
   ```
   `ping` 确认可连、列出数据表；`init` 建五张表并写入种子数据。
3. 初始化完成后，把本机 `.env` 恢复为本地 Express 配置，避免影响本地开发。

方式二：在 Render 手动执行

- 打开该服务的 Shell，执行 `npm run init`（需保证防火墙已放行 Render）。

## 四、前端接入线上后端

1. 编辑项目根目录 `.env.production`，填入 Render 后端地址（末尾不带斜杠）：
   ```
   VUE_APP_API_BASE=https://zhangjian-demo.onrender.com
   ```
2. 重新构建前端：
   ```
   npm run build
   ```
3. 把新的 `dist/` 重新部署到 Netlify（拖拽上传或触发自动部署）。
   - 也可以在 Netlify 站点的环境变量里配置 `VUE_APP_API_BASE`，由 Netlify 构建时注入。
4. 打开线上站点，进入功能演示页验证。

## 五、上线验证清单

- [ ] `GET /api/health` 返回 200
- [ ] 表格：人员列表、姓名搜索、状态过滤、分页、详情弹窗、二级模块表
- [ ] 表单：提交后提示"数据已写入数据库"，刷新后记录仍在
- [ ] 标签：新增、删除、重复校验，刷新后仍在
- [ ] 图表：站点 / 月份两个维度切换，数据来自聚合接口
- [ ] 浏览器控制台无跨域报错、无 404 接口

## 六、注意事项

- **Render 免费档**：15 分钟无访问会休眠，下次请求冷启动约几十秒，属正常现象；演示时可先访问一次后端唤醒。
- **Azure 免费额度**：当月 vCore 秒数用完后数据库会暂停到下月，避免写入超限。
- **安全**：这是公开作品集演示库，不要放真实敏感数据；防火墙范围、数据库账号在正式环境应收紧。
- **密钥管理**：连接串、账号、密码只放在平台环境变量，`server/.env` 已在 `.gitignore` 中排除。
- **国内访问**：Render / Azure 为海外机房，国内打开可能偏慢；面向国内稳定访问需改用国内云主机并完成域名备案。
