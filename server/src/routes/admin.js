const express = require('express')
const router = express.Router()
const { query, execute } = require('../db')
const { ALL_TABLES } = require('../session')

// 仅管理员（Bearer ADMIN_TOKEN）可访问
router.use((req, res, next) => {
  if (!req.isAdmin) {
    return res.status(403).json({ code: 403, message: '需要管理员权限' })
  }
  next()
})

// 管理员校验
router.get('/ping', (req, res) => {
  res.json({ code: 200, message: 'ok', data: { admin: true } })
})

// 访客会话总览（谁在什么时候活跃、是否已生成私有副本）
router.get('/sessions', async (req, res) => {
  try {
    const rows = await query(
      `SELECT sid AS "Sid",
              TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS "CreatedAt",
              TO_CHAR(last_active, 'YYYY-MM-DD HH24:MI:SS') AS "LastActive",
              initialized AS "Initialized"
         FROM demo_session
        ORDER BY last_active DESC`
    )

    // 各业务表访客数据量
    const countParts = ALL_TABLES.map(
      t => `SELECT '${t}' AS table_name, COUNT(*)::int AS cnt FROM ${t} WHERE owner_id IS DISTINCT FROM 'base'`
    )
    const counts = await query(countParts.join(' UNION ALL '))
    const totalVisitorRows = counts.reduce((sum, r) => sum + r.cnt, 0)

    res.json({
      code: 200,
      message: 'ok',
      data: { sessions: rows, counts, totalVisitorRows }
    })
  } catch (err) {
    console.error('[admin.sessions]', err.message)
    res.status(500).json({ code: 500, message: '查询会话总览失败' })
  }
})

// 一键清空所有访客数据，只保留 owner_id='base' 的基础数据
router.post('/clear-visitors', async (req, res) => {
  try {
    const deleted = {}
    for (const table of ALL_TABLES) {
      const r = await execute(`DELETE FROM ${table} WHERE owner_id IS DISTINCT FROM 'base'`)
      deleted[table] = r.rowCount || 0
    }
    // 重置所有会话的克隆标记，访客下次进入/写入时重新从基础数据克隆
    await query('UPDATE demo_session SET initialized = false')

    res.json({
      code: 200,
      message: '已清空全部访客数据，仅保留基础数据',
      data: { deleted }
    })
  } catch (err) {
    console.error('[admin.clearVisitors]', err.message)
    res.status(500).json({ code: 500, message: '清空访客数据失败' })
  }
})

module.exports = router
