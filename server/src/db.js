const sql = require('mssql')
const config = require('./config')

// 全局共享连接池：后端启动时建立，接口复用同一池
const poolPromise = new sql.ConnectionPool(config.db)
  .connect()
  .then(pool => {
    console.log('[db] SQL Server 连接成功')
    return pool
  })
  .catch(err => {
    console.error('[db] 连接失败：', err.message)
    throw err
  })

module.exports = { sql, poolPromise }
