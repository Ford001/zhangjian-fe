// 逐表启用行级安全（RLS）并创建策略。
// 表名来自代码内白名单，可安全拼接；策略内的 GUC 用 current_setting 读取。
const TABLES = [
  'employee',
  'employee_module',
  'submission',
  'tag',
  'stat_daily',
  'perm_action',
  'perm_menu',
  'map_region',
  'upload_record',
  'todo',
  'state_kv'
]

async function ensureRls(pool) {
  for (const t of TABLES) {
    await pool.query(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`)
    await pool.query(`ALTER TABLE ${t} FORCE ROW LEVEL SECURITY`)

    await pool.query(`DROP POLICY IF EXISTS p_owner_select ON ${t}`)
    await pool.query(
      `CREATE POLICY p_owner_select ON ${t} FOR SELECT USING (
         CASE
           WHEN current_setting('app.initialized', true) = 'true'
             THEN owner_id = current_setting('app.owner_id', true)
           ELSE owner_id = 'base'
         END
       )`
    )

    await pool.query(`DROP POLICY IF EXISTS p_owner_all ON ${t}`)
    await pool.query(
      `CREATE POLICY p_owner_all ON ${t} FOR ALL
       USING (owner_id = current_setting('app.owner_id', true))
       WITH CHECK (owner_id = current_setting('app.owner_id', true))`
    )

    await pool.query(`DROP POLICY IF EXISTS p_admin_all ON ${t}`)
    await pool.query(
      `CREATE POLICY p_admin_all ON ${t} FOR ALL
       USING (current_setting('app.is_admin', true) = 'true')
       WITH CHECK (current_setting('app.is_admin', true) = 'true')`
    )
  }
}

module.exports = { ensureRls, ensureTriggers, TABLES }

// INSERT 前自动写入归属：管理员写入归 base，访客写入归当前会话 sid。
// 克隆脚本显式插入 owner_id 时，也会被这里统一覆盖为当前 GUC（克隆期间 GUC=访客）。
async function ensureTriggers(pool) {
  await pool.query(
    `CREATE OR REPLACE FUNCTION set_owner_before_insert()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       -- 管理员、初始化/迁移等非访客上下文，或未取到会话 id 时，统一归为基础数据 base
       IF current_setting('app.is_admin', true) = 'true'
          OR NULLIF(current_setting('app.owner_id', true), '') IS NULL THEN
         NEW.owner_id := 'base';
       ELSE
         NEW.owner_id := current_setting('app.owner_id', true);
       END IF;
       RETURN NEW;
     END;
     $$`
  )

  for (const t of TABLES) {
    await pool.query(`DROP TRIGGER IF EXISTS trg_${t}_owner ON ${t}`)
    await pool.query(
      `CREATE TRIGGER trg_${t}_owner
       BEFORE INSERT ON ${t}
       FOR EACH ROW EXECUTE FUNCTION set_owner_before_insert()`
    )
  }
}
