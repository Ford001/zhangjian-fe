const express = require('express')
const router = express.Router()
const { query } = require('../db')

// 区域记录解析：points_json 还原为经纬度顶点数组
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
    radius: r.RadiusM || null,
    sort: r.SortOrder
  }
}

// 地图区域列表
router.get('/', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id AS "Id", region_type AS "RegionType", label AS "Label", color AS "Color",
              coords_text AS "CoordsText", points_json AS "PointsJson", radius_m AS "RadiusM",
              sort_order AS "SortOrder"
       FROM map_region ORDER BY sort_order, id`
    )
    res.json({ code: 200, message: 'ok', data: rows.map(mapRow) })
  } catch (err) {
    console.error('[mapRegions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询地图区域失败' })
  }
})

// 新增地图区域
router.post('/', async (req, res) => {
  try {
    const body = req.body || {}
    const label = (body.label || '').trim()
    if (!label) return res.status(400).json({ code: 400, message: '区域名称不能为空' })
    const points = Array.isArray(body.points) ? body.points : null
    const radius = Number(body.radius) > 0 ? Math.round(Number(body.radius)) : null
    const row = await query(
      `INSERT INTO map_region (region_type, label, color, coords_text, points_json, radius_m)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id AS "Id"`,
      [body.type || '自定义区域', label, body.color || '#2b6cb0', body.coords || '', points ? JSON.stringify(points) : null, radius]
    )
    res.status(201).json({ code: 201, message: '区域已保存', data: { id: row[0].Id } })
  } catch (err) {
    console.error('[mapRegions.create]', err.message)
    res.status(500).json({ code: 500, message: '保存地图区域失败' })
  }
})

// 删除地图区域
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    await query('DELETE FROM map_region WHERE id = $1', [id])
    res.json({ code: 200, message: 'ok' })
  } catch (err) {
    console.error('[mapRegions.remove]', err.message)
    res.status(500).json({ code: 500, message: '删除地图区域失败' })
  }
})

module.exports = router
