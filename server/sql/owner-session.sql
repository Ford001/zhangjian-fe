-- =============================================================
-- 访客数据隔离 + 会话过期清理（PostgreSQL / Neon）
-- 约定：
--   owner_id = 'base'  管理员维护的基础数据（永久保留）
--   owner_id = 访客会话 sid  访客首次写入时懒克隆出的私有副本
-- RLS 策略由 src/rls.js 逐表创建（避免动态 format 转义问题）
-- 幂等：可重复执行
-- =============================================================

-- 1. 所有业务表增加归属列与原始基础数据 id（base_id）
ALTER TABLE employee        ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE employee_module ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE submission      ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE tag             ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE stat_daily      ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE perm_action     ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE perm_menu       ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE map_region      ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE upload_record   ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE todo            ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';
ALTER TABLE state_kv        ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT 'base';

ALTER TABLE employee        ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE employee_module ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE submission      ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE tag             ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE stat_daily      ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE perm_action     ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE perm_menu       ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE map_region      ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE upload_record   ADD COLUMN IF NOT EXISTS base_id BIGINT;
ALTER TABLE todo            ADD COLUMN IF NOT EXISTS base_id BIGINT;

-- 2. 唯一性改为“每个归属内唯一”，避免不同访客副本互相冲突
-- tag：原全局 name 唯一约束
ALTER TABLE tag DROP CONSTRAINT IF EXISTS tag_name_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_tag_owner_name ON tag (owner_id, name);

-- state_kv：原主键是 key_name，改为代理 id 主键 + (owner_id,key_name) 唯一
ALTER TABLE state_kv ADD COLUMN IF NOT EXISTS id BIGSERIAL;
ALTER TABLE state_kv DROP CONSTRAINT IF EXISTS state_kv_pkey;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'state_kv_pkey') THEN
    ALTER TABLE state_kv ADD CONSTRAINT state_kv_pkey PRIMARY KEY (id);
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS uq_state_kv_owner_key ON state_kv (owner_id, key_name);

-- 3. 访客会话表（记录最后活跃时间，用于 30 分钟闲置 / 24 小时最长保留清理）
CREATE TABLE IF NOT EXISTS demo_session (
  sid          TEXT PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active  TIMESTAMPTZ NOT NULL DEFAULT now(),
  initialized  BOOLEAN NOT NULL DEFAULT false
);
