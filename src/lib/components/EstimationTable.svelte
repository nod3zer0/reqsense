<script lang="ts">
	import { exportEstimationToJSON, exportEstimationToMarkdown } from '$lib/export';
	import type { EffortEstimation } from '$lib/types';

	let { items = [] }: { items: EffortEstimation[] } = $props();

	let sortedItems = $derived.by(() => [...items].sort((a, b) => b.storyPoints - a.storyPoints));

	let totalPoints = $derived(
		items.reduce((sum: number, item: EffortEstimation) => sum + item.storyPoints, 0)
	);

	let simpleCount = $derived(items.filter((it) => it.storyPoints <= 3).length);
	let mediumCount = $derived(
		items.filter((it) => it.storyPoints >= 5 && it.storyPoints <= 8).length
	);
	let highCount = $derived(items.filter((it) => it.storyPoints >= 13).length);
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			Effort Estimation ({items.length} requirement{items.length === 1 ? '' : 's'} · {totalPoints} pts)
		</h2>
		<div class="flex flex-wrap items-center gap-2">
			<div class="flex flex-wrap gap-2 text-sm">
				<span
					class="rounded-md border border-green-200 bg-green-100 px-2 py-0.5 font-bold text-green-800"
				>
					Simple (1-3): {simpleCount}
				</span>
				<span
					class="rounded-md border border-orange-200 bg-orange-100 px-2 py-0.5 font-bold text-orange-800"
				>
					Medium (5-8): {mediumCount}
				</span>
				<span
					class="rounded-md border border-red-200 bg-red-100 px-2 py-0.5 font-bold text-red-800"
				>
					High (13-21): {highCount}
				</span>
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportEstimationToJSON(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportEstimationToMarkdown(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	<div
		class="mb-4 flex items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-4"
	>
		<h3 class="m-0 text-lg font-semibold text-blue-900">Total Estimated Effort</h3>
		<span class="text-2xl font-bold text-blue-700">
			{totalPoints} <span class="text-base font-normal text-blue-600">Story Points</span>
		</span>
	</div>

	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-sm">
			<thead>
				<tr class="border-b border-slate-200 text-left">
					<th class="w-1/12 px-3 py-2 font-semibold text-slate-600">Points</th>
					<th class="w-5/12 px-3 py-2 font-semibold text-slate-600">Requirement</th>
					<th class="w-6/12 px-3 py-2 font-semibold text-slate-600">Justification</th>
				</tr>
			</thead>
			<tbody>
				{#each sortedItems as item, index (index)}
					<tr class={index !== sortedItems.length - 1 ? 'border-b border-slate-100' : ''}>
						<td class="px-3 py-3 align-top">
							<span
								class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700"
							>
								{item.storyPoints}
							</span>
						</td>
						<td class="px-3 py-3 align-top">
							<p class="m-0 text-slate-900">{item.requirement}</p>
						</td>
						<td class="px-3 py-3 align-top">
							<p class="m-0 text-slate-600">{item.justification}</p>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
