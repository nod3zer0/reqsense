<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { exportToJSON, exportToMarkdown } from '$lib/export';
	import AnalysisDetail from '$lib/components/AnalysisDetail.svelte';
	import ClassificationTable from '$lib/components/ClassificationTable.svelte';
	import ContradictionsTable from '$lib/components/ContradictionsTable.svelte';
	import MoscowTable from '$lib/components/MoscowTable.svelte';
	import EstimationTable from '$lib/components/EstimationTable.svelte';
	import EARSTable from '$lib/components/EARSTable.svelte';
	import FormFooter from '$lib/components/FormFooter.svelte';
	import GeneratedRequirementsList from '$lib/components/GeneratedRequirementsList.svelte';
	import OperationTabs from '$lib/components/OperationTabs.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import TestCaseSets from '$lib/components/TestCaseSets.svelte';
	import ThresholdSlider from '$lib/components/ThresholdSlider.svelte';
	import type {
		AnalysisResult,
		Classification,
		EARSAnalysis,
		GeneratedRequirement,
		Operation,
		TestCaseSet,
		ContradictionPair,
		MoscowPrioritization,
		EffortEstimation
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
		// contradictions
		contradictions?: ContradictionPair[];
		// moscow
		moscow?: MoscowPrioritization[];
		// estimation
		estimation?: EffortEstimation[];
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
	let contradictions = $derived(actionPayload?.contradictions ?? []);
	let moscow = $derived(actionPayload?.moscow ?? []);
	let estimation = $derived(actionPayload?.estimation ?? []);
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
</script>

<PageHeader
	title="Single Text"
	description="Paste a software requirement to assess its quality, or paste informal stakeholder input to generate formal IEEE 29148 requirements."
/>

<OperationTabs
	value={operation}
	onChange={(op) => {
		operation = op;
		form = null;
		phase = 'idle';
	}}
/>

{#if operation === 'analyze'}
	<form
		method="POST"
		action="?/analyze"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<ThresholdSlider bind:value={rewriteThreshold} />

		<label for="requirement" class="text-[0.95rem] font-semibold">Software requirement text</label>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall generate an invoice within 2 seconds after a confirmed payment and provide an auditable transaction ID."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Analyze"
			busyLabel="Analyzing…"
			statusBusy="Analyzing requirement quality..."
			statusResult="Analysis complete"
			error={actionPayload?.error}
		/>
	</form>

	{#if analyzeResult}
		<section
			class="mt-4 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		>
			<div class="mb-4 flex flex-wrap items-center justify-between gap-4">
				<div class="flex flex-wrap items-end gap-2">
					<p class="m-0 text-[0.95rem] text-slate-600 leading-none">Quality Score</p>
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
	<form
		method="POST"
		action="?/generate"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!generateInput.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="input" class="text-[0.95rem] font-semibold">Stakeholder input</label>
		<textarea
			id="input"
			name="input"
			bind:value={generateInput}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: We need users to be able to log in with their email and password. The dashboard should show a list of recent orders. It would also be nice if customers could export their order history as a PDF."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Generate Requirements"
			busyLabel="Generating..."
			statusBusy="Generating formal requirements..."
			statusResult={`Generation complete — ${generatedRequirements.length} requirements derived`}
			error={actionPayload?.error}
		/>
	</form>

	{#if generatedRequirements.length > 0}
		<div class="mt-4">
			<GeneratedRequirementsList requirements={generatedRequirements} />
		</div>
	{/if}
{:else if operation === 'testcases'}
	<form
		method="POST"
		action="?/testcases"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold">Software requirement text</label>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall authenticate users via username and password within 2 seconds."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Generate Test Cases"
			busyLabel="Generating..."
			statusBusy="Generating Gherkin scenarios..."
			statusResult={`Generated test cases for ${testCaseSets.length} requirement${testCaseSets.length === 1 ? '' : 's'}`}
			error={actionPayload?.error}
		/>
	</form>

	{#if testCaseSets.length > 0}
		<div class="mt-4">
			<TestCaseSets sets={testCaseSets} />
		</div>
	{/if}
{:else if operation === 'classify'}
	<form
		method="POST"
		action="?/classify"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold">Software requirement text</label>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall respond to user requests within 2 seconds."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Classify"
			busyLabel="Classifying..."
			statusBusy="Classifying requirement(s)..."
			statusResult={`Classification complete — ${classifications.length} requirement${classifications.length === 1 ? '' : 's'}`}
			error={actionPayload?.error}
		/>
	</form>

	{#if classifications.length > 0}
		<div class="mt-4">
			<ClassificationTable items={classifications} />
		</div>
	{/if}
{:else if operation === 'ears'}
	<form
		method="POST"
		action="?/ears"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold"
			>Software requirement(s) text</label
		>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall generate an invoice. OR: When a user confirms payment, the system shall generate an invoice."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Check EARS Compliance"
			busyLabel="Checking..."
			statusBusy="Checking EARS notation compliance..."
			statusResult={`EARS check complete — ${earsAnalysis.length} requirement${earsAnalysis.length === 1 ? '' : 's'} analyzed`}
			error={actionPayload?.error}
		/>
	</form>

	{#if earsAnalysis.length > 0}
		<div class="mt-4">
			<EARSTable items={earsAnalysis} />
		</div>
	{/if}
{:else if operation === 'contradictions'}
	<form
		method="POST"
		action="?/contradictions"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold"
			>Software requirement(s) text</label
		>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall process transactions immediately. The system shall batch process transactions overnight."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Detect Contradictions"
			busyLabel="Analyzing..."
			statusBusy="Scanning for logical conflicts..."
			statusResult={contradictions.length > 0
				? `Detected ${contradictions.length} contradiction${contradictions.length === 1 ? '' : 's'}`
				: 'No contradictions found'}
			error={actionPayload?.error}
		/>
	</form>

	{#if phase === 'result'}
		<div class="mt-4">
			<ContradictionsTable items={contradictions} />
		</div>
	{/if}
{:else if operation === 'moscow'}
	<form
		method="POST"
		action="?/moscow"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold"
			>Software requirement(s) text</label
		>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall accept a set of requirements as input for prioritization."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Prioritize (MoSCoW)"
			busyLabel="Prioritizing..."
			statusBusy="Assigning priority categories..."
			statusResult={`Prioritized ${moscow.length} requirement${moscow.length === 1 ? '' : 's'}`}
			error={actionPayload?.error}
		/>
	</form>

	{#if phase === 'result'}
		<div class="mt-4">
			<MoscowTable items={moscow} />
		</div>
	{/if}
{:else}
	<form
		method="POST"
		action="?/estimation"
		class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		use:enhance={({ cancel }) => {
			if (!requirement.trim()) {
				phase = 'error';
				cancel();
				return;
			}

			phase = 'busy';
			form = null;

			return async ({ result }) => {
				await applyAction(result);
			};
		}}
	>
		<label for="requirement" class="text-[0.95rem] font-semibold"
			>Software requirement(s) text</label
		>
		<textarea
			id="requirement"
			name="requirement"
			bind:value={requirement}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder="Example: The system shall accept a set of requirements as input for effort estimation."
			required
		></textarea>

		<FormFooter
			{phase}
			submitLabel="Estimate Effort"
			busyLabel="Estimating..."
			statusBusy="Calculating story points..."
			statusResult={`Estimated ${estimation.length} requirement${estimation.length === 1 ? '' : 's'} (${estimation.reduce((a: number, b: EffortEstimation) => a + b.storyPoints, 0)} total points)`}
			error={actionPayload?.error}
		/>
	</form>

	{#if phase === 'result'}
		<div class="mt-4">
			<EstimationTable items={estimation} />
		</div>
	{/if}
{/if}
