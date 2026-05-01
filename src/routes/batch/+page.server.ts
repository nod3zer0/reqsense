import { fail } from '@sveltejs/kit';
import type { Action, Actions } from '@sveltejs/kit';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
	callChatCompletion,
	getAnalyzerConfig,
	normalizeResult,
	parseJsonLike,
	type AnalysisResult
} from '$lib/server/ai';
import {
	ANALYZE_PROMPT,
	CLASSIFY_PROMPT,
	CONTRADICTIONS_PROMPT,
	EARS_PROMPT,
	GENERATE_PROMPT,
	TESTCASES_PROMPT,
	MOSCOW_PROMPT,
	ESTIMATION_PROMPT
} from '$lib/server/prompts';
import type {
	Classification,
	EARSAnalysis,
	GeneratedRequirement,
	TestCaseSet,
	ContradictionPair,
	MoscowPrioritization,
	MoscowPriority,
	EffortEstimation
} from '$lib/types';

type BatchItem = {
	requirement: string;
	result: AnalysisResult;
};

const ANALYZE_TIMEOUT_MS = 120_000;
const GENERATE_TIMEOUT_MS = 120_000;
const TESTCASES_TIMEOUT_MS = 180_000;
const CLASSIFY_TIMEOUT_MS = 120_000;
const EARS_TIMEOUT_MS = 120_000;
const CONTRADICTIONS_TIMEOUT_MS = 120_000;
const MOSCOW_TIMEOUT_MS = 120_000;
const ESTIMATION_TIMEOUT_MS = 120_000;

const normalizeClassification = (value: unknown): Classification => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawType = typeof obj.type === 'string' ? obj.type.trim().toUpperCase() : '';
	const type: Classification['type'] = rawType === 'NFR' ? 'NFR' : 'FR';
	return {
		sourceId: typeof obj.sourceId === 'string' ? obj.sourceId.trim() : '',
		requirement:
			typeof obj.requirement === 'string' ? obj.requirement.trim() : 'Unknown requirement',
		type,
		subcategory:
			type === 'NFR' && typeof obj.subcategory === 'string' ? obj.subcategory.trim() : '',
		rationale: typeof obj.rationale === 'string' ? obj.rationale.trim() : ''
	};
};

const toStringArray = (value: unknown): string[] =>
	Array.isArray(value) ? value.map((v) => String(v)).filter(Boolean) : [];

const normalizeTestCaseSet = (value: unknown): TestCaseSet => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawScenarios = Array.isArray(obj.scenarios) ? obj.scenarios : [];
	return {
		requirement:
			typeof obj.requirement === 'string' ? obj.requirement.trim() : 'Unknown requirement',
		scenarios: rawScenarios.map((s) => {
			const scenario = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
			return {
				name: typeof scenario.name === 'string' ? scenario.name.trim() : 'Unnamed scenario',
				given: toStringArray(scenario.given),
				when: toStringArray(scenario.when),
				then: toStringArray(scenario.then)
			};
		})
	};
};

const extractTextFromFile = async (file: File): Promise<string> => {
	if (file.name.endsWith('.pdf')) {
		const data = new Uint8Array(await file.arrayBuffer());
		const doc = await getDocument({ data, useSystemFonts: true }).promise;
		const pages: string[] = [];
		for (let i = 1; i <= doc.numPages; i++) {
			const page = await doc.getPage(i);
			const content = await page.getTextContent();
			const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
			pages.push(text);
		}
		return pages.join('\n');
	}
	return await file.text();
};

const collectInputText = async (formData: FormData, textFieldName: string): Promise<string> => {
	const file = formData.get('file') as File | null;
	const textInput = String(formData.get(textFieldName) ?? '').trim();

	if (file && file.size > 0) {
		return await extractTextFromFile(file);
	}
	return textInput;
};

const normalizeGenerated = (value: unknown, index: number): GeneratedRequirement => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const fallbackId = `FR-${String(index + 1).padStart(2, '0')}`;
	return {
		id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallbackId,
		text: typeof obj.text === 'string' ? obj.text.trim() : 'Unknown requirement',
		rationale: typeof obj.rationale === 'string' ? obj.rationale.trim() : ''
	};
};

const normalizeEARS = (value: unknown): EARSAnalysis => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const pattern = typeof obj.pattern === 'string' ? obj.pattern : 'Invalid';
	const validPatterns: EARSAnalysis['pattern'][] = [
		'Ubiquitous',
		'Event-driven',
		'Unwanted',
		'State-driven',
		'Optional',
		'Complex',
		'Invalid'
	];
	return {
		requirement:
			typeof obj.requirement === 'string' ? obj.requirement.trim() : 'Unknown requirement',
		pattern: validPatterns.includes(pattern as EARSAnalysis['pattern'])
			? (pattern as EARSAnalysis['pattern'])
			: 'Invalid',
		isCompliant: typeof obj.isCompliant === 'boolean' ? obj.isCompliant : false,
		feedback: typeof obj.feedback === 'string' ? obj.feedback.trim() : '',
		suggestedRewrite:
			typeof obj.suggestedRewrite === 'string' ? obj.suggestedRewrite.trim() : undefined
	};
};

const normalizeContradiction = (value: unknown): ContradictionPair => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	return {
		requirement1:
			typeof obj.requirement1 === 'string' ? obj.requirement1.trim() : 'Unknown requirement',
		requirement2:
			typeof obj.requirement2 === 'string' ? obj.requirement2.trim() : 'Unknown requirement',
		explanation:
			typeof obj.explanation === 'string' ? obj.explanation.trim() : 'Unknown explanation'
	};
};

const normalizeMoscow = (value: unknown): MoscowPrioritization => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawPriority = typeof obj.priority === 'string' ? obj.priority.trim() : "Won't";
	const validPriorities = ['Must', 'Should', 'Could', "Won't"];
	const priority = validPriorities.includes(rawPriority)
		? (rawPriority as MoscowPriority)
		: "Won't";
	return {
		requirement:
			typeof obj.requirement === 'string' ? obj.requirement.trim() : 'Unknown requirement',
		priority,
		justification:
			typeof obj.justification === 'string' ? obj.justification.trim() : 'Unknown justification'
	};
};

const normalizeEstimation = (value: unknown): EffortEstimation => {
	const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const rawPoints = typeof obj.storyPoints === 'number' ? obj.storyPoints : 5;
	const validPoints = [1, 2, 3, 5, 8, 13, 21];
	const storyPoints = validPoints.includes(rawPoints) ? rawPoints : 5;
	return {
		requirement:
			typeof obj.requirement === 'string' ? obj.requirement.trim() : 'Unknown requirement',
		storyPoints,
		justification:
			typeof obj.justification === 'string' ? obj.justification.trim() : 'Unknown justification'
	};
};

const analyze: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/analyze] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: ANALYZE_PROMPT,
		userContent: rawText,
		timeoutMs: ANALYZE_TIMEOUT_MS
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Analysis timed out after ${Math.round(ANALYZE_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/analyze] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawRequirements = Array.isArray(parsed.requirements) ? parsed.requirements : [];

	if (rawRequirements.length === 0) {
		return fail(400, {
			error: 'The AI could not identify any requirements in the provided document.'
		});
	}

	const results: BatchItem[] = rawRequirements.map((item: unknown) => {
		const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
		return {
			requirement:
				typeof entry.requirement === 'string' ? entry.requirement : 'Unknown requirement',
			result: normalizeResult(entry)
		};
	});

	const scores = results.map((r) => r.result.score);
	const aggregateScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
	const totalAmbiguities = results.reduce((sum, r) => sum + r.result.ambiguities.length, 0);

	return {
		success: true,
		operation: 'analyze' as const,
		results,
		aggregateScore,
		totalRequirements: results.length,
		totalAmbiguities
	};
};

const generate: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'input');
	} catch (err) {
		console.error('[batch/generate] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste stakeholder input.' });
	}

	if (rawText.length < 20) {
		return fail(400, {
			error: 'Input is too short to generate meaningful requirements.'
		});
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: GENERATE_PROMPT,
		userContent: rawText,
		timeoutMs: GENERATE_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Generation timed out after ${Math.round(GENERATE_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/generate] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawRequirements = Array.isArray(parsed.requirements) ? parsed.requirements : [];

	if (rawRequirements.length === 0) {
		return fail(400, {
			error: 'The AI could not derive any requirements from the provided document.'
		});
	}

	const requirements: GeneratedRequirement[] = rawRequirements.map((item, i) =>
		normalizeGenerated(item, i)
	);

	return {
		success: true,
		operation: 'generate' as const,
		requirements
	};
};

const testcases: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/testcases] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: TESTCASES_PROMPT,
		userContent: rawText,
		timeoutMs: TESTCASES_TIMEOUT_MS,
		jsonResponseFormat: true,
		maxTokens: 16000
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Test case generation timed out after ${Math.round(TESTCASES_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/testcases] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawSets = Array.isArray(parsed.testCaseSets) ? parsed.testCaseSets : [];

	if (rawSets.length === 0) {
		return fail(400, {
			error: 'The AI did not return any test cases for the provided document.'
		});
	}

	const testCaseSets: TestCaseSet[] = rawSets.map(normalizeTestCaseSet);

	return {
		success: true,
		operation: 'testcases' as const,
		testCaseSets
	};
};

const classify: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/classify] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: CLASSIFY_PROMPT,
		userContent: rawText,
		timeoutMs: CLASSIFY_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Classification timed out after ${Math.round(CLASSIFY_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/classify] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawClassifications = Array.isArray(parsed.classifications) ? parsed.classifications : [];

	if (rawClassifications.length === 0) {
		return fail(400, {
			error: 'The AI did not return any classification for the provided document.'
		});
	}

	const classifications: Classification[] = rawClassifications.map(normalizeClassification);

	return {
		success: true,
		operation: 'classify' as const,
		classifications
	};
};

const ears: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/ears] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: EARS_PROMPT,
		userContent: rawText,
		timeoutMs: EARS_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `EARS compliance check timed out after ${Math.round(EARS_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/ears] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawAnalysis = Array.isArray(parsed.earsAnalysis) ? parsed.earsAnalysis : [];

	if (rawAnalysis.length === 0) {
		return fail(400, {
			error: 'The AI did not return any EARS analysis for the provided document.'
		});
	}

	const earsAnalysis: EARSAnalysis[] = rawAnalysis.map(normalizeEARS);

	return {
		success: true,
		operation: 'ears' as const,
		earsAnalysis
	};
};

const contradictions: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/contradictions] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: CONTRADICTIONS_PROMPT,
		userContent: rawText,
		timeoutMs: CONTRADICTIONS_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Contradiction detection timed out after ${Math.round(CONTRADICTIONS_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/contradictions] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawContradictions = Array.isArray(parsed.contradictions) ? parsed.contradictions : [];

	const contradictionsPair: ContradictionPair[] = rawContradictions.map(normalizeContradiction);

	return {
		success: true,
		operation: 'contradictions' as const,
		contradictions: contradictionsPair
	};
};

const moscow: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/moscow] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: MOSCOW_PROMPT,
		userContent: rawText,
		timeoutMs: MOSCOW_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `MoSCoW prioritization timed out after ${Math.round(MOSCOW_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/moscow] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawPrioritization = Array.isArray(parsed.prioritization) ? parsed.prioritization : [];

	const prioritization: MoscowPrioritization[] = rawPrioritization.map(normalizeMoscow);

	return {
		success: true,
		operation: 'moscow' as const,
		moscow: prioritization
	};
};

const estimation: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();

	let rawText = '';
	try {
		rawText = await collectInputText(formData, 'requirements');
	} catch (err) {
		console.error('[batch/estimation] file parse error', err);
		return fail(400, {
			error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
		});
	}

	if (!rawText) {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: ESTIMATION_PROMPT,
		userContent: rawText,
		timeoutMs: ESTIMATION_TIMEOUT_MS,
		jsonResponseFormat: true
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Effort estimation timed out after ${Math.round(ESTIMATION_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		if (result.kind === 'length') {
			return fail(413, {
				error:
					'The document is too large and caused the AI to exceed its output length limit. Please split the document into smaller parts and try again.'
			});
		}
		console.error('[batch/estimation] upstream error', {
			status: result.status,
			bodyPreview: result.bodyPreview
		});
		return fail(502, { error: `Analyzer endpoint failed with ${result.status}.` });
	}

	const parsed = parseJsonLike(result.content) as Record<string, unknown>;
	const rawEstimations = Array.isArray(parsed.estimations) ? parsed.estimations : [];

	const estimations: EffortEstimation[] = rawEstimations.map(normalizeEstimation);

	return {
		success: true,
		operation: 'estimation' as const,
		estimation: estimations
	};
};

export const actions = {
	analyze,
	generate,
	testcases,
	classify,
	ears,
	contradictions,
	moscow,
	estimation
} satisfies Actions;
