CREATE TABLE IF NOT EXISTS claim (
  id TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  updates INTEGER NOT NULL DEFAULT 0,
  consent_version TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  pdf_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  contact_id TEXT,
  email_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  last_error TEXT,
  lease_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS claim_email_time ON claim(email, created_at);
CREATE INDEX IF NOT EXISTS claim_email_id ON claim(email_id);
CREATE TABLE IF NOT EXISTS rate_limit (key TEXT PRIMARY KEY, window INTEGER NOT NULL, count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mail_event (id TEXT PRIMARY KEY, email_id TEXT, type TEXT NOT NULL, occurred_at TEXT NOT NULL, received_at TEXT NOT NULL);
