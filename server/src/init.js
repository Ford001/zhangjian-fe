const fs = require('fs')
const path = require('path')
const { pool, query } = require('./db')
const { ensureRls, ensureTriggers } = require('./rls')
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
  { type: '圆形区域', label: '深圳北站覆盖圈', color: '#2b6cb0', coords: '深圳北站周边，半径约 1.8km', points: null, radius: 1800, sort: 1 },
  { type: '多边形区域', label: '龙华限行范围', color: '#38a169', coords: '深圳龙华片区 6 个经纬度顶点闭合', points: [[113.985, 22.625], [114.055, 22.632], [114.075, 22.602], [114.052, 22.575], [113.995, 22.578], [113.975, 22.602]], radius: null, sort: 2 },
  { type: '糖果形区域', label: '福田商圈', color: '#ed8936', coords: '深圳福田中心区不规则闭合区域', points: [[114.035, 22.555], [114.075, 22.560], [114.090, 22.535], [114.070, 22.515], [114.035, 22.520], [114.020, 22.540]], radius: null, sort: 3 }
]

const TODO_SEED = [
  { text: '梳理公共组件清单', done: true },
  { text: '整理图表封装思路', done: false }
]

const DDL = `
CREATE TABLE IF NOT EXISTS employee (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  role VARCHAR(50),
  city VARCHAR(50),
  status VARCHAR(10),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS employee_module (
  id BIGSERIAL PRIMARY KEY,
  employee_id INT NOT NULL,
  name VARCHAR(50) NOT NULL,
  progress INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_module_employee FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submission (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  gender VARCHAR(10),
  role VARCHAR(30),
  city VARCHAR(30),
  skills VARCHAR(200),
  remote BOOLEAN NOT NULL DEFAULT false,
  entry_date DATE,
  remark VARCHAR(500),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tag (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stat_daily (
  id BIGSERIAL PRIMARY KEY,
  category_type VARCHAR(10) NOT NULL,
  category_name VARCHAR(50) NOT NULL,
  value INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS perm_action (
  id BIGSERIAL PRIMARY KEY,
  role_name VARCHAR(20) NOT NULL,
  action_name VARCHAR(20) NOT NULL,
  allowed BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS perm_menu (
  id BIGSERIAL PRIMARY KEY,
  role_name VARCHAR(20) NOT NULL,
  menu_key VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS map_region (
  id BIGSERIAL PRIMARY KEY,
  region_type VARCHAR(20) NOT NULL,
  label VARCHAR(50) NOT NULL,
  color VARCHAR(20),
  coords_text VARCHAR(200),
  points_json TEXT,
  radius_m INTEGER,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS upload_record (
  id BIGSERIAL PRIMARY KEY,
  file_name VARCHAR(200) NOT NULL,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  chunks INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'done',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS todo (
  id BIGSERIAL PRIMARY KEY,
  text VARCHAR(200) NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS state_kv (
  key_name VARCHAR(30) PRIMARY KEY,
  value VARCHAR(200) NOT NULL
);
`

async function ensureTables() {
  await query(DDL)
  console.log('[init] 表结构已确认')
}

// 归属列、唯一约束、会话表与 RLS 策略（幂等）
async function ensureOwnerSession() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'owner-session.sql'), 'utf8')
  await pool.query(sql)
  await ensureRls(pool)
  await ensureTriggers(pool)
  console.log('[init] 数据归属、触发器与 RLS 隔离已就绪')
}

async function seedIfEmpty() {
  const empCount = (await query('SELECT COUNT(*)::int AS c FROM employee'))[0].c
  if (empCount === 0) {
    for (const e of EMPLOYEE_SEED) {
      const r = await query(
        `INSERT INTO employee (name, role, city, status, updated_at)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [e.name, e.role, e.city, e.status, e.updatedAt]
      )
      const empId = r[0].id
      for (const m of e.modules) {
        await query(
          'INSERT INTO employee_module (employee_id, name, progress) VALUES ($1,$2,$3)',
          [empId, m.name, m.progress]
        )
      }
    }
    console.log('[init] 人员与模块种子数据已写入')
  }

  const tagCount = (await query('SELECT COUNT(*)::int AS c FROM tag'))[0].c
  if (tagCount === 0) {
    for (const name of TAG_SEED) {
      await query('INSERT INTO tag (name) VALUES ($1)', [name])
    }
    console.log('[init] 标签种子数据已写入')
  }

  const statCount = (await query('SELECT COUNT(*)::int AS c FROM stat_daily'))[0].c
  if (statCount === 0) {
    for (const s of STAT_SEED) {
      await query(
        'INSERT INTO stat_daily (category_type, category_name, value) VALUES ($1,$2,$3)',
        [s.type, s.name, s.value]
      )
    }
    console.log('[init] 图表统计种子数据已写入')
  }

  const permActionCount = (await query('SELECT COUNT(*)::int AS c FROM perm_action'))[0].c
  if (permActionCount === 0) {
    for (const p of PERM_ACTION_SEED) {
      await query(
        'INSERT INTO perm_action (role_name, action_name, allowed) VALUES ($1,$2,$3)',
        [p.role, p.action, p.allowed]
      )
    }
    for (const [role, keys] of Object.entries(PERM_MENU_SEED)) {
      for (const key of keys) {
        await query(
          'INSERT INTO perm_menu (role_name, menu_key) VALUES ($1,$2)',
          [role, key]
        )
      }
    }
    console.log('[init] 权限矩阵与菜单种子数据已写入')
  }

  const mapCount = (await query('SELECT COUNT(*)::int AS c FROM map_region'))[0].c
  if (mapCount === 0) {
    for (const m of MAP_REGION_SEED) {
      await query(
        `INSERT INTO map_region (region_type, label, color, coords_text, points_json, radius_m, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [m.type, m.label, m.color, m.coords, m.points ? JSON.stringify(m.points) : null, m.radius || null, m.sort]
      )
    }
    console.log('[init] 地图区域种子数据已写入')
  }

  const todoCount = (await query('SELECT COUNT(*)::int AS c FROM todo'))[0].c
  if (todoCount === 0) {
    let order = 1
    for (const t of TODO_SEED) {
      await query(
        'INSERT INTO todo (text, done, sort_order) VALUES ($1,$2,$3)',
        [t.text, t.done, order++]
      )
    }
    console.log('[init] 待办种子数据已写入')
  }

  const kvCount = (await query('SELECT COUNT(*)::int AS c FROM state_kv'))[0].c
  if (kvCount === 0) {
    await query(
      'INSERT INTO state_kv (key_name, value) VALUES ($1,$2)',
      ['counter', '0']
    )
    console.log('[init] 状态计数器种子已写入')
  }
}

async function main() {
  if (!config.databaseUrl) {
    console.error('[init] 未配置 DATABASE_URL，请在 server/.env 中填写 Postgres 连接串')
    process.exit(1)
  }
  await ensureTables()
  await ensureOwnerSession()
  // 播种属于管理员基础数据，触发器据此写 owner_id='base'
  await query("SET app.is_admin='true'")
  await seedIfEmpty()
  console.log('[init] 全部完成')
  await pool.end()
}

main().catch(err => {
  console.error('[init] 失败：', err.message)
  process.exit(1)
})
