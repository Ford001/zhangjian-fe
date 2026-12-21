const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 标签列表
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const rows = (await pool.request().query('SELECT Id, [Name] FROM dbo.Tag ORDER BY Id')).recordset
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[tags.list]', err.message)
    res.status(500).json({ code: 500, message: '查询标签失败' })
  }
})

// 新增标签（重复校验在数据库唯一约束 + 接口前置判断双重保障）
router.post('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const name = ((req.body || {}).name || '').trim()
    if (!name) return res.status(400).json({ code: 400, message: '标签不能为空' })

    const exist = (await pool.request()
      .input('Name', sql.NVarChar(50), name)
      .query('SELECT Id FROM dbo.Tag WHERE [Name] = @Name')).recordset[0]
    if (exist) return res.status(409).json({ code: 409, message: '标签已存在' })

    const row = await pool.request()
      .input('Name', sql.NVarChar(50), name)
      .query('INSERT INTO dbo.Tag ([Name]) OUTPUT INSERTED.Id VALUES (@Name)')
    res.status(201).json({ code: 201, message: 'ok', data: { id: row.recordset[0].Id, name } })
  } catch (err) {
    console.error('[tags.create]', err.message)
    res.status(500).json({ code: 500, message: '新增标签失败' })
  }
})

// 删除标签
router.delete('/:id', async (req, res) => {
  try {
    const pool = await poolPromise
    const id = Number(req.params.id)
    await pool.request().input('Id', sql.Int, id).query('DELETE FROM dbo.Tag WHERE Id = @Id')
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[tags.remove]', err.message)
    res.status(500).json({ code: 500, message: '删除标签失败' })
  }
})

module.exports = router
