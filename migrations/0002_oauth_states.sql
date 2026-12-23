-- OAuth sign-in attempts: one consumed-once row per attempt. The callback
-- deletes the row with a guard on created_at before it exchanges the code,
-- so a state can never replay and expires after the 600 seconds the start
-- sets. A second start inserts its own row and never invalidates the first.
CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  next_path TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_oauth_states_created ON oauth_states (created_at);
