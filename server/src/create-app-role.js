const crypto = require('crypto')
const { Pool } = require('pg')
const { escapeLiteral } = require('pg')
require('dotenv').config()

// 一次性：创建运行时最小权限角色 app_user（无 BYPASSRLS，受 RLS 约束）
async function main() {
  const pool = new Pool({
    connectionString: process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  })

  const password = 'fjapp_' + crypto.randomBytes(18).toString('hex')

  await pool.query(
    `DO $$
     BEGIN
       IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
         CREATE ROLE app_user LOGIN PASSWORD ${escapeLiteral(password)};
       ELSE
         ALTER ROLE app_user LOGIN PASSWORD ${escapeLiteral(password)};
       END IF;
     END $$;`
  )

  await pool.query('GRANT USAGE ON SCHEMA public TO app_user')
  await pool.query('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user')
  await pool.query('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user')
  await pool.query(
    'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user'
  )

  // 由 owner 连接串派生 app_user 连接串
  const u = new URL(process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL)
  u.username = 'app_user'
  u.password = password

  console.log('APP_ROLE_URL=' + u.toString())
  await pool.end()
}

main().catch(e => { console.error(e.message); process.exit(1) })
