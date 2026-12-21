<template>
  <div class="container page">
    <h2 class="page-title">联系我</h2>
    <p class="page-subtitle">如有前端 / 前后端一体开发方向的机会，欢迎通过以下方式联系。</p>

    <div class="contact-grid">
      <div class="card contact-item">
        <i class="el-icon-phone"></i>
        <div class="contact-label">电话</div>
        <div class="contact-value">{{ profile.phone }}</div>
      </div>
      <div class="card contact-item">
        <i class="el-icon-message"></i>
        <div class="contact-label">邮箱</div>
        <div class="contact-value">{{ profile.email }}</div>
      </div>
      <div class="card contact-item">
        <i class="el-icon-location-outline"></i>
        <div class="contact-label">现居</div>
        <div class="contact-value">{{ profile.location }}</div>
      </div>
    </div>

    <div class="card" style="text-align: center">
      <p style="margin-bottom: 16px; color: var(--text-secondary)">也可以下载我的简历查看完整经历。</p>
      <a :href="profile.resumeFile" download>
        <el-button type="primary" icon="el-icon-download">下载简历</el-button>
      </a>
    </div>
  </div>
</template>

<script>
import { profile } from '../data/profile'

export default {
  name: 'Contact',
  data() {
    return { profile }
  }
}
</script>
