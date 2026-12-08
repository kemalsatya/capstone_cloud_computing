import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// Explicit opt-in. Only a newly-created, disposable DB is ever dropped.
test('AI ledger migration, failed-attempt accounting, precision and legacy deduplication', {
    skip: process.env.FINOPS_DB_TEST !== '1',
}, () => {
    const container = process.env.FINOPS_POSTGRES_CONTAINER || 'journalfit-postgres';
    const db = `finops_test_${Date.now()}`;
    function sql(database, input) {
        const result = spawnSync('docker', ['exec', '-i', container, 'psql', '-U', 'capstone',
            '-d', database, '-v', 'ON_ERROR_STOP=1', '-At'], { input, encoding: 'utf8' });
        assert.equal(result.status, 0, result.stderr);
        return result.stdout.trim();
    }
    sql('postgres', `CREATE DATABASE ${db};`);
    try {
        sql(db, `CREATE TABLE tenants(id varchar(50) PRIMARY KEY);
            CREATE TABLE manuscripts(id varchar(50) PRIMARY KEY);
            CREATE TABLE check_results(tenant_id varchar(50), manuscript_id varchar(50),
                finished_at timestamptz, tokens_in int, tokens_out int, est_cost_usd numeric(12,6),
                ai_provider text, check_type text);
            INSERT INTO tenants VALUES ('a'), ('b');
            INSERT INTO manuscripts VALUES ('m1'), ('m2');
            INSERT INTO check_results VALUES ('a','m1',now(),600,300,0.000135,'groq','scope'),
                ('b','m2',now(),10,20,0,'mock','scope');`);
        const migration = readFileSync(new URL('../migrations/004_ai_usage_attempts.sql', import.meta.url), 'utf8');
        sql(db, migration);
        sql(db, migration); // Repeatability.
        sql(db, `INSERT INTO ai_usage_attempts
            (id,manuscript_id,tenant_id,ai_provider,ai_model,usage_kind,status,usage_known,
             tokens_in,tokens_out,input_usd_per_million,output_usd_per_million,pricing_source,
             max_output_tokens,est_cost_usd)
            VALUES ('00000000-0000-0000-0000-000000000001','m1','a','groq','test','provider',
              'failed',true,600,300,0.075,0.30,'test',512,0.000135),
             ('00000000-0000-0000-0000-000000000002','m1','a','groq','test','provider',
              'completed',true,1,1,0.075,0.30,'test',512,0.000000375),
             ('00000000-0000-0000-0000-000000000003','m1','a','groq','test','provider',
              'failed',false,null,null,0.075,0.30,'test',512,null);`);
        assert.equal(sql(db, `SELECT SUM(tokens_in), SUM(tokens_out), SUM(est_cost_usd),
            COUNT(*) FILTER (WHERE NOT usage_known) FROM ai_usage_accounting WHERE tenant_id='a';`),
        '601|301|0.000135375000|1');
        assert.equal(sql(db, "SELECT SUM(tokens_in+tokens_out) FROM ai_usage_accounting WHERE tenant_id='b';"), '30');
        assert.equal(sql(db, `SELECT COUNT(*) FROM ai_usage_attempts
            WHERE status='failed' AND usage_known AND est_cost_usd > 0;`), '1');
        assert.equal(sql(db, `SELECT COUNT(*) FROM pg_constraint
            WHERE conrelid='ai_usage_attempts'::regclass AND contype='f';`), '2');
    } finally {
        sql('postgres', `DROP DATABASE ${db};`);
    }
});
