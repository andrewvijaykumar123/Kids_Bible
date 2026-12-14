-- Guardian acknowledgement of the group-challenge privacy and supervision rules.
-- This records product consent only; it is not a substitute for legal review.

ALTER TABLE guardian ADD COLUMN consent_version TEXT;
ALTER TABLE guardian ADD COLUMN consented_at TEXT;

CREATE TABLE IF NOT EXISTS consent_grant (
  id TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  granted_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_consent_guardian
  ON consent_grant(guardian_id, granted_at);
