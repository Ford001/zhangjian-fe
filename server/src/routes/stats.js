const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 图表聚合统计：site 站点维度 / month 时间维度
router.get('/', async (req, res) => {
  try {
    const dimension = req.query.dimension === 'month' ? 'month' : 'site'
    const rows = await query(
      `SELECT category_name AS "CategoryName", value AS "Value"
       FROM stat_daily
       WHERE category_type = $1
       ORDER BY id`,
      [dimension]
    )

    res.json({
      code: 200,
      message: 'ok',
      data: {
        labels: rows.map(r => r.CategoryName),
        values: rows.map(r => r.Value),
        unit: dimension === 'site' ? '条' : '次'
      }
    })
  } catch (err) {
    console.error('[stats]', err.message)
    res.status(500).json({ code: 500, message: '查询统计数据失败' })
  }
})

module.exports = router
