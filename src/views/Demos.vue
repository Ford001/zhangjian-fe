<template>
  <div class="container page">
    <h2 class="page-title">功能演示</h2>
    <p class="page-subtitle">下列示例已接入真实后端：前端 Vue2 + Element UI，后端 Node.js（Express）提供接口，数据存取于 PostgreSQL 数据库；后端未启动时自动回退本地演示数据。</p>

    <div class="demo-stack-bar">
      <el-tag size="small" type="success">前端 Vue2 / Element UI</el-tag>
      <el-tag size="small" type="success">后端 Node.js · Express</el-tag>
      <el-tag size="small" type="success">数据库 PostgreSQL</el-tag>
      <el-tag size="small">接口 RESTful / Axios</el-tag>
    </div>

    <DemoSessionBar />

    <div class="demos-layout">
      <aside class="demos-side">
        <button
          v-for="nav in menus"
          :key="nav.id"
          class="demos-side-btn"
          :class="{ active: activeId === nav.id }"
          @click="select(nav.id)"
        >
          <i :class="nav.icon"></i>
          <span>{{ nav.label }}</span>
        </button>
      </aside>

      <section class="demos-main">
        <component :is="current.component" :key="activeId" />
      </section>
    </div>
  </div>
</template>

<script>
import DemoForm from '../demos/DemoForm.vue'
import DemoTable from '../demos/DemoTable.vue'
import DemoChart from '../demos/DemoChart.vue'
import DemoMap from '../demos/DemoMap.vue'
import DemoUpload from '../demos/DemoUpload.vue'
import DemoPermission from '../demos/DemoPermission.vue'
import DemoRequest from '../demos/DemoRequest.vue'
import DemoState from '../demos/DemoState.vue'
import DemoTags from '../demos/DemoTags.vue'
import DemoSessionBar from '../components/DemoSessionBar.vue'

export default {
  name: 'Demos',
  components: { DemoSessionBar },
  data() {
    return {
      activeId: '',
      menus: [
        { id: 'demo-form', label: '公共表单', icon: 'el-icon-edit-outline', component: DemoForm },
        { id: 'demo-table', label: '公共表格', icon: 'el-icon-s-grid', component: DemoTable },
        { id: 'demo-chart', label: '数据图表', icon: 'el-icon-data-analysis', component: DemoChart },
        { id: 'demo-map', label: '地图区域绘制', icon: 'el-icon-coordinate', component: DemoMap },
        { id: 'demo-upload', label: '文件上传', icon: 'el-icon-upload2', component: DemoUpload },
        { id: 'demo-permission', label: '权限矩阵', icon: 'el-icon-lock', component: DemoPermission },
        { id: 'demo-request', label: '请求封装', icon: 'el-icon-connection', component: DemoRequest },
        { id: 'demo-state', label: '状态管理', icon: 'el-icon-refresh', component: DemoState },
        { id: 'demo-tags', label: '标签管理', icon: 'el-icon-price-tag', component: DemoTags }
      ]
    }
  },
  computed: {
    current() {
      return this.menus.find(m => m.id === this.activeId) || this.menus[0]
    }
  },
  created() {
    const target = this.$route.query.demo
    const valid = this.menus.some(m => m.id === target)
    this.activeId = valid ? target : this.menus[0].id
  },
  watch: {
    '$route.query.demo'(id) {
      const valid = this.menus.some(m => m.id === id)
      if (valid) this.activeId = id
    }
  },
  methods: {
    select(id) {
      this.activeId = id
      if (this.$route.query.demo === id) return
      this.$router.replace({ query: { demo: id } }).catch(() => {})
    }
  }
}
</script>
