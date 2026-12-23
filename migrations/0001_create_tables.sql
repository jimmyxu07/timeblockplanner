-- Timeblockplanner — first schema (additive only; never drop or rename).
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_subject TEXT UNIQUE,
  email TEXT,
  tier TEXT NOT NULL DEFAULT 'free'
);

CREATE TABLE IF NOT EXISTS plans (
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, date)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  plan TEXT NOT NULL,
  billing_period TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  provider_session_id TEXT,
  provider_order_id TEXT,
  store_id TEXT,
  mode TEXT,
  amount_usd_cents INTEGER,
  currency TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_provider ON orders (provider_order_id);

CREATE TABLE IF NOT EXISTS plans_tiers (
  tier TEXT PRIMARY KEY,
  devices INTEGER NOT NULL,
  plan_history_days INTEGER NOT NULL,
  monthly_price_cents INTEGER NOT NULL,
  product_monthly_id TEXT,
  product_annual_id TEXT
);

-- The platform's contact-table contract (owner-accounts.md): Studio reads it.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);

INSERT OR IGNORE INTO plans_tiers (tier, devices, plan_history_days, monthly_price_cents)
  VALUES ('free', 1, 30, 0);
INSERT OR IGNORE INTO plans_tiers (tier, devices, plan_history_days, monthly_price_cents, product_monthly_id, product_annual_id)
  VALUES ('plus', 3, 365, 400, NULL, NULL);
INSERT OR IGNORE INTO plans_tiers (tier, devices, plan_history_days, monthly_price_cents, product_monthly_id, product_annual_id)
  VALUES ('pro', 10, 3650, 800, NULL, NULL);
