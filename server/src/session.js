const crypto = require('crypto')
const { pool, runWithClient } = require('./db')

// 参与访客隔离的全部业务表（employee 与 employee_module 单独处理；state_kv 无 id）
const ID_TABLES = [
  'submission',
  'tag',
  'stat_daily',
  'perm_action',
  'perm_menu',
  'map_region',
  'upload_record',
  'todo'
]
const ALL_TABLES = [
  'employee',
  'employee_module',
  'submission',
  'tag',
  'stat_daily',
  'perm_action',
  'perm_menu',
  'map_region',
  'upload_record',
  'todo',
  'state_kv'
]

const SID_RE = /^[A-Za-z0-9_-]{16,64}$/
const IDLE_MS = 30 * 60 * 1000       // 闲置 30 分钟
const MAX_AGE_MS = 24 * 60 * 60 * 1000 // 最长保留 24 小时
const CLEANUP_THROTTLE_MS = 5 * 60 * 1000

let lastCleanupAt = 0

function parseCookies(req) {
  const out = {}
  const raw = req.headers.cookie || ''
  raw.split(';').forEach(pair => {
    const idx = pair.indexOf('=')
    if (idx > 0) {
      const k = pair.slice(0, idx).trim()
      try { out[k] = decodeURIComponent(pair.slice(idx + 1).trim()) } catch (e) { out[k] = pair.slice(idx + 1).trim() }
    }
  })
  return out
}

function isAdminRequest(req) {
  const token = process.env.ADMIN_TOKEN || ''
  if (!token) return false
  const auth = req.headers.authorization || ''
  return auth === `Bearer ${token}`
}

// 读取某表除 id/owner_id/base_id 外的业务列
async function businessColumns(client, table) {
  const r = await client.query(
    `SELECT column_name
       FROM information_schema.columns
      WHERE table_name = $1
        AND column_name NOT IN ('id','owner_id','base_id')
      ORDER BY ordinal_position`,
    [table]
  )
  return r.rows.map(row => row.column_name).join(', ')
}

// 首次写入时，把 base 数据完整克隆到访客私有归属（employee_module 需重映射员工 id）
async function cloneBaseForVisitor(client, sid) {
  // 调用前已设置 app.is_admin=false / app.owner_id=sid / app.initialized=false，
  // 因此可读 base，且 INSERT 触发器会把副本 owner 写为 sid。
  // 1) 员工主表（保留 base_id 用于子表关联），并取回 原id->新id 映射。
  //    不能在同事务里 JOIN 刚插入的克隆员工：initialized=false 时 RLS 只放行 base，
  //    会把克隆行过滤掉，导致模块关联不到。改为应用层映射。
  const empCols = await businessColumns(client, 'employee')
  const empRes = await client.query(
    `INSERT INTO employee (owner_id, base_id, ${empCols})
     SELECT $1, id, ${empCols}
       FROM employee
      WHERE owner_id = 'base'
     RETURNING id, base_id`,
    [sid]
  )
  const empIdMap = new Map(empRes.rows.map(r => [String(r.base_id), r.id]))

  // 2) 员工模块：读取 base 模块，用映射把旧 employee_id 换成克隆后的新 id
  const modRes = await client.query(
    `SELECT id AS base_id, employee_id, name, progress
       FROM employee_module
      WHERE owner_id = 'base'`
  )
  for (const m of modRes.rows) {
    const newEmpId = empIdMap.get(String(m.employee_id))
    if (newEmpId === undefined || newEmpId === null) continue
    await client.query(
      `INSERT INTO employee_module (owner_id, base_id, employee_id, name, progress)
       VALUES ($1, $2, $3, $4, $5)`,
      [sid, m.base_id, newEmpId, m.name, m.progress]
    )
  }

  // 3) 其余带 id 的表通用克隆（tag 按 归属+名称 幂等去重）
  for (const table of ID_TABLES) {
    const cols = await businessColumns(client, table)
    const conflict = table === 'tag' ? 'ON CONFLICT (owner_id, name) DO NOTHING' : ''
    await client.query(
      `INSERT INTO ${table} (owner_id, base_id, ${cols})
       SELECT $1, id, ${cols}
         FROM ${table}
        WHERE owner_id = 'base'
       ${conflict}`,
      [sid]
    )
  }

  // 4) state_kv（无 id，按 key_name 克隆，归属内唯一）
  await client.query(
    `INSERT INTO state_kv (owner_id, key_name, value)
     SELECT $1, key_name, value
       FROM state_kv
      WHERE owner_id = 'base'
     ON CONFLICT (owner_id, key_name) DO NOTHING`,
    [sid]
  )

  await client.query('UPDATE demo_session SET initialized = true WHERE sid = $1', [sid])
}

// 清理过期访客：闲置 30 分钟或创建超过 24 小时（管理员上下文，绕过 RLS）
async function cleanupExpiredSessions(force = false) {
  const now = Date.now()
  if (!force && now - lastCleanupAt < CLEANUP_THROTTLE_MS) return
  lastCleanupAt = now

  const client = await pool.connect()
  try {
    await client.query("SET app.is_admin='true'")
    const expired = await client.query(
      `SELECT sid FROM demo_session
        WHERE last_active < now() - interval '30 minutes'
           OR created_at < now() - interval '24 hours'`
    )
    const sids = expired.rows.map(r => r.sid)
    if (!sids.length) return

    for (const table of ALL_TABLES) {
      await client.query(`DELETE FROM ${table} WHERE owner_id = ANY($1)`, [sids])
    }
    await client.query('DELETE FROM demo_session WHERE sid = ANY($1)', [sids])
    console.log(`[session] 已清理 ${sids.length} 个过期访客会话`)
  } catch (err) {
    console.error('[session.cleanup]', err.message)
  } finally {
    client.release()
  }
}

// 会话中间件：为每个请求设置 RLS 上下文；访客写操作前懒克隆
function sessionMiddleware(req, res, next) {
  const clientPromise = pool.connect()

  clientPromise.then(async client => {
    let released = false
    const release = () => {
      if (!released) {
        released = true
        client.release()
      }
    }
    res.on('finish', release)
    res.on('close', release)

    try {
      // 管理员：绕过 RLS，可看/改全部数据，写入仍归属 base
      if (isAdminRequest(req)) {
        req.isAdmin = true
        req.ownerId = 'base'
        req.sessionInitialized = true
        await client.query("SET app.is_admin='true'")
        await client.query("SET app.owner_id='base'")
        await client.query("SET app.initialized='true'")
        const ctx = { isAdmin: true, ownerId: 'base', initialized: true }
        client.__gucSig = '1|base|1'
        return runWithClient(client, ctx, () => next())
      }

      // 访客：解析/发放 sid
      let sid = parseCookies(req).demo_sid
      if (!sid || !SID_RE.test(sid)) {
        sid = crypto.randomUUID().replace(/-/g, '')
        res.cookie('demo_sid', sid, {
          httpOnly: true,
          sameSite: 'lax',
          maxAge: MAX_AGE_MS,
          path: '/'
        })
      }

      await client.query(
        `INSERT INTO demo_session (sid) VALUES ($1)
         ON CONFLICT (sid) DO UPDATE SET last_active = now()`,
        [sid]
      )
      const sessRow = (await client.query(
        'SELECT initialized FROM demo_session WHERE sid = $1',
        [sid]
      )).rows[0]
      let initialized = !!(sessRow && sessRow.initialized)

      const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
      const skipClone = req.path.startsWith('/session') || req.path.startsWith('/admin')

      // 先建立访客 RLS 上下文（克隆读 base 时 initialized=false）
      await client.query("SET app.is_admin='false'")
      await client.query(`SET app.owner_id='${sid}'`)
      await client.query(`SET app.initialized='${initialized ? 'true' : 'false'}'`)
      client.__gucSig = `0|${sid}|${initialized ? 1 : 0}`

      if (isWrite && !initialized && !skipClone) {
        // 克隆整体事务化：任一表失败则全部回滚，避免半克隆导致下次重试重复复制
        await client.query('BEGIN')
        try {
          await cloneBaseForVisitor(client, sid)
          await client.query('COMMIT')
        } catch (e) {
          await client.query('ROLLBACK').catch(() => {})
          throw e
        }
        initialized = true
        await client.query("SET app.initialized='true'")
        client.__gucSig = `0|${sid}|1`
      }

      req.isAdmin = false
      req.ownerId = sid
      req.sessionInitialized = initialized
      const ctx = { isAdmin: false, ownerId: sid, initialized }

      // 异步触发过期清理（不阻塞当前请求）
      cleanupExpiredSessions().catch(() => {})

      return runWithClient(client, ctx, () => next())
    } catch (err) {
      release()
      console.error('[session.middleware]', err.message, err.detail || '', err.where || '')
      next(err)
    }
  }).catch(err => {
    console.error('[session.connect]', err.message)
    next(err)
  })
}

module.exports = {
  sessionMiddleware,
  cleanupExpiredSessions,
  cloneBaseForVisitor,
  ALL_TABLES,
  IDLE_MS,
  MAX_AGE_MS
}
