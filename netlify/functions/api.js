// Netlify Functions 入口：把 Express 应用包成 Serverless 函数
// 前端请求 /api/* 由 netlify.toml 重写到本函数，数据库使用 Neon（DATABASE_URL 环境变量）
const serverless = require('serverless-http')
const app = require('../../server/src/app')

const handler = serverless(app)

exports.handler = async (event, context) => {
  // Netlify 内部重写后 event.path 可能是 /.netlify/functions/api/xxx，
  // 原始路径优先取 rawPath，这里统一还原成 Express 路由需要的 /api/xxx
  let path = event.rawPath || event.path || ''

  if (path.includes('/.netlify/functions/api')) {
    path = path.replace(/^\/\.netlify\/functions\/api/, '')
  }

  if (!path.startsWith('/api')) {
    path = '/api' + (path.startsWith('/') ? path : '/' + path)
  }

  event.path = path
  return handler(event, context)
}
