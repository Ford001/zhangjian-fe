const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 标签列表
router.get('/', async (req, res) => {
  try {
    const rows = await query('SELECT id AS "Id", name AS "Name" FROM tag ORDER BY id')
    res.json({ code: 200, message: 'ok', data: rows })
  } catch (err) {
    console.error('[tags.list]', err.message)
    res.status(500).json({ code: 500, message: '查询标签失败' })
  }
})

// 新增标签（重复校验在数据库唯一约束 + 接口前置判断双重保障）
router.post('/', async (req, res) => {
  try {
    const name = ((req.body || {}).name || '').trim()
    if (!name) return res.status(400).json({ code: 400, message: '标签不能为空' })

    const exist = await query('SELECT id AS "Id" FROM tag WHERE name = $1', [name])
    if (exist.length) return res.status(409).json({ code: 409, message: '标签已存在' })

    const row = await query('INSERT INTO tag (name) VALUES ($1) RETURNING id AS "Id"', [name])
    res.status(201).json({ code: 201, message: 'ok', data: { id: row[0].Id, name } })
  } catch (err) {
    console.error('[tags.create]', err.message)
    res.status(500).json({ code: 500, message: '新增标签失败' })
  }
})

// 删除标签
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    await query('DELETE FROM tag WHERE id = $1', [id])
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[tags.remove]', err.message)
    res.status(500).json({ code: 500, message: '删除标签失败' })
  }
})

module.exports = router
