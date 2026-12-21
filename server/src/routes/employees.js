const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 组装查询条件：姓名模糊搜索 + 状态过滤
function buildWhere(query) {
  const keyword = (query.keyword || '').trim()
  const status = (query.status || '').trim()
  const where = []
  const params = []
  if (keyword) {
    where.push('e.Name LIKE @keyword')
    params.push({ name: 'keyword', type: sql.NVarChar(50), value: `%${keyword}%` })
  }
  if (status) {
    where.push('e.[Status] = @status')
    params.push({ name: 'status', type: sql.NVarChar(10), value: status })
  }
  return { whereSql: where.length ? 'WHERE ' + where.join(' AND ') : '', params }
}

function attachParams(request, params) {
  params.forEach(p => request.input(p.name, p.type, p.value))
}

// 人员列表：服务端搜索 + 分页，附带二级模块表
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const page = Math.max(1, Number(req.query.page) || 1)
    const pageSize = Math.max(1, Number(req.query.pageSize) || 5)
    const { whereSql, params } = buildWhere(req.query)

    const countReq = pool.request()
    attachParams(countReq, params)
    const total = (await countReq.query(`SELECT COUNT(*) AS total FROM dbo.Employee e ${whereSql}`)).recordset[0].total

    const listReq = pool.request()
    attachParams(listReq, params)
    listReq.input('offset', sql.Int, (page - 1) * pageSize)
    listReq.input('pageSize', sql.Int, pageSize)
    const listResult = await listReq.query(`
      SELECT e.Id, e.Name, e.Role, e.City, e.[Status],
             CONVERT(varchar(10), e.UpdatedAt, 23) AS UpdatedAt
      FROM dbo.Employee e
      ${whereSql}
      ORDER BY e.Id
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
    `)
    const list = listResult.recordset

    if (list.length) {
      const moduleReq = pool.request()
      attachParams(moduleReq, params)
      const moduleRows = (await moduleReq.query(`
        SELECT m.EmployeeId, m.[Name], m.Progress
        FROM dbo.EmployeeModule m
        INNER JOIN dbo.Employee e ON e.Id = m.EmployeeId
        ${whereSql}
        ORDER BY m.Id
      `)).recordset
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
    const pool = await poolPromise
    const id = Number(req.params.id)
    const emp = (await pool.request()
      .input('Id', sql.Int, id)
      .query(`
        SELECT e.Id, e.Name, e.Role, e.City, e.[Status],
               CONVERT(varchar(10), e.UpdatedAt, 23) AS UpdatedAt
        FROM dbo.Employee e WHERE e.Id = @Id
      `)).recordset[0]

    if (!emp) return res.status(404).json({ code: 404, message: '人员不存在' })

    const modules = (await pool.request()
      .input('EmployeeId', sql.Int, id)
      .query('SELECT [Name], Progress FROM dbo.EmployeeModule WHERE EmployeeId = @EmployeeId ORDER BY Id')
    ).recordset.map(m => ({ name: m.Name, progress: m.Progress }))

    res.json({ code: 200, message: 'ok', data: { ...emp, modules } })
  } catch (err) {
    console.error('[employees.detail]', err.message)
    res.status(500).json({ code: 500, message: '查询人员详情失败' })
  }
})

module.exports = router
