<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { SvelteSet } from 'svelte/reactivity';
	import AnalysisDetail from '$lib/components/AnalysisDetail.svelte';
	import ClassificationTable from '$lib/components/ClassificationTable.svelte';
	import Dashboard from '$lib/components/Dashboard.svelte';
	import FormFooter from '$lib/components/FormFooter.svelte';
	import GeneratedRequirementsList from '$lib/components/GeneratedRequirementsList.svelte';
	import OperationTabs from '$lib/components/OperationTabs.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import ContradictionsTable from '$lib/components/ContradictionsTable.svelte';
	import EARSTable from '$lib/components/EARSTable.svelte';
	import MoscowTable from '$lib/components/MoscowTable.svelte';
	import EstimationTable from '$lib/components/EstimationTable.svelte';
	import TestCaseSets from '$lib/components/TestCaseSets.svelte';
	import ThresholdSlider from '$lib/components/ThresholdSlider.svelte';
	import { exportEARSToJSON, exportEARSToMarkdown, exportToJSON, exportToMarkdown } from '$lib/export';

	import type {
		BatchItem,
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
		// analyze
		results?: BatchItem[];
		aggregateScore?: number;
		totalRequirements?: number;
		totalAmbiguities?: number;
		errors?: string[];
		// generate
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
	let inputMode = $state<'file' | 'text'>('file');
	let viewMode = $state<'list' | 'dashboard'>('dashboard');
	let rewriteThreshold = $state(80);

	let actionPayload = $derived((form ?? null) as FormPayload | null);
	let results = $derived(actionPayload?.results ?? []);
	let aggregateScore = $derived(actionPayload?.aggregateScore ?? 0);
	let generatedRequirements = $derived(actionPayload?.requirements ?? []);
	let testCaseSets = $derived(actionPayload?.testCaseSets ?? []);
	let classifications = $derived(actionPayload?.classifications ?? []);
	let earsAnalysis = $derived(actionPayload?.earsAnalysis ?? []);
	let contradictions = $derived(actionPayload?.contradictions ?? []);
	let moscow = $derived(actionPayload?.moscow ?? []);
	let estimation = $derived(actionPayload?.estimation ?? []);

	let sortBy = $state<'index' | 'score'>('index');
	let sortAsc = $state(true);
	let expanded = new SvelteSet<number>();

	let sortedResults = $derived.by(() => {
		const items = results.map((item, i) => ({ ...item, index: i + 1 }));
		if (sortBy === 'score') {
			items.sort((a, b) =>
				sortAsc ? a.result.score - b.result.score : b.result.score - a.result.score
			);
		} else {
			items.sort((a, b) => (sortAsc ? a.index - b.index : b.index - a.index));
		}
		return items;
	});

	function toggleSort(column: 'index' | 'score') {
		if (sortBy === column) {
			sortAsc = !sortAsc;
		} else {
			sortBy = column;
			sortAsc = true;
		}
	}

	function toggleRow(index: number) {
		if (expanded.has(index)) expanded.delete(index);
		else expanded.add(index);
	}

	$effect(() => {
		if (!actionPayload) return;

		if (actionPayload.operation) operation = actionPayload.operation;

		if (actionPayload.success) {
			phase = 'result';
			return;
		}

		if (actionPayload.error) {
			phase = 'error';
		}
	});

	let textPlaceholder = $derived(
		operation === 'generate'
			? 'We need users to be able to log in with email and password. The dashboard should show a list of recent orders. Customers should be able to export their order history as a PDF...'
			: '1. The system shall authenticate users via username and password.\n2. The system shall log all failed login attempts.\n3. The system should handle errors efficiently.'
	);
	let textLabel = $derived(
		operation === 'generate' ? 'Paste stakeholder input' : 'Paste requirements (one per line)'
	);
	let textFieldName = $derived(operation === 'generate' ? 'input' : 'requirements');
	let submitLabel = $derived(
		operation === 'analyze'
			? 'Analyze All'
			: operation === 'generate'
				? 'Generate Requirements'
				: operation === 'testcases'
					? 'Generate Test Cases'
					: operation === 'ears'
						? 'Check EARS Compliance'
						: operation === 'contradictions'
							? 'Detect Contradictions'
							: operation === 'moscow'
								? 'Prioritize (MoSCoW)'
								: operation === 'estimation'
									? 'Estimate Effort'
									: 'Classify All'
	);
	let busyButtonLabel = $derived(
		operation === 'analyze'
			? 'Analyzing...'
			: operation === 'classify'
				? 'Classifying...'
				: operation === 'ears'
					? 'Checking...'
					: operation === 'contradictions'
						? 'Analyzing...'
						: operation === 'moscow'
							? 'Prioritizing...'
							: operation === 'estimation'
								? 'Estimating...'
								: 'Generating...'
	);
	let busyStatus = $derived(
		operation === 'analyze'
			? 'Analyzing requirements... This may take a while.'
			: operation === 'generate'
				? 'Generating formal requirements... This may take a while.'
				: operation === 'testcases'
					? 'Generating Gherkin scenarios... This may take a while.'
					: operation === 'ears'
						? 'Checking EARS notation compliance... This may take a while.'
						: operation === 'contradictions'
							? 'Scanning for logical conflicts... This may take a while.'
							: operation === 'moscow'
								? 'Assigning priority categories... This may take a while.'
								: operation === 'estimation'
									? 'Calculating story points... This may take a while.'
									: 'Classifying requirements... This may take a while.'
	);
	let resultStatus = $derived(
		operation === 'analyze'
			? `Analysis complete — ${results.length} requirements analyzed`
			: operation === 'generate'
				? `Generation complete — ${generatedRequirements.length} requirements derived`
				: operation === 'testcases'
					? `Generated test cases for ${testCaseSets.length} requirement${testCaseSets.length === 1 ? '' : 's'}`
					: operation === 'ears'
						? `EARS check complete — ${earsAnalysis.length} requirement${earsAnalysis.length === 1 ? '' : 's'} analyzed`
						: operation === 'contradictions'
							? (contradictions.length > 0 ? `Detected ${contradictions.length} contradiction${contradictions.length === 1 ? '' : 's'}` : 'No contradictions found')
							: operation === 'moscow'
								? `Prioritized ${moscow.length} requirement${moscow.length === 1 ? '' : 's'}`
								: operation === 'estimation'
									? `Estimated ${estimation.length} requirement${estimation.length === 1 ? '' : 's'} (${estimation.reduce((a: number, b: EffortEstimation) => a + b.storyPoints, 0)} total points)`
									: `Classification complete — ${classifications.length} requirement${classifications.length === 1 ? '' : 's'}`
	);
	let formAction = $derived(
		operation === 'analyze'
			? '?/analyze'
			: operation === 'generate'
				? '?/generate'
				: operation === 'testcases'
					? '?/testcases'
					: operation === 'ears'
						? '?/ears'
						: operation === 'contradictions'
							? '?/contradictions'
							: operation === 'moscow'
								? '?/moscow'
								: operation === 'estimation'
									? '?/estimation'
									: '?/classify'
	);
</script>

<PageHeader
	title="Batch"
	description="Upload a document or paste text — analyze the quality of all contained requirements, or generate formal IEEE 29148 requirements from informal stakeholder input."
/>

<OperationTabs
	value={operation}
	onChange={(op) => {
		operation = op;
		form = null;
		phase = 'idle';
	}}
/>

<form
	method="POST"
	action={formAction}
	enctype="multipart/form-data"
	class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
	use:enhance={() => {
		phase = 'busy';
		form = null;

		return async ({ result }) => {
			await applyAction(result);
		};
	}}
>
	<div class="flex gap-2">
		<button
			type="button"
			class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-semibold {inputMode ===
			'file'
				? 'bg-blue-100 text-blue-800'
				: 'bg-slate-100 text-slate-600'}"
			onclick={() => (inputMode = 'file')}
		>
			Upload file
		</button>
		<button
			type="button"
			class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-semibold {inputMode ===
			'text'
				? 'bg-blue-100 text-blue-800'
				: 'bg-slate-100 text-slate-600'}"
			onclick={() => (inputMode = 'text')}
		>
			Paste text
		</button>
	</div>

	{#if operation === 'analyze'}
		<ThresholdSlider
			bind:value={rewriteThreshold}
			description="Requirements scoring below this value will receive an automated rewrite suggestion."
		/>
	{/if}

	{#if inputMode === 'file'}
		<label for="file" class="text-[0.95rem] font-semibold">Upload document (.txt, .md, .pdf)</label>
		<input
			id="file"
			name="file"
			type="file"
			accept=".txt,.md,.pdf"
			class="w-full rounded-xl border border-slate-300 bg-white p-2 text-slate-900"
		/>
	{:else}
		<label for={textFieldName} class="text-[0.95rem] font-semibold">{textLabel}</label>
		<textarea
			id={textFieldName}
			name={textFieldName}
			class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
			placeholder={textPlaceholder}
		></textarea>
	{/if}

	<FormFooter
		{phase}
		{submitLabel}
		busyLabel={busyButtonLabel}
		statusBusy={busyStatus}
		statusResult={resultStatus}
		error={actionPayload?.error}
	/>
</form>

{#if operation === 'analyze' && results.length > 0}
	<!-- View Mode Toggle -->
	<div class="mt-8 flex items-center justify-between">
		<h2 class="text-lg font-semibold text-slate-800">Analysis Insights</h2>
		<div class="flex gap-2">
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					class="cursor-pointer rounded-lg border-0 px-4 py-1.5 text-sm font-bold transition-all {viewMode ===
					'dashboard'
						? 'bg-white text-blue-700 shadow-sm'
						: 'text-slate-500 hover:text-slate-700'}"
					onclick={() => (viewMode = 'dashboard')}
				>
					Dashboard
				</button>
				<button
					type="button"
					class="cursor-pointer rounded-lg border-0 px-4 py-1.5 text-sm font-bold transition-all {viewMode ===
					'list'
						? 'bg-white text-blue-700 shadow-sm'
						: 'text-slate-500 hover:text-slate-700'}"
					onclick={() => (viewMode = 'list')}
				>
					Requirements
				</button>
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
					onclick={() => exportToJSON(results)}
				>
					Export JSON
				</button>
				<button
					type="button"
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
					onclick={() => exportToMarkdown(results)}
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	{#if viewMode === 'dashboard'}
		<section class="mt-4">
			<Dashboard items={results} threshold={rewriteThreshold} />
		</section>
	{:else}
		<!-- Summary -->
		<section class="mt-4 grid grid-cols-3 gap-3">
			<div class="rounded-2xl border border-slate-200 bg-white/85 p-4 text-center">
				<p class="m-0 text-sm text-slate-600">Aggregate Score</p>
				<p class="m-0 text-3xl font-extrabold text-slate-900">
					{aggregateScore}<span class="ml-1 text-base font-semibold text-slate-600">/100</span>
				</p>
			</div>
			<div class="rounded-2xl border border-slate-200 bg-white/85 p-4 text-center">
				<p class="m-0 text-sm text-slate-600">Requirements</p>
				<p class="m-0 text-3xl font-extrabold text-slate-900">
					{actionPayload?.totalRequirements ?? 0}
				</p>
			</div>
			<div class="rounded-2xl border border-slate-200 bg-white/85 p-4 text-center">
				<p class="m-0 text-sm text-slate-600">Ambiguity Issues</p>
				<p class="m-0 text-3xl font-extrabold text-red-600">
					{actionPayload?.totalAmbiguities ?? 0}
				</p>
			</div>
		</section>

		<!-- Results table -->
		<section
			class="mt-4 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
		>
			<h2 class="mb-3 text-lg font-semibold">Results</h2>
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-sm">
					<thead>
						<tr class="border-b border-slate-200 text-left">
							<th class="w-8 px-2 py-2"></th>
							<th
								class="cursor-pointer px-3 py-2 font-semibold text-slate-600 hover:text-slate-900"
								onclick={() => toggleSort('index')}
							>
								# {sortBy === 'index' ? (sortAsc ? '▲' : '▼') : ''}
							</th>
							<th class="px-3 py-2 font-semibold text-slate-600">Requirement</th>
							<th
								class="cursor-pointer px-3 py-2 font-semibold text-slate-600 hover:text-slate-900"
								onclick={() => toggleSort('score')}
							>
								Score {sortBy === 'score' ? (sortAsc ? '▲' : '▼') : ''}
							</th>
							<th class="px-3 py-2 font-semibold text-slate-600">Issues</th>
						</tr>
					</thead>
					<tbody>
						{#each sortedResults as item (item.index)}
							{@const isOpen = expanded.has(item.index)}
							<tr
								class="cursor-pointer border-b border-slate-100 hover:bg-slate-50"
								onclick={() => toggleRow(item.index)}
							>
								<td class="px-2 py-2 text-slate-400 select-none">{isOpen ? '▼' : '▶'}</td>
								<td class="px-3 py-2 text-slate-500">{item.index}</td>
								<td class="max-w-md px-3 py-2">
									<p class="m-0 {isOpen ? '' : 'line-clamp-2'}">{item.requirement}</p>
								</td>
								<td class="px-3 py-2">
									<span
										class="inline-block rounded-full px-2 py-0.5 text-xs font-bold
									{item.result.score >= 70
											? 'bg-green-100 text-green-800'
											: item.result.score >= 40
												? 'bg-yellow-100 text-yellow-800'
												: 'bg-red-100 text-red-800'}"
									>
										{item.result.score}
									</span>
								</td>
								<td class="px-3 py-2 text-slate-600">
									{item.result.ambiguities.length} ambiguities
								</td>
							</tr>
							{#if isOpen}
								<tr class="border-b border-slate-100 bg-slate-50/60">
									<td></td>
									<td colspan="4" class="px-3 py-3">
										<AnalysisDetail
											result={item.result}
											requirement={item.requirement}
											threshold={rewriteThreshold}
											compact
										/>
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		{#if actionPayload?.errors}
			<section class="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
				<h2 class="mb-2 text-base font-semibold text-red-800">Errors during analysis</h2>
				<ul class="m-0 pl-4">
					{#each actionPayload.errors as err, i (i)}
						<li class="text-sm text-red-700">{err}</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
{/if}

{#if operation === 'generate' && generatedRequirements.length > 0}
	<div class="mt-4">
		<GeneratedRequirementsList requirements={generatedRequirements} showCount />
	</div>
{/if}

{#if operation === 'testcases' && testCaseSets.length > 0}
	<div class="mt-4">
		<TestCaseSets sets={testCaseSets} />
	</div>
{/if}

{#if operation === 'classify' && classifications.length > 0}
	<div class="mt-4">
		<ClassificationTable items={classifications} />
	</div>
{/if}

{#if operation === 'ears' && earsAnalysis.length > 0}
	<div class="mt-4">
		<EARSTable items={earsAnalysis} />
	</div>
{/if}

{#if operation === 'contradictions' && phase === 'result'}
	<div class="mt-4">
		<ContradictionsTable items={contradictions} />
	</div>
{/if}

{#if operation === 'moscow' && phase === 'result'}
	<div class="mt-4">
		<MoscowTable items={moscow} />
	</div>
{/if}

{#if operation === 'estimation' && phase === 'result'}
	<div class="mt-4">
		<EstimationTable items={estimation} />
	</div>
{/if}
