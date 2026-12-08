import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCost, checkScope, validateScopeOutput } from '../src/modules/ai/index.js';
import { AiSchemaError } from '../src/modules/ai/schema.js';
import { env } from '../src/config/env.js';
import { assertSafeAiMode } from '../src/config/env.js';
import { checkScopeGroq } from '../src/modules/ai/groq.js';

describe('AI scope checker', () => {
    test('mock mode returns a schema-valid result without network', async () => {
        const result = await checkScope({
            aimScope: 'cloud computing kubernetes gitops observability reliability',
            abstract: 'This paper studies kubernetes and reliability in cloud computing.',
            keywords: ['cloud computing', 'kubernetes'],
        });

        assert.ok(['high', 'medium', 'low'].includes(result.fit_level));
        assert.ok(result.tokens_in > 0);
        assert.ok(result.tokens_out > 0);
        assert.equal(result.ai_provider, 'mock');
        assert.doesNotThrow(() => validateScopeOutput(result));
    });

    test('schema rejects invalid AI output', () => {
        assert.throws(
            () => validateScopeOutput({
                fit_level: 'very-high',
                rationale: 'x',
                matched_topics: [],
                suggestions: [],
            }),
            (err) => err instanceof AiSchemaError && err.code === 'AI_INVALID_OUTPUT'
        );

        assert.throws(
            () => validateScopeOutput({
                fit_level: 'high',
                rationale: 'x',
                matched_topics: 'not-an-array',
                suggestions: [],
            }),
            (err) => err instanceof AiSchemaError
        );

        assert.throws(
            () => validateScopeOutput({
                fit_level: 'high',
                rationale: 'x',
                matched_topics: [],
                suggestions: ['1', '2', '3', '4'],
            }),
            (err) => err instanceof AiSchemaError
        );
    });

    test('calculateCost uses per-million pricing from env', () => {
        const originalIn = env.AI_PRICE_IN_PER_1M;
        const originalOut = env.AI_PRICE_OUT_PER_1M;

        try {
            env.AI_PRICE_IN_PER_1M = 2;
            env.AI_PRICE_OUT_PER_1M = 3;
            assert.equal(calculateCost(1_000_000, 1_000_000), 5);
            assert.equal(calculateCost(0, 0), 0);
        } finally {
            env.AI_PRICE_IN_PER_1M = originalIn;
            env.AI_PRICE_OUT_PER_1M = originalOut;
        }
    });

    test('Groq records usage before rejecting invalid model JSON and bounds output', async () => {
        const originalFetch = globalThis.fetch;
        const originalKey = env.GROQ_API_KEY;
        let captured, request;
        try {
            env.GROQ_API_KEY = 'test-only';
            globalThis.fetch = async (url, options) => {
                request = JSON.parse(options.body);
                return { ok: true, json: async () => ({
                    choices: [{ message: { content: 'invalid json' } }],
                    usage: { prompt_tokens: 600, completion_tokens: 300 },
                }) };
            };
            await assert.rejects(() => checkScopeGroq({ abstract: 'test', aimScope: 'test' },
                async (usage) => { captured = usage; }), /JSON/);
            assert.equal(captured.tokens_in, 600);
            assert.equal(captured.tokens_out, 300);
            assert.equal(captured.usage_known, true);
            assert.equal(request.max_completion_tokens, 512);
        } finally {
            globalThis.fetch = originalFetch;
            env.GROQ_API_KEY = originalKey;
        }
    });

    test('missing Groq usage is unknown rather than free and stops completion', async () => {
        const originalFetch = globalThis.fetch;
        const originalKey = env.GROQ_API_KEY;
        let captured;
        try {
            env.GROQ_API_KEY = 'test-only';
            globalThis.fetch = async () => ({ ok: true, json: async () => ({ choices: [] }) });
            await assert.rejects(() => checkScopeGroq({ abstract: 'test' }, async (usage) => {
                captured = usage;
            }), (err) => err.code === 'AI_USAGE_UNKNOWN');
            assert.equal(captured.usage_known, false);
            assert.equal(captured.tokens_in, null);
            await assert.rejects(() => checkScopeGroq({ abstract: 'test' }, async () => {
                throw new Error('ledger unavailable');
            }), /ledger unavailable/);
        } finally {
            globalThis.fetch = originalFetch;
            env.GROQ_API_KEY = originalKey;
        }
    });

    test('Groq requires explicit pricing provenance', () => {
        const original = { ...env };
        try {
            env.AI_MODE = 'groq';
            env.GROQ_API_KEY = 'test-only';
            env.AI_PRICE_IN_PER_1M = null;
            assert.throws(assertSafeAiMode, /tarif/);
            env.AI_PRICE_IN_PER_1M = 0.075;
            env.AI_PRICE_OUT_PER_1M = 0.30;
            env.AI_PRICING_SOURCE = 'https://console.groq.com/docs/models';
            env.AI_PRICING_RETRIEVED_ON = '2026-11-23';
            assert.doesNotThrow(assertSafeAiMode);
        } finally {
            Object.assign(env, original);
        }
    });
});
