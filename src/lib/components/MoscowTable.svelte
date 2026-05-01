<script lang="ts">
	import { exportMoscowToJSON, exportMoscowToMarkdown } from '$lib/export';
	import type { MoscowPrioritization, MoscowPriority } from '$lib/types';

	let { items = [] }: { items: MoscowPrioritization[] } = $props();

	const priorityColors: Record<string, string> = {
		Must: 'bg-red-100 text-red-800 border-red-200',
		Should: 'bg-orange-100 text-orange-800 border-orange-200',
		Could: 'bg-blue-100 text-blue-800 border-blue-200',
		"Won't": 'bg-slate-100 text-slate-800 border-slate-200'
	};

	const priorityOrder: MoscowPriority[] = ['Must', 'Should', 'Could', "Won't"];

	let groupedItems = $derived.by(() => {
		const groups: Record<string, MoscowPrioritization[]> = {
			Must: [],
			Should: [],
			Could: [],
			"Won't": []
		};
		for (const item of items) {
			if (groups[item.priority]) {
				groups[item.priority].push(item);
			} else {
				groups["Won't"].push(item);
			}
		}
		return groups;
	});
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			MoSCoW Prioritization ({items.length} requirement{items.length === 1 ? '' : 's'})
		</h2>
		<div class="flex flex-wrap items-center gap-2">
			<div class="flex flex-wrap gap-2 text-sm">
				{#each priorityOrder as priority (priority)}
					<span
						class="inline-block rounded-md border px-2 py-0.5 font-bold {priorityColors[priority]}"
					>
						{priority}: {groupedItems[priority].length}
					</span>
				{/each}
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportMoscowToJSON(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportMoscowToMarkdown(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	<div class="space-y-6">
		{#each priorityOrder as priority (priority)}
			{#if groupedItems[priority].length > 0}
				<div class="rounded-2xl border border-slate-200 bg-white/60 p-4">
					<h3 class="mb-3 flex items-center gap-2 text-lg font-bold text-slate-800">
						<span
							class="inline-block rounded-lg border px-2 py-1 text-sm {priorityColors[priority]}"
						>
							{priority}
						</span>
						<span class="text-sm font-semibold text-slate-600">
							({groupedItems[priority].length})
						</span>
					</h3>

					<div class="overflow-x-auto">
						<table class="w-full border-collapse text-sm">
							<thead>
								<tr class="border-b border-slate-200 text-left">
									<th class="w-1/2 px-3 py-2 font-semibold text-slate-600">Requirement</th>
									<th class="w-1/2 px-3 py-2 font-semibold text-slate-600">Justification</th>
								</tr>
							</thead>
							<tbody>
								{#each groupedItems[priority] as item, index (index)}
									<tr
										class={index !== groupedItems[priority].length - 1
											? 'border-b border-slate-100'
											: ''}
									>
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
				</div>
			{/if}
		{/each}
	</div>
</section>
