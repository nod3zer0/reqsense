import type {
	BatchItem,
	Classification,
	EARSAnalysis,
	GeneratedRequirement,
	TestCaseSet
} from './types';

export function downloadFile(content: string, filename: string, contentType: string) {
	const a = document.createElement('a');
	const file = new Blob([content], { type: contentType });
	a.href = URL.createObjectURL(file);
	a.download = filename;
	a.click();
	URL.revokeObjectURL(a.href);
}

export function exportToJSON(results: BatchItem | BatchItem[]) {
	const data = JSON.stringify(results, null, 2);
	downloadFile(data, 'analysis-results.json', 'application/json');
}

export function exportToMarkdown(results: BatchItem | BatchItem[]) {
	const items = Array.isArray(results) ? results : [results];
	let md = '# Requirement Analysis Results\n\n';
	
	items.forEach((item, index) => {
		md += `## Requirement ${items.length > 1 ? index + 1 : ''}\n\n`.trim() + '\n\n';
		md += `**Original:** ${item.requirement}\n\n`;
		md += `**Quality Score:** ${item.result.score}/100\n\n`;
		
		md += `### Ambiguity Issues\n`;
		if (item.result.ambiguities.length === 0) {
			md += `No significant ambiguity detected.\n\n`;
		} else {
			item.result.ambiguities.forEach(a => {
				md += `- **Issue:** ${a.issue}\n`;
				md += `  - **Suggestion:** ${a.suggestion}\n`;
			});
			md += `\n`;
		}
		
		md += `### Consistency\n${item.result.consistency}\n\n`;
		md += `### Traceability\n${item.result.traceability}\n\n`;
		
		if (item.result.rewriteSuggestion) {
			md += `### Suggested Rewrite\n${item.result.rewriteSuggestion}\n\n`;
		}
		
		md += '---\n\n';
	});
	
	downloadFile(md, 'analysis-results.md', 'text/markdown');
}

export function exportGeneratedToJSON(requirements: GeneratedRequirement[]) {
	const data = JSON.stringify(requirements, null, 2);
	downloadFile(data, 'generated-requirements.json', 'application/json');
}

export function exportGeneratedToMarkdown(requirements: GeneratedRequirement[]) {
	let md = '# Generated Requirements\n\n';
	requirements.forEach((req) => {
		md += `## ${req.id}\n\n`;
		md += `${req.text}\n\n`;
		if (req.rationale) {
			md += `**Rationale:** ${req.rationale}\n\n`;
		}
	});
	downloadFile(md, 'generated-requirements.md', 'text/markdown');
}

export function exportTestCasesToJSON(sets: TestCaseSet[]) {
	const data = JSON.stringify(sets, null, 2);
	downloadFile(data, 'test-cases.json', 'application/json');
}

export function exportClassificationsToJSON(items: Classification[]) {
	const data = JSON.stringify(items, null, 2);
	downloadFile(data, 'classifications.json', 'application/json');
}

export function exportClassificationsToMarkdown(items: Classification[]) {
	const frCount = items.filter((c) => c.type === 'FR').length;
	const nfrCount = items.filter((c) => c.type === 'NFR').length;
	const noId = items.filter((c) => !c.sourceId).length;

	let md = '# Requirement Classification\n\n';
	md += `**Total:** ${items.length} (FR: ${frCount}, NFR: ${nfrCount})\n\n`;
	md += `**Without source ID:** ${noId}\n\n`;
	md += `| # | Source ID | Type | Subcategory | Requirement | Rationale |\n`;
	md += `|---|-----------|------|-------------|-------------|-----------|\n`;
	items.forEach((c, i) => {
		const safeReq = c.requirement.replace(/\|/g, '\\|').replace(/\n/g, ' ');
		const safeRat = c.rationale.replace(/\|/g, '\\|').replace(/\n/g, ' ');
		md += `| ${i + 1} | ${c.sourceId || '—'} | ${c.type} | ${c.subcategory || '—'} | ${safeReq} | ${safeRat} |\n`;
	});
	downloadFile(md, 'classifications.md', 'text/markdown');
}

export function exportTestCasesToMarkdown(sets: TestCaseSet[]) {
	let md = '# Test Cases\n\n';
	sets.forEach((set, i) => {
		md += `## Requirement ${i + 1}\n\n`;
		md += `> ${set.requirement}\n\n`;
		if (set.scenarios.length === 0) {
			md += `_No scenarios generated._\n\n`;
		} else {
			set.scenarios.forEach((scenario) => {
				md += `### Scenario: ${scenario.name}\n\n`;
				scenario.given.forEach((s, gi) => {
					md += `- **${gi === 0 ? 'Given' : 'And'}** ${s}\n`;
				});
				scenario.when.forEach((s, wi) => {
					md += `- **${wi === 0 ? 'When' : 'And'}** ${s}\n`;
				});
				scenario.then.forEach((s, ti) => {
					md += `- **${ti === 0 ? 'Then' : 'And'}** ${s}\n`;
				});
				md += `\n`;
			});
		}
		md += `---\n\n`;
	});
	downloadFile(md, 'test-cases.md', 'text/markdown');
}

export function exportEARSToJSON(items: EARSAnalysis[]) {
	const data = JSON.stringify(items, null, 2);
	downloadFile(data, 'ears-analysis.json', 'application/json');
}

export function exportEARSToMarkdown(items: EARSAnalysis[]) {
	const compliantCount = items.filter((item) => item.isCompliant).length;

	let md = '# EARS Notation Compliance Analysis\n\n';
	md += `**Total:** ${items.length} (Compliant: ${compliantCount}, Non-Compliant: ${items.length - compliantCount})\n\n`;
	md += `| # | Pattern | Compliance | Requirement | Feedback | Suggested Rewrite |\n`;
	md += `|---|---------|------------|-------------|----------|-------------------|\n`;
	items.forEach((item, i) => {
		const safeReq = item.requirement.replace(/\|/g, '\\|').replace(/\n/g, ' ');
		const safeFeedback = item.feedback.replace(/\|/g, '\\|').replace(/\n/g, ' ');
		const safeRewrite = (item.suggestedRewrite || '—')
			.replace(/\|/g, '\\|')
			.replace(/\n/g, ' ');
		md += `| ${i + 1} | ${item.pattern} | ${item.isCompliant ? 'Compliant' : 'Non-Compliant'} | ${safeReq} | ${safeFeedback} | ${safeRewrite} |\n`;
	});
	downloadFile(md, 'ears-analysis.md', 'text/markdown');
}

