<script lang="ts">
	import { exportToJSON, exportToMarkdown } from '$lib/export';
	import AnalysisDetail from '$lib/components/AnalysisDetail.svelte';
	import ClassificationTable from '$lib/components/ClassificationTable.svelte';
	import EARSTable from '$lib/components/EARSTable.svelte';
	import GeneratedRequirementsList from '$lib/components/GeneratedRequirementsList.svelte';
	import OperationTabs from '$lib/components/OperationTabs.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import RequirementForm from '$lib/components/RequirementForm.svelte';
	import TestCaseSets from '$lib/components/TestCaseSets.svelte';
	import ThresholdSlider from '$lib/components/ThresholdSlider.svelte';
	import type {
		AnalysisResult,
		Classification,
		EARSAnalysis,
		GeneratedRequirement,
		Operation,
		TestCaseSet
	} from '$lib/types';

	type FormPayload = {
		success?: boolean;
		error?: string;
		operation?: Operation;
		// analyze + testcases + classify
		requirement?: string;
		result?: AnalysisResult;
		// generate
		input?: string;
		requirements?: GeneratedRequirement[];
		// testcases
		testCaseSets?: TestCaseSet[];
		// classify
		classifications?: Classification[];
		// ears
		earsAnalysis?: EARSAnalysis[];
	};

	let { form } = $props<{ form?: FormPayload }>();

	let operation = $state<Operation>('analyze');
	let phase = $state<'idle' | 'busy' | 'result' | 'error'>('idle');

	let requirement = $state('');
	let rewriteThreshold = $state(65);
	let generateInput = $state('');

	let actionPayload = $derived((form ?? null) as FormPayload | null);
	let analyzeResult = $derived(actionPayload?.result ?? null);
	let generatedRequirements = $derived(actionPayload?.requirements ?? []);
	let testCaseSets = $derived(actionPayload?.testCaseSets ?? []);
	let classifications = $derived(actionPayload?.classifications ?? []);
	let earsAnalysis = $derived(actionPayload?.earsAnalysis ?? []);
	let score = $derived(Math.max(0, Math.min(100, analyzeResult?.score ?? 0)));

	$effect(() => {
		if (!actionPayload) return;

		// Sync inputs back so they survive a refresh / failed submit
		if (phase !== 'busy') {
			if (typeof actionPayload.requirement === 'string') requirement = actionPayload.requirement;
			if (typeof actionPayload.input === 'string') generateInput = actionPayload.input;
		}

		// Keep the active tab consistent with the latest server response
		if (actionPayload.operation) operation = actionPayload.operation;

		if (actionPayload.success) {
			phase = 'result';
			return;
		}

		if (actionPayload.error) {
			phase = 'error';
		}
	});

	const handleSubmit = () => {
		phase = 'busy';
		form = null;
	};

	const handleValidationFail = () => {
		phase = 'error';
	};
</script>

<PageHeader
	title="Single Text"
	description="Paste a software requirement to assess its quality, or paste informal stakeholder input to generate formal IEEE 29148 requirements."
/>

<OperationTabs
	value={operation}
	available={['analyze', 'generate', 'testcases', 'classify', 'ears']}
	onChange={(op) => {
		operation = op;
		form = null;
		phase = 'idle';
	}}
/>

{#if operation === 'analyze'}
	<RequirementForm
		action="?/analyze"
		inputName="requirement"
		bind:value={requirement}
		label="Software requirement text"
		placeholder="Example: The system shall generate an invoice within 2 seconds after a confirmed payment and provide an auditable transaction ID."
		submitLabel="Analyze"
		busyLabel="Analyzing…"
		statusBusy="Analyzing requirement quality..."
		statusResult="Analysis complete"
		{phase}
		error={actionPayload?.error}
		onSubmit={handleSubmit}
		onValidationFail={handleValidationFail}
	>
		<ThresholdSlider bind:value={rewriteThreshold} />
	</RequirementForm>

	{#if analyzeResult}
		<section
			class="mt-4 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		>
			<div class="mb-4 flex flex-wrap items-center justify-between gap-4">
				<div class="flex flex-wrap items-end gap-2">
					<p class="m-0 text-[0.95rem] leading-none text-slate-600">Quality Score</p>
					<p
						class="m-0 text-[clamp(2rem,1.5rem+2vw,2.8rem)] leading-none font-extrabold text-slate-900"
					>
						{score}<span class="ml-1 text-base font-semibold text-slate-600">/100</span>
					</p>
				</div>
				<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
					<button
						type="button"
						class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
						onclick={() =>
							exportToJSON({
								requirement: actionPayload?.requirement ?? '',
								result: analyzeResult!
							})}
					>
						Export JSON
					</button>
					<button
						type="button"
						class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
						onclick={() =>
							exportToMarkdown({
								requirement: actionPayload?.requirement ?? '',
								result: analyzeResult!
							})}
					>
						Export MD
					</button>
				</div>
			</div>

			<AnalysisDetail
				result={analyzeResult}
				requirement={actionPayload?.requirement ?? ''}
				threshold={rewriteThreshold}
			/>
		</section>
	{/if}
{:else if operation === 'generate'}
	<RequirementForm
		action="?/generate"
		inputName="input"
		bind:value={generateInput}
		label="Stakeholder input"
		placeholder="Example: We need users to be able to log in with their email and password. The dashboard should show a list of recent orders. It would also be nice if customers could export their order history as a PDF."
		submitLabel="Generate Requirements"
		busyLabel="Generating..."
		statusBusy="Generating formal requirements..."
		statusResult={`Generation complete — ${generatedRequirements.length} requirements derived`}
		{phase}
		error={actionPayload?.error}
		onSubmit={handleSubmit}
		onValidationFail={handleValidationFail}
	/>

	{#if generatedRequirements.length > 0}
		<div class="mt-4">
			<GeneratedRequirementsList requirements={generatedRequirements} />
		</div>
	{/if}
{:else if operation === 'testcases'}
	<RequirementForm
		action="?/testcases"
		inputName="requirement"
		bind:value={requirement}
		label="Software requirement text"
		placeholder="Example: The system shall authenticate users via username and password within 2 seconds."
		submitLabel="Generate Test Cases"
		busyLabel="Generating..."
		statusBusy="Generating Gherkin scenarios..."
		statusResult={`Generated test cases for ${testCaseSets.length} requirement${testCaseSets.length === 1 ? '' : 's'}`}
		{phase}
		error={actionPayload?.error}
		onSubmit={handleSubmit}
		onValidationFail={handleValidationFail}
	/>

	{#if testCaseSets.length > 0}
		<div class="mt-4">
			<TestCaseSets sets={testCaseSets} />
		</div>
	{/if}
{:else if operation === 'classify'}
	<RequirementForm
		action="?/classify"
		inputName="requirement"
		bind:value={requirement}
		label="Software requirement text"
		placeholder="Example: The system shall respond to user requests within 2 seconds."
		submitLabel="Classify"
		busyLabel="Classifying..."
		statusBusy="Classifying requirement(s)..."
		statusResult={`Classification complete — ${classifications.length} requirement${classifications.length === 1 ? '' : 's'}`}
		{phase}
		error={actionPayload?.error}
		onSubmit={handleSubmit}
		onValidationFail={handleValidationFail}
	/>

	{#if classifications.length > 0}
		<div class="mt-4">
			<ClassificationTable items={classifications} />
		</div>
	{/if}
{:else if operation === 'ears'}
	<RequirementForm
		action="?/ears"
		inputName="requirement"
		bind:value={requirement}
		label="Software requirement(s) text"
		placeholder="Example: The system shall generate an invoice. OR: When a user confirms payment, the system shall generate an invoice."
		submitLabel="Check EARS Compliance"
		busyLabel="Checking..."
		statusBusy="Checking EARS notation compliance..."
		statusResult={`EARS check complete — ${earsAnalysis.length} requirement${earsAnalysis.length === 1 ? '' : 's'} analyzed`}
		{phase}
		error={actionPayload?.error}
		onSubmit={handleSubmit}
		onValidationFail={handleValidationFail}
	/>

	{#if earsAnalysis.length > 0}
		<div class="mt-4">
			<EARSTable items={earsAnalysis} />
		</div>
	{/if}
{/if}
