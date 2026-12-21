const express = require('express')
const cors = require('cors')
const config = require('./config')
const employees = require('./routes/employees')
const submissions = require('./routes/submissions')
const tags = require('./routes/tags')
const stats = require('./routes/stats')
const permissions = require('./routes/permissions')
const uploads = require('./routes/uploads')
const mapRegions = require('./routes/map-regions')
const state = require('./routes/state')
const requestDemo = require('./routes/request-demo')

const app = express()

// 跨域：生产环境在 CORS_ORIGIN 白名单填写前端站点域名；留空时本地开发放行全部
const corsOrigin = config.corsOrigin
const corsOptions = {
  credentials: true,
  origin: corsOrigin ? corsOrigin.split(',').map(s => s.trim()) : true
}
app.use(cors(corsOptions))
app.use(express.json())

// 健康检查：确认后端服务存活
app.get('/api/health', (req, res) => {
  res.json({ code: 200, message: 'ok', uptime: Math.round(process.uptime()) })
})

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
  console.error('[server]', err.message)
  res.status(500).json({ code: 500, message: '服务内部错误' })
})

app.listen(config.port, () => {
  console.log(`[server] 后端服务已启动：http://localhost:${config.port}`)
})
