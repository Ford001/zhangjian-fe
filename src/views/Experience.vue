<template>
  <div class="container page">
    <h2 class="page-title">职业经历</h2>
    <p class="page-subtitle">前端开发 8 年，其中 3 年前后端一体开发经历，以下为经历时间线概览。</p>

    <el-timeline>
      <el-timeline-item
        v-for="exp in experiences"
        :key="exp.period"
        :timestamp="exp.period"
        placement="top"
      >
        <div class="card">
          <div class="group-item-name">{{ exp.role }} · {{ exp.company }}</div>
          <div class="group-item-desc">{{ exp.stack }}</div>
        </div>
      </el-timeline-item>
    </el-timeline>
  </div>
</template>

<script>
import { experiences } from '../data/profile'

export default {
  name: 'Experience',
  data() {
    return { experiences }
  }
}
</script>
