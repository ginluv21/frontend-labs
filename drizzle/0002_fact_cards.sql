CREATE TABLE IF NOT EXISTS fact_cards (
  id TEXT PRIMARY KEY NOT NULL,
  visitor_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  text TEXT NOT NULL,
  verdict TEXT CHECK (verdict IN ('useful', 'useless'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS fact_cards_pending ON fact_cards (visitor_id) WHERE verdict IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS fact_cards_bank ON fact_cards (visitor_id, verdict);
