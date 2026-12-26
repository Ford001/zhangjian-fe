const express = require('express')
const router = express.Router()
const { query } = require('../db')
const { ALL_TABLES, IDLE_MS, MAX_AGE_MS } = require('../session')

// 当前访客/管理员的会话状态
router.get('/info', async (req, res) => {
  try {
    if (req.isAdmin) {
      return res.json({
        code: 200,
        message: 'ok',
        data: { mode: 'admin', idleMinutes: IDLE_MS / 60000, maxHours: MAX_AGE_MS / 3600000 }
      })
    }
    res.json({
      code: 200,
      message: 'ok',
      data: {
        mode: 'visitor',
        initialized: !!req.sessionInitialized,
        idleMinutes: IDLE_MS / 60000,
        maxHours: MAX_AGE_MS / 3600000
      }
    })
  } catch (err) {
    console.error('[session.info]', err.message)
    res.status(500).json({ code: 500, message: '获取会话状态失败' })
  }
})

// 访客一键清空“自己”的全部改动，恢复基础数据
router.post('/reset', async (req, res) => {
  try {
    if (req.isAdmin) {
      // 管理员在自己的基线上下文里不做清空，避免误删基础数据
      return res.status(400).json({ code: 400, message: '管理员请使用“清空全部访客数据”' })
    }
    const sid = req.ownerId
    for (const table of ALL_TABLES) {
      await query(`DELETE FROM ${table} WHERE owner_id = $1`, [sid])
    }
    await query(
      `UPDATE demo_session
         SET initialized = false, last_active = now()
       WHERE sid = $1`,
      [sid]
    )
    res.json({ code: 200, message: '已清空你的演示数据，恢复为基础数据' })
  } catch (err) {
    console.error('[session.reset]', err.message)
    res.status(500).json({ code: 500, message: '清空演示数据失败' })
  }
})

module.exports = router
