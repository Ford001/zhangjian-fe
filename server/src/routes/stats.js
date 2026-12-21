const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 图表聚合统计：site 站点维度 / month 时间维度
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const dimension = req.query.dimension === 'month' ? 'month' : 'site'
    const rows = (await pool.request()
      .input('CategoryType', sql.NVarChar(10), dimension)
      .query(`
        SELECT CategoryName, Value
        FROM dbo.StatDaily
        WHERE CategoryType = @CategoryType
        ORDER BY Id
      `)).recordset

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
