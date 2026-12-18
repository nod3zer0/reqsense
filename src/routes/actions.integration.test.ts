/**
 * Integration test: runs the ReqSense server actions against the mock
 * OpenAI-compatible endpoint (scripts/mock-llm.mjs) without touching any
 * real LLM backend.
 *
 * The mock server is started on an ephemeral port inside the test; the
 * server-side config is pointed at it via $env/dynamic/private, which
 * `getAnalyzerConfig` reads per request.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { once } from 'node:events';

import { env } from '$env/dynamic/private';

import { actions as singleActions } from './+page.server';
import { actions as batchActions } from './batch/+page.server';

/** Minimal in-process mock of scripts/mock-llm.mjs (same payload contract). */
const analysisFor = (text: string) => ({
	requirement: text,
	score: 55,
	ambiguities: [{ issue: 'vague qualifier (mock)', suggestion: 'Specify a measurable target.' }],
	consistency: 'No conflict (mock response).',
	traceability: 'No upstream reference (mock response).',
	rewriteSuggestion: 'The system shall respond within 2 seconds (mock rewrite).'
});

const generatedFor = (text: string) => [
	{
		id: 'FR-01',
		text: 'The system shall provide the capability described in the stakeholder input (mock).',
		rationale: `Derived from the submitted input: ${text.slice(0, 40)}…`
	},
	{
		id: 'FR-02',
		text: 'The system shall log all user-triggered actions (mock).',
		rationale: 'Derived from the general intent of the submitted input.'
	}
];

const startMock = async () => {
	const server = createServer((req, res) => {
		let raw = '';
		req.on('data', (chunk) => (raw += chunk));
		req.on('end', () => {
			const body = JSON.parse(raw) as { messages: { role: string; content: string }[] };
			const userContent = body.messages.find((m) => m.role === 'user')?.content ?? '';
			const lines = userContent
				.split('\n')
				.map((l: string) => l.replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim())
				.filter(Boolean);
			const first = lines[0] ?? userContent;
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(
				JSON.stringify({
					choices: [
						{
							message: {
								role: 'assistant',
								content: JSON.stringify({
									requirements: /stakeholder input|log in|dashboard/i.test(userContent)
										? generatedFor(userContent)
										: lines.map(analysisFor),
									testCaseSets: [
										{
											requirement: first,
											scenarios: [
												{
													name: 'Happy path (mock)',
													given: ['the system is running'],
													when: ['a valid request is submitted'],
													then: ['the action is performed']
												}
											]
										}
									],
									classifications: [
										{
											sourceId: '',
											requirement: first,
											type: 'NFR',
											subcategory: 'Performance',
											rationale: 'Time constraint (mock).'
										}
									],
									earsAnalysis: [
										{
											requirement: first,
											pattern: 'Ubiquitous',
											isCompliant: true,
											feedback: 'Matches the Ubiquitous pattern (mock).'
										}
									],
									contradictions: [],
									prioritization: lines.map((line: string, i: number) => ({
										requirement: line,
										priority: ['Must', 'Should', 'Could', "Won't"][i % 4],
										justification: 'Mock justification.'
									})),
									estimations: lines.map((line: string) => ({
										requirement: line,
										storyPoints: 3,
										justification: 'Mock estimate.'
									}))
								})
							},
							finish_reason: 'stop'
						}
					]
				})
			);
		});
	});
	server.listen(0, '127.0.0.1');
	await once(server, 'listening');
	const address = server.address();
	const port = typeof address === 'object' && address ? address.port : 0;
	return {
		url: `http://127.0.0.1:${port}`,
		close: () => new Promise((resolve) => server.close(resolve))
	};
};

const savedEnv: Record<string, string | undefined> = {};

beforeAll(async () => {
	for (const key of ['OPENAI_API_URL', 'OPENAI_API_KEY', 'OPENAI_MODEL', 'CERIT_SC_API_URL']) {
		savedEnv[key] = env[key];
	}
	mock = await startMock();
	env.OPENAI_API_URL = mock.url;
	env.OPENAI_API_KEY = 'test-key';
	env.OPENAI_MODEL = 'mock-model';
});

let mock: { url: string; close: () => Promise<unknown> };

afterAll(async () => {
	await mock.close();
	for (const [key, value] of Object.entries(savedEnv)) {
		if (value === undefined) delete env[key];
		else env[key] = value;
	}
});

type ActionEvent = Parameters<typeof singleActions.analyze>[0];
// Kit types Action loosely (ActionResult = void | Record<string, unknown>); tests
// narrow the payloads via a small helper below.
type ActionLike = (event: ActionEvent) => MaybePromise<unknown>;
type MaybePromise<T> = T | Promise<T>;
type ActionResult = {
	success?: boolean;
	status?: number;
	operation?: string;
	error?: string;
	requirement?: string;
	result?: Record<string, unknown>;
	requirements?: { id: string; text: string; rationale: string }[];
	testCaseSets?: {
		requirement: string;
		scenarios: { name: string; given: string[]; when: string[]; then: string[] }[];
	}[];
	classifications?: { type: string; subcategory: string }[];
	earsAnalysis?: { pattern: string; isCompliant: boolean }[];
	results?: { requirement: string; result: { score: number; ambiguities: unknown[] } }[];
	aggregateScore?: number;
	totalRequirements?: number;
	totalAmbiguities?: number;
	moscow?: { priority: string }[];
	estimation?: { storyPoints: number }[];
	contradictions?: unknown[];
	data?: { error: string };
};
const runAction = async (
	action: ActionLike,
	entries: Record<string, string>
): Promise<ActionResult> => ((await action(formDataFrom(entries))) ?? {}) as ActionResult;

const formDataFrom = (entries: Record<string, string>): ActionEvent => {
	const form = new FormData();
	for (const [key, value] of Object.entries(entries)) form.append(key, value);
	return {
		request: new Request('http://localhost/?mock', { method: 'POST', body: form }),
		fetch: globalThis.fetch,
		cookies: {
			get: () => undefined,
			getAll: () => [],
			set: () => undefined,
			delete: () => undefined,
			serialize: () => ''
		},
		getClientAddress: () => '127.0.0.1',
		locals: {},
		params: {},
		parent: async () => ({}),
		setHeaders: () => undefined,
		isSubRequest: false,
		route: { id: null },
		url: new URL('http://localhost/?mock'),
		isRemoteRequest: false,
		tracing: { enabled: false, record: () => undefined }
	} as unknown as ActionEvent;
};

describe('single-text actions against the mock endpoint', () => {
	it('analyze returns a normalized analysis result', async () => {
		const result = await runAction(singleActions.analyze, {
			requirement: 'The system shall respond quickly.'
		});
		expect(result.success).toBe(true);
		expect(result.operation).toBe('analyze');
		expect(result.result!.score).toBe(55);
		expect(result.result!.ambiguities).toHaveLength(1);
		expect(result.result!.rewriteSuggestion).toContain('mock rewrite');
	});

	it('generate returns formal requirements with sequential ids', async () => {
		const result = await runAction(singleActions.generate, {
			input:
				'Users need to log in with email and password. The dashboard should show recent orders.'
		});

		expect(result.success).toBe(true);
		expect(result.requirements!).toHaveLength(2);
		expect(result.requirements![0].id).toBe('FR-01');
		expect(result.requirements![0].text).toContain('mock');
	});

	it('testcases returns Gherkin scenario sets', async () => {
		const result = await runAction(singleActions.testcases, {
			requirement: 'The system shall authenticate users within 2 seconds.'
		});

		expect(result.success).toBe(true);
		expect(result.testCaseSets!).toHaveLength(1);
		expect(result.testCaseSets![0].scenarios[0].name).toBe('Happy path (mock)');
		expect(result.testCaseSets![0].scenarios[0].given).toContain('the system is running');
	});

	it('classify maps NFR responses with subcategory', async () => {
		const result = await runAction(singleActions.classify, {
			requirement: 'The system shall respond within 2 seconds.'
		});

		expect(result.success).toBe(true);
		expect(result.classifications!).toHaveLength(1);
		expect(result.classifications![0].type).toBe('NFR');
		expect(result.classifications![0].subcategory).toBe('Performance');
	});

	it('ears reports pattern and compliance', async () => {
		const result = await runAction(singleActions.ears, {
			requirement: 'The system shall log all errors.'
		});

		expect(result.success).toBe(true);
		expect(result.earsAnalysis![0].pattern).toBe('Ubiquitous');
		expect(result.earsAnalysis![0].isCompliant).toBe(true);
	});

	it('fails validation for empty input', async () => {
		const result = await runAction(singleActions.analyze, { requirement: '   ' });
		expect(result.status).toBe(400);
		expect(result.data!.error).toMatch(/provide requirement text/i);
	});
});

describe('batch actions against the mock endpoint', () => {
	it('analyze aggregates scores across the submitted requirements', async () => {
		const result = await runAction(batchActions.analyze, {
			requirements: '1. The system shall respond quickly.\n2. The system shall log events.'
		});

		expect(result.success).toBe(true);
		expect(result.results!).toHaveLength(2);
		expect(result.results![0].result.score).toBe(55);
		expect(result.totalRequirements).toBe(2);
		expect(result.aggregateScore).toBe(55);
		expect(result.totalAmbiguities).toBe(2);
	});

	it('moscow cycles priorities over the submitted requirements', async () => {
		const result = await runAction(batchActions.moscow, {
			requirements: 'The system shall log in users.\nThe system shall export data.'
		});

		expect(result.success).toBe(true);
		expect(result.moscow!.map((m: { priority: string }) => m.priority)).toEqual(['Must', 'Should']);
	});

	it('estimation returns story points per requirement', async () => {
		const result = await runAction(batchActions.estimation, {
			requirements: 'The system shall back up data nightly.'
		});

		expect(result.success).toBe(true);
		expect(result.estimation![0].storyPoints).toBe(3);
	});

	it('contradictions returns an empty list when the mock reports none', async () => {
		const result = await runAction(batchActions.contradictions, {
			requirements: 'The system shall log events.'
		});

		expect(result.success).toBe(true);
		expect(result.contradictions!).toEqual([]);
	});

	it('fails with 400 when no input is provided', async () => {
		const result = await runAction(batchActions.analyze, { requirements: '' });
		expect(result.status).toBe(400);
	});

	it('survives a line-numbered list format', async () => {
		const result = await runAction(batchActions.analyze, {
			requirements: '1. The system shall respond quickly.\n2. The system shall log events.'
		});

		expect(result.results![1].requirement).toBe('The system shall log events.');
	});
});
