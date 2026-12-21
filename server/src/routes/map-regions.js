const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

// 区域记录解析：PointsJson 还原为经纬度顶点数组
function mapRow(r) {
  let points = null
  if (r.PointsJson) {
    try { points = JSON.parse(r.PointsJson) } catch (e) { points = null }
  }
  return {
    id: r.Id,
    type: r.RegionType,
    label: r.Label,
    color: r.Color,
    coords: r.CoordsText,
    points,
    sort: r.SortOrder
  }
}

// 地图区域列表
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const rows = (await pool.request().query(`
      SELECT Id, RegionType, Label, Color, CoordsText, PointsJson, SortOrder
      FROM dbo.MapRegion ORDER BY SortOrder, Id
    `)).recordset
    res.json({ code: 200, message: 'ok', data: rows.map(mapRow) })
  } catch (err) {
    console.error('[mapRegions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询地图区域失败' })
  }
})

// 新增地图区域
router.post('/', async (req, res) => {
  try {
    const pool = await poolPromise
    const body = req.body || {}
    const label = (body.label || '').trim()
    if (!label) return res.status(400).json({ code: 400, message: '区域名称不能为空' })
    const points = Array.isArray(body.points) ? body.points : null
    const row = await pool.request()
      .input('RegionType', sql.NVarChar(20), body.type || '自定义区域')
      .input('Label', sql.NVarChar(50), label)
      .input('Color', sql.NVarChar(20), body.color || '#2b6cb0')
      .input('CoordsText', sql.NVarChar(200), body.coords || '')
      .input('PointsJson', sql.NVarChar(sql.MAX), points ? JSON.stringify(points) : null)
      .query(`
        INSERT INTO dbo.MapRegion (RegionType, Label, Color, CoordsText, PointsJson)
        OUTPUT INSERTED.Id
        VALUES (@RegionType,@Label,@Color,@CoordsText,@PointsJson)
      `)
    res.status(201).json({ code: 201, message: '区域已保存', data: { id: row.recordset[0].Id } })
  } catch (err) {
    console.error('[mapRegions.create]', err.message)
    res.status(500).json({ code: 500, message: '保存地图区域失败' })
  }
})

// 删除地图区域
router.delete('/:id', async (req, res) => {
  try {
    const pool = await poolPromise
    const id = Number(req.params.id)
    await pool.request().input('Id', sql.Int, id).query('DELETE FROM dbo.MapRegion WHERE Id = @Id')
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[mapRegions.remove]', err.message)
    res.status(500).json({ code: 500, message: '删除地图区域失败' })
  }
})

module.exports = router
