-- Companion — schema D1 (multiempresa)
-- Aplique com: wrangler d1 execute companion --remote --file=worker/schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  segment TEXT,
  status TEXT NOT NULL DEFAULT 'active',           -- active | suspended
  plan_id TEXT,
  seats_limit INTEGER NOT NULL DEFAULT 10,
  theme TEXT NOT NULL DEFAULT 'aurora',
  subscription_status TEXT NOT NULL DEFAULT 'trial', -- trial | active | past_due | canceled
  renews_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  company_id TEXT,                                  -- NULL = administrador geral do Companion
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  matricula TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,                               -- platform_admin | company_admin | manager_superior | manager_sector | employee
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  last_login_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_users_company ON users(company_id);

CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_branches_company ON branches(company_id);

CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  branch_id TEXT,
  name TEXT NOT NULL,
  operating_start TEXT DEFAULT '07:00',
  operating_end TEXT DEFAULT '17:00',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sectors_company ON sectors(company_id);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  branch_id TEXT,
  sector_id TEXT,
  name TEXT NOT NULL,
  matricula TEXT NOT NULL,
  pin_hash TEXT,
  role TEXT NOT NULL DEFAULT 'employee',            -- employee | manager_sector | manager_superior
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(company_id, matricula)
);
CREATE INDEX IF NOT EXISTS idx_employees_company ON employees(company_id);

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_cents INTEGER,                              -- NULL = "sob consulta"
  period TEXT NOT NULL DEFAULT 'month',
  seats_limit INTEGER,
  features TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  protocol TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  employees TEXT,
  segment TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'novo',              -- novo | em_analise | em_negociacao | aprovado | recusado | convertido
  company_id TEXT,
  source TEXT NOT NULL DEFAULT 'site',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_notes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_notes_order ON order_notes(order_id);

CREATE TABLE IF NOT EXISTS site_content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  license_key TEXT NOT NULL UNIQUE,
  seats INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'active',            -- active | expired | suspended
  expires_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_licenses_company ON licenses(company_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  plan_id TEXT,
  status TEXT NOT NULL DEFAULT 'trial',
  amount_cents INTEGER,
  started_at TEXT NOT NULL,
  renews_at TEXT,
  canceled_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_company ON subscriptions(company_id);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  subscription_id TEXT,
  provider TEXT,
  provider_ref TEXT,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',           -- pending | paid | failed | refunded
  method TEXT,                                      -- pix | card | boleto
  created_at TEXT NOT NULL,
  paid_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_email TEXT,
  company_id TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',           -- pending | sent | failed | not_configured
  error TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  branch_id TEXT,
  sector_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  assignee_id TEXT,
  status TEXT NOT NULL DEFAULT 'aberta',            -- aberta | em_andamento | concluida
  due_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tasks_company ON tasks(company_id);

CREATE TABLE IF NOT EXISTS demands (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',          -- baixa | normal | alta
  status TEXT NOT NULL DEFAULT 'aberta',
  assignee_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_demands_company ON demands(company_id);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  title TEXT NOT NULL,
  metric TEXT,
  target INTEGER,
  progress INTEGER NOT NULL DEFAULT 0,
  period TEXT,
  status TEXT NOT NULL DEFAULT 'ativa',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_goals_company ON goals(company_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
