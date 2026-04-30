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

export type GherkinScenario = {
	name: string;
	given: string[];
	when: string[];
	then: string[];
};

export type TestCaseSet = {
	requirement: string;
	scenarios: GherkinScenario[];
};

export type EARSAnalysis = {
	requirement: string;
	pattern: 'Ubiquitous' | 'Event-driven' | 'Unwanted Behavior' | 'State-driven' | 'Optional Feature' | 'Complex' | 'Invalid';
	isCompliant: boolean;
	feedback: string;
	suggestedRewrite?: string;
};

export type Operation = 'analyze' | 'generate' | 'testcases' | 'classify' | 'ears';

export type RequirementClass = 'FR' | 'NFR';

export type Classification = {
	requirement: string;
	type: RequirementClass;
	subcategory: string;
	rationale: string;
	sourceId: string;
};
