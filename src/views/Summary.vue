<template>
  <div class="container page">
    <h2 class="page-title">技术沉淀</h2>
    <p class="page-subtitle">以下是多年开发中归纳下来的通用能力与实践经验，按技术方向分类整理。</p>

    <div class="summary-grid">
      <div class="card group-card" v-for="group in summaryGroups" :key="group.id">
        <h3>
          <i :class="group.icon"></i>
          {{ group.title }}
        </h3>
        <div class="group-item" v-for="item in group.items" :key="item.name">
          <div class="group-item-name">{{ item.name }}</div>
          <div class="group-item-desc">{{ item.desc }}</div>
        </div>
        <div v-if="group.demo" class="group-demo">
          <router-link
            v-for="d in group.demo"
            :key="d.anchor"
            :to="`/demos?demo=${d.anchor}`"
            class="demo-link"
          >
            {{ d.label }}
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { summaryGroups } from '../data/profile'

export default {
  name: 'Summary',
  data() {
    return { summaryGroups }
  }
}
</script>
