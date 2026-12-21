# 张健 · 个人技术沉淀站

个人前端 / 全栈技术作品集站点，用于面试时展示多年开发沉淀的通用能力与学习总结习惯。

## 技术栈

- 前端：Vue2 + Vue CLI（vue-cli-service 5）、Vue Router 3（history 模式，地址无 `#`）、Element UI 2、Axios、JavaScript（ES6+）
- 后端：Node.js 22 + Express 4 + mssql 驱动，REST 接口
- 数据库：本地 SQL Server 2022 Express（实例 SQLEXPRESS）；线上 Azure SQL Database 免费档（T-SQL 同源）

## 本地运行（前后端联调）

1. 启动数据库：确认本地 SQL Server Express 实例已运行，TCP 1433 可访问。
2. 后端：

```bash
cd server
npm install
copy .env.example .env   # 按实际连接信息修改
npm run init              # 建库、建表、写入种子数据
npm run dev               # http://localhost:3000
```

3. 前端（另开一个终端）：

```bash
npm install
npm run serve             # http://localhost:8080，/api 已代理到 3000
```

后端未启动时，前端演示自动回退本地演示数据，静态界面流程仍可查看。

## 打包部署

```bash
npm run build
```

打包产物在 `dist/` 目录，为纯静态文件，可部署到 Netlify、Vercel、GitHub Pages 或自己的服务器。

首次上线与后续更新的图文步骤见 [`部署说明-Netlify.md`](./部署说明-Netlify.md)（拖拽 `dist` 文件夹即可获得公开二级域名链接，无需服务器和域名）。

全栈上线（后端 + 数据库）方案见 [`server/部署上线-Render-AzureSQL.md`](./server/部署上线-Render-AzureSQL.md)：Netlify 前端 ＋ Render 免费后端 ＋ Azure SQL 免费档。

## 功能演示

`/demos` 页面为左侧菜单 + 右侧内容布局，包含九个可在页面上直接操作的演示：

已接后端 + SQL Server 的演示（数据真实入库、可回查）：

- **公共表格**：表头与内容居中，服务端搜索、分页，可展开行内嵌二级模块表、详情弹窗复用结构
- **公共表单**：配置驱动，输入框 / 下拉 / 单选 / 复选 / 开关 / 日期 / 多行文本控件等宽，提交后写入数据库
- **数据图表**：ECharts 柱状 / 折线 / 饼图，站点 / 时间维度联动；统计值由后端聚合接口返回
- **标签管理**：回车 / 快捷添加标签，可关闭，重复校验与数量上限，标签保存在数据库

仍为前端演示逻辑的演示：

- **地图区域绘制**：基于 ECharts 中国地图底图叠加圆形、多边形、糖果形区域，点击查看坐标，支持缩放拖拽
- **文件上传**：文件夹 / 多文件选择、分片列表、暂停与断点续传模拟
- **权限矩阵**：操作权限（按钮级）矩阵 + 菜单权限（角色级）权限树，勾选结果实时汇总可见范围
- **请求封装**：Axios 统一实例，拦截器、加载态、错误提示与 401 处理演示
- **状态管理**：集中式状态模拟（计数器 + 待办列表），状态快照实时回显，演示单向数据流

演示页通过路由懒加载进入，ECharts 图表库与地图 GeoJSON 仅在访问对应演示时加载。后端接口说明见 [`server/README.md`](./server/README.md)。

## 内容修改

站点展示内容集中在 `src/data/profile.js`：

- `profile`：姓名、职位定位、电话、邮箱、现居、简历文件路径
- `skillTags`：首页技术标签
- `summaryGroups`：技术沉淀分类与条目（`demo` 字段为对应演示入口锚点）
- `learnHabits`：学习与总结习惯
- `experiences`：职业经历时间线

演示代码在 `src/demos/` 目录，简历 PDF 放在 `public/resume/zhangjian-resume.pdf`，替换该文件即可更新下载内容；如更换文件名，同步修改 `profile.js` 中的 `resumeFile`。可编辑的 Word 源文件保留在 `backup/` 目录，不随站点发布。

## 目录结构

```
public/
  favicon.svg            站点图标
  resume/                简历下载文件
server/                  Node.js 后端（Express + SQL Server）
  src/routes/            人员 / 表单记录 / 标签 / 统计接口
  sql/init.sql           建库建表脚本
src/
  data/profile.js        站点全部展示内容
  api/demo.js            前端接口封装
  utils/request.js       Axios 实例与拦截器
  demos/                 可交互功能演示组件
  views/                 页面：首页、技术沉淀、功能演示、学习总结、职业经历、联系我
  router/                路由配置
  styles/global.css      全局样式
```
