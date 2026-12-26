const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 组装查询条件：姓名模糊搜索 + 状态过滤；返回 WHERE 片段与有序参数
function buildWhere(queryParams) {
  const keyword = (queryParams.keyword || '').trim()
  const status = (queryParams.status || '').trim()
  const where = []
  const params = []
  if (keyword) {
    where.push('e.name LIKE $' + (params.length + 1))
    params.push(`%${keyword}%`)
  }
  if (status) {
    where.push('e.status = $' + (params.length + 1))
    params.push(status)
  }
  return { whereSql: where.length ? 'WHERE ' + where.join(' AND ') : '', params }
}

// 姓名联想：返回当前会话可见的去重姓名（必须放在 /:id 之前，避免被当成 id）
router.get('/names', async (req, res) => {
  try {
    const rows = await query(
      `SELECT DISTINCT name AS "Name"
         FROM employee
        WHERE name IS NOT NULL AND name <> ''
        ORDER BY name`
    )
    res.json({ code: 200, message: 'ok', data: rows.map(r => r.Name) })
  } catch (err) {
    console.error('[employees.names]', err.message)
    res.status(500).json({ code: 500, message: '查询姓名列表失败' })
  }
})

// 人员列表：服务端搜索 + 分页，附带二级模块表
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const pageSize = Math.max(1, Number(req.query.pageSize) || 5)
    const { whereSql, params } = buildWhere(req.query)

    const totalRows = await query(
      `SELECT COUNT(*)::int AS "total" FROM employee e ${whereSql}`,
      params
    )
    const total = totalRows[0].total

    const list = await query(
      `SELECT e.id AS "Id", e.name AS "Name", e.role AS "Role", e.city AS "City",
              e.status AS "Status", TO_CHAR(e.updated_at, 'YYYY-MM-DD') AS "UpdatedAt"
       FROM employee e ${whereSql}
       ORDER BY e.id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    if (list.length) {
      const moduleRows = await query(
        `SELECT m.employee_id AS "EmployeeId", m.name AS "Name", m.progress AS "Progress"
         FROM employee_module m
         INNER JOIN employee e ON e.id = m.employee_id
         ${whereSql}
         ORDER BY m.id`,
        params
      )
      const moduleMap = {}
      moduleRows.forEach(m => {
        if (!moduleMap[m.EmployeeId]) moduleMap[m.EmployeeId] = []
        moduleMap[m.EmployeeId].push({ name: m.Name, progress: m.Progress })
      })
      list.forEach(emp => { emp.modules = moduleMap[emp.Id] || [] })
    }

    res.json({ code: 200, message: 'ok', data: { total, list } })
  } catch (err) {
    console.error('[employees]', err.message)
    res.status(500).json({ code: 500, message: '查询人员列表失败' })
  }
})

// 人员详情：主表 + 模块二级表
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const rows = await query(
      `SELECT e.id AS "Id", e.name AS "Name", e.role AS "Role", e.city AS "City",
              e.status AS "Status", TO_CHAR(e.updated_at, 'YYYY-MM-DD') AS "UpdatedAt"
       FROM employee e WHERE e.id = $1`,
      [id]
    )
    const emp = rows[0]
    if (!emp) return res.status(404).json({ code: 404, message: '人员不存在' })

    const moduleRows = await query(
      'SELECT name AS "Name", progress AS "Progress" FROM employee_module WHERE employee_id = $1 ORDER BY id',
      [id]
    )
    const modules = moduleRows.map(m => ({ name: m.Name, progress: m.Progress }))

    res.json({ code: 200, message: 'ok', data: { ...emp, modules } })
  } catch (err) {
    console.error('[employees.detail]', err.message)
    res.status(500).json({ code: 500, message: '查询人员详情失败' })
  }
})

// 新增人员（owner 由 INSERT 触发器按当前会话/管理员自动写入）
router.post('/', async (req, res) => {
  try {
    const name = ((req.body || {}).name || '').trim()
    if (!name) return res.status(400).json({ code: 400, message: '姓名不能为空' })

    const role = ((req.body || {}).role || '').trim()
    const city = ((req.body || {}).city || '').trim()
    const status = ((req.body || {}).status || '在职').trim() || '在职'

    const row = await query(
      `INSERT INTO employee (name, role, city, status, updated_at)
       VALUES ($1, $2, $3, $4, now())
       RETURNING id AS "Id"`,
      [name, role, city, status]
    )
    res.status(201).json({ code: 201, message: 'ok', data: { id: row[0].Id } })
  } catch (err) {
    console.error('[employees.create]', err.message)
    res.status(500).json({ code: 500, message: '新增人员失败' })
  }
})

// 修改人员（RLS 保证只能改当前访客自己的副本；管理员可改 base）
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const body = req.body || {}
    const name = body.name !== undefined ? String(body.name).trim() : ''
    if (!name) return res.status(400).json({ code: 400, message: '姓名不能为空' })

    const role = body.role !== undefined ? String(body.role).trim() : ''
    const city = body.city !== undefined ? String(body.city).trim() : ''
    const status = body.status !== undefined ? String(body.status).trim() : '在职'

    const result = await query(
      `UPDATE employee
         SET name = $1, role = $2, city = $3, status = $4, updated_at = now()
       WHERE id = $5
       RETURNING id AS "Id"`,
      [name, role, city, status, id]
    )
    if (!result.length) {
      return res.status(404).json({ code: 404, message: '人员不存在或无权修改' })
    }
    res.json({ code: 200, message: 'ok', data: { id: result[0].Id } })
  } catch (err) {
    console.error('[employees.update]', err.message)
    res.status(500).json({ code: 500, message: '修改人员失败' })
  }
})

// 删除人员（employee_module 外键 ON DELETE CASCADE 自动级联删除）
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const result = await query('DELETE FROM employee WHERE id = $1 RETURNING id AS "Id"', [id])
    if (!result.length) {
      return res.status(404).json({ code: 404, message: '人员不存在或无权删除' })
    }
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[employees.remove]', err.message)
    res.status(500).json({ code: 500, message: '删除人员失败' })
  }
})

module.exports = router
