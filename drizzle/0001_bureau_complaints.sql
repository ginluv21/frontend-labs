CREATE TABLE IF NOT EXISTS bureau_complaints (
  id TEXT PRIMARY KEY NOT NULL,
  text TEXT NOT NULL,
  decision TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  appeal TEXT,
  appeal_reply TEXT
);
