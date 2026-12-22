<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>ECharts 图表联动演示</h4>
        <p class="demo-desc">柱状 / 折线 / 饼图可切换，站点 / 时间维度联动；柱体顶部圆角、数值置顶，悬停提示带单位。统计值由 Node.js（Express）接口从 PostgreSQL 聚合返回，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">ECharts</el-tag>
        <el-tag size="small">维度联动</el-tag>
        <el-tag size="small">数据可视化</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-radio-group v-model="dimension" @change="onDimensionChange">
        <el-radio-button label="site">站点维度</el-radio-button>
        <el-radio-button label="month">时间维度</el-radio-button>
      </el-radio-group>
      <el-radio-group v-model="chartType" @change="renderChart">
        <el-radio-button label="bar">柱状图</el-radio-button>
        <el-radio-button label="line">折线图</el-radio-button>
        <el-radio-button label="pie">饼图</el-radio-button>
      </el-radio-group>
      <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
    </div>

    <div ref="chart" class="demo-chart"></div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { fetchStats } from '../api/demo'

// 后端不可用时的本地回退数据
const FALLBACK = {
  site: {
    labels: ['站点 A', '站点 B', '站点 C', '站点 D', '站点 E'],
    values: [32, 58, 21, 46, 39],
    unit: '条'
  },
  month: {
    labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    values: [12, 18, 15, 22, 28, 25, 31, 27, 24, 30, 26, 20],
    unit: '次'
  }
}

export default {
  name: 'DemoChart',
  data() {
    return {
      dimension: 'site',
      chartType: 'bar',
      chart: null,
      current: FALLBACK.site,
      offline: false
    }
  },
  mounted() {
    this.chart = echarts.init(this.$refs.chart)
    this.loadStats()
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
    handleResize() {
      if (this.chart) this.chart.resize()
    },
    async loadStats() {
      try {
        const res = await fetchStats(this.dimension)
        this.current = res.data
        this.offline = false
      } catch (e) {
        this.current = FALLBACK[this.dimension]
        this.offline = true
      }
      this.renderChart()
    },
    onDimensionChange() {
      this.loadStats()
    },
    renderChart() {
      if (!this.chart) return
      const { labels, values, unit } = this.current
      let option

      if (this.chartType === 'pie') {
        option = {
          tooltip: {
            trigger: 'item',
            formatter: params => `${params.name}：${params.value} ${unit}（${params.percent}%）`
          },
          legend: { bottom: 0 },
          series: [
            {
              type: 'pie',
              radius: ['40%', '65%'],
              label: { formatter: '{b}\n{c} ' + unit },
              data: labels.map((name, i) => ({ name, value: values[i] }))
            }
          ]
        }
      } else {
        option = {
          tooltip: {
            trigger: 'axis',
            formatter: params => {
              const item = params[0]
              return `${item.name}：${item.value} ${unit}`
            }
          },
          grid: { left: 40, right: 20, top: 40, bottom: 30 },
          xAxis: { type: 'category', data: labels },
          yAxis: { type: 'value', name: unit },
          series: [
            {
              type: this.chartType,
              data: values,
              smooth: this.chartType === 'line',
              areaStyle: this.chartType === 'line' ? { opacity: 0.15 } : undefined,
              label: { show: true, position: 'top', color: '#5e6d82' },
              itemStyle: {
                color: '#2b6cb0',
                borderRadius: this.chartType === 'bar' ? [8, 8, 0, 0] : 0
              }
            }
          ]
        }
      }
      this.chart.setOption(option, true)
    }
  }
}
</script>
