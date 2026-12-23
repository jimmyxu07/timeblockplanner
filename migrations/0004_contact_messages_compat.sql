-- 0004: shipsite_contact_messages must have the platform's contract shape
-- (id TEXT 'msg_' + 16 hex, path, payload JSON with name/email/message,
-- created_at ISO text). Early deployments created it with a pre-contract
-- shape (INTEGER id, name, email, message columns) and 0001's IF NOT EXISTS
-- left those tables untouched, so every contract insert failed and no
-- contact message was ever stored.
-- That rebuild — dropping the legacy table and carrying its rows over as
-- payload JSON — was applied to the live preview and production databases
-- on 2026-12-24, so no table with the legacy columns is left. What remains
-- here must also pass on a fresh database that 0001 has already created in
-- the contract shape, where the legacy columns do not exist: the idempotent
-- schema statement only.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
