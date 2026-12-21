const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

async function readCounter(pool) {
  const row = (await pool.request()
    .input('KeyName', sql.NVarChar(30), 'counter')
    .query('SELECT Value FROM dbo.StateKV WHERE KeyName = @KeyName')).recordset[0]
  const n = parseInt(row && row.Value, 10)
  return Number.isNaN(n) ? 0 : n
}

// 全局状态快照：计数器 + 待办列表
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const count = await readCounter(pool)
    const todos = (await pool.request().query(`
      SELECT Id, [Text], Done, SortOrder FROM dbo.Todo ORDER BY SortOrder, Id
    `)).recordset.map(t => ({ id: t.Id, text: t.Text, done: !!t.Done }))
    res.json({ code: 200, message: 'ok', data: { count, todos } })
  } catch (err) {
    console.error('[state.list]', err.message)
    res.status(500).json({ code: 500, message: '查询状态失败' })
  }
})

// 新增待办
router.post('/todos', async (req, res) => {
  try {
    const pool = await poolPromise
    const text = ((req.body || {}).text || '').trim()
    if (!text) return res.status(400).json({ code: 400, message: '待办内容不能为空' })
    const done = !!(req.body || {}).done
    const maxOrder = (await pool.request().query('SELECT ISNULL(MAX(SortOrder),0) AS m FROM dbo.Todo')).recordset[0].m
    const row = await pool.request()
      .input('Text', sql.NVarChar(200), text)
      .input('Done', sql.Bit, done ? 1 : 0)
      .input('SortOrder', sql.Int, maxOrder + 1)
      .query(`
        INSERT INTO dbo.Todo ([Text], Done, SortOrder)
        OUTPUT INSERTED.Id
        VALUES (@Text,@Done,@SortOrder)
      `)
    res.status(201).json({ code: 201, message: 'ok', data: { id: row.recordset[0].Id } })
  } catch (err) {
    console.error('[state.todoCreate]', err.message)
    res.status(500).json({ code: 500, message: '新增待办失败' })
  }
})

// 更新待办（内容 / 完成状态）
router.put('/todos/:id', async (req, res) => {
  try {
    const pool = await poolPromise
    const id = Number(req.params.id)
    const body = req.body || {}
    const todo = (await pool.request().input('Id', sql.Int, id)
      .query('SELECT Id, [Text], Done FROM dbo.Todo WHERE Id = @Id')).recordset[0]
    if (!todo) return res.status(404).json({ code: 404, message: '待办不存在' })
    const text = body.text !== undefined ? String(body.text).trim() : todo.Text
    const done = body.done !== undefined ? (body.done ? 1 : 0) : (todo.Done ? 1 : 0)
    await pool.request()
      .input('Id', sql.Int, id)
      .input('Text', sql.NVarChar(200), text)
      .input('Done', sql.Bit, done)
      .query('UPDATE dbo.Todo SET [Text] = @Text, Done = @Done WHERE Id = @Id')
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[state.todoUpdate]', err.message)
    res.status(500).json({ code: 500, message: '更新待办失败' })
  }
})

// 删除待办
router.delete('/todos/:id', async (req, res) => {
  try {
    const pool = await poolPromise
    await pool.request().input('Id', sql.Int, Number(req.params.id))
      .query('DELETE FROM dbo.Todo WHERE Id = @Id')
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[state.todoRemove]', err.message)
    res.status(500).json({ code: 500, message: '删除待办失败' })
  }
})

// 保存计数器
router.put('/counter', async (req, res) => {
  try {
    const pool = await poolPromise
    const count = Number((req.body || {}).count) || 0
    await pool.request()
      .input('KeyName', sql.NVarChar(30), 'counter')
      .input('Value', sql.NVarChar(200), String(count))
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.StateKV WHERE KeyName = @KeyName)
          UPDATE dbo.StateKV SET Value = @Value WHERE KeyName = @KeyName
        ELSE
          INSERT INTO dbo.StateKV (KeyName, Value) VALUES (@KeyName,@Value)
      `)
    res.json({ code: 200, message: 'ok', data: { count } })
  } catch (err) {
    console.error('[state.counter]', err.message)
    res.status(500).json({ code: 500, message: '保存计数器失败' })
  }
})

module.exports = router
