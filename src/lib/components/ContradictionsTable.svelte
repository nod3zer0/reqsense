<script lang="ts">
	import { exportContradictionsToJSON, exportContradictionsToMarkdown } from '$lib/export';
	import type { ContradictionPair } from '$lib/types';

	let { items = [] }: { items: ContradictionPair[] } = $props();
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			Contradictions ({items.length} detected)
		</h2>
		<div class="flex flex-wrap items-center gap-2">
			<div class="flex gap-2 text-sm">
				{#if items.length === 0}
					<span class="rounded-md bg-green-100 px-2 py-0.5 font-bold text-green-800">
						No conflicts
					</span>
				{:else}
					<span class="rounded-md bg-red-100 px-2 py-0.5 font-bold text-red-800">
						{items.length} conflict{items.length === 1 ? '' : 's'}
					</span>
				{/if}
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportContradictionsToJSON(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportContradictionsToMarkdown(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	{#if items.length === 0}
		<p class="m-0 text-center text-slate-600">
			No contradictions detected among the analyzed requirements.
		</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-sm">
				<thead>
					<tr class="border-b border-slate-200 text-left">
						<th class="px-3 py-2 font-semibold text-slate-600">#</th>
						<th class="px-3 py-2 font-semibold text-slate-600">Requirement 1</th>
						<th class="px-3 py-2 font-semibold text-slate-600">Requirement 2</th>
						<th class="px-3 py-2 font-semibold text-slate-600">Explanation</th>
					</tr>
				</thead>
				<tbody>
					{#each items as item, i (i)}
						<tr class="border-b border-slate-100 align-top hover:bg-slate-50">
							<td class="px-3 py-2 text-slate-500">{i + 1}</td>
							<td class="max-w-xs px-3 py-2 text-slate-900">{item.requirement1}</td>
							<td class="max-w-xs px-3 py-2 text-slate-900">{item.requirement2}</td>
							<td class="max-w-md px-3 py-2 text-xs text-slate-600 italic leading-relaxed">
								{item.explanation}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
