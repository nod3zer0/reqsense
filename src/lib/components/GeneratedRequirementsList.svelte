<script lang="ts">
	import { exportGeneratedToJSON, exportGeneratedToMarkdown } from '$lib/export';
	import type { GeneratedRequirement } from '$lib/types';

	let {
		requirements = [],
		showCount = false
	}: { requirements: GeneratedRequirement[]; showCount?: boolean } = $props();

	async function copyAll() {
		const text = requirements.map((r) => `${r.id}: ${r.text}`).join('\n');
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// ignore — clipboard not available
		}
	}
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			Generated requirements{showCount ? ` (${requirements.length})` : ''}
		</h2>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={copyAll}
				class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
			>
				Copy all
			</button>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportGeneratedToJSON(requirements)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportGeneratedToMarkdown(requirements)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	<ol class="m-0 grid gap-2 pl-0">
		{#each requirements as req (req.id)}
			<li class="grid gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 list-none">
				<div class="flex flex-wrap items-baseline gap-2">
					<span class="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800"
						>{req.id}</span
					>
					<p class="m-0 leading-relaxed text-slate-900">{req.text}</p>
				</div>
				{#if req.rationale}
					<p class="m-0 text-sm text-slate-600">
						<span class="font-semibold">Rationale:</span>
						{req.rationale}
					</p>
				{/if}
			</li>
		{/each}
	</ol>
</section>
