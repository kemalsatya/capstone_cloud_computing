import { randomUUID } from 'node:crypto';
import { query } from '../../config/database.js';
import { env } from '../../config/env.js';

export const aiUsageRepository = {
    async start(manuscriptId, tenantId) {
        const id = randomUUID();
        const mock = env.AI_MODE === 'mock';
        await query(
            `INSERT INTO ai_usage_attempts
             (id, manuscript_id, tenant_id, ai_provider, ai_model, usage_kind,
              input_usd_per_million, output_usd_per_million, pricing_source,
              pricing_retrieved_on, max_output_tokens)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [id, manuscriptId, tenantId, mock ? 'mock' : 'groq', mock ? 'mock' : env.GROQ_MODEL,
                mock ? 'mock' : 'provider', mock ? 0 : env.AI_PRICE_IN_PER_1M,
                mock ? 0 : env.AI_PRICE_OUT_PER_1M, mock ? 'synthetic; no provider charge' : env.AI_PRICING_SOURCE,
                mock ? null : env.AI_PRICING_RETRIEVED_ON, env.AI_MAX_OUTPUT_TOKENS]
        );
        return id;
    },

    async recordUsage(id, usage) {
        const known = usage.usage_known === true;
        await query(
            `UPDATE ai_usage_attempts SET usage_known = $2, tokens_in = $3, tokens_out = $4,
                est_cost_usd = CASE WHEN $2 THEN
                    ($3::numeric * input_usd_per_million + $4::numeric * output_usd_per_million) / 1000000
                    ELSE NULL END, ai_model = $5, updated_at = now()
             WHERE id = $1`,
            [id, known, known ? usage.tokens_in : null, known ? usage.tokens_out : null, usage.ai_model]
        );
    },

    async finish(id, status, errorCode = null) {
        await query(
            `UPDATE ai_usage_attempts SET status = $2, error_code = $3,
                finished_at = now(), updated_at = now() WHERE id = $1`,
            [id, status, errorCode]
        );
    },
};
