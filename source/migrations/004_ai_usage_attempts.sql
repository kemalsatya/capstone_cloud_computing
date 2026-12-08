BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = current_schema() AND table_name = 'check_results'
                 AND column_name = 'est_cost_usd' AND numeric_scale <> 12) THEN
        ALTER TABLE check_results ALTER COLUMN est_cost_usd TYPE NUMERIC(20,12);
    END IF;
END $$;

-- One row per actual attempt, not per completed check. Never store prompts/keys.
CREATE TABLE IF NOT EXISTS ai_usage_attempts (
    id UUID PRIMARY KEY,
    manuscript_id VARCHAR(50) REFERENCES manuscripts(id) ON DELETE SET NULL,
    tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    ai_provider TEXT NOT NULL,
    ai_model TEXT NOT NULL,
    usage_kind TEXT NOT NULL CHECK (usage_kind IN ('mock', 'provider')),
    status TEXT NOT NULL DEFAULT 'started' CHECK (status IN ('started', 'completed', 'failed')),
    usage_known BOOLEAN NOT NULL DEFAULT FALSE,
    tokens_in BIGINT CHECK (tokens_in >= 0),
    tokens_out BIGINT CHECK (tokens_out >= 0),
    input_usd_per_million NUMERIC(20,12) NOT NULL CHECK (input_usd_per_million >= 0),
    output_usd_per_million NUMERIC(20,12) NOT NULL CHECK (output_usd_per_million >= 0),
    pricing_source TEXT NOT NULL,
    pricing_retrieved_on DATE,
    max_output_tokens INTEGER NOT NULL CHECK (max_output_tokens > 0),
    est_cost_usd NUMERIC(20,12) CHECK (est_cost_usd >= 0),
    error_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at TIMESTAMPTZ,
    CHECK ((usage_known AND tokens_in IS NOT NULL AND tokens_out IS NOT NULL
            AND est_cost_usd IS NOT NULL)
        OR (NOT usage_known AND tokens_in IS NULL AND tokens_out IS NULL AND est_cost_usd IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_tenant_created ON ai_usage_attempts (tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_manuscript ON ai_usage_attempts (manuscript_id);

-- Legacy rows remain counted once; ledger-owned checks are not counted again.
CREATE OR REPLACE VIEW ai_usage_accounting AS
SELECT tenant_id, manuscript_id, created_at AS accounted_at, tokens_in, tokens_out,
       est_cost_usd, usage_kind, usage_known
FROM ai_usage_attempts
UNION ALL
SELECT cr.tenant_id, cr.manuscript_id, cr.finished_at, cr.tokens_in::BIGINT,
       cr.tokens_out::BIGINT, cr.est_cost_usd,
       CASE WHEN cr.ai_provider = 'mock' THEN 'mock' ELSE 'legacy' END, TRUE
FROM check_results cr
WHERE cr.check_type = 'scope' AND cr.finished_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM ai_usage_attempts a WHERE a.manuscript_id = cr.manuscript_id);

COMMIT;
-- Rollback (only after rolling code back and exporting the ledger):
-- DROP VIEW ai_usage_accounting; DROP TABLE ai_usage_attempts;
