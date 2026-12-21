const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 表单记录：提交入库 + 最近记录回查
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const rows = (await pool.request().query(`
      SELECT TOP (20) Id, Name, Gender, Role, City, Skills, Remote, EntryDate, Remark,
             CONVERT(varchar(19), CreatedAt, 120) AS CreatedAt
      FROM dbo.Submission
      ORDER BY Id DESC
    `)).recordset
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[submissions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询表单记录失败' })
  }
})

router.post('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const body = req.body || {}
    const name = (body.name || '').trim()
    const role = (body.role || '').trim()
    if (!name || !role) {
      return res.status(400).json({ code: 400, message: '姓名与角色为必填项' })
    }
    const skills = Array.isArray(body.skills) ? body.skills.join(',') : (body.skills || '')
    const row = await pool.request()
      .input('Name', sql.NVarChar(50), name)
      .input('Gender', sql.NVarChar(10), body.gender || null)
      .input('Role', sql.NVarChar(30), role)
      .input('City', sql.NVarChar(30), body.city || null)
      .input('Skills', sql.NVarChar(200), skills)
      .input('Remote', sql.Bit, body.remote ? 1 : 0)
      .input('EntryDate', sql.Date, body.entryDate || null)
      .input('Remark', sql.NVarChar(500), body.remark || null)
      .query(`
        INSERT INTO dbo.Submission (Name, Gender, Role, City, Skills, Remote, EntryDate, Remark)
        OUTPUT INSERTED.Id
        VALUES (@Name,@Gender,@Role,@City,@Skills,@Remote,@EntryDate,@Remark)
      `)
    res.status(201).json({ code: 201, message: '提交成功', data: { id: row.recordset[0].Id } })
  } catch (err) {
    console.error('[submissions.create]', err.message)
    res.status(500).json({ code: 500, message: '表单提交失败' })
  }
})

module.exports = router
