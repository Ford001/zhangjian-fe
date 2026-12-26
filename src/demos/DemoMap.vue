<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>地图区域绘制演示</h4>
        <p class="demo-desc">基于 ECharts 中国地图底图，叠加圆形（散点覆盖）、多边形（顶点闭合）、糖果形（不规则闭合）区域；区域定义经 Node.js（Express）接口读取自 PostgreSQL 数据库，后端未启动时回退本地内置 GeoJSON 演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">ECharts 地图</el-tag>
        <el-tag size="small">区域圈选</el-tag>
        <el-tag size="small">GeoJSON</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <div class="map-mode-bar">
      <el-radio-group v-model="mode" size="small">
        <el-radio-button label="echarts">ECharts 区域演示</el-radio-button>
        <el-radio-button label="baidu">百度真实地图</el-radio-button>
      </el-radio-group>
    </div>

    <div v-show="mode === 'echarts'" ref="map" class="map-echarts"></div>

    <div v-show="mode === 'echarts'" class="map-side">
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
            配置 <b>Referer 白名单</b>（线上 zhangjian-fe.netlify.app、本地 localhost），并按需开启配额与限流。
            长期使用建议在 Netlify 配置构建变量 VUE_APP_BAIDU_AK，避免写死在代码里。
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
            placeholder="搜索地点，如：深圳北站"
            class="baidu-search-input"
            @keyup.enter.native="searchBaidu"
          ></el-input>
          <el-button type="primary" size="small" @click="searchBaidu">搜索</el-button>
          <span class="baidu-tip">支持地点检索与自动标注，底图为百度真实地图。</span>
        </div>
        <div
          ref="baiduMap"
          v-loading="baiduLoading"
          element-loading-text="地图加载中..."
          class="baidu-map"
        ></div>
        <p v-if="baiduError" class="baidu-error">{{ baiduError }}</p>
      </template>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import chinaGeo from '../assets/geo/china.json'
import { fetchMapRegions } from '../api/demo'
import { getBaiduAk, saveBaiduAk, loadBaiduMap } from '../utils/baiduMap'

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
      offline: false,
      mode: 'baidu',
      ak: getBaiduAk(),
      akInput: '',
      baiduKeyword: '深圳北站',
      baiduMap: null,
      baiduLoading: false,
      baiduError: ''
    }
  },
  watch: {
    mode(val) {
      if (val === 'baidu') {
        this.$nextTick(() => this.initBaidu())
      } else {
        // 百度容器用 v-if 销毁，切回 ECharts 后释放旧实例引用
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
      // 默认展示百度真实地图
      this.$nextTick(() => this.initBaidu())
    }
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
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
        const center = new BMap.Point(113.93, 22.55)
        map.centerAndZoom(center, 12)
        map.enableScrollWheelZoom(true)
        const marker = new BMap.Marker(center)
        map.addOverlay(marker)
        const info = new BMap.InfoWindow('深圳 · 个人技术站演示坐标')
        marker.addEventListener('click', () => map.openInfoWindow(info, center))
        this.baiduMap = map
      } catch (e) {
        this.baiduError =
          e && e.message === 'NO_AK'
            ? '请先配置百度地图 AK。'
            : '百度地图加载失败：请检查 AK 是否正确、是否已开启 JS API、Referer 白名单是否包含当前域名，或稍后重试。'
      } finally {
        this.baiduLoading = false
      }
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
