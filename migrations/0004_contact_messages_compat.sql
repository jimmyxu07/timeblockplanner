-- Early deployments created shipsite_contact_messages with a pre-contract
-- shape (id INTEGER AUTOINCREMENT, name, email, message, created_at INTEGER),
-- and 0001's IF NOT EXISTS left those tables untouched. The Worker inserts
-- the platform's contract shape (id TEXT 'msg_' + 16 hex, path, payload JSON
-- with name/email/message, created_at ISO text), so on those tables every
-- insert failed and no contact message was ever stored.
-- Rebuild the table with the contract schema, carrying any legacy rows over
-- in the contract shape. Assumes the legacy columns exist: both live
-- databases still had the legacy schema when this was written
-- (verified 2026-12-24).
CREATE TABLE shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
INSERT INTO shipsite_contact_messages_v2 (id, path, payload, created_at)
  SELECT
    'msg_legacy_' || printf('%012d', id),
    '/',
    json_object('name', name, 'email', email, 'message', message),
    datetime(created_at, 'unixepoch') || 'Z'
  FROM shipsite_contact_messages;
DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_v2 RENAME TO shipsite_contact_messages;
