PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS guardian (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

-- Holds hashes only. A challenge is single-use: used_at is set by a conditional UPDATE.
CREATE TABLE IF NOT EXISTS auth_challenge (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_auth_challenge_expiry ON auth_challenge(expires_at);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

-- Written only when the emailed link is confirmed, never when it is requested.
CREATE TABLE IF NOT EXISTS consent_grant (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  granted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_blob (
  guardian_id TEXT PRIMARY KEY REFERENCES guardian(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  iv TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_event_bucket ON rate_event(bucket, created_at);

-- No personal data and no foreign key, so entries survive account deletion.
CREATE TABLE IF NOT EXISTS audit_event (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  created_at TEXT NOT NULL
);
