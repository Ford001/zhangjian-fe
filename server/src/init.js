const sql = require('mssql')
const config = require('./config')

// 初始种子数据：与站点原演示口径保持一致，首次启动自动写入
const EMPLOYEE_SEED = [
  { name: '张健', role: '前端开发', city: '深圳', status: '在职', updatedAt: '2026-12-01', modules: [{ name: '用户管理', progress: 92 }, { name: '权限配置', progress: 76 }, { name: '报表中心', progress: 64 }] },
  { name: '李铭', role: '全栈开发', city: '广州', status: '试用', updatedAt: '2026-11-18', modules: [{ name: '订单流程', progress: 81 }, { name: '接口联调', progress: 70 }] },
  { name: '王芳', role: '前端开发', city: '长沙', status: '在职', updatedAt: '2026-11-30', modules: [{ name: '表单引擎', progress: 88 }, { name: '字典维护', progress: 59 }] },
  { name: '赵磊', role: '后端开发', city: '深圳', status: '休假', updatedAt: '2026-10-25', modules: [{ name: '数据接口', progress: 73 }, { name: '任务调度', progress: 66 }] },
  { name: '陈静', role: '前端开发', city: '广州', status: '在职', updatedAt: '2026-12-10', modules: [{ name: '看板页面', progress: 85 }, { name: '图表组件', progress: 72 }] },
  { name: '刘伟', role: '全栈开发', city: '深圳', status: '试用', updatedAt: '2026-11-05', modules: [{ name: '流程审批', progress: 79 }, { name: '消息通知', progress: 61 }] },
  { name: '周敏', role: '后端开发', city: '长沙', status: '在职', updatedAt: '2026-12-08', modules: [{ name: '日志查询', progress: 84 }, { name: '参数配置', progress: 68 }] },
  { name: '黄强', role: '前端开发', city: '深圳', status: '休假', updatedAt: '2026-09-20', modules: [{ name: '列表页面', progress: 77 }, { name: '上传组件', progress: 55 }] }
]

const TAG_SEED = ['Vue2', 'ECharts', 'B 端中后台']

const STAT_SEED = [
  { type: 'site', name: '站点 A', value: 32 },
  { type: 'site', name: '站点 B', value: 58 },
  { type: 'site', name: '站点 C', value: 21 },
  { type: 'site', name: '站点 D', value: 46 },
  { type: 'site', name: '站点 E', value: 39 },
  { type: 'month', name: '1月', value: 12 },
  { type: 'month', name: '2月', value: 18 },
  { type: 'month', name: '3月', value: 15 },
  { type: 'month', name: '4月', value: 22 },
  { type: 'month', name: '5月', value: 28 },
  { type: 'month', name: '6月', value: 25 },
  { type: 'month', name: '7月', value: 31 },
  { type: 'month', name: '8月', value: 27 },
  { type: 'month', name: '9月', value: 24 },
  { type: 'month', name: '10月', value: 30 },
  { type: 'month', name: '11月', value: 26 },
  { type: 'month', name: '12月', value: 20 }
]

const PERM_ACTION_SEED = [
  { role: '销售', action: '查看', allowed: true },
  { role: '销售', action: '编辑', allowed: true },
  { role: '销售', action: '审批', allowed: false },
  { role: '主管', action: '查看', allowed: true },
  { role: '主管', action: '编辑', allowed: true },
  { role: '主管', action: '审批', allowed: true },
  { role: '审批人', action: '查看', allowed: true },
  { role: '审批人', action: '编辑', allowed: false },
  { role: '审批人', action: '审批', allowed: true }
]

const PERM_MENU_SEED = {
  销售: ['dashboard', 'order-list'],
  主管: ['dashboard', 'order-list', 'order-detail', 'report-list'],
  审批人: ['dashboard', 'order-list', 'order-approve', 'report-list', 'report-export']
}

const MAP_REGION_SEED = [
  { type: '圆形区域', label: '中心仓库', color: '#2b6cb0', coords: '深圳 (113.93, 22.55)，圆形覆盖示意', points: null, sort: 1 },
  { type: '多边形区域', label: '限行范围', color: '#38a169', coords: '华南 5 个经纬度顶点闭合', points: [[106.5, 21.5], [112.0, 20.8], [116.0, 23.5], [111.5, 26.2], [106.0, 24.5]], sort: 2 },
  { type: '糖果形区域', label: '不规则商圈', color: '#ed8936', coords: '长三角不规则闭合区域', points: [[117.0, 30.8], [119.5, 29.5], [122.0, 30.2], [121.0, 32.5], [118.5, 33.0], [116.8, 31.8]], sort: 3 }
]

const TODO_SEED = [
  { text: '梳理公共组件清单', done: true },
  { text: '整理图表封装思路', done: false }
]

const DDL = `
IF OBJECT_ID('dbo.Employee') IS NULL
CREATE TABLE dbo.Employee (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  Name NVARCHAR(50) NOT NULL,
  Role NVARCHAR(50) NULL,
  City NVARCHAR(50) NULL,
  [Status] NVARCHAR(10) NULL,
  UpdatedAt DATETIME2 CONSTRAINT DF_Employee_UpdatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.EmployeeModule') IS NULL
CREATE TABLE dbo.EmployeeModule (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  EmployeeId INT NOT NULL,
  [Name] NVARCHAR(50) NOT NULL,
  Progress INT NOT NULL DEFAULT 0,
  CONSTRAINT FK_Module_Employee FOREIGN KEY (EmployeeId) REFERENCES dbo.Employee(Id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.Submission') IS NULL
CREATE TABLE dbo.Submission (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  Name NVARCHAR(50) NOT NULL,
  Gender NVARCHAR(10) NULL,
  Role NVARCHAR(30) NULL,
  City NVARCHAR(30) NULL,
  Skills NVARCHAR(200) NULL,
  Remote BIT NOT NULL DEFAULT 0,
  EntryDate DATE NULL,
  Remark NVARCHAR(500) NULL,
  CreatedAt DATETIME2 CONSTRAINT DF_Submission_CreatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.Tag') IS NULL
CREATE TABLE dbo.Tag (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  [Name] NVARCHAR(50) NOT NULL UNIQUE,
  CreatedAt DATETIME2 CONSTRAINT DF_Tag_CreatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.StatDaily') IS NULL
CREATE TABLE dbo.StatDaily (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  CategoryType NVARCHAR(10) NOT NULL,
  CategoryName NVARCHAR(50) NOT NULL,
  Value INT NOT NULL DEFAULT 0
);

IF OBJECT_ID('dbo.PermAction') IS NULL
CREATE TABLE dbo.PermAction (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  RoleName NVARCHAR(20) NOT NULL,
  ActionName NVARCHAR(20) NOT NULL,
  Allowed BIT NOT NULL DEFAULT 0
);

IF OBJECT_ID('dbo.PermMenu') IS NULL
CREATE TABLE dbo.PermMenu (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  RoleName NVARCHAR(20) NOT NULL,
  MenuKey NVARCHAR(30) NOT NULL
);

IF OBJECT_ID('dbo.MapRegion') IS NULL
CREATE TABLE dbo.MapRegion (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  RegionType NVARCHAR(20) NOT NULL,
  Label NVARCHAR(50) NOT NULL,
  Color NVARCHAR(20) NULL,
  CoordsText NVARCHAR(200) NULL,
  PointsJson NVARCHAR(MAX) NULL,
  SortOrder INT NOT NULL DEFAULT 0
);

IF OBJECT_ID('dbo.UploadRecord') IS NULL
CREATE TABLE dbo.UploadRecord (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  FileName NVARCHAR(200) NOT NULL,
  SizeBytes BIGINT NOT NULL DEFAULT 0,
  Chunks INT NOT NULL DEFAULT 0,
  Status NVARCHAR(20) NOT NULL DEFAULT 'done',
  CreatedAt DATETIME2 CONSTRAINT DF_Upload_CreatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.Todo') IS NULL
CREATE TABLE dbo.Todo (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  [Text] NVARCHAR(200) NOT NULL,
  Done BIT NOT NULL DEFAULT 0,
  SortOrder INT NOT NULL DEFAULT 0
);

IF OBJECT_ID('dbo.StateKV') IS NULL
CREATE TABLE dbo.StateKV (
  KeyName NVARCHAR(30) PRIMARY KEY,
  Value NVARCHAR(200) NOT NULL
);
`

async function ensureDatabase() {
  if (config.skipCreateDb) {
    console.log('[init] 已跳过建库（云端库已存在）：', config.db.database)
    return
  }
  const masterConfig = { ...config.db, database: 'master' }
  const pool = await new sql.ConnectionPool(masterConfig).connect()
  await pool.request().query(`IF DB_ID(N'${config.db.database}') IS NULL CREATE DATABASE [${config.db.database}]`)
  await pool.close()
  console.log('[init] 数据库已确认：', config.db.database)
}

async function ensureTables(pool) {
  await pool.batch(DDL)
  console.log('[init] 表结构已确认')
}

async function seedIfEmpty(pool) {
  const empCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.Employee')).recordset[0].c
  if (empCount === 0) {
    for (const e of EMPLOYEE_SEED) {
      const r = await pool.request()
        .input('Name', sql.NVarChar(50), e.name)
        .input('Role', sql.NVarChar(50), e.role)
        .input('City', sql.NVarChar(50), e.city)
        .input('Status', sql.NVarChar(10), e.status)
        .input('UpdatedAt', sql.DateTime2, e.updatedAt)
        .query('INSERT INTO dbo.Employee (Name, Role, City, [Status], UpdatedAt) OUTPUT INSERTED.Id VALUES (@Name,@Role,@City,@Status,@UpdatedAt)')
      const empId = r.recordset[0].Id
      for (const m of e.modules) {
        await pool.request()
          .input('EmployeeId', sql.Int, empId)
          .input('Name', sql.NVarChar(50), m.name)
          .input('Progress', sql.Int, m.progress)
          .query('INSERT INTO dbo.EmployeeModule (EmployeeId, [Name], Progress) VALUES (@EmployeeId,@Name,@Progress)')
      }
    }
    console.log('[init] 人员与模块种子数据已写入')
  }

  const tagCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.Tag')).recordset[0].c
  if (tagCount === 0) {
    for (const name of TAG_SEED) {
      await pool.request().input('Name', sql.NVarChar(50), name)
        .query('INSERT INTO dbo.Tag ([Name]) VALUES (@Name)')
    }
    console.log('[init] 标签种子数据已写入')
  }

  const statCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.StatDaily')).recordset[0].c
  if (statCount === 0) {
    for (const s of STAT_SEED) {
      await pool.request()
        .input('CategoryType', sql.NVarChar(10), s.type)
        .input('CategoryName', sql.NVarChar(50), s.name)
        .input('Value', sql.Int, s.value)
        .query('INSERT INTO dbo.StatDaily (CategoryType, CategoryName, Value) VALUES (@CategoryType,@CategoryName,@Value)')
    }
    console.log('[init] 图表统计种子数据已写入')
  }

  const permActionCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.PermAction')).recordset[0].c
  if (permActionCount === 0) {
    for (const p of PERM_ACTION_SEED) {
      await pool.request()
        .input('RoleName', sql.NVarChar(20), p.role)
        .input('ActionName', sql.NVarChar(20), p.action)
        .input('Allowed', sql.Bit, p.allowed ? 1 : 0)
        .query('INSERT INTO dbo.PermAction (RoleName, ActionName, Allowed) VALUES (@RoleName,@ActionName,@Allowed)')
    }
    for (const [role, keys] of Object.entries(PERM_MENU_SEED)) {
      for (const key of keys) {
        await pool.request()
          .input('RoleName', sql.NVarChar(20), role)
          .input('MenuKey', sql.NVarChar(30), key)
          .query('INSERT INTO dbo.PermMenu (RoleName, MenuKey) VALUES (@RoleName,@MenuKey)')
      }
    }
    console.log('[init] 权限矩阵与菜单种子数据已写入')
  }

  const mapCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.MapRegion')).recordset[0].c
  if (mapCount === 0) {
    for (const m of MAP_REGION_SEED) {
      await pool.request()
        .input('RegionType', sql.NVarChar(20), m.type)
        .input('Label', sql.NVarChar(50), m.label)
        .input('Color', sql.NVarChar(20), m.color)
        .input('CoordsText', sql.NVarChar(200), m.coords)
        .input('PointsJson', sql.NVarChar(sql.MAX), m.points ? JSON.stringify(m.points) : null)
        .input('SortOrder', sql.Int, m.sort)
        .query('INSERT INTO dbo.MapRegion (RegionType, Label, Color, CoordsText, PointsJson, SortOrder) VALUES (@RegionType,@Label,@Color,@CoordsText,@PointsJson,@SortOrder)')
    }
    console.log('[init] 地图区域种子数据已写入')
  }

  const todoCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.Todo')).recordset[0].c
  if (todoCount === 0) {
    let order = 1
    for (const t of TODO_SEED) {
      await pool.request()
        .input('Text', sql.NVarChar(200), t.text)
        .input('Done', sql.Bit, t.done ? 1 : 0)
        .input('SortOrder', sql.Int, order++)
        .query('INSERT INTO dbo.Todo ([Text], Done, SortOrder) VALUES (@Text,@Done,@SortOrder)')
    }
    console.log('[init] 待办种子数据已写入')
  }

  const kvCount = (await pool.request().query('SELECT COUNT(*) AS c FROM dbo.StateKV')).recordset[0].c
  if (kvCount === 0) {
    await pool.request()
      .input('KeyName', sql.NVarChar(30), 'counter')
      .input('Value', sql.NVarChar(200), '0')
      .query('INSERT INTO dbo.StateKV (KeyName, Value) VALUES (@KeyName,@Value)')
    console.log('[init] 状态计数器种子已写入')
  }
}

async function main() {
  await ensureDatabase()
  const pool = await new sql.ConnectionPool(config.db).connect()
  await ensureTables(pool)
  await seedIfEmpty(pool)
  await pool.close()
  console.log('[init] 全部完成')
}

main().catch(err => {
  console.error('[init] 失败：', err.message)
  process.exit(1)
})
