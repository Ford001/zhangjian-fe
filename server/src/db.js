const { Pool } = require('pg')
const config = require('./config')

// 全局共享连接池：后端启动时建立，接口复用同一池
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.ssl,
  max: 10,
  min: 0,
  idleTimeoutMillis: 30000
})

// 统一查询：返回 rows（对齐原先 mssql recordset 用法）
async function query(text, params) {
  const res = await pool.query(text, params || [])
  return res.rows
}

pool.on('error', err => {
  console.error('[db] 连接池异常：', err.message)
})

module.exports = { pool, query }
