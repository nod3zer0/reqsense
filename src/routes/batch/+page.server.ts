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

type BatchItem = {
	requirement: string;
	result: AnalysisResult;
};

const BATCH_SYSTEM_PROMPT = `You are a professional Requirements Engineer. You will receive a document that contains software requirements.

Your task:
1. Identify ALL individual requirements in the document.
2. For each requirement, analyze it for Ambiguity, Consistency, and Traceability based on IEEE 29148 standards.
3. Return a JSON object with a "requirements" array. Each element must have:
   - "requirement" (string): the original requirement text
   - "score" (number 0-100): overall quality score
   - "ambiguities" (array of objects): identified ambiguity issues. Each object must have:
     - "issue" (string): the identified ambiguity issue
     - "suggestion" (string): a concrete suggestion on how to fix the ambiguity to make it a better requirement.
   - "consistency" (string): consistency feedback
   - "traceability" (string): traceability feedback
   - "rewriteSuggestion" (string, optional): if the score is below 80, provide a fully rewritten version of the requirement that addresses all identified issues and follows best practices.

Return ONLY valid JSON. Example format:
{
  "requirements": [
    {
      "requirement": "The system shall...",
      "score": 75,
      "ambiguities": [
        { "issue": "vague term 'efficiently'", "suggestion": "Specify exact performance metrics, e.g., 'within 2 seconds'." }
      ],
      "consistency": "feedback",
      "traceability": "feedback"
    }
  ]
}`;

const REQUEST_TIMEOUT_MS = 120_000;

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

const batch: Action = async ({ request, fetch: fetchFn }) => {
	const formData = await request.formData();
	const file = formData.get('file') as File | null;
	const textInput = String(formData.get('requirements') ?? '').trim();

	let rawText = '';

	if (file && file.size > 0) {
		try {
			rawText = await extractTextFromFile(file);
		} catch (err) {
			console.error('[batch] file parse error', err);
			return fail(400, {
				error: `Failed to parse the uploaded file: ${err instanceof Error ? err.message : String(err)}`
			});
		}
	} else if (textInput) {
		rawText = textInput;
	} else {
		return fail(400, { error: 'Please upload a file or paste requirements text.' });
	}

	if (rawText.length < 10) {
		return fail(400, { error: 'The provided input is too short to contain requirements.' });
	}

	const config = getAnalyzerConfig();
	if (!config) {
		return fail(500, { error: 'Server is missing CERIT-SC/OpenAI endpoint configuration.' });
	}

	const threshold = Number(formData.get('threshold') ?? config.rewriteThreshold);
	const dynamicSystemPrompt = BATCH_SYSTEM_PROMPT.replace('below 65', `below ${threshold}`);

	const result = await callChatCompletion({
		fetchFn,
		config,
		systemPrompt: dynamicSystemPrompt,
		userContent: rawText,
		timeoutMs: REQUEST_TIMEOUT_MS
	});

	if (!result.ok) {
		if (result.kind === 'timeout') {
			return fail(504, {
				error: `Analysis timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s. Try a shorter document.`
			});
		}
		console.error('[batch] upstream error', {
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
			result: normalizeResult(entry, threshold)
		};
	});

	const scores = results.map((r) => r.result.score);
	const aggregateScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
	const totalAmbiguities = results.reduce((sum, r) => sum + r.result.ambiguities.length, 0);

	return {
		success: true,
		results,
		aggregateScore,
		totalRequirements: results.length,
		totalAmbiguities
	};
};

export const actions = {
	batch
} satisfies Actions;
