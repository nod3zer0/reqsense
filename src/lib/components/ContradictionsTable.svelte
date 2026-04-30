<script lang="ts">
	import type { ContradictionPair } from '$lib/types';

	let { items }: { items: ContradictionPair[] } = $props();
</script>

{#if items.length === 0}
	<div class="rounded-2xl border border-slate-200 bg-white/85 p-6 text-center shadow-sm">
		<p class="text-slate-600">No contradictions detected among the analyzed requirements.</p>
	</div>
{:else}
	<div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white/85 shadow-sm">
		<table class="w-full text-left text-sm">
			<thead class="border-b border-slate-200 bg-slate-50/50">
				<tr>
					<th class="p-4 font-semibold text-slate-700 w-1/3">Requirement 1</th>
					<th class="p-4 font-semibold text-slate-700 w-1/3">Requirement 2</th>
					<th class="p-4 font-semibold text-slate-700 w-1/3">Explanation</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each items as item}
					<tr class="hover:bg-slate-50/50">
						<td class="p-4 align-top">
							<p class="text-slate-700 text-sm">{item.requirement1}</p>
						</td>
						<td class="p-4 align-top">
							<p class="text-slate-700 text-sm">{item.requirement2}</p>
						</td>
						<td class="p-4 align-top">
							<p class="text-slate-600 italic leading-relaxed">{item.explanation}</p>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
