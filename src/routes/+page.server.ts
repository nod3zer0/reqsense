import { env } from '$env/dynamic/private';
import { fail } from '@sveltejs/kit';
import type { Action, Actions } from '@sveltejs/kit';
import {
	callChatCompletion,
	getAnalyzerConfig,
	normalizeResult,
	parseJsonLike
} from '$lib/server/ai';

const SYSTEM_PROMPT =
	"You are a professional Requirements Engineer. Analyze the following requirement for Ambiguity, Consistency, and Traceability based on IEEE standards. Return a JSON object with 'score', 'ambiguities' (array of objects with 'issue' and 'suggestion'), 'consistency' (string), 'traceability' (string), and an optional 'rewriteSuggestion' (string) if the score is below 80.";

const REQUEST_TIMEOUT_MS = 45_000;

const analyze: Action = async ({ request, fetch }) => {
	const formData = await request.formData();
	const requirement = String(formData.get('requirement') ?? '').trim();

	if (!requirement) {
		return fail(400, {
			error: 'Please provide requirement text before running analysis.',
			requirement
		});
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, {
			error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.',
			requirement
		});
	}

	const threshold = Number(formData.get('threshold') ?? config.rewriteThreshold);
	const baseSystemPrompt = env.CERIT_SC_SYSTEM_PROMPT?.trim() || SYSTEM_PROMPT;
	const dynamicSystemPrompt = baseSystemPrompt.replace('below 65', `below ${threshold}`);

	const result = await callChatCompletion({
		fetchFn: fetch,
		config,
		systemPrompt: dynamicSystemPrompt,
		userContent: requirement,
		timeoutMs: REQUEST_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Analyzer timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s. Try a shorter requirement or retry.`,
				requirement
			});
		}
		console.error('[analyze] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, {
			error: `Analyzer endpoint failed with ${result.status}. Check CERIT_SC_API_URL (expected Chat Completions endpoint) and model availability.`,
			requirement
		});
	}

	const normalized = normalizeResult(parseJsonLike(result.content), threshold);

	return {
		success: true,
		requirement,
		result: normalized
	};
};

export const actions = {
	analyze
} satisfies Actions;
