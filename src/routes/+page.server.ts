import { fail } from '@sveltejs/kit';
import type { Action, Actions } from '@sveltejs/kit';
import {
	callChatCompletion,
	getAnalyzerConfig,
	normalizeResult,
	parseJsonLike
} from '$lib/server/ai';
import { ANALYZE_PROMPT, GENERATE_PROMPT, withThreshold } from '$lib/server/prompts';
import type { GeneratedRequirement } from '$lib/types';

const ANALYZE_TIMEOUT_MS = 45_000;
const GENERATE_TIMEOUT_MS = 90_000;

const normalizeGenerated = (value: unknown, index: number): GeneratedRequirement => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const fallbackId = `FR-${String(index + 1).padStart(2, '0')}`;
	return {
		id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallbackId,
		text: typeof obj.text === 'string' ? obj.text.trim() : 'Unknown requirement',
		rationale: typeof obj.rationale === 'string' ? obj.rationale.trim() : ''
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

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, {
			error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.',
			requirement
		});
	}

	const threshold = Number(formData.get('threshold') ?? config.rewriteThreshold);

	const result = await callChatCompletion({
		fetchFn: fetch,
		config,
		systemPrompt: withThreshold(ANALYZE_PROMPT, threshold),
		userContent: requirement,
		timeoutMs: ANALYZE_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Analyzer timed out after ${Math.round(ANALYZE_TIMEOUT_MS / 1000)}s. Try a shorter requirement or retry.`,
				requirement
			});
		}
		console.error('[analyze] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, {
			error: `Analyzer endpoint failed with ${result.status}.`,
			requirement
		});
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawRequirements = Array.isArray(parsed.requirements) ? parsed.requirements : [];
	const first = (rawRequirements[0] ?? {}) as Record<string, unknown>;

	const normalized = normalizeResult(first, threshold);
	const echoed =
		typeof first.requirement === 'string' && first.requirement.trim()
			? first.requirement.trim()
			: requirement;

	return {
		success: true,
		operation: 'analyze' as const,
		requirement: echoed,
		result: normalized
	};
};

const generate: Action = async ({ request, fetch }) => {
	const formData = await request.formData();
	const input = String(formData.get('input') ?? '').trim();

	if (!input) {
		return fail(400, {
			error: 'Please provide stakeholder input before running generation.',
			input
		});
	}

	if (input.length < 20) {
		return fail(400, {
			error: 'Input is too short to generate meaningful requirements.',
			input
		});
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, {
			error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.',
			input
		});
	}

	const result = await callChatCompletion({
		fetchFn: fetch,
		config,
		systemPrompt: GENERATE_PROMPT,
		userContent: input,
		timeoutMs: GENERATE_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Generation timed out after ${Math.round(GENERATE_TIMEOUT_MS / 1000)}s. Try a shorter input.`,
				input
			});
		}
		console.error('[generate] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, {
			error: `Analyzer endpoint failed with ${result.status}.`,
			input
		});
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawRequirements = Array.isArray(parsed.requirements) ? parsed.requirements : [];

	if (rawRequirements.length === 0) {
		return fail(400, {
			error: 'The AI could not derive any requirements from the provided input.',
			input
		});
	}

	const requirements: GeneratedRequirement[] = rawRequirements.map((item, i) =>
		normalizeGenerated(item, i)
	);

	return {
		success: true,
		operation: 'generate' as const,
		input,
		requirements
	};
};

export const actions = {
	analyze,
	generate
} satisfies Actions;
