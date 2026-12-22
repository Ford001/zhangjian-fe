const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 历史上传记录回查
router.get('/', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id AS "Id", file_name AS "FileName", size_bytes AS "SizeBytes",
              chunks AS "Chunks", status AS "Status",
              TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS "CreatedAt"
       FROM upload_record
       ORDER BY id DESC`
    )
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[uploads.list]', err.message)
    res.status(500).json({ code: 500, message: '查询上传记录失败' })
  }
})

// 登记一条上传完成记录（分片流程由前端模拟，元数据入库回查）
router.post('/', async (req, res) => {
  try {
    const body = req.body || {}
    const name = (body.name || '').trim()
    if (!name) return res.status(400).json({ code: 400, message: '文件名不能为空' })
    const row = await query(
      `INSERT INTO upload_record (file_name, size_bytes, chunks, status)
       VALUES ($1,$2,$3,$4) RETURNING id AS "Id"`,
      [name, Number(body.size) || 0, Number(body.chunks) || 0, body.status || 'done']
    )
    res.status(201).json({ code: 201, message: '上传记录已保存', data: { id: row[0].Id } })
  } catch (err) {
    console.error('[uploads.create]', err.message)
    res.status(500).json({ code: 500, message: '保存上传记录失败' })
  }
})

module.exports = router
