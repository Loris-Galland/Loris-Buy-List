-- Price snapshots for price history tracking
CREATE TABLE IF NOT EXISTS price_snapshots (
  id          BIGSERIAL PRIMARY KEY,
  item_id     TEXT NOT NULL,        -- "{platform}:{externalId}"
  platform    TEXT NOT NULL,
  title       TEXT NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  currency    TEXT NOT NULL DEFAULT 'EUR',
  url         TEXT,
  condition   TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_snapshots_item_id
  ON price_snapshots (item_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_price_snapshots_platform
  ON price_snapshots (platform, recorded_at DESC);

-- RLS: only Edge Functions (service role) can write/read price_snapshots.
-- Anon / authenticated client calls are blocked entirely.
ALTER TABLE price_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_only" ON price_snapshots
  AS RESTRICTIVE
  FOR ALL
  USING (false)
  WITH CHECK (false);
