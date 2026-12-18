#!/usr/bin/env node
/**
 * Mock OpenAI-compatible Chat Completions endpoint for local development,
 * tests and UI screenshots. No network calls, no API keys required.
 *
 * Start it with:
 *
 *   node scripts/mock-llm.mjs [port]
 *
 * Then point ReqSense at it, e.g. in `.env`:
 *
 *   OPENAI_API_URL=http://127.0.0.1:8899
 *   OPENAI_API_KEY=mock-key
 *   OPENAI_MODEL=mock-model
 *
 * The mock answers every /v1/chat/completions request with canned JSON that
 * matches the schemas ReqSense expects (analysis, generation, classification,
 * test cases, EARS, contradictions, MoSCoW, estimation). The requirements
 * echoed back are the ones from the request, so the UI always shows the text
 * that was submitted — no third-party or real-world requirement corpora are
 * involved.
 */

import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 8899);

const json = (body) => JSON.stringify(body, null, 2);

const completion = (content) => ({
	id: `chatcmpl-mock-${Date.now()}`,
	object: 'chat.completion',
	created: Math.floor(Date.now() / 1000),
	model: 'mock-model',
	choices: [
		{
			index: 0,
			message: { role: 'assistant', content: JSON.stringify(content) },
			finish_reason: 'stop'
		}
	],
	usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
});

const analysisFor = (text) => ({
	requirement: text,
	score: 55,
	ambiguities: [
		{
			issue: "vague qualifier 'efficiently' (mock)",
			suggestion: 'Replace with a measurable target, e.g. a response time or throughput.'
		}
	],
	consistency: 'No conflict with the other requirements in the input (mock response).',
	traceability: 'No upstream stakeholder need is referenced (mock response).',
	rewriteSuggestion: 'The system shall process each request within 2 seconds (mock rewrite).'
});

const generatedFor = (text) => [
	{
		id: 'FR-01',
		text: 'The system shall provide the capability described in the stakeholder input (mock).',
		rationale: `Derived from the first ${Math.min(60, text.length)} characters of the submitted input.`
	},
	{
		id: 'FR-02',
		text: 'The system shall log all user-triggered actions (mock).',
		rationale: 'Derived from the general intent of the submitted input.'
	}
];

const classificationsFor = (text) => [
	{
		sourceId: '',
		requirement: text,
		type: 'FR',
		subcategory: '',
		rationale: 'Describes a concrete behaviour (mock response).'
	},
	{
		sourceId: '',
		requirement: text,
		type: 'NFR',
		subcategory: 'Performance',
		rationale: 'Imposes a response-time constraint (mock response).'
	}
];

const testCasesFor = (text) => [
	{
		requirement: text,
		scenarios: [
			{
				name: 'Happy path (mock)',
				given: ['the system is running'],
				when: ['a valid request is submitted'],
				then: ['the system performs the requested action', 'the result is reported to the user']
			},
			{
				name: 'Rejected input (mock)',
				given: ['the system is running'],
				when: ['an invalid request is submitted'],
				then: ['the system rejects the request', 'an error message is displayed']
			}
		]
	}
];

const earsFor = (text) => [
	{
		requirement: text,
		pattern: 'Ubiquitous',
		isCompliant: true,
		feedback: 'Matches the Ubiquitous pattern (mock response).'
	}
];

const contradictionsFor = (lines) =>
	lines.length >= 2
		? [
				{
					requirement1: lines[0],
					requirement2: lines[1],
					explanation: 'Mock conflict between the first two submitted requirements.'
				}
			]
		: [];

const moscowFor = (lines) =>
	lines.slice(0, 4).map((line, i) => ({
		requirement: line,
		priority: ['Must', 'Should', 'Could', "Won't"][i % 4],
		justification: 'Mock justification based on order of submission.'
	}));

const estimationFor = (lines) =>
	lines.map((line, i) => ({
		requirement: line,
		storyPoints: [1, 2, 3, 5][i % 4],
		justification: 'Mock estimate based on the mock response schedule.'
	}));

const splitLines = (text) =>
	String(text)
		.split('\n')
		.map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim())
		.filter(Boolean);

const server = createServer((req, res) => {
	if (req.method === 'GET' && (req.url === '/' || req.url === '/health')) {
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(json({ ok: true, mock: 'reqsense-mock-llm' }));
		return;
	}

	if (req.method !== 'POST' || !/\/chat\/completions\/?$/.test(req.url ?? '')) {
		res.writeHead(404, { 'Content-Type': 'application/json' });
		res.end(json({ error: { message: 'Not found — POST /v1/chat/completions only' } }));
		return;
	}

	let raw = '';
	req.on('data', (chunk) => (raw += chunk));
	req.on('end', () => {
		let userContent = '';
		try {
			const body = JSON.parse(raw);
			userContent = body.messages?.find((m) => m.role === 'user')?.content ?? '';
		} catch {
			res.writeHead(400, { 'Content-Type': 'application/json' });
			res.end(json({ error: { message: 'Invalid JSON body' } }));
			return;
		}

		const lines = splitLines(userContent);
		const first = lines[0] ?? userContent;
		let content;

		if (userContent.includes('shall') && lines.length > 1) {
			// Batch-style multi-line input: prefer a per-line payload shape.
			content = { requirements: lines.map(analysisFor) };
		} else if (/stakeholder input/i.test(userContent) || !/shall/i.test(userContent)) {
			content = { requirements: generatedFor(userContent) };
		} else {
			content = { requirements: [analysisFor(userContent)] };
		}

		// The prompts ask for different top-level keys per operation; provide
		// every shape so the mock stays operation-agnostic.
		content.testCaseSets = testCasesFor(first);
		content.classifications = classificationsFor(first);
		content.earsAnalysis = earsFor(first);
		content.contradictions = contradictionsFor(lines);
		content.prioritization = moscowFor(lines);
		content.estimations = estimationFor(lines);

		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify(completion(content)));
	});
});

server.listen(port, '127.0.0.1', () => {
	console.log(`[mock-llm] listening on http://127.0.0.1:${port} (POST /v1/chat/completions)`);
});
