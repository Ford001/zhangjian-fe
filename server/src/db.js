const { Pool } = require('pg')
const { AsyncLocalStorage } = require('async_hooks')
const config = require('./config')

// 全局共享连接池：后端启动时建立，接口复用同一池
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.ssl,
  max: 10,
  min: 0,
  idleTimeoutMillis: 30000
})

// 请求级上下文：会话中间件在同一个 client 上设置 RLS 所需 GUC，
// 路由内 query/execute 自动复用该连接；为避免连接池复用残留 GUC 或
// ALS 跨 await 传播不稳，每次取到执行器后会按上下文签名幂等重设 GUC。
const requestStore = new AsyncLocalStorage()

function getStore() {
  return requestStore.getStore()
}

// sid 已由中间件正则限定为 [A-Za-z0-9_-]{16,64}，isAdmin/initialized 为布尔，
// 因此可安全内联到 SET 语句（PostgreSQL 的 SET 不支持参数绑定）。
function buildGucSql(ctx) {
  const owner = ctx.ownerId || ''
  const isAdmin = ctx.isAdmin ? 'true' : 'false'
  const initialized = ctx.initialized ? 'true' : 'false'
  return [
    `SET app.is_admin = '${isAdmin}'`,
    `SET app.owner_id = '${owner}'`,
    `SET app.initialized = '${initialized}'`
  ].join('; ')
}

// 在当前执行连接上幂等设置会话 GUC；上下文变化（如懒克隆后 initialized 翻转）才重设。
async function ensureGuc(executor, ctx) {
  if (!ctx) return
  const sig = `${ctx.isAdmin ? 1 : 0}|${ctx.ownerId || ''}|${ctx.initialized ? 1 : 0}`
  if (executor.__gucSig === sig) return
  await executor.query(buildGucSql(ctx))
  executor.__gucSig = sig
}

function getExecutor() {
  const store = getStore()
  return (store && store.client) || pool
}

// 统一查询：返回 rows 数组
async function query(text, params) {
  const store = getStore()
  const executor = getExecutor()
  if (store && store.ctx) await ensureGuc(executor, store.ctx)
  const res = await executor.query(text, params || [])
  return res.rows
}

// 执行并返回完整结果（需要 rowCount 时使用）
async function execute(text, params) {
  const store = getStore()
  const executor = getExecutor()
  if (store && store.ctx) await ensureGuc(executor, store.ctx)
  return executor.query(text, params || [])
}

// 在指定请求连接与会话上下文内执行（中间件使用）
// ctx: { isAdmin, ownerId, initialized }
async function runWithClient(client, ctx, fn) {
  return requestStore.run({ client, ctx: ctx || null }, fn)
}

pool.on('error', err => {
  console.error('[db] 连接池异常：', err.message)
})

module.exports = { pool, query, execute, runWithClient, requestStore, ensureGuc }
