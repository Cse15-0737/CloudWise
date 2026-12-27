CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL CHECK (
    char_length(btrim(name)) BETWEEN 1 AND 100
  ),
  workload_data JSONB NOT NULL,
  recommendation_data JSONB NOT NULL,
  cost_data JSONB NOT NULL,
  simulation_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS scenarios_created_at_idx
  ON scenarios (created_at DESC);
