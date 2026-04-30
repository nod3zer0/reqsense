<script lang="ts">
	import type { AnalysisResult } from '$lib/types';

	let {
		result,
		requirement,
		threshold,
		compact = false
	}: {
		result: AnalysisResult;
		requirement: string;
		threshold: number;
		compact?: boolean;
	} = $props();

	const cardCls = $derived(
		compact
			? 'rounded-xl border border-slate-200 bg-white p-3'
			: 'rounded-2xl border border-slate-200 bg-slate-50 p-3.5'
	);
	const headingCls = $derived(
		compact ? 'mb-1.5 text-sm font-semibold text-slate-800' : 'mb-2 text-base font-semibold'
	);
	const bodyTextCls = $derived(
		compact ? 'm-0 text-sm text-slate-700' : 'm-0 leading-relaxed text-slate-700'
	);
	const issueCardCls = $derived(
		compact
			? 'rounded-lg border border-slate-100 bg-slate-50/50 p-2 text-sm'
			: 'rounded-lg border border-slate-200 bg-white p-2.5 text-sm shadow-xs'
	);
	const rewriteWrapperCls = $derived(
		compact
			? 'mt-3 rounded-xl border border-blue-200 bg-blue-50/30 p-3'
			: 'mt-4 rounded-2xl border border-blue-200 bg-blue-50/30 p-4'
	);
	const rewriteHeadingCls = $derived(
		compact
			? 'mb-2 text-sm font-bold text-blue-900 uppercase tracking-wide'
			: 'mb-3 text-base font-bold text-blue-900 uppercase tracking-wide'
	);
</script>

<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
	<article class={cardCls}>
		<h3 class={headingCls}>Ambiguity Issues</h3>
		{#if result.ambiguities.length === 0}
			<p class={bodyTextCls}>No significant ambiguity detected.</p>
		{:else}
			<div class="grid gap-2">
				{#each result.ambiguities as a, i (i)}
					<div class={issueCardCls}>
						<p class="m-0 font-{compact ? 'medium' : 'semibold'} text-slate-900">{a.issue}</p>
						<p class="mt-1 mb-0 flex items-start gap-1.5 text-slate-600">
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
							<span>
								<strong class="text-blue-700">Suggestion:</strong>
								{a.suggestion}
							</span>
						</p>
					</div>
				{/each}
			</div>
		{/if}
	</article>

	<article class={cardCls}>
		<h3 class={headingCls}>Consistency Check</h3>
		<p class={bodyTextCls}>{result.consistency}</p>
	</article>

	<article class={cardCls}>
		<h3 class={headingCls}>Traceability Suggestions</h3>
		<p class={bodyTextCls}>{result.traceability}</p>
	</article>
</div>

{#if result.rewriteSuggestion && result.score < threshold}
	<div class={rewriteWrapperCls}>
		<h3 class={rewriteHeadingCls}>Suggested Rewrite (Comparison)</h3>
		<div class="grid gap-{compact ? '3' : '4'} md:grid-cols-2">
			<div
				class={compact
					? 'rounded-lg border border-slate-200 bg-white p-2.5'
					: 'rounded-xl border border-slate-200 bg-white p-3 shadow-sm'}
			>
				<p class="mb-1 text-[10px] font-bold uppercase text-slate-400">Original</p>
				<p class="m-0 text-sm leading-relaxed text-slate-600 italic">{requirement}</p>
			</div>
			<div
				class={compact
					? 'rounded-lg border border-blue-200 bg-blue-50 p-2.5 shadow-xs'
					: 'rounded-xl border border-blue-200 bg-blue-50 p-3 shadow-sm'}
			>
				<p class="mb-1 text-[10px] font-bold uppercase text-blue-500">Suggested Rewrite</p>
				<p class="m-0 text-sm font-medium leading-relaxed text-slate-900">
					{result.rewriteSuggestion}
				</p>
			</div>
		</div>
	</div>
{/if}
