const express = require('express')
const cors = require('cors')
const config = require('./config')
const { sessionMiddleware } = require('./session')
const employees = require('./routes/employees')
const submissions = require('./routes/submissions')
const tags = require('./routes/tags')
const stats = require('./routes/stats')
const permissions = require('./routes/permissions')
const uploads = require('./routes/uploads')
const mapRegions = require('./routes/map-regions')
const state = require('./routes/state')
const requestDemo = require('./routes/request-demo')
const sessionRoutes = require('./routes/session')
const adminRoutes = require('./routes/admin')

const app = express()

// 跨域：生产环境在 CORS_ORIGIN 白名单填写前端站点域名；留空时本地开发放行全部
const corsOrigin = config.corsOrigin
const corsOptions = {
  credentials: true,
  origin: corsOrigin ? corsOrigin.split(',').map(s => s.trim()) : true
}
app.use(cors(corsOptions))
app.use(express.json())

// 健康检查：确认后端服务存活（不经过会话/数据库上下文）
app.get('/api/health', (req, res) => {
  res.json({ code: 200, message: 'ok', uptime: Math.round(process.uptime()) })
})

// 访客会话隔离 + 管理员上下文（RLS）
app.use('/api', sessionMiddleware)

app.use('/api/session', sessionRoutes)
app.use('/api/admin', adminRoutes)

app.use('/api/employees', employees)
app.use('/api/submissions', submissions)
app.use('/api/tags', tags)
app.use('/api/stats', stats)
app.use('/api/permissions', permissions)
app.use('/api/uploads', uploads)
app.use('/api/map-regions', mapRegions)
app.use('/api/state', state)
app.use('/api/request-demo', requestDemo)

// 兜底：未匹配接口
app.use((req, res) => res.status(404).json({ code: 404, message: '接口不存在' }))
// 全局错误收口
app.use((err, req, res, next) => {
  console.error('[server]', err.message, JSON.stringify({
    code: err.code, detail: err.detail, where: err.where,
    constraint: err.constraint, table: err.table, column: err.column
  }))
  res.status(500).json({ code: 500, message: '服务内部错误' })
})

module.exports = app
