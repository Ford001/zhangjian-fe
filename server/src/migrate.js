const fs = require('fs')
const path = require('path')
const { pool } = require('./db')
const { ensureRls, ensureTriggers } = require('./rls')
const config = require('./config')

// 仅执行 owner-session.sql 迁移（幂等），不触碰现有数据
async function main() {
  if (!config.databaseUrl) {
    console.error('[migrate] 未配置 DATABASE_URL')
    process.exit(1)
  }
  const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'owner-session.sql'), 'utf8')
  await pool.query(sql)
  await ensureRls(pool)
  await ensureTriggers(pool)
  console.log('[migrate] owner_id / RLS / 触发器 / 会话表迁移完成')
  await pool.end()
}

main().catch(err => {
  console.error('[migrate] 失败：', err.message)
  process.exit(1)
})
