<script lang="ts">
	import { exportClassificationsToJSON, exportClassificationsToMarkdown } from '$lib/export';
	import type { Classification } from '$lib/types';

	let { items = [] }: { items: Classification[] } = $props();

	let frCount = $derived(items.filter((c) => c.type === 'FR').length);
	let nfrCount = $derived(items.filter((c) => c.type === 'NFR').length);

	let subcategoryBreakdown = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const c of items) {
			if (c.type !== 'NFR' || !c.subcategory) continue;
			counts[c.subcategory] = (counts[c.subcategory] ?? 0) + 1;
		}
		return Object.entries(counts).sort((a, b) => b[1] - a[1]);
	});
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			Classification ({items.length} requirement{items.length === 1 ? '' : 's'})
		</h2>
		<div class="flex flex-wrap items-center gap-2">
			<div class="flex gap-2 text-sm">
				<span class="rounded-md bg-blue-100 px-2 py-0.5 font-bold text-blue-800"
					>FR: {frCount}</span
				>
				<span class="rounded-md bg-purple-100 px-2 py-0.5 font-bold text-purple-800"
					>NFR: {nfrCount}</span
				>
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportClassificationsToJSON(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportClassificationsToMarkdown(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	{#if subcategoryBreakdown.length > 0}
		<div class="mb-3 flex flex-wrap gap-1.5 text-xs">
			<span class="font-semibold text-slate-600">NFR breakdown:</span>
			{#each subcategoryBreakdown as [name, count] (name)}
				<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
					{name} <strong class="text-purple-700">{count}</strong>
				</span>
			{/each}
		</div>
	{/if}

	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-sm">
			<thead>
				<tr class="border-b border-slate-200 text-left">
					<th class="px-3 py-2 font-semibold text-slate-600">#</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Source ID</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Requirement</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Type</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Subcategory</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Rationale</th>
				</tr>
			</thead>
			<tbody>
				{#each items as item, i (i)}
					<tr class="border-b border-slate-100 align-top hover:bg-slate-50">
						<td class="px-3 py-2 text-slate-500">{i + 1}</td>
						<td class="px-3 py-2">
							{#if item.sourceId}
								<span
									class="inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-700"
									>{item.sourceId}</span
								>
							{:else}
								<span class="text-xs text-slate-400">—</span>
							{/if}
						</td>
						<td class="max-w-md px-3 py-2 text-slate-900">{item.requirement}</td>
						<td class="px-3 py-2">
							<span
								class="inline-block rounded-full px-2 py-0.5 text-xs font-bold {item.type === 'FR'
									? 'bg-blue-100 text-blue-800'
									: 'bg-purple-100 text-purple-800'}"
							>
								{item.type}
							</span>
						</td>
						<td class="px-3 py-2 text-slate-700">
							{item.subcategory || '—'}
						</td>
						<td class="max-w-sm px-3 py-2 text-xs text-slate-600">{item.rationale}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
