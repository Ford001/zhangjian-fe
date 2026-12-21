<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>请求封装演示（Axios 思路）</h4>
        <p class="demo-desc">基于统一 Axios 实例发送真实请求：基础配置、请求 / 响应拦截、加载态、错误提示与登录态失效处理；三种场景由 Node.js（Express）后端返回成功、服务异常、登录失效，经拦截器统一收口，数据链路为前端 → 后端接口 → SQL Server 所在服务端。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">Axios</el-tag>
        <el-tag size="small">拦截器</el-tag>
        <el-tag size="small">错误处理</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-button type="primary" :loading="loading" @click="send('success')">发送成功请求</el-button>
      <el-button :loading="loading" @click="send('fail')">模拟服务异常</el-button>
      <el-button :loading="loading" @click="send('unauthorized')">模拟登录失效 401</el-button>
    </div>

    <div class="perm-menu-grid">
      <div class="map-info-card">
        <h5>封装结构（统一收口）</h5>
        <p class="map-info-line">· baseURL / timeout / 请求头统一配置</p>
        <p class="map-info-line">· 请求拦截：携带登录态 Token</p>
        <p class="map-info-line">· 响应拦截：剥离业务数据、统一错误提示</p>
        <p class="map-info-line">· 401 统一清空登录态，网络异常统一兜底</p>
      </div>

      <div class="map-info-card">
        <h5>请求结果</h5>
        <el-alert
          v-if="status === 'success'"
          type="success"
          :closable="false"
          title="请求成功，响应数据已由响应拦截器剥离"
          style="margin-bottom: 10px"
        />
        <el-alert
          v-if="status === 'error'"
          type="error"
          :closable="false"
          title="服务异常：已走统一错误提示与重试兜底"
          style="margin-bottom: 10px"
        />
        <el-alert
          v-if="status === 'warning'"
          type="warning"
          :closable="false"
          title="登录态失效（401）：拦截器统一清空登录态并跳转登录"
          style="margin-bottom: 10px"
        />
        <pre v-if="result" class="demo-result">{{ resultText }}</pre>
        <p v-if="!result && !loading" class="map-info-line">点击上方按钮发送真实请求。</p>
      </div>
    </div>
  </div>
</template>

<script>
import { requestDemo } from '../api/demo'

export default {
  name: 'DemoRequest',
  data() {
    return {
      loading: false,
      status: '',
      result: null
    }
  },
  computed: {
    resultText() {
      return JSON.stringify(this.result, null, 2)
    }
  },
  methods: {
    async send(type) {
      this.loading = true
      this.result = null
      this.status = ''
      try {
        const res = await requestDemo(type)
        this.status = 'success'
        this.result = res
      } catch (e) {
        if (type === 'unauthorized') {
          this.status = 'warning'
          this.result = { code: 401, message: e.message || '登录态失效，请重新登录' }
        } else {
          this.status = 'error'
          this.result = { code: 500, message: e.message || '服务异常（演示场景）' }
        }
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
