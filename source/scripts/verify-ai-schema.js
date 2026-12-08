import { query, pool } from '../src/config/database.js';

try {
    const result = await query(`SELECT to_regclass('public.ai_usage_attempts') IS NOT NULL AS ledger,
        to_regclass('public.ai_usage_accounting') IS NOT NULL AS accounting,
        (SELECT numeric_scale FROM information_schema.columns
         WHERE table_schema='public' AND table_name='check_results' AND column_name='est_cost_usd') AS cost_scale`);
    const schema = result.rows[0];
    if (!schema.ledger || !schema.accounting || schema.cost_scale !== 12) {
        throw new Error('M08 schema verification failed');
    }
    console.log(JSON.stringify({ migration: '004_ai_usage_attempts.sql', ...schema }));
} finally {
    await pool.end();
}
