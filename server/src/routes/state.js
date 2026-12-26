const express = require('express')
const router = express.Router()
const { query } = require('../db')

async function readCounter() {
  const row = (await query("SELECT value FROM state_kv WHERE key_name = 'counter'"))[0]
  const n = parseInt(row && row.value, 10)
  return Number.isNaN(n) ? 0 : n
}

// 全局状态快照：计数器 + 待办列表
router.get('/', async (req, res) => {
  try {
    const count = await readCounter()
    const todos = await query(
      'SELECT id AS "id", text AS "text", done AS "done" FROM todo ORDER BY sort_order, id'
    )
    res.json({ code: 200, message: 'ok', data: { count, todos } })
  } catch (err) {
    console.error('[state.list]', err.message)
    res.status(500).json({ code: 500, message: '查询状态失败' })
  }
})

// 新增待办
router.post('/todos', async (req, res) => {
  try {
    const text = ((req.body || {}).text || '').trim()
    if (!text) return res.status(400).json({ code: 400, message: '待办内容不能为空' })
    const done = !!(req.body || {}).done
    const maxOrder = (await query('SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM todo'))[0].m
    const row = await query(
      'INSERT INTO todo (text, done, sort_order) VALUES ($1,$2,$3) RETURNING id AS "id"',
      [text, done, maxOrder + 1]
    )
    res.status(201).json({ code: 201, message: 'ok', data: { id: row[0].id } })
  } catch (err) {
    console.error('[state.todoCreate]', err.message)
    res.status(500).json({ code: 500, message: '新增待办失败' })
  }
})

// 更新待办（内容 / 完成状态）
router.put('/todos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const body = req.body || {}
    const todo = (await query('SELECT id, text, done FROM todo WHERE id = $1', [id]))[0]
    if (!todo) return res.status(404).json({ code: 404, message: '待办不存在' })
    const text = body.text !== undefined ? String(body.text).trim() : todo.text
    const done = body.done !== undefined ? !!body.done : !!todo.done
    await query('UPDATE todo SET text = $1, done = $2 WHERE id = $3', [text, done, id])
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[state.todoUpdate]', err.message)
    res.status(500).json({ code: 500, message: '更新待办失败' })
  }
})

// 删除待办
router.delete('/todos/:id', async (req, res) => {
  try {
    await query('DELETE FROM todo WHERE id = $1', [Number(req.params.id)])
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[state.todoRemove]', err.message)
    res.status(500).json({ code: 500, message: '删除待办失败' })
  }
})

// 保存计数器（存在则更新，不存在则插入）
router.put('/counter', async (req, res) => {
  try {
    const count = Number((req.body || {}).count) || 0
    await query(
      `INSERT INTO state_kv (owner_id, key_name, value)
       VALUES (current_setting('app.owner_id', true), 'counter', $1)
       ON CONFLICT (owner_id, key_name) DO UPDATE SET value = EXCLUDED.value`,
      [String(count)]
    )
    res.json({ code: 200, message: 'ok', data: { count } })
  } catch (err) {
    console.error('[state.counter]', err.message)
    res.status(500).json({ code: 500, message: '保存计数器失败' })
  }
})

module.exports = router
