-- Timeblockplanner — third migration (additive only; never drop or rename).
-- The kit's event store: browser events (id evt_ + 16 hex) and the Worker's
-- own funnel events (id evs_ + 16 hex: checkout_started, purchase, refund,
-- checkout_error) — owner-accounts.md, the selling-funnel rules.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred ON shipsite_events (occurred_at);

-- Sessions (the platform's contract table): the cookie holds the raw token,
-- the row its SHA-256 hash, the Google subject and an ISO expiry, so a leaked
-- database says nothing about a live session.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_sub TEXT NOT NULL,
  user_email TEXT,
  expires_at TEXT NOT NULL
);

-- Guest checkouts: the buyer's email, so a purchase made before signing in
-- attaches to the account when that email signs in.
ALTER TABLE orders ADD COLUMN buyer_email TEXT;
-- The amount the grant matches against: the full price normally, the coupon
-- price (Plus's $1 first month) when the intro coupon was bound at checkout.
ALTER TABLE orders ADD COLUMN expected_charged_cents INTEGER;

-- Templates a month, priced per tier (free 0, plus 20, pro 200): the numbers
-- /api/pay/plan reports for each tier, the ones the Worker enforces.
ALTER TABLE plans_tiers ADD COLUMN premium_templates_per_month INTEGER;
UPDATE plans_tiers SET premium_templates_per_month = 0 WHERE tier = 'free';
UPDATE plans_tiers SET premium_templates_per_month = 20 WHERE tier = 'plus';
UPDATE plans_tiers SET premium_templates_per_month = 200 WHERE tier = 'pro';

-- The entry offer's coupon (Waffo coupon id CPN_… that makes Plus's first
-- month $1, then $4/mo). Created once via the payment SDK and recorded here.
ALTER TABLE plans_tiers ADD COLUMN intro_coupon_id TEXT;
