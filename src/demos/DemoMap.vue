<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>地图区域绘制演示</h4>
        <p class="demo-desc">基于 ECharts 中国地图底图，叠加圆形（散点覆盖）、多边形（顶点闭合）、糖果形（不规则闭合）区域；区域定义经 Node.js（Express）接口读取自 SQL Server 数据库，后端未启动时回退本地内置 GeoJSON 演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">ECharts 地图</el-tag>
        <el-tag size="small">区域圈选</el-tag>
        <el-tag size="small">GeoJSON</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <div ref="map" class="map-echarts"></div>

    <div class="map-side">
      <div class="map-info-card">
        <h5>当前选中区域</h5>
        <p v-if="active" class="map-info-line">类型：{{ active.type }}</p>
        <p v-if="active" class="map-info-line">名称：{{ active.label }}</p>
        <p v-if="active" class="map-info-line">坐标：{{ active.coords }}</p>
        <p v-if="!active" class="map-info-line">点击地图上任意图形查看区域信息。</p>
        <div class="map-legend">
          <span v-for="shape in shapes" :key="shape.key" class="legend-item">
            <i class="legend-dot" :style="{ background: shape.color }"></i>{{ shape.type }}
          </span>
        </div>
      </div>

      <div class="map-info-card">
        <h5>实现说明</h5>
        <p class="map-info-line">· 圆形：散点 + 涟漪效果，适合站点 / 仓库覆盖范围标记。</p>
        <p class="map-info-line">· 多边形：经纬度顶点数组闭合，适合限行 / 责任区。</p>
        <p class="map-info-line">· 糖果形：不规则曲线闭合，适合商圈 / 服务区。</p>
        <p class="map-info-line">· 底图 GeoJSON 为本地内置数据，离线可加载；区域坐标保存在数据库并支持回显。</p>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import chinaGeo from '../assets/geo/china.json'
import { fetchMapRegions } from '../api/demo'

echarts.registerMap('china', chinaGeo)

const FALLBACK_SHAPES = [
  {
    key: 'circle', id: 1, type: '圆形区域', label: '中心仓库', color: '#2b6cb0',
    coords: '深圳 (113.93, 22.55)，圆形覆盖示意', points: null
  },
  {
    key: 'polygon', id: 2, type: '多边形区域', label: '限行范围', color: '#38a169',
    coords: '华南 5 个经纬度顶点闭合',
    points: [[106.5, 21.5], [112.0, 20.8], [116.0, 23.5], [111.5, 26.2], [106.0, 24.5]]
  },
  {
    key: 'blob', id: 3, type: '糖果形区域', label: '不规则商圈', color: '#ed8936',
    coords: '长三角不规则闭合区域',
    points: [[117.0, 30.8], [119.5, 29.5], [122.0, 30.2], [121.0, 32.5], [118.5, 33.0], [116.8, 31.8]]
  }
]

function polygonRender(points, color) {
  return (params, api) => {
    const pts = points.map(p => api.coord(p))
    return {
      type: 'polygon',
      shape: { points: pts },
      style: { fill: color, fillOpacity: 0.28, stroke: color, lineWidth: 2.5 }
    }
  }
}

export default {
  name: 'DemoMap',
  data() {
    return {
      activeId: '',
      shapes: FALLBACK_SHAPES,
      chart: null,
      offline: false
    }
  },
  computed: {
    active() {
      return this.shapes.find(s => s.key === this.activeId) || null
    }
  },
  mounted() {
    this.chart = echarts.init(this.$refs.map)
    this.loadRegions()
    this.chart.on('click', this.handleClick)
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    async loadRegions() {
      try {
        const res = await fetchMapRegions()
        const keys = ['circle', 'polygon', 'blob']
        this.shapes = (res.data || []).map((r, i) => ({
          key: keys[i] || `shape-${i}`,
          id: r.id,
          type: r.type,
          label: r.label,
          color: r.color,
          coords: r.coords,
          points: r.points
        }))
        this.offline = false
      } catch (e) {
        this.offline = true
        this.shapes = FALLBACK_SHAPES
      }
      this.renderMap()
    },
    handleResize() {
      if (this.chart) this.chart.resize()
    },
    renderMap() {
      const polygon = this.shapes[1]
      const blob = this.shapes[2]
      this.chart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: p => `${p.data.name}<br/>坐标：${Array.isArray(p.data.value) ? p.data.value.join(', ') : p.data.value}`
        },
        geo: {
          map: 'china',
          roam: true,
          zoom: 1.05,
          top: 20,
          bottom: 20,
          label: { show: false },
          itemStyle: { areaColor: '#eef3f9', borderColor: '#fff', borderWidth: 1 },
          emphasis: { label: { show: true, color: '#1a365d' }, itemStyle: { areaColor: '#dbe7f3' } }
        },
        series: [
          {
            name: 'circle',
            type: 'effectScatter',
            coordinateSystem: 'geo',
            symbolSize: 18,
            itemStyle: { color: this.shapes[0].color },
            label: { show: true, formatter: this.shapes[0].label, position: 'right', color: '#4a5568' },
            data: [{ name: `${this.shapes[0].type} · ${this.shapes[0].label}`, value: [113.93, 22.55] }]
          },
          {
            name: 'polygon',
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem: polygonRender(polygon.points, polygon.color),
            data: [{ name: `${polygon.type} · ${polygon.label}`, value: polygon.points }]
          },
          {
            name: 'blob',
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem: polygonRender(blob.points, blob.color),
            data: [{ name: `${blob.type} · ${blob.label}`, value: blob.points }]
          }
        ]
      })
    },
    handleClick(params) {
      const id = params.seriesName
      if (this.shapes.some(s => s.key === id)) this.activeId = id
    },
    select(shape) {
      this.activeId = shape.key
    }
  }
}
</script>
