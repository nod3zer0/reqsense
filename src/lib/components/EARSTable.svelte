<script lang="ts">
	import { exportEARSToJSON, exportEARSToMarkdown } from '$lib/export';
	import type { EARSAnalysis } from '$lib/types';

	let { items = [] }: { items: EARSAnalysis[] } = $props();

	let compliantCount = $derived(items.filter((item) => item.isCompliant).length);
	let nonCompliantCount = $derived(items.length - compliantCount);
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			EARS Notation Compliance ({items.length} requirement{items.length === 1 ? '' : 's'})
		</h2>
		<div class="flex flex-wrap items-center gap-2">
			<div class="flex gap-2 text-sm">
				<span class="rounded-md bg-green-100 px-2 py-0.5 font-bold text-green-800"
					>Compliant: {compliantCount}</span
				>
				{#if nonCompliantCount > 0}
					<span class="rounded-md bg-red-100 px-2 py-0.5 font-bold text-red-800"
						>Non-Compliant: {nonCompliantCount}</span
					>
				{/if}
			</div>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportEARSToJSON(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportEARSToMarkdown(items)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-sm">
			<thead>
				<tr class="border-b border-slate-200 text-left">
					<th class="px-3 py-2 font-semibold text-slate-600">#</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Requirement</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Pattern</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Compliance</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Feedback</th>
					<th class="px-3 py-2 font-semibold text-slate-600">Suggested Rewrite</th>
				</tr>
			</thead>
			<tbody>
				{#each items as item, i (i)}
					<tr class="border-b border-slate-100 align-top hover:bg-slate-50">
						<td class="px-3 py-2 text-slate-500">{i + 1}</td>
						<td class="max-w-md px-3 py-2 text-slate-900">{item.requirement}</td>
						<td class="px-3 py-2">
							<span
								class="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700"
							>
								{item.pattern}
							</span>
						</td>
						<td class="px-3 py-2">
							<span
								class="inline-block rounded-full px-2 py-0.5 text-xs font-bold {item.isCompliant
									? 'bg-green-100 text-green-800'
									: 'bg-red-100 text-red-800'}"
							>
								{item.isCompliant ? 'Compliant' : 'Non-Compliant'}
							</span>
						</td>
						<td class="max-w-xs px-3 py-2 text-xs text-slate-600">{item.feedback}</td>
						<td class="max-w-xs px-3 py-2 text-xs text-slate-700 italic">
							{item.suggestedRewrite || '—'}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
