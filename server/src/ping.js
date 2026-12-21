const sql = require('mssql')
const config = require('./config')

// 连通性自检：连接数据库、打印版本与现有表，不做任何写入
;(async () => {
  const pool = await new sql.ConnectionPool(config.db).connect()

  const version = await pool.request().query('SELECT @@VERSION AS ver')
  const verLine = (version.recordset[0].ver || '').split('\n')[0]
  console.log('[ping] 数据库连接成功：', verLine)

  const tables = await pool.request().query(`
    SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME
  `)
  const names = tables.recordset.map(r => r.TABLE_NAME)
  console.log('[ping] 现有数据表：', names.length ? names.join(', ') : '(空)')

  await pool.close()
  process.exit(0)
})().catch(err => {
  console.error('[ping] 连接失败：', err.message)
  process.exit(1)
})
