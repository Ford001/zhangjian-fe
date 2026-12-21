require('dotenv').config()

const toBool = (v, fallback) => {
  if (v === undefined || v === '') return fallback
  return String(v).toLowerCase() === 'true'
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // 允许的前端来源，多个用英文逗号分隔；留空则本地开发放行全部
  corsOrigin: process.env.CORS_ORIGIN || '',
  // 云端库（Azure SQL）库已存在，初始化时跳过 CREATE DATABASE
  skipCreateDb: toBool(process.env.DB_SKIP_CREATE_DB, false),
  db: {
    server: process.env.DB_SERVER || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME || 'PortfolioDemo',
    user: process.env.DB_USER || 'demo',
    password: process.env.DB_PASSWORD || '',
    options: {
      // Azure SQL 要求加密；本机 Express 自签证书可关闭并信任
      encrypt: toBool(process.env.DB_ENCRYPT, false),
      trustServerCertificate: toBool(process.env.DB_TRUST_CERT, true),
      enableArithAbort: true
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  }
}
