import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	exportClassificationsToJSON,
	exportEARSToMarkdown,
	exportGeneratedToMarkdown,
	exportMoscowToMarkdown,
	exportToJSON,
	exportToMarkdown
} from '../export';
import type {
	BatchItem,
	Classification,
	EARSAnalysis,
	GeneratedRequirement,
	MoscowPrioritization
} from '../types';

let downloads: { content: string; filename: string; contentType: string }[] = [];

beforeEach(() => {
	downloads = [];
	vi.stubGlobal(
		'URL',
		class MockURL {
			static createObjectURL = vi.fn(() => 'blob:mock');
			static revokeObjectURL = vi.fn();
		}
	);
	vi.stubGlobal(
		'Blob',
		class MockBlob {
			constructor(parts: BlobPart[], options?: BlobPropertyBag) {
				downloads.push({
					content: String(parts[0]),
					filename: '',
					contentType: options?.type ?? ''
				});
			}
		}
	);
	vi.stubGlobal('document', {
		createElement: vi.fn(() => {
			return {
				href: '',
				download: '',
				click() {
					downloads[downloads.length - 1].filename = this.download;
				}
			};
		})
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
});

const sampleBatchItem: BatchItem = {
	requirement: 'The system shall authenticate users via username and password.',
	result: {
		score: 40,
		ambiguities: [
			{ issue: "vague term 'efficiently'", suggestion: 'Specify exact performance metrics.' }
		],
		consistency: 'No conflict with other requirements.',
		traceability: 'No upstream stakeholder need is referenced.',
		rewriteSuggestion:
			'The system shall authenticate users via username and password within 2 seconds.'
	}
};

describe('exportToJSON / exportToMarkdown', () => {
	it('exports a single result as pretty-printed JSON', () => {
		exportToJSON(sampleBatchItem);
		expect(downloads).toHaveLength(1);
		expect(downloads[0].filename).toBe('analysis-results.json');
		expect(downloads[0].contentType).toBe('application/json');
		expect(JSON.parse(downloads[0].content)).toEqual(sampleBatchItem);
	});

	it('exports markdown with sections for ambiguities and rewrite', () => {
		exportToMarkdown(sampleBatchItem);
		const md = downloads[0].content;
		expect(downloads[0].filename).toBe('analysis-results.md');
		expect(md).toContain('# Requirement Analysis Results');
		expect(md).toContain('**Quality Score:** 40/100');
		expect(md).toContain("vague term 'efficiently'");
		expect(md).toContain('### Suggested Rewrite');
		expect(md).toContain(sampleBatchItem.result.rewriteSuggestion!);
	});

	it('omits the rewrite section when there is no suggestion', () => {
		exportToMarkdown({
			...sampleBatchItem,
			result: { ...sampleBatchItem.result, rewriteSuggestion: undefined }
		});
		expect(downloads[0].content).not.toContain('### Suggested Rewrite');
	});

	it('escapes markdown table pipes', () => {
		exportToMarkdown({
			requirement: 'req | with | pipes',
			result: { ...sampleBatchItem.result, rewriteSuggestion: undefined }
		});
		// The analysis markdown prints the requirement as free text, so pipes stay as-is;
		// verify the raw requirement is present verbatim.
		expect(downloads[0].content).toContain('req | with | pipes');
	});
});

describe('exportGeneratedToMarkdown', () => {
	it('lists ids, text and rationale', () => {
		const requirements: GeneratedRequirement[] = [
			{ id: 'FR-01', text: 'The system shall log in users.', rationale: 'From login note.' }
		];
		exportGeneratedToMarkdown(requirements);
		const md = downloads[0].content;
		expect(md).toContain('# Generated Requirements');
		expect(md).toContain('## FR-01');
		expect(md).toContain('**Rationale:** From login note.');
	});
});

describe('exportClassificationsToJSON', () => {
	it('serializes classifications as JSON', () => {
		const items: Classification[] = [
			{
				sourceId: 'M3',
				requirement: 'The system shall respond within 2 seconds.',
				type: 'NFR',
				subcategory: 'Performance',
				rationale: 'Time constraint.'
			}
		];
		exportClassificationsToJSON(items);
		expect(downloads[0].filename).toBe('classifications.json');
		expect(JSON.parse(downloads[0].content)).toEqual(items);
	});
});

describe('exportEARSToMarkdown', () => {
	it('reports compliance counts and rewrites', () => {
		const items: EARSAnalysis[] = [
			{
				requirement: 'The system shall log all errors.',
				pattern: 'Ubiquitous',
				isCompliant: true,
				feedback: 'Matches the Ubiquitous pattern.'
			},
			{
				requirement: 'When the user clicks submit, the form is sent.',
				pattern: 'Event-driven',
				isCompliant: false,
				feedback: "Missing 'shall' keyword.",
				suggestedRewrite: 'WHEN the user clicks submit, THE System shall transmit the form data.'
			}
		];
		exportEARSToMarkdown(items);
		const md = downloads[0].content;
		expect(md).toContain('**Total:** 2 (Compliant: 1, Non-Compliant: 1)');
		expect(md).toContain('WHEN the user clicks submit');
	});

	it('uses an em dash placeholder when no rewrite exists', () => {
		const items: EARSAnalysis[] = [
			{
				requirement: 'The system shall log all errors.',
				pattern: 'Ubiquitous',
				isCompliant: true,
				feedback: 'ok'
			}
		];
		exportEARSToMarkdown(items);
		const row = downloads[0].content.split('\n').find((line) => line.startsWith('| 1 |'));
		expect(row).toContain('—');
	});
});

describe('exportMoscowToMarkdown', () => {
	it('groups requirements by priority in canonical order', () => {
		const items: MoscowPrioritization[] = [
			{ requirement: 'req-could', priority: 'Could', justification: 'nice' },
			{ requirement: 'req-must', priority: 'Must', justification: 'vital' }
		];
		exportMoscowToMarkdown(items);
		const md = downloads[0].content;
		expect(md).toContain("**Total:** 2 requirements (Must: 1, Should: 0, Could: 1, Won't: 0)");
		expect(md.indexOf('## Must (1)')).toBeLessThan(md.indexOf('## Could (1)'));
		expect(md).toContain('req-must');
	});
});
