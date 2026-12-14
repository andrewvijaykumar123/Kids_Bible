-- D1 / SQLite schema for the authoritative group quiz service.
-- All timestamps are ISO-8601 UTC strings and all IDs are application-generated UUIDs.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS guardian (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS guardian_session (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_guardian_session_lookup
  ON guardian_session(token_hash, expires_at);

CREATE TABLE IF NOT EXISTS auth_token (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_auth_token_recent
  ON auth_token(guardian_id, created_at);

CREATE TABLE IF NOT EXISTS learner (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  age_band TEXT NOT NULL CHECK (age_band IN ('9-12', '13-15', '16-18')),
  alias TEXT NOT NULL,
  alias_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (guardian_id, alias_key, age_band)
);

CREATE TABLE IF NOT EXISTS league (
  id TEXT PRIMARY KEY,
  owner_guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  age_band TEXT NOT NULL CHECK (age_band IN ('9-12', '13-15', '16-18')),
  invite_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  archived_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_league_owner ON league(owner_guardian_id);

CREATE TABLE IF NOT EXISTS league_member (
  id TEXT PRIMARY KEY,
  league_id TEXT NOT NULL REFERENCES league(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES learner(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  UNIQUE (league_id, learner_id)
);
CREATE INDEX IF NOT EXISTS idx_league_member_league ON league_member(league_id);

CREATE TABLE IF NOT EXISTS quiz_session (
  id TEXT PRIMARY KEY,
  league_id TEXT NOT NULL REFERENCES league(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES learner(id) ON DELETE CASCADE,
  question_ids TEXT NOT NULL,
  ruleset_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('issued', 'submitted', 'expired')),
  result_json TEXT,
  submitted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_quiz_session_owner
  ON quiz_session(learner_id, created_at);
CREATE INDEX IF NOT EXISTS idx_quiz_session_expiry
  ON quiz_session(status, expires_at);

CREATE TABLE IF NOT EXISTS score_submission (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES quiz_session(id) ON DELETE CASCADE,
  league_id TEXT NOT NULL REFERENCES league(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES learner(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  accuracy REAL NOT NULL,
  stars INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_score_submission_league
  ON score_submission(league_id, created_at);

CREATE TABLE IF NOT EXISTS leaderboard_entry (
  id TEXT PRIMARY KEY,
  league_id TEXT NOT NULL REFERENCES league(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES learner(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  points INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  accuracy REAL NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (league_id, learner_id)
);
CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
  ON leaderboard_entry(league_id, points DESC, accuracy DESC, updated_at ASC);

CREATE TABLE IF NOT EXISTS moderation_report (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  league_id TEXT NOT NULL REFERENCES league(id) ON DELETE CASCADE,
  target_alias TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
);
CREATE INDEX IF NOT EXISTS idx_moderation_open
  ON moderation_report(status, created_at);

CREATE TABLE IF NOT EXISTS audit_event (
  id TEXT PRIMARY KEY,
  guardian_id TEXT,
  action TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_event(created_at);
