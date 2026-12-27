<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>地图区域绘制演示</h4>
        <p class="demo-desc">
          同时支持百度真实地图与 ECharts 区域绘制：百度地图可切换普通、卫星、混合底图，并在深圳默认视野内绘制圆形、多边形、糖果形覆盖物；
          ECharts 使用本地 GeoJSON 底图，初始定位深圳。区域数据经 Node.js（Express）接口读取自 PostgreSQL，后端未启动时回退本地演示数据。
        </p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">百度地图</el-tag>
        <el-tag size="small">ECharts 地图</el-tag>
        <el-tag size="small">区域圈选</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <div class="map-mode-bar">
      <el-radio-group v-model="mode" size="small">
        <el-radio-button label="baidu">百度地图</el-radio-button>
        <el-radio-button label="echarts">ECharts 地图</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 百度真实地图 -->
    <div v-if="mode === 'baidu'" class="baidu-wrap">
      <el-alert
        v-if="!ak"
        type="warning"
        :closable="false"
        show-icon
        title="尚未配置百度地图 AK（应用密钥）"
        class="ak-alert"
      >
        <div class="ak-config">
          <p class="ak-tip">
            浏览器端 JS API 的 AK 会随前端请求暴露，不能当作服务端密钥；请在百度地图开放平台为该 AK
            配置 <b>Referer 白名单</b>（线上 zhangjian-fe.netlify.app、本地 localhost / 127.0.0.1 / 局域网 IP），并按需开启配额与限流。
          </p>
          <div class="ak-row">
            <el-input v-model="akInput" size="small" placeholder="粘贴百度地图 AK" class="ak-input"></el-input>
            <el-button type="primary" size="small" @click="saveAk">保存并加载</el-button>
          </div>
        </div>
      </el-alert>

      <template v-else>
        <div class="baidu-search">
          <el-input
            v-model="baiduKeyword"
            size="small"
            placeholder="搜索地点"
            class="baidu-search-input"
            @keyup.enter.native="searchBaidu"
          ></el-input>
          <el-button type="primary" size="small" @click="searchBaidu">搜索</el-button>
        </div>

        <div class="baidu-map-box">
          <div
            ref="baiduMap"
            v-loading="baiduLoading"
            element-loading-text="地图加载中..."
            class="baidu-map"
          ></div>

          <div class="baidu-type-switch">
            <button
              v-for="item in baiduTypes"
              :key="item.key"
              type="button"
              :class="['baidu-type-btn', { active: baiduMapType === item.key }]"
              @click="switchBaiduType(item.key)"
            >{{ item.label }}</button>
          </div>
        </div>

        <p v-if="baiduError" class="baidu-error">{{ baiduError }}</p>
      </template>

      <div class="map-side">
        <div class="map-info-card">
          <h5>当前选中区域</h5>
          <p v-if="active" class="map-info-line">类型：{{ active.type }}</p>
          <p v-if="active" class="map-info-line">名称：{{ active.label }}</p>
          <p v-if="active" class="map-info-line">坐标：{{ active.coords }}</p>
          <p v-if="!active" class="map-info-line">点击地图上的圆形、多边形或糖果形区域查看信息。</p>
          <div class="map-legend">
            <span v-for="shape in shapes" :key="shape.key" class="legend-item">
              <i class="legend-dot" :style="{ background: shape.color }"></i>{{ shape.type }}
            </span>
          </div>
        </div>

        <div class="map-info-card">
          <h5>百度地图说明</h5>
          <p class="map-info-line">· 右上角可切换普通、卫星、混合底图，支持滚轮缩放与拖拽。</p>
          <p class="map-info-line">· 地点搜索会自动标注；圆形、多边形、糖果形与 ECharts 使用同一套区域数据。</p>
          <p class="map-info-line">· 百度 Logo 与版权信息为开放平台强制署名，需保留，不提供隐藏。</p>
        </div>
      </div>
    </div>

    <!-- ECharts 区域绘制 -->
    <template v-else>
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
          <p class="map-info-line">· 圆形按真实经纬度半径绘制，适合站点、仓库覆盖范围标记。</p>
          <p class="map-info-line">· 多边形由经纬度顶点数组闭合，适合限行、责任区等规则边界。</p>
          <p class="map-info-line">· 糖果形为不规则闭合区域，适合商圈、服务区等边界。</p>
          <p class="map-info-line">· 初始视角定位深圳，可滚轮缩放、拖拽平移；区域坐标保存在数据库并支持回显。</p>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import chinaGeo from '../assets/geo/china.json'
import { fetchMapRegions } from '../api/demo'
import { getBaiduAk, saveBaiduAk, loadBaiduMap } from '../utils/baiduMap'

echarts.registerMap('china', chinaGeo)

// 深圳默认视野与圆形中心点
const SHENZHEN_CENTER = [114.04, 22.575]
const DEFAULT_CIRCLE_RADIUS = 1800

const FALLBACK_SHAPES = [
  {
    key: 'circle',
    id: 1,
    type: '圆形区域',
    label: '深圳北站覆盖圈',
    color: '#2b6cb0',
    coords: '深圳北站周边，半径约 1.8km',
    points: null,
    center: SHENZHEN_CENTER,
    radius: DEFAULT_CIRCLE_RADIUS
  },
  {
    key: 'polygon',
    id: 2,
    type: '多边形区域',
    label: '龙华限行范围',
    color: '#38a169',
    coords: '深圳龙华片区 6 个经纬度顶点闭合',
    points: [
      [113.985, 22.625],
      [114.055, 22.632],
      [114.075, 22.602],
      [114.052, 22.575],
      [113.995, 22.578],
      [113.975, 22.602]
    ],
    center: null,
    radius: null
  },
  {
    key: 'blob',
    id: 3,
    type: '糖果形区域',
    label: '福田商圈',
    color: '#ed8936',
    coords: '深圳福田中心区不规则闭合区域',
    points: [
      [114.035, 22.555],
      [114.075, 22.560],
      [114.090, 22.535],
      [114.070, 22.515],
      [114.035, 22.520],
      [114.020, 22.540]
    ],
    center: null,
    radius: null
  }
]

function centroid(points) {
  if (!points || !points.length) return [0, 0]
  const sum = points.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0])
  return [sum[0] / points.length, sum[1] / points.length]
}

function polygonRender(points, color, label) {
  return (params, api) => {
    const pts = points.map(p => api.coord(p))
    const c = centroid(pts)
    return {
      type: 'group',
      children: [
        {
          type: 'polygon',
          shape: { points: pts },
          style: {
            fill: color,
            fillOpacity: 0.26,
            stroke: color,
            lineWidth: 2.5
          }
        },
        {
          type: 'text',
          style: {
            text: label || '',
            x: c[0],
            y: c[1],
            fill: '#2d3748',
            font: '12px sans-serif',
            textAlign: 'center',
            textVerticalAlign: 'middle'
          }
        }
      ]
    }
  }
}

function circleRender(center, radiusMeters, color, label) {
  return (params, api) => {
    const p = api.coord(center)
    const latRad = (center[1] * Math.PI) / 180
    const lngDegree = radiusMeters / (111320 * Math.cos(latRad))
    const latDegree = radiusMeters / 110540
    const size = api.size([lngDegree * 2, latDegree * 2])
    const r = Math.min(size[0], size[1]) / 2
    return {
      type: 'group',
      children: [
        {
          type: 'circle',
          shape: { cx: p[0], cy: p[1], r },
          style: {
            fill: color,
            fillOpacity: 0.22,
            stroke: color,
            lineWidth: 2.5
          }
        },
        {
          type: 'text',
          style: {
            text: label || '',
            x: p[0],
            y: p[1] - r - 8,
            fill: '#2d3748',
            font: '12px sans-serif',
            textAlign: 'center'
          }
        }
      ]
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
      offline: false,
      mode: 'baidu',
      ak: getBaiduAk(),
      akInput: '',
      baiduKeyword: '',
      baiduMap: null,
      baiduLoading: false,
      baiduError: '',
      baiduMapType: 'normal',
      baiduOverlays: [],
      baiduTypes: [
        { key: 'normal', label: '普通' },
        { key: 'satellite', label: '卫星' },
        { key: 'hybrid', label: '混合' }
      ]
    }
  },
  watch: {
    mode(val) {
      if (val === 'baidu') {
        this.$nextTick(() => this.initBaidu())
      } else {
        // 百度容器用 v-if 销毁，切回 ECharts 后释放旧实例引用
        this.clearBaiduOverlays()
        this.baiduMap = null
        this.baiduError = ''
        this.$nextTick(() => {
          if (!this.chart) {
            this.initEcharts()
          } else {
            this.chart.resize()
          }
        })
      }
    }
  },
  computed: {
    active() {
      return this.shapes.find(s => s.key === this.activeId) || null
    }
  },
  mounted() {
    window.addEventListener('resize', this.handleResize)
    if (this.mode === 'echarts') {
      this.initEcharts()
    } else {
      this.$nextTick(() => this.initBaidu())
    }
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    this.clearBaiduOverlays()
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    initEcharts() {
      if (this.chart || !this.$refs.map) return
      this.chart = echarts.init(this.$refs.map)
      this.chart.on('click', this.handleClick)
      this.loadRegions()
    },
    async loadRegions() {
      try {
        const res = await fetchMapRegions()
        const keys = ['circle', 'polygon', 'blob']
        this.shapes = (res.data || []).map((r, i) => {
          const key = keys[i] || `shape-${i}`
          return {
            key,
            id: r.id,
            type: r.type,
            label: r.label,
            color: r.color,
            coords: r.coords,
            points: r.points,
            radius: r.radius || (key === 'circle' ? DEFAULT_CIRCLE_RADIUS : null),
            center: key === 'circle' ? SHENZHEN_CENTER : null
          }
        })
        this.offline = false
      } catch (e) {
        this.offline = true
        this.shapes = FALLBACK_SHAPES
      }
      this.renderMap()
      if (this.mode === 'baidu') this.renderBaiduOverlays()
    },
    handleResize() {
      if (this.chart) this.chart.resize()
    },
    async initBaidu() {
      this.baiduError = ''
      if (!this.ak) return
      if (this.baiduMap) {
        this.$nextTick(() => {
          if (this.baiduMap && typeof this.baiduMap.checkResize === 'function') {
            this.baiduMap.checkResize()
          }
        })
        return
      }
      this.baiduLoading = true
      try {
        const BMap = await loadBaiduMap()
        await this.$nextTick()
        const el = this.$refs.baiduMap
        if (!el) return

        const map = new BMap.Map(el)
        const center = new BMap.Point(SHENZHEN_CENTER[0], SHENZHEN_CENTER[1])
        map.centerAndZoom(center, 12)
        map.enableScrollWheelZoom(true)
        map.addControl(new BMap.NavigationControl())
        this.baiduMap = map
        this.renderBaiduOverlays()
      } catch (e) {
        this.baiduError =
          e && e.message === 'NO_AK'
            ? '请先配置百度地图 AK。'
            : '百度地图加载失败：请检查 AK 是否正确、是否已开启 JS API、Referer 白名单是否包含当前域名，或稍后重试。'
      } finally {
        this.baiduLoading = false
      }
    },
    clearBaiduOverlays() {
      if (!this.baiduMap) {
        this.baiduOverlays = []
        return
      }
      this.baiduOverlays.forEach(overlay => {
        try {
          this.baiduMap.removeOverlay(overlay)
        } catch (e) {
          /* 容器已销毁时忽略 */
        }
      })
      this.baiduOverlays = []
    },
    renderBaiduOverlays() {
      const map = this.baiduMap
      const BMap = window.BMap
      if (!map || !BMap) return

      this.clearBaiduOverlays()

      this.shapes.forEach(shape => {
        const options = {
          strokeColor: shape.color,
          fillColor: shape.color,
          fillOpacity: 0.24,
          strokeWeight: 2.5
        }
        let overlay = null
        let labelPoint = null
        let infoPoint = null

        if (shape.key === 'circle' && shape.center) {
          const point = new BMap.Point(shape.center[0], shape.center[1])
          const radius = Number(shape.radius) > 0 ? Number(shape.radius) : DEFAULT_CIRCLE_RADIUS
          overlay = new BMap.Circle(point, radius, options)
          labelPoint = point
          infoPoint = point
        } else if (Array.isArray(shape.points) && shape.points.length >= 3) {
          const points = shape.points.map(p => new BMap.Point(p[0], p[1]))
          overlay = new BMap.Polygon(points, options)
          const c = centroid(shape.points)
          labelPoint = new BMap.Point(c[0], c[1])
          infoPoint = new BMap.Point(shape.points[0][0], shape.points[0][1])
        }

        if (!overlay) return

        map.addOverlay(overlay)
        this.baiduOverlays.push(overlay)

        const label = new BMap.Label(shape.label, {
          position: labelPoint,
          offset: new BMap.Size(-28, -10)
        })
        label.setStyle({
          color: '#2d3748',
          fontSize: '12px',
          backgroundColor: 'rgba(255,255,255,0.88)',
          border: `1px solid ${shape.color}`,
          borderRadius: '4px',
          padding: '2px 6px'
        })
        map.addOverlay(label)
        this.baiduOverlays.push(label)

        const info = new BMap.InfoWindow(
          `<div style="font-size:12px;line-height:1.7;">
             <b>${shape.type} · ${shape.label}</b><br/>
             ${shape.coords || ''}
           </div>`
        )
        overlay.addEventListener('click', () => {
          this.activeId = shape.key
          map.openInfoWindow(info, infoPoint || labelPoint)
        })
      })
    },
    switchBaiduType(key) {
      if (!this.baiduMap || !window.BMap) return
      this.baiduMapType = key
      const typeMap = {
        normal: window.BMAP_NORMAL_MAP,
        satellite: window.BMAP_SATELLITE_MAP,
        hybrid: window.BMAP_HYBRID_MAP
      }
      if (typeMap[key]) this.baiduMap.setMapType(typeMap[key])
    },
    searchBaidu() {
      if (!this.baiduMap || !this.baiduKeyword.trim()) return
      const BMap = window.BMap
      if (!BMap || !BMap.LocalSearch) {
        this.baiduError = '地图尚未加载完成，请稍后再试。'
        return
      }
      this.baiduError = ''
      const local = new BMap.LocalSearch(this.baiduMap, {
        renderOptions: { map: this.baiduMap, autoViewport: true }
      })
      local.search(this.baiduKeyword.trim())
    },
    saveAk() {
      const ak = this.akInput.trim()
      if (!ak) {
        this.$message.warning('请先粘贴 AK')
        return
      }
      saveBaiduAk(ak)
      this.ak = ak
      this.$message.success('AK 已保存在当前浏览器，正在加载地图')
      this.$nextTick(() => this.initBaidu())
    },
    renderMap() {
      const circle = this.shapes[0]
      const polygon = this.shapes[1]
      const blob = this.shapes[2]

      this.chart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: p => {
            const value = Array.isArray(p.data.value) ? p.data.value.join(', ') : p.data.value
            return `${p.data.name}<br/>坐标：${value || '深圳本地演示区域'}`
          }
        },
        geo: {
          map: 'china',
          roam: true,
          center: SHENZHEN_CENTER,
          zoom: 50,
          scaleLimit: { min: 1, max: 120 },
          top: 20,
          bottom: 20,
          label: { show: false },
          itemStyle: { areaColor: '#eef3f9', borderColor: '#fff', borderWidth: 1 },
          emphasis: {
            label: { show: true, color: '#1a365d' },
            itemStyle: { areaColor: '#dbe7f3' }
          }
        },
        series: [
          {
            name: 'circle',
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem: circleRender(
              circle.center || SHENZHEN_CENTER,
              circle.radius || DEFAULT_CIRCLE_RADIUS,
              circle.color,
              circle.label
            ),
            data: [
              {
                name: `${circle.type} · ${circle.label}`,
                value: circle.center || SHENZHEN_CENTER
              }
            ]
          },
          {
            name: 'polygon',
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem: polygonRender(polygon.points, polygon.color, polygon.label),
            data: [
              {
                name: `${polygon.type} · ${polygon.label}`,
                value: polygon.points
              }
            ]
          },
          {
            name: 'blob',
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem: polygonRender(blob.points, blob.color, blob.label),
            data: [
              {
                name: `${blob.type} · ${blob.label}`,
                value: blob.points
              }
            ]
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
