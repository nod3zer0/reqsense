export type AmbiguityIssue = {
	issue: string;
	suggestion: string;
};

export type AnalysisResult = {
	score: number;
	ambiguities: AmbiguityIssue[];
	consistency: string;
	traceability: string;
	rewriteSuggestion?: string;
};

export type BatchItem = {
	requirement: string;
	result: AnalysisResult;
};

export type GeneratedRequirement = {
	id: string;
	text: string;
	rationale: string;
};
