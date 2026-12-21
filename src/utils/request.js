import axios from 'axios'

// 统一请求实例：baseURL 收口、超时、响应剥离与错误兜底
// 本地开发走 /api 代理；线上在 .env.production 用 VUE_APP_API_BASE 指定后端完整地址
const baseURL = process.env.VUE_APP_API_BASE || '/api'

const request = axios.create({
  baseURL,
  timeout: 8000
})

// 请求拦截：预留登录态 Token 注入位置
request.interceptors.request.use(config => {
  const token = localStorage.getItem('demo_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截：剥离业务包裹，统一错误提示
request.interceptors.response.use(
  response => {
    const res = response.data
    if (res.code && res.code !== 200 && res.code !== 201) {
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res
  },
  err => {
    const message = (err.response && err.response.data && err.response.data.message) || err.message || '网络异常，请稍后重试'
    return Promise.reject(new Error(message))
  }
)

export default request
