require('dotenv').config()

// 连接串优先使用 DATABASE_URL（Neon / 云端 Postgres 形如 postgresql://user:pwd@host/db?sslmode=require）
const databaseUrl = process.env.DATABASE_URL || ''
// 连接串要求加密时启用 SSL；本机未加密则关闭
const requireSsl = /sslmode=(require|verify-full|verify-ca)/i.test(databaseUrl)

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // 允许的前端来源，多个用英文逗号分隔；留空则本地开发放行全部
  corsOrigin: process.env.CORS_ORIGIN || '',
  databaseUrl,
  ssl: requireSsl ? { rejectUnauthorized: false } : false
}
