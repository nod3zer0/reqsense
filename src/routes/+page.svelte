<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { exportToJSON, exportToMarkdown } from '$lib/export';

	import type { AmbiguityIssue, AnalysisResult } from '$lib/types';

	type FormPayload = {
		success?: boolean;
		error?: string;
		requirement?: string;
		result?: AnalysisResult;
	};

	let { form } = $props<{ form?: FormPayload }>();

	let phase = $state<'idle' | 'analyzing' | 'result' | 'error'>('idle');
	let requirement = $state('');
	let rewriteThreshold = $state(65);

	let actionPayload = $derived((form ?? null) as FormPayload | null);
	let result = $derived(actionPayload?.result ?? null);
	let score = $derived(Math.max(0, Math.min(100, result?.score ?? 0)));

	$effect(() => {
		if (!actionPayload) return;

		if (typeof actionPayload.requirement === 'string' && phase !== 'analyzing') {
			requirement = actionPayload.requirement;
		}

		if (actionPayload.success && actionPayload.result) {
			phase = 'result';
			return;
		}

		if (actionPayload.error) {
			phase = 'error';
		}
	});
</script>

<section class="mb-4">
	<h1 class="m-0 text-[clamp(1.45rem,1.1rem+1.2vw,2rem)] leading-tight tracking-tight">
		IEEE 29148 Requirement Quality Analyzer
	</h1>
	<p class="mt-2 max-w-[72ch] text-slate-700">
		Paste a raw software requirement and receive AI-assisted feedback for ambiguity, consistency,
		and traceability.
	</p>
</section>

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

		phase = 'analyzing';
		form = null;

		return async ({ result }) => {
			await applyAction(result);
		};
	}}
>
	<div class="grid gap-2">
		<label for="threshold" class="text-[0.95rem] font-semibold">
			Rewrite Threshold: <span class="text-blue-700">{rewriteThreshold}</span>
		</label>
		<p class="m-0 text-xs text-slate-500">
			If the quality score falls below this value, a rewrite will be suggested.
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

	<label for="requirement" class="text-[0.95rem] font-semibold">Software requirement text</label>
	<textarea
		id="requirement"
		name="requirement"
		bind:value={requirement}
		class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
		placeholder="Example: The system shall generate an invoice within 2 seconds after a confirmed payment and provide an auditable transaction ID."
		required
	></textarea>

	<div class="flex flex-wrap items-center gap-3">
		<button
			type="submit"
			disabled={phase === 'analyzing'}
			class="cursor-pointer rounded-xl border-0 bg-linear-to-br from-blue-700 to-teal-700 px-4 py-2 text-[0.95rem] font-semibold text-white disabled:cursor-wait disabled:opacity-75"
		>
			{phase === 'analyzing' ? 'Analyzing…' : 'Analyze'}
		</button>
		<span
			class="text-sm text-slate-700"
			class:text-blue-700={phase === 'analyzing'}
			class:text-teal-700={phase === 'result'}
			class:text-red-700={phase === 'error'}
		>
			{#if phase === 'idle'}
				Ready
			{:else if phase === 'analyzing'}
				Analyzing requirement quality...
			{:else if phase === 'result'}
				Analysis complete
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

{#if result}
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
							result: result!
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
							result: result!
						})}
				>
					Export MD
				</button>
			</div>
		</div>

		<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
			<article class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
				<h2 class="mb-2 text-base font-semibold">Ambiguity Issues</h2>
				{#if result.ambiguities.length === 0}
					<p class="m-0 leading-relaxed text-slate-700">No significant ambiguity detected.</p>
				{:else}
					<div class="grid gap-2">
						{#each result.ambiguities as a, i (i)}
							<div class="rounded-lg border border-slate-200 bg-white p-2.5 text-sm shadow-xs">
								<p class="m-0 font-semibold text-slate-900">{a.issue}</p>
								<div class="mt-1.5 flex items-start gap-2 text-slate-600">
									<span class="mt-0.5 inline-block shrink-0 text-blue-600">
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
									<p class="m-0 leading-relaxed">
										<strong class="text-blue-700">Suggestion:</strong>
										{a.suggestion}
									</p>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</article>

			<article class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
				<h2 class="mb-2 text-base font-semibold">Consistency Check</h2>
				<p class="m-0 leading-relaxed text-slate-700">{result.consistency}</p>
			</article>

			<article class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
				<h2 class="mb-2 text-base font-semibold">Traceability Suggestions</h2>
				<p class="m-0 leading-relaxed text-slate-700">{result.traceability}</p>
			</article>
		</div>

		{#if result.rewriteSuggestion}
			<div class="mt-4 rounded-2xl border border-blue-200 bg-blue-50/30 p-4">
				<h2 class="mb-3 text-base font-bold text-blue-900 uppercase tracking-wide">
					Suggested Rewrite (Comparison)
				</h2>
				<div class="grid gap-4 md:grid-cols-2">
					<div class="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
						<p class="mb-1 text-[10px] font-bold uppercase text-slate-400">Original</p>
						<p class="m-0 text-sm leading-relaxed text-slate-600 italic">
							{actionPayload?.requirement}
						</p>
					</div>
					<div class="rounded-xl border border-blue-200 bg-blue-50 p-3 shadow-sm">
						<p class="mb-1 text-[10px] font-bold uppercase text-blue-500">Suggested Rewrite</p>
						<p class="m-0 text-sm font-medium leading-relaxed text-slate-900">
							{result.rewriteSuggestion}
						</p>
					</div>
				</div>
			</div>
		{/if}
	</section>
{/if}
