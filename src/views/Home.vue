<template>
  <div class="container">
    <section class="hero">
      <div class="hero-inner">
        <div class="avatar">{{ profile.name.charAt(0) }}</div>
        <div>
          <h1 class="hero-name">{{ profile.name }}</h1>
          <div class="hero-title">{{ profile.title }}</div>
          <p class="hero-intro">{{ profile.intro }}</p>
          <div class="hero-meta">
            <el-tag>{{ profile.location }}</el-tag>
            <el-tag>{{ profile.education }}</el-tag>
          </div>
          <div class="hero-actions">
            <router-link to="/summary">
              <el-button type="primary">查看技术沉淀</el-button>
            </router-link>
            <router-link to="/demos">
              <el-button>功能演示</el-button>
            </router-link>
            <router-link to="/contact">
              <el-button>联系我</el-button>
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <section class="card">
      <h2 class="page-title" style="font-size: 20px">技术标签</h2>
      <p class="page-subtitle">多年开发中使用与沉淀的主要技术方向</p>
      <div class="tag-list">
        <span class="skill-tag" v-for="tag in skillTags" :key="tag">{{ tag }}</span>
      </div>
    </section>
  </div>
</template>

<script>
import { profile, skillTags } from '../data/profile'

export default {
  name: 'Home',
  data() {
    return { profile, skillTags }
  }
}
</script>
