<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { SvelteSet } from 'svelte/reactivity';
	import Dashboard from '$lib/components/Dashboard.svelte';
	import { exportToJSON, exportToMarkdown } from '$lib/export';

	import type { BatchItem, GeneratedRequirement } from '$lib/types';

	type FormPayload = {
		success?: boolean;
		error?: string;
		operation?: 'analyze' | 'generate';
		// analyze
		results?: BatchItem[];
		aggregateScore?: number;
		totalRequirements?: number;
		totalAmbiguities?: number;
		errors?: string[];
		// generate
		requirements?: GeneratedRequirement[];
	};

	let { form } = $props<{ form?: FormPayload }>();

	let operation = $state<'analyze' | 'generate'>('analyze');
	let phase = $state<'idle' | 'busy' | 'result' | 'error'>('idle');
	let inputMode = $state<'file' | 'text'>('file');
	let viewMode = $state<'list' | 'dashboard'>('dashboard');
	let rewriteThreshold = $state(80);

	let actionPayload = $derived((form ?? null) as FormPayload | null);
	let results = $derived(actionPayload?.results ?? []);
	let aggregateScore = $derived(actionPayload?.aggregateScore ?? 0);
	let generatedRequirements = $derived(actionPayload?.requirements ?? []);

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

	async function copyAll() {
		const text = generatedRequirements.map((r) => `${r.id}: ${r.text}`).join('\n');
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// ignore — clipboard not available
		}
	}

	let textPlaceholder = $derived(
		operation === 'analyze'
			? '1. The system shall authenticate users via username and password.\n2. The system shall log all failed login attempts.\n3. The system should handle errors efficiently.'
			: 'We need users to be able to log in with email and password. The dashboard should show a list of recent orders. Customers should be able to export their order history as a PDF...'
	);
	let textLabel = $derived(
		operation === 'analyze' ? 'Paste requirements (one per line)' : 'Paste stakeholder input'
	);
	let textFieldName = $derived(operation === 'analyze' ? 'requirements' : 'input');
	let submitLabel = $derived(operation === 'analyze' ? 'Analyze All' : 'Generate Requirements');
	let busyLabel = $derived(
		operation === 'analyze'
			? 'Analyzing requirements... This may take a while.'
			: 'Generating formal requirements... This may take a while.'
	);
	let formAction = $derived(operation === 'analyze' ? '?/analyze' : '?/generate');
</script>

<section class="mb-4">
	<h1 class="m-0 text-[clamp(1.45rem,1.1rem+1.2vw,2rem)] leading-tight tracking-tight">
		Batch
	</h1>
	<p class="mt-2 max-w-[72ch] text-slate-700">
		Upload a document or paste text — analyze the quality of all contained requirements, or
		generate formal IEEE 29148 requirements from informal stakeholder input.
	</p>
</section>

<!-- Operation tabs -->
<div class="mb-3 flex gap-2">
	<button
		type="button"
		class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-semibold {operation ===
		'analyze'
			? 'bg-blue-100 text-blue-800'
			: 'bg-slate-100 text-slate-600'}"
		onclick={() => {
			operation = 'analyze';
			form = null;
			phase = 'idle';
		}}
	>
		Analyze quality
	</button>
	<button
		type="button"
		class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-semibold {operation ===
		'generate'
			? 'bg-blue-100 text-blue-800'
			: 'bg-slate-100 text-slate-600'}"
		onclick={() => {
			operation = 'generate';
			form = null;
			phase = 'idle';
		}}
	>
		Generate requirements
	</button>
</div>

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
		<div class="grid gap-2">
			<label for="threshold" class="text-[0.95rem] font-semibold">
				Rewrite Threshold: <span class="text-blue-700">{rewriteThreshold}</span>
			</label>
			<p class="m-0 text-xs text-slate-500">
				Requirements scoring below this value will receive an automated rewrite suggestion.
			</p>
			<input
				id="threshold"
				name="threshold"
				type="range"
				min="0"
				max="100"
				step="5"
				bind:value={rewriteThreshold}
				class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
			/>
		</div>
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

	<div class="flex flex-wrap items-center gap-3">
		<button
			type="submit"
			disabled={phase === 'busy'}
			class="cursor-pointer rounded-xl border-0 bg-linear-to-br from-blue-700 to-teal-700 px-4 py-2 text-[0.95rem] font-semibold text-white disabled:cursor-wait disabled:opacity-75"
		>
			{phase === 'busy' ? (operation === 'analyze' ? 'Analyzing...' : 'Generating...') : submitLabel}
		</button>
		<span
			class="text-sm text-slate-700"
			class:text-blue-700={phase === 'busy'}
			class:text-teal-700={phase === 'result'}
			class:text-red-700={phase === 'error'}
		>
			{#if phase === 'idle'}
				Ready
			{:else if phase === 'busy'}
				{busyLabel}
			{:else if phase === 'result'}
				{#if operation === 'analyze'}
					Analysis complete — {results.length} requirements analyzed
				{:else}
					Generation complete — {generatedRequirements.length} requirements derived
				{/if}
			{:else}
				Please resolve the issue and retry
			{/if}
		</span>
	</div>

	{#if actionPayload?.error}
		<p class="m-0 rounded-xl border border-red-200 bg-red-100 px-3 py-2 text-red-800">
			{actionPayload.error}
		</p>
	{/if}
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
			<Dashboard items={results} />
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
										<div class="grid gap-3 md:grid-cols-3">
											<div class="rounded-xl border border-slate-200 bg-white p-3">
												<h3 class="mb-1.5 text-sm font-semibold text-slate-800">
													Ambiguity Issues
												</h3>
												{#if item.result.ambiguities.length === 0}
													<p class="m-0 text-sm text-slate-600">
														No significant ambiguity detected.
													</p>
												{:else}
													<div class="grid gap-2">
														{#each item.result.ambiguities as a, i (i)}
															<div
																class="rounded-lg border border-slate-100 bg-slate-50/50 p-2 text-sm"
															>
																<p class="m-0 font-medium text-slate-900">{a.issue}</p>
																<p class="mt-1 mb-0 flex items-start gap-1.5 text-slate-600">
																	<span class="mt-0.5 inline-block text-blue-600">
																		<svg
																			xmlns="http://www.w3.org/2000/svg"
																			width="14"
																			height="14"
																			viewBox="0 0 24 24"
																			fill="none"
																			stroke="currentColor"
																			stroke-width="2.5"
																			stroke-linecap="round"
																			stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg
																		>
																	</span>
																	<span
																		><strong class="text-blue-700">Suggestion:</strong>
																		{a.suggestion}</span
																	>
																</p>
															</div>
														{/each}
													</div>
												{/if}
											</div>
											<div class="rounded-xl border border-slate-200 bg-white p-3">
												<h3 class="mb-1.5 text-sm font-semibold text-slate-800">Consistency</h3>
												<p class="m-0 text-sm text-slate-700">{item.result.consistency}</p>
											</div>
											<div class="rounded-xl border border-slate-200 bg-white p-3">
												<h3 class="mb-1.5 text-sm font-semibold text-slate-800">Traceability</h3>
												<p class="m-0 text-sm text-slate-700">{item.result.traceability}</p>
											</div>
										</div>

										{#if item.result.rewriteSuggestion}
											<div class="mt-3 rounded-xl border border-blue-200 bg-blue-50/30 p-3">
												<h3 class="mb-2 text-sm font-bold text-blue-900 uppercase tracking-wide">
													Suggested Rewrite (Comparison)
												</h3>
												<div class="grid gap-3 md:grid-cols-2">
													<div class="rounded-lg border border-slate-200 bg-white p-2.5">
														<p class="mb-1 text-[10px] font-bold uppercase text-slate-400">
															Original
														</p>
														<p class="m-0 text-sm text-slate-600 italic">
															{item.requirement}
														</p>
													</div>
													<div class="rounded-lg border border-blue-200 bg-blue-50 p-2.5 shadow-xs">
														<p class="mb-1 text-[10px] font-bold uppercase text-blue-500">
															Suggested Rewrite
														</p>
														<p class="m-0 text-sm font-medium text-slate-900">
															{item.result.rewriteSuggestion}
														</p>
													</div>
												</div>
											</div>
										{/if}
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
	<section
		class="mt-4 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
	>
		<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
			<h2 class="m-0 text-lg font-semibold">
				Generated requirements ({generatedRequirements.length})
			</h2>
			<button
				type="button"
				onclick={copyAll}
				class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
			>
				Copy all
			</button>
		</div>

		<ol class="m-0 grid gap-2 pl-0">
			{#each generatedRequirements as req (req.id)}
				<li class="grid gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 list-none">
					<div class="flex flex-wrap items-baseline gap-2">
						<span class="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800"
							>{req.id}</span
						>
						<p class="m-0 leading-relaxed text-slate-900">{req.text}</p>
					</div>
					{#if req.rationale}
						<p class="m-0 text-sm text-slate-600">
							<span class="font-semibold">Rationale:</span> {req.rationale}
						</p>
					{/if}
				</li>
			{/each}
		</ol>
	</section>
{/if}
