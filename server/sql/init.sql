-- ============================================================
-- 个人技术站演示库（PostgreSQL）：表结构参考脚本
-- 完整建表 + 种子数据由 `npm run init`（src/init.js）自动执行，可重复运行
-- ============================================================

CREATE TABLE IF NOT EXISTS employee (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  role VARCHAR(50),
  city VARCHAR(50),
  status VARCHAR(10),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS employee_module (
  id BIGSERIAL PRIMARY KEY,
  employee_id INT NOT NULL,
  name VARCHAR(50) NOT NULL,
  progress INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_module_employee FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submission (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  gender VARCHAR(10),
  role VARCHAR(30),
  city VARCHAR(30),
  skills VARCHAR(200),
  remote BOOLEAN NOT NULL DEFAULT false,
  entry_date DATE,
  remark VARCHAR(500),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tag (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stat_daily (
  id BIGSERIAL PRIMARY KEY,
  category_type VARCHAR(10) NOT NULL,
  category_name VARCHAR(50) NOT NULL,
  value INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS perm_action (
  id BIGSERIAL PRIMARY KEY,
  role_name VARCHAR(20) NOT NULL,
  action_name VARCHAR(20) NOT NULL,
  allowed BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS perm_menu (
  id BIGSERIAL PRIMARY KEY,
  role_name VARCHAR(20) NOT NULL,
  menu_key VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS map_region (
  id BIGSERIAL PRIMARY KEY,
  region_type VARCHAR(20) NOT NULL,
  label VARCHAR(50) NOT NULL,
  color VARCHAR(20),
  coords_text VARCHAR(200),
  points_json TEXT,
  radius_m INTEGER,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS upload_record (
  id BIGSERIAL PRIMARY KEY,
  file_name VARCHAR(200) NOT NULL,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  chunks INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'done',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS todo (
  id BIGSERIAL PRIMARY KEY,
  text VARCHAR(200) NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS state_kv (
  key_name VARCHAR(30) PRIMARY KEY,
  value VARCHAR(200) NOT NULL
);
