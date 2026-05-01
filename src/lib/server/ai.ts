import { env } from '$env/dynamic/private';
import type { AnalysisResult, AmbiguityIssue } from '$lib/types';

export type { AnalysisResult, AmbiguityIssue };

export type AnalyzerConfig = {
	endpoint: string;
	apiKey: string;
	model: string;
	rewriteThreshold: number;
};

export const getAnalyzerConfig = (): AnalyzerConfig | null => {
	const endpoint = env.CERIT_SC_API_URL ?? env.OPENAI_API_URL;
	const apiKey = env.CERIT_SC_API_KEY ?? env.OPENAI_API_KEY;
	const model = env.CERIT_SC_MODEL ?? env.OPENAI_MODEL ?? 'gpt-4o-mini';
	const rewriteThreshold = Number(env.REWRITE_THRESHOLD ?? '65');

	if (!endpoint || !apiKey) return null;
	return { endpoint, apiKey, model, rewriteThreshold };
};

export const resolveChatCompletionsEndpoint = (value: string): string => {
	const endpoint = value.trim().replace(/\/+$/, '');
	if (/\/chat\/completions$/i.test(endpoint)) return endpoint;
	if (/\/v1$/i.test(endpoint)) return `${endpoint}/chat/completions`;
	if (/\/v1\//i.test(endpoint)) return endpoint;
	return `${endpoint}/v1/chat/completions`;
};

export const parseJsonLike = (value: unknown): unknown => {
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

export const normalizeResult = (value: unknown): AnalysisResult => {
	const input = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawScore = Number(input.score);
	const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;

	const ambiguities = Array.isArray(input.ambiguities)
		? input.ambiguities
				.map((item) => {
					if (typeof item === 'string') {
						return { issue: item, suggestion: 'No suggestion provided.' };
					}
					const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
					return {
						issue: String(obj.issue ?? obj.ambiguity ?? 'Unknown ambiguity'),
						suggestion: String(obj.suggestion ?? 'No suggestion provided.')
					};
				})
				.filter((a) => a.issue)
		: [];

	const consistency =
		typeof input.consistency === 'string' ? input.consistency : 'No consistency feedback returned.';
	const traceability =
		typeof input.traceability === 'string'
			? input.traceability
			: 'No traceability feedback returned.';

	const rewriteSuggestion =
		typeof input.rewriteSuggestion === 'string' && input.rewriteSuggestion.trim()
			? input.rewriteSuggestion
			: undefined;

	return { score, ambiguities, consistency, traceability, rewriteSuggestion };
};

export type ChatCompletionOptions = {
	fetchFn: typeof fetch;
	config: AnalyzerConfig;
	systemPrompt: string;
	userContent: string;
	timeoutMs: number;
	jsonResponseFormat?: boolean;
	maxTokens?: number;
};

export type ChatCompletionResult =
	| { ok: true; content: unknown }
	| { ok: false; kind: 'upstream'; status: number; bodyPreview: string }
	| { ok: false; kind: 'timeout' }
	| { ok: false; kind: 'length' };

const attemptChatCompletion = async (
	opts: ChatCompletionOptions
): Promise<ChatCompletionResult> => {
	const { fetchFn, config, systemPrompt, userContent, timeoutMs, jsonResponseFormat, maxTokens } =
		opts;
	const targetEndpoint = resolveChatCompletionsEndpoint(config.endpoint);

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);

	try {
		const response = await fetchFn(targetEndpoint, {
			method: 'POST',
			signal: controller.signal,
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${config.apiKey}`
			},
			body: JSON.stringify({
				model: config.model,
				temperature: 0.2,
				stream: false,
				...(jsonResponseFormat ? { response_format: { type: 'json_object' } } : {}),
				...(maxTokens ? { max_tokens: maxTokens } : {}),
				messages: [
					{ role: 'system', content: systemPrompt },
					{ role: 'user', content: userContent }
				]
			})
		});

		if (!response.ok) {
			const bodyPreview = (await response.text()).slice(0, 500);
			return { ok: false, kind: 'upstream', status: response.status, bodyPreview };
		}

		const payload = (await response.json()) as Record<string, unknown>;
		const choice = Array.isArray(payload.choices)
			? (payload.choices[0] as Record<string, unknown> | undefined)
			: undefined;
		const message = (choice?.message ?? null) as Record<string, unknown> | null;
		const content = message?.content ?? payload;

		const finishReason = typeof choice?.finish_reason === 'string' ? choice.finish_reason : null;
		if (finishReason && finishReason !== 'stop') {
			console.warn('[ai] non-stop finish_reason', {
				finishReason,
				usage: payload.usage,
				maxTokens
			});
			if (finishReason === 'length' || finishReason === 'max_tokens') {
				return { ok: false, kind: 'length' };
			}
		}

		return { ok: true, content };
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			return { ok: false, kind: 'timeout' };
		}
		throw error;
	} finally {
		clearTimeout(timeout);
	}
};

const isTransientFailure = (result: ChatCompletionResult): boolean => {
	if (result.ok) return false;
	if (result.kind === 'timeout') return true;
	if (result.kind === 'upstream' && result.status >= 500) return true;
	return false;
};

export const callChatCompletion = async (
	opts: ChatCompletionOptions
): Promise<ChatCompletionResult> => {
	const first = await attemptChatCompletion(opts);
	if (!isTransientFailure(first)) return first;

	console.warn('[ai] transient failure, retrying once', {
		kind: first.ok ? 'ok' : first.kind,
		status: !first.ok && first.kind === 'upstream' ? first.status : undefined
	});
	return await attemptChatCompletion(opts);
};
