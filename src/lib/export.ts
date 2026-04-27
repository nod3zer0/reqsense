import type { BatchItem } from './types';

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
