const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 表单记录：提交入库 + 最近记录回查
router.get('/', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id AS "Id", name AS "Name", gender AS "Gender", role AS "Role", city AS "City",
              skills AS "Skills", remote AS "Remote", TO_CHAR(entry_date, 'YYYY-MM-DD') AS "EntryDate",
              remark AS "Remark", TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS "CreatedAt"
       FROM submission
       ORDER BY id DESC
       LIMIT 20`
    )
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[submissions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询表单记录失败' })
  }
})

router.post('/', async (req, res) => {
  try {
    const body = req.body || {}
    const name = (body.name || '').trim()
    const role = (body.role || '').trim()
    if (!name || !role) {
      return res.status(400).json({ code: 400, message: '姓名与角色为必填项' })
    }
    const skills = Array.isArray(body.skills) ? body.skills.join(',') : (body.skills || '')
    const row = await query(
      `INSERT INTO submission (name, gender, role, city, skills, remote, entry_date, remark)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id AS "Id"`,
      [name, body.gender || null, role, body.city || null, skills, !!body.remote, body.entryDate || null, body.remark || null]
    )
    res.status(201).json({ code: 201, message: '提交成功', data: { id: row[0].Id } })
  } catch (err) {
    console.error('[submissions.create]', err.message)
    res.status(500).json({ code: 500, message: '表单提交失败' })
  }
})

module.exports = router
