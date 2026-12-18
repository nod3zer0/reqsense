import { describe, expect, it, vi } from 'vitest';
import { env } from '$env/dynamic/private';
import {
	callChatCompletion,
	getAnalyzerConfig,
	normalizeResult,
	parseJsonLike,
	resolveChatCompletionsEndpoint,
	type AnalyzerConfig
} from '../ai';

const baseConfig: AnalyzerConfig = {
	endpoint: 'http://localhost:9999/api',
	apiKey: 'test-key',
	model: 'mock-model',
	rewriteThreshold: 65
};

const jsonResponse = (payload: unknown, init?: ResponseInit) =>
	new Response(JSON.stringify(payload), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
		...init
	});

const openAiPayload = (content: string, finishReason = 'stop') => ({
	choices: [{ message: { content }, finish_reason: finishReason }]
});

describe('resolveChatCompletionsEndpoint', () => {
	it('appends /v1/chat/completions to a bare host', () => {
		expect(resolveChatCompletionsEndpoint('http://localhost:8080')).toBe(
			'http://localhost:8080/v1/chat/completions'
		);
	});

	it('appends /chat/completions to a versioned base', () => {
		expect(resolveChatCompletionsEndpoint('http://localhost:8080/v1')).toBe(
			'http://localhost:8080/v1/chat/completions'
		);
	});

	it('keeps an explicit chat completions path', () => {
		expect(resolveChatCompletionsEndpoint('http://localhost:8080/v1/chat/completions/')).toBe(
			'http://localhost:8080/v1/chat/completions'
		);
	});

	it('leaves a custom full path untouched', () => {
		expect(resolveChatCompletionsEndpoint('http://localhost:8080/api/openai/v1/')).toBe(
			'http://localhost:8080/api/openai/v1/chat/completions'
		);
	});
});

describe('parseJsonLike', () => {
	it('parses plain JSON strings', () => {
		expect(parseJsonLike('{"score": 50}')).toEqual({ score: 50 });
	});

	it('extracts JSON from fenced code blocks', () => {
		expect(parseJsonLike('```json\n{"score": 70}\n```')).toEqual({ score: 70 });
	});

	it('returns an empty object for unparseable content', () => {
		expect(parseJsonLike('not json at all')).toEqual({});
	});

	it('passes non-string values through', () => {
		expect(parseJsonLike({ score: 10 })).toEqual({ score: 10 });
	});
});

describe('normalizeResult', () => {
	it('clamps scores into the 0-100 range and rounds them', () => {
		expect(normalizeResult({ score: 150 }).score).toBe(100);
		expect(normalizeResult({ score: -5 }).score).toBe(0);
		expect(normalizeResult({ score: 73.4 }).score).toBe(73);
	});

	it('defaults to score 0 for missing or non-numeric scores', () => {
		expect(normalizeResult({}).score).toBe(0);
		expect(normalizeResult({ score: 'high' }).score).toBe(0);
	});

	it('maps string ambiguities to issue objects', () => {
		const result = normalizeResult({ ambiguities: ['vague term'] });
		expect(result.ambiguities).toEqual([
			{ issue: 'vague term', suggestion: 'No suggestion provided.' }
		]);
	});

	it('drops ambiguity entries without an issue', () => {
		const result = normalizeResult({ ambiguities: [{ issue: '', suggestion: 'x' }, 'real issue'] });
		expect(result.ambiguities).toEqual([
			{ issue: 'real issue', suggestion: 'No suggestion provided.' }
		]);
	});

	it('substitutes placeholder text for missing consistency and traceability', () => {
		const result = normalizeResult({});
		expect(result.consistency).toBe('No consistency feedback returned.');
		expect(result.traceability).toBe('No traceability feedback returned.');
	});

	it('keeps non-empty rewrite suggestions and omits blank ones', () => {
		expect(
			normalizeResult({ rewriteSuggestion: 'The system shall log errors.' }).rewriteSuggestion
		).toBe('The system shall log errors.');
		expect(normalizeResult({ rewriteSuggestion: '   ' }).rewriteSuggestion).toBeUndefined();
	});
});

describe('getAnalyzerConfig', () => {
	const savedEnv: Record<string, string | undefined> = {};
	const ENV_KEYS = [
		'CERIT_SC_API_URL',
		'CERIT_SC_API_KEY',
		'CERIT_SC_MODEL',
		'OPENAI_API_URL',
		'OPENAI_API_KEY',
		'OPENAI_MODEL',
		'REWRITE_THRESHOLD'
	];

	const withEnv = (vars: Record<string, string>, fn: () => void) => {
		for (const key of ENV_KEYS) {
			if (!(key in savedEnv)) savedEnv[key] = env[key];
			delete env[key];
		}
		Object.assign(env, vars);
		try {
			fn();
		} finally {
			for (const key of ENV_KEYS) {
				if (savedEnv[key] === undefined) delete env[key];
				else env[key] = savedEnv[key];
			}
		}
	};

	it('returns null when endpoint or key are missing', () => {
		withEnv({ OPENAI_API_URL: '', OPENAI_API_KEY: '' }, () => {
			expect(getAnalyzerConfig()).toBeNull();
		});
	});

	it('prefers the OPENAI_* variables and falls back to the default model', () => {
		withEnv({ OPENAI_API_URL: 'http://localhost:9999', OPENAI_API_KEY: 'k' }, () => {
			const config = getAnalyzerConfig();
			expect(config).toEqual({
				endpoint: 'http://localhost:9999',
				apiKey: 'k',
				model: 'gpt-4o-mini',
				rewriteThreshold: 65
			});
		});
	});

	it('uses the CERIT_SC_* variables and honours custom model and threshold', () => {
		withEnv(
			{
				CERIT_SC_API_URL: 'http://cerit.example/v1/chat/completions',
				CERIT_SC_API_KEY: 'ck',
				CERIT_SC_MODEL: 'custom-model',
				REWRITE_THRESHOLD: '80'
			},
			() => {
				expect(getAnalyzerConfig()).toEqual({
					endpoint: 'http://cerit.example/v1/chat/completions',
					apiKey: 'ck',
					model: 'custom-model',
					rewriteThreshold: 80
				});
			}
		);
	});
});

describe('callChatCompletion', () => {
	it('returns parsed content from a successful response', async () => {
		const fetchFn = vi.fn().mockResolvedValue(jsonResponse(openAiPayload('{"ok": true}')));
		const result = await callChatCompletion({
			fetchFn,
			config: baseConfig,
			systemPrompt: 'system',
			userContent: 'user',
			timeoutMs: 1000
		});
		expect(result).toEqual({ ok: true, content: '{"ok": true}' });
		expect(fetchFn).toHaveBeenCalledTimes(1);
		const [url, init] = fetchFn.mock.calls[0];
		expect(url).toBe('http://localhost:9999/api/v1/chat/completions');
		expect(init.headers.Authorization).toBe('Bearer test-key');
		const body = JSON.parse(init.body);
		expect(body.model).toBe('mock-model');
		expect(body.stream).toBe(false);
		expect(body.messages).toEqual([
			{ role: 'system', content: 'system' },
			{ role: 'user', content: 'user' }
		]);
	});

	it('retries once after a transient 503 and then succeeds', async () => {
		const fetchFn = vi
			.fn()
			.mockResolvedValueOnce(new Response('boom', { status: 503 }))
			.mockResolvedValueOnce(jsonResponse(openAiPayload('{"ok": true}')));
		const result = await callChatCompletion({
			fetchFn,
			config: baseConfig,
			systemPrompt: 's',
			userContent: 'u',
			timeoutMs: 1000
		});
		expect(result.ok).toBe(true);
		expect(fetchFn).toHaveBeenCalledTimes(2);
	});

	it('does not retry on client errors (4xx)', async () => {
		const fetchFn = vi.fn().mockResolvedValue(new Response('nope', { status: 401 }));
		const result = await callChatCompletion({
			fetchFn,
			config: baseConfig,
			systemPrompt: 's',
			userContent: 'u',
			timeoutMs: 1000
		});
		expect(result).toMatchObject({ ok: false, kind: 'upstream', status: 401 });
		expect(fetchFn).toHaveBeenCalledTimes(1);
	});

	it('reports a length truncation as kind=length', async () => {
		const fetchFn = vi.fn().mockResolvedValue(jsonResponse(openAiPayload('partial', 'length')));
		const result = await callChatCompletion({
			fetchFn,
			config: baseConfig,
			systemPrompt: 's',
			userContent: 'u',
			timeoutMs: 1000
		});
		expect(result).toEqual({ ok: false, kind: 'length' });
	});

	it('propagates non-abort network errors', async () => {
		const fetchFn = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'));
		await expect(
			callChatCompletion({
				fetchFn,
				config: baseConfig,
				systemPrompt: 's',
				userContent: 'u',
				timeoutMs: 1000
			})
		).rejects.toThrow('ECONNREFUSED');
	});
});
