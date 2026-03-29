import { env } from '$env/dynamic/private';
import { fail } from '@sveltejs/kit';
import type { Action, Actions } from '@sveltejs/kit';

type AnalysisResult = {
	score: number;
	ambiguities: string[];
	consistency: string;
	traceability: string;
};

const SYSTEM_PROMPT =
	"You are a professional Requirements Engineer. Analyze the following requirement for Ambiguity, Consistency, and Traceability based on IEEE standards. Return a JSON object with 'score', 'ambiguities' (array), 'consistency' (string), and 'traceability' (string).";

const REQUEST_TIMEOUT_MS = 45_000;

const resolveChatCompletionsEndpoint = (value: string): string => {
	const endpoint = value.trim().replace(/\/+$/, '');

	if (/\/chat\/completions$/i.test(endpoint)) return endpoint;
	if (/\/v1$/i.test(endpoint)) return `${endpoint}/chat/completions`;
	if (/\/v1\//i.test(endpoint)) return endpoint;

	return `${endpoint}/v1/chat/completions`;
};

const parseJsonLike = (value: unknown): unknown => {
	if (typeof value !== 'string') return value;

	const content = value.trim();
	if (!content) return {};

	try {
		return JSON.parse(content);
	} catch {
		const fenced = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
		if (fenced?.[1]) {
			try {
				return JSON.parse(fenced[1]);
			} catch {
				return {};
			}
		}
		return {};
	}
};

const normalizeResult = (value: unknown): AnalysisResult => {
	const input = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawScore = Number(input.score);
	const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;

	const ambiguities = Array.isArray(input.ambiguities)
		? input.ambiguities.map((item) => String(item)).filter(Boolean)
		: [];

	const consistency = typeof input.consistency === 'string' ? input.consistency : 'No consistency feedback returned.';
	const traceability = typeof input.traceability === 'string' ? input.traceability : 'No traceability feedback returned.';

	return {
		score,
		ambiguities,
		consistency,
		traceability
	};
};

const analyze: Action = async ({ request, fetch }) => {
	const formData = await request.formData();
	const requirement = String(formData.get('requirement') ?? '').trim();

	if (!requirement) {
		return fail(400, {
			error: 'Please provide requirement text before running analysis.',
			requirement
		});
	}

	const endpoint = env.CERIT_SC_API_URL ?? env.OPENAI_API_URL;
	const apiKey = env.CERIT_SC_API_KEY ?? env.OPENAI_API_KEY;
	const model = env.CERIT_SC_MODEL ?? env.OPENAI_MODEL ?? 'gpt-4o-mini';
	const debug = (env.CERIT_SC_DEBUG ?? '').toLowerCase() === 'true';
	const systemPrompt = env.CERIT_SC_SYSTEM_PROMPT?.trim() || SYSTEM_PROMPT;

	if (!endpoint || !apiKey) {
		return fail(500, {
			error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.',
			requirement
		});
	}

	const targetEndpoint = resolveChatCompletionsEndpoint(endpoint);

	if (debug) {
		console.info('[analyze] request init', {
			endpoint: targetEndpoint,
			model,
			timeoutMs: REQUEST_TIMEOUT_MS,
			requirementLength: requirement.length
		});
	}

	try {
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

		const response = await fetch(targetEndpoint, {
			method: 'POST',
			signal: controller.signal,
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${apiKey}`
			},
			body: JSON.stringify({
				model,
				temperature: 0.2,
				stream: false,
				response_format: { type: 'json_object' },
				messages: [
					{ role: 'system', content: systemPrompt },
					{ role: 'user', content: requirement }
				]
			})
		}).finally(() => {
			clearTimeout(timeout);
		});

		if (!response.ok) {
			const failureBody = await response.text();

			console.error('[analyze] upstream error', {
				status: response.status,
				endpoint: targetEndpoint,
				bodyPreview: failureBody.slice(0, 500)
			});

			return fail(502, {
				error: `Analyzer endpoint failed with ${response.status}. Check CERIT_SC_API_URL (expected Chat Completions endpoint) and model availability.`,
				requirement
			});
		}

		const payload = (await response.json()) as Record<string, unknown>;
		const choice = Array.isArray(payload.choices)
			? (payload.choices[0] as Record<string, unknown> | undefined)
			: undefined;
		const message = (choice?.message ?? null) as Record<string, unknown> | null;
		const content = message?.content ?? payload;

		const normalized = normalizeResult(parseJsonLike(content));

		return {
			success: true,
			requirement,
			result: normalized
		};
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			console.error('[analyze] timeout', {
				endpoint: targetEndpoint,
				timeoutMs: REQUEST_TIMEOUT_MS
			});

			return fail(504, {
				error: `Analyzer timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s. Try a shorter requirement or retry.`,
				requirement
			});
		}

		console.error('[analyze] unexpected error', {
			endpoint: targetEndpoint,
			error
		});

		return fail(500, {
			error: 'Unexpected error while analyzing requirement text.',
			requirement
		});
	}
};

export const actions = {
	analyze
} satisfies Actions;
