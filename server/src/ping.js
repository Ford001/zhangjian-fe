const { pool, query } = require('./db')
const config = require('./config')

// 连通性自检：连接数据库、打印版本与现有表，不做任何写入
;(async () => {
  if (!config.databaseUrl) {
    console.error('[ping] 未配置 DATABASE_URL')
    process.exit(1)
  }

  const version = await query('SELECT version() AS ver')
  const verLine = (version[0] && version[0].ver || '').split('\n')[0]
  console.log('[ping] 数据库连接成功：', verLine)

  const tables = await query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' ORDER BY table_name`
  )
  const names = tables.map(r => r.table_name)
  console.log('[ping] 现有数据表：', names.length ? names.join(', ') : '(空)')

  await pool.end()
  process.exit(0)
})().catch(err => {
  console.error('[ping] 连接失败：', err.message)
  process.exit(1)
})
