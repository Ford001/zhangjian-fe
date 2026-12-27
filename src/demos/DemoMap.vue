<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>地图区域绘制演示</h4>
        <p class="demo-desc">
          同时支持百度真实地图与 ECharts 区域绘制，百度地图可切换普通、卫星、混合底图，并在深圳默认视野内绘制圆形、多边形、糖果形覆盖物；ECharts 使用深圳市级 GeoJSON 底图，初始定位深圳，区域数据经 Node.js（Express）接口读取自 PostgreSQL，后端未启动时回退本地演示数据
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

    <div class="map-toolbar">
      <el-input
        v-model="searchKeyword"
        size="small"
        placeholder="搜索地点"
        class="map-search-input"
        @keyup.enter.native="handleSearch"
      ></el-input>
      <el-button type="primary" size="small" @click="handleSearch">搜索</el-button>
      <el-button size="small" :disabled="!originEnabled" @click="resetView">原点</el-button>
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
            浏览器端 JS API 的 AK 会随前端请求暴露，不能当作服务端密钥，请在百度地图开放平台为该 AK
            配置 <b>Referer 白名单</b>（线上 zhangjian-fe.netlify.app、本地 localhost / 127.0.0.1 / 局域网 IP），并按需开启配额与限流
          </p>
          <div class="ak-row">
            <el-input v-model="akInput" size="small" placeholder="粘贴百度地图 AK" class="ak-input"></el-input>
            <el-button type="primary" size="small" @click="saveAk">保存并加载</el-button>
          </div>
        </div>
      </el-alert>

      <template v-else>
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
          <p v-if="!active" class="map-info-line">点击地图上的圆形、多边形或糖果形区域查看信息</p>
          <div class="map-legend">
            <span v-for="shape in shapes" :key="shape.key" class="legend-item">
              <i class="legend-dot" :style="{ background: shape.color }"></i>{{ shape.type }}
            </span>
          </div>
        </div>

        <div class="map-info-card">
          <h5>百度地图说明</h5>
          <ul class="map-bullets">
            <li>右上角可切换普通、卫星、混合底图，支持滚轮缩放与拖拽</li>
            <li>地点搜索会自动标注，圆形、多边形、糖果形与 ECharts 使用同一套区域数据</li>
            <li>移动端默认显示区域名称，桌面端悬停图形时显示名称</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- ECharts 区域绘制 -->
    <div v-if="mode === 'echarts'" class="echarts-wrap">
      <div ref="map" class="map-echarts"></div>

      <div class="map-side">
        <div class="map-info-card">
          <h5>当前选中区域</h5>
          <p v-if="active" class="map-info-line">类型：{{ active.type }}</p>
          <p v-if="active" class="map-info-line">名称：{{ active.label }}</p>
          <p v-if="active" class="map-info-line">坐标：{{ active.coords }}</p>
          <p v-if="!active" class="map-info-line">点击地图上任意图形查看区域信息</p>
          <div class="map-legend">
            <span v-for="shape in shapes" :key="shape.key" class="legend-item">
              <i class="legend-dot" :style="{ background: shape.color }"></i>{{ shape.type }}
            </span>
          </div>
        </div>

        <div class="map-info-card">
          <h5>实现说明</h5>
          <ul class="map-bullets">
            <li>圆形按真实经纬度半径绘制，适合站点、仓库覆盖范围标记</li>
            <li>多边形由经纬度顶点数组闭合，适合限行、责任区等规则边界</li>
            <li>糖果形由椭圆糖体和两端扭结包装组成，适合商圈、服务区等边界</li>
            <li>初始视角自动适配全部图形，可滚轮缩放、拖拽平移，点击原点恢复初始视野</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import shenzhenGeo from '../assets/geo/shenzhen.json'
import { fetchMapRegions } from '../api/demo'
import { getBaiduAk, saveBaiduAk, loadBaiduMap } from '../utils/baiduMap'

echarts.registerMap('shenzhen', shenzhenGeo)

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
    coords: '糖果包装造型，深圳福田商圈示意',
    points: [],
    center: [114.055, 22.538],
    radius: null
  }
]

function centroid(points) {
  if (!points || !points.length) return [0, 0]
  const sum = points.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0])
  return [sum[0] / points.length, sum[1] / points.length]
}

function offsetPoint(center, dxMeters, dyMeters) {
  const latRad = (center[1] * Math.PI) / 180
  const lngDegree = dxMeters / (111320 * Math.cos(latRad))
  const latDegree = dyMeters / 110540
  return [center[0] + lngDegree, center[1] + latDegree]
}

function candyGeometry(center) {
  const rx = 1700
  const ry = 950
  const body = []
  for (let i = 0; i < 36; i += 1) {
    const angle = (Math.PI * 2 * i) / 36
    body.push(offsetPoint(center, rx * Math.cos(angle), ry * Math.sin(angle)))
  }

  const leftMeters = [
    [-rx * 0.92, -ry * 0.56],
    [-rx - 430, -ry * 0.98],
    [-rx - 820, -ry * 0.58],
    [-rx - 1030, -ry * 0.88],
    [-rx - 1240, -ry * 0.28],
    [-rx - 1170, 0],
    [-rx - 1240, ry * 0.28],
    [-rx - 1030, ry * 0.88],
    [-rx - 820, ry * 0.58],
    [-rx - 430, ry * 0.98],
    [-rx * 0.92, ry * 0.56]
  ]
  const rightMeters = leftMeters.map(p => [-p[0], p[1]]).reverse()

  return {
    body,
    left: leftMeters.map(p => offsetPoint(center, p[0], p[1])),
    right: rightMeters.map(p => offsetPoint(center, p[0], p[1]))
  }
}

function shapeParts(shape) {
  if (shape.key === 'circle' && shape.center) {
    return [{ type: 'circle', center: shape.center, radius: shape.radius || DEFAULT_CIRCLE_RADIUS }]
  }
  if (shape.key === 'blob' && shape.center) {
    const candy = candyGeometry(shape.center)
    return [
      { type: 'polygon', points: candy.body },
      { type: 'polygon', points: candy.left },
      { type: 'polygon', points: candy.right }
    ]
  }
  if (Array.isArray(shape.points) && shape.points.length >= 3) {
    return [{ type: 'polygon', points: shape.points }]
  }
  return []
}

function polygonRender(points, color, label, showLabel) {
  return (params, api) => {
    const pts = points.map(p => api.coord(p))
    const c = centroid(pts)
    const children = [
      {
        type: 'polygon',
        shape: { points: pts },
        style: {
          fill: color,
          fillOpacity: 0.24,
          stroke: color,
          lineWidth: 2.5
        }
      }
    ]
    if (showLabel) {
      children.push({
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
      })
    }
    return { type: 'group', children }
  }
}

function circleRender(center, radiusMeters, color, label, showLabel) {
  return (params, api) => {
    const p = api.coord(center)
    const latRad = (center[1] * Math.PI) / 180
    const lngDegree = radiusMeters / (111320 * Math.cos(latRad))
    const latDegree = radiusMeters / 110540
    const size = api.size([lngDegree * 2, latDegree * 2])
    const r = Math.min(size[0], size[1]) / 2
    const children = [
      {
        type: 'circle',
        shape: { cx: p[0], cy: p[1], r },
        style: {
          fill: color,
          fillOpacity: 0.22,
          stroke: color,
          lineWidth: 2.5
        }
      }
    ]
    if (showLabel) {
      children.push({
        type: 'text',
        style: {
          text: label || '',
          x: p[0],
          y: p[1] - r - 8,
          fill: '#2d3748',
          font: '12px sans-serif',
          textAlign: 'center'
        }
      })
    }
    return { type: 'group', children }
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
      searchKeyword: '',
      searchPoint: null,
      baiduMap: null,
      baiduLoading: false,
      baiduError: '',
      baiduMapType: 'normal',
      baiduOverlays: [],
      originEnabled: false,
      initialView: null,
      viewCenter: SHENZHEN_CENTER,
      viewZoom: 1,
      suppressViewEvent: false,
      isMobile: window.matchMedia && window.matchMedia('(pointer: coarse)').matches,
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
        this.clearBaiduOverlays()
        this.baiduMap = null
        this.baiduError = ''
        this.$nextTick(() => this.initBaidu())
      } else {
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
      this.chart.on('georoam', () => {
        if (!this.suppressViewEvent) this.originEnabled = true
      })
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
            points: r.points || [],
            radius: r.radius || (key === 'circle' ? DEFAULT_CIRCLE_RADIUS : null),
            center: key === 'circle'
              ? SHENZHEN_CENTER
              : key === 'blob'
                ? [114.055, 22.538]
                : null
          }
        })
        this.offline = false
      } catch (e) {
        this.offline = true
        this.shapes = FALLBACK_SHAPES
      }
      this.renderMap()
      this.fitEchartsView()
      if (this.mode === 'baidu') this.renderBaiduOverlays()
    },
    handleResize() {
      if (this.chart) this.chart.resize()
    },
    collectBounds() {
      let minLng = 180
      let maxLng = -180
      let minLat = 90
      let maxLat = -90
      const include = point => {
        if (!point || !Number.isFinite(point[0])) return
        minLng = Math.min(minLng, point[0])
        maxLng = Math.max(maxLng, point[0])
        minLat = Math.min(minLat, point[1])
        maxLat = Math.max(maxLat, point[1])
      }
      this.shapes.forEach(shape => {
        shapeParts(shape).forEach(part => {
          if (part.type === 'circle') {
            include(part.center)
            const degLng = part.radius / (111320 * Math.cos(part.center[1] * Math.PI / 180))
            const degLat = part.radius / 110540
            include([part.center[0] - degLng, part.center[1] - degLat])
            include([part.center[0] + degLng, part.center[1] + degLat])
          } else {
            part.points.forEach(include)
          }
        })
      })
      if (minLng > maxLng) return null
      return { minLng, maxLng, minLat, maxLat }
    },
    fitEchartsView() {
      if (!this.chart) return
      const bounds = this.collectBounds()
      const width = this.$refs.map.clientWidth || 900
      const height = this.$refs.map.clientHeight || 420
      let center = SHENZHEN_CENTER
      let zoom = 50

      if (bounds) {
        center = [
          (bounds.minLng + bounds.maxLng) / 2,
          (bounds.minLat + bounds.maxLat) / 2
        ]
        this.suppressViewEvent = true
        this.viewCenter = center
        this.viewZoom = 1
        this.chart.setOption({ geo: { center, zoom: 1 } })

        const pLeftTop = this.chart.convertToPixel({ geoIndex: 0 }, [bounds.minLng, bounds.maxLat])
        const pRightBottom = this.chart.convertToPixel({ geoIndex: 0 }, [bounds.maxLng, bounds.minLat])
        if (pLeftTop && pRightBottom) {
          const spanX = Math.max(1, Math.abs(pRightBottom[0] - pLeftTop[0]))
          const spanY = Math.max(1, Math.abs(pRightBottom[1] - pLeftTop[1]))
          const scale = Math.min((width * 0.72) / spanX, (height * 0.68) / spanY)
          zoom = Math.max(1, scale)
        }
        this.viewZoom = zoom
        this.chart.setOption({ geo: { center, zoom } })
        setTimeout(() => { this.suppressViewEvent = false }, 300)
      }

      this.initialView = { center: [...center], zoom }
      this.originEnabled = false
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
        map.addEventListener('moveend', this.handleBaiduViewChange)
        map.addEventListener('zoomend', this.handleBaiduViewChange)
        this.baiduMap = map
        this.renderBaiduOverlays()
        this.fitBaiduView()
      } catch (e) {
        this.baiduError =
          e && e.message === 'NO_AK'
            ? '请先配置百度地图 AK'
            : '百度地图加载失败，请检查 AK、JS API 服务和 Referer 白名单'
      } finally {
        this.baiduLoading = false
      }
    },
    handleBaiduViewChange() {
      if (!this.suppressViewEvent) this.originEnabled = true
    },
    fitBaiduView() {
      const map = this.baiduMap
      const BMap = window.BMap
      if (!map || !BMap) return
      const points = []
      this.shapes.forEach(shape => {
        shapeParts(shape).forEach(part => {
          if (part.type === 'circle') {
            points.push(new BMap.Point(part.center[0], part.center[1]))
            const degLng = part.radius / (111320 * Math.cos(part.center[1] * Math.PI / 180))
            const degLat = part.radius / 110540
            points.push(new BMap.Point(part.center[0] - degLng, part.center[1] - degLat))
            points.push(new BMap.Point(part.center[0] + degLng, part.center[1] + degLat))
          } else {
            part.points.forEach(p => points.push(new BMap.Point(p[0], p[1])))
          }
        })
      })
      if (!points.length) return
      this.suppressViewEvent = true
      map.setViewport(points, { margins: [70, 70, 70, 70] })
      setTimeout(() => {
        this.initialView = {
          center: map.getCenter(),
          zoom: map.getZoom()
        }
        this.originEnabled = false
        this.suppressViewEvent = false
      }, 450)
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
          /* 容器销毁时忽略 */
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
        const labelPoint = shape.center
          ? new BMap.Point(shape.center[0], shape.center[1])
          : (shape.points && shape.points.length
              ? new BMap.Point(centroid(shape.points)[0], centroid(shape.points)[1])
              : null)

        const label = new BMap.Label(shape.label, {
          position: labelPoint,
          offset: new BMap.Size(-30, -12)
        })
        label.setStyle({
          color: '#2d3748',
          fontSize: '12px',
          backgroundColor: 'rgba(255,255,255,0.9)',
          border: `1px solid ${shape.color}`,
          borderRadius: '4px',
          padding: '2px 6px',
          whiteSpace: 'nowrap'
        })
        if (!this.isMobile) label.hide()
        map.addOverlay(label)
        this.baiduOverlays.push(label)

        const info = new BMap.InfoWindow(
          `<div style="font-size:12px;line-height:1.7">
             <b>${shape.type} · ${shape.label}</b><br/>
             ${shape.coords || ''}
           </div>`
        )

        shapeParts(shape).forEach(part => {
          let overlay = null
          const options = {
            strokeColor: shape.color,
            fillColor: shape.color,
            fillOpacity: 0.24,
            strokeWeight: 2.5
          }
          if (part.type === 'circle') {
            overlay = new BMap.Circle(
              new BMap.Point(part.center[0], part.center[1]),
              part.radius,
              options
            )
          } else {
            overlay = new BMap.Polygon(
              part.points.map(p => new BMap.Point(p[0], p[1])),
              options
            )
          }
          if (!overlay) return
          map.addOverlay(overlay)
          this.baiduOverlays.push(overlay)

          overlay.addEventListener('mouseover', () => {
            if (!this.isMobile) label.show()
          })
          overlay.addEventListener('mouseout', () => {
            if (!this.isMobile && this.activeId !== shape.key) label.hide()
          })
          overlay.addEventListener('click', () => {
            this.activeId = shape.key
            label.show()
            map.openInfoWindow(info, labelPoint)
          })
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
    async handleSearch() {
      const keyword = this.searchKeyword.trim()
      if (!keyword) return
      if (this.mode === 'baidu') {
        this.searchBaidu(keyword)
      } else {
        await this.searchEcharts(keyword)
      }
    },
    searchBaidu(keyword) {
      if (!this.baiduMap) return
      const BMap = window.BMap
      if (!BMap || !BMap.LocalSearch) {
        this.baiduError = '地图尚未加载完成，请稍后再试'
        return
      }
      this.baiduError = ''
      const local = new BMap.LocalSearch(this.baiduMap, {
        renderOptions: { map: this.baiduMap, autoViewport: true },
        onSearchComplete: () => {
          this.originEnabled = true
        }
      })
      local.search(keyword)
    },
    async searchEcharts(keyword) {
      try {
        const BMap = await loadBaiduMap()
        const geocoder = new BMap.Geocoder()
        geocoder.getPoint(keyword, point => {
          if (!point) {
            this.$message.warning('未找到该地址，请换个关键词')
            return
          }
          this.searchPoint = [point.lng, point.lat]
          this.viewCenter = this.searchPoint
          this.viewZoom = 34
          this.originEnabled = true
          this.renderMap()
        }, '深圳')
      } catch (e) {
        this.$message.error('地址检索失败，请检查地图 AK 配置')
      }
    },
    resetView() {
      if (!this.initialView) return
      this.searchPoint = null
      this.originEnabled = false
      this.suppressViewEvent = true

      if (this.mode === 'baidu' && this.baiduMap) {
        const center = new window.BMap.Point(this.initialView.center.lng, this.initialView.center.lat)
        this.baiduMap.centerAndZoom(center, this.initialView.zoom)
        setTimeout(() => { this.suppressViewEvent = false }, 450)
      } else if (this.chart) {
        this.viewCenter = [...this.initialView.center]
        this.viewZoom = this.initialView.zoom
        this.renderMap()
        setTimeout(() => { this.suppressViewEvent = false }, 300)
      }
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
      if (!this.chart) return
      const showLabel = this.isMobile
      const series = []

      this.shapes.forEach(shape => {
        const parts = shapeParts(shape)
        parts.forEach((part, index) => {
          const isCircle = part.type === 'circle'
          const renderItem = isCircle
            ? circleRender(
                part.center,
                part.radius,
                shape.color,
                shape.label,
                showLabel
              )
            : polygonRender(
                part.points,
                shape.color,
                shape.label,
                showLabel && index === 0
              )

          series.push({
            name: `${shape.key}-${index}`,
            type: 'custom',
            coordinateSystem: 'geo',
            renderItem,
            data: [{
              name: `${shape.type} · ${shape.label}`,
              value: isCircle ? part.center : (part.points[0] || []),
              shapeKey: shape.key,
              coords: shape.coords || ''
            }]
          })
        })
      })

      if (this.searchPoint) {
        series.push({
          name: 'search-point',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          symbolSize: 16,
          itemStyle: { color: '#e53e3e' },
          label: {
            show: true,
            formatter: this.searchKeyword,
            position: 'right',
            color: '#2d3748',
            fontSize: 12
          },
          data: [{
            name: this.searchKeyword,
            value: this.searchPoint,
            coords: '地点检索结果'
          }]
        })
      }

      this.chart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: params => {
            const data = params.data || {}
            return `<div style="font-size:12px;line-height:1.7">
              <b>${data.name || ''}</b><br/>
              ${data.coords || '深圳本地演示区域'}
            </div>`
          }
        },
        geo: {
          map: 'shenzhen',
          roam: true,
          center: this.viewCenter,
          zoom: this.viewZoom,
          scaleLimit: { min: 1, max: 80 },
          top: 20,
          bottom: 20,
          label: { show: false },
          itemStyle: { areaColor: '#eef3f9', borderColor: '#ffffff', borderWidth: 1 },
          emphasis: {
            label: { show: true, color: '#1a365d', fontSize: 12 },
            itemStyle: { areaColor: '#dbe7f3' }
          }
        },
        series
      }, true)
    },
    handleClick(params) {
      const key = params.data && params.data.shapeKey
      if (key && this.shapes.some(s => s.key === key)) this.activeId = key
    },
    select(shape) {
      this.activeId = shape.key
    }
  }
}
</script>
