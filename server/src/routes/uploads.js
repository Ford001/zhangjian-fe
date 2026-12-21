const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 历史上传记录回查
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const rows = (await pool.request().query(`
      SELECT Id, FileName, SizeBytes, Chunks, Status,
             CONVERT(varchar(19), CreatedAt, 120) AS CreatedAt
      FROM dbo.UploadRecord
      ORDER BY Id DESC
    `)).recordset
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[uploads.list]', err.message)
    res.status(500).json({ code: 500, message: '查询上传记录失败' })
  }
})

// 登记一条上传完成记录（分片流程由前端模拟，元数据入库回查）
router.post('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const body = req.body || {}
    const name = (body.name || '').trim()
    if (!name) return res.status(400).json({ code: 400, message: '文件名不能为空' })
    const row = await pool.request()
      .input('FileName', sql.NVarChar(200), name)
      .input('SizeBytes', sql.BigInt, Number(body.size) || 0)
      .input('Chunks', sql.Int, Number(body.chunks) || 0)
      .input('Status', sql.NVarChar(20), body.status || 'done')
      .query(`
        INSERT INTO dbo.UploadRecord (FileName, SizeBytes, Chunks, Status)
        OUTPUT INSERTED.Id
        VALUES (@FileName,@SizeBytes,@Chunks,@Status)
      `)
    res.status(201).json({ code: 201, message: '上传记录已保存', data: { id: row.recordset[0].Id } })
  } catch (err) {
    console.error('[uploads.create]', err.message)
    res.status(500).json({ code: 500, message: '保存上传记录失败' })
  }
})

module.exports = router
