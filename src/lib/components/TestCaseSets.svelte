<script lang="ts">
	import { exportTestCasesToJSON, exportTestCasesToMarkdown } from '$lib/export';
	import type { TestCaseSet } from '$lib/types';

	let { sets = [] } = $props<{ sets: TestCaseSet[] }>();

	function setToGherkin(set: TestCaseSet): string {
		const lines: string[] = [];
		lines.push(`Feature: ${set.requirement}`);
		for (const scenario of set.scenarios) {
			lines.push('');
			lines.push(`  Scenario: ${scenario.name}`);
			scenario.given.forEach((s, i) => lines.push(`    ${i === 0 ? 'Given' : 'And'} ${s}`));
			scenario.when.forEach((s, i) => lines.push(`    ${i === 0 ? 'When' : 'And'} ${s}`));
			scenario.then.forEach((s, i) => lines.push(`    ${i === 0 ? 'Then' : 'And'} ${s}`));
		}
		return lines.join('\n');
	}

	async function copyAll() {
		const text = sets.map(setToGherkin).join('\n\n');
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// ignore — clipboard not available
		}
	}

	const totalScenarios = $derived(
		sets.reduce((sum: number, s: TestCaseSet) => sum + s.scenarios.length, 0)
	);
</script>

<section
	class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
>
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="m-0 text-lg font-semibold">
			Test cases ({sets.length} requirement{sets.length === 1 ? '' : 's'} · {totalScenarios}
			scenario{totalScenarios === 1 ? '' : 's'})
		</h2>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={copyAll}
				class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
			>
				Copy all (.feature)
			</button>
			<div class="flex gap-1 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => exportTestCasesToJSON(sets)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export JSON
				</button>
				<button
					type="button"
					onclick={() => exportTestCasesToMarkdown(sets)}
					class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
				>
					Export MD
				</button>
			</div>
		</div>
	</div>

	<div class="grid gap-3">
		{#each sets as set, si (si)}
			<article class="rounded-xl border border-slate-200 bg-slate-50 p-3">
				<header class="mb-2">
					<p class="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
						Requirement
					</p>
					<p class="m-0 text-sm leading-relaxed text-slate-900">{set.requirement}</p>
				</header>

				{#if set.scenarios.length === 0}
					<p class="m-0 text-sm text-slate-600 italic">No scenarios generated.</p>
				{:else}
					<div class="grid gap-2">
						{#each set.scenarios as scenario, i (i)}
							<div class="rounded-lg border border-slate-200 bg-white p-2.5 text-sm shadow-xs">
								<p class="m-0 mb-1.5 font-semibold text-slate-900">
									<span
										class="mr-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-800"
										>Scenario</span
									>
									{scenario.name}
								</p>
								<ul class="m-0 grid gap-0.5 pl-0 list-none font-mono text-xs leading-relaxed">
									{#each scenario.given as step, gi (gi)}
										<li class="text-slate-700">
											<span class="font-bold text-blue-700">{gi === 0 ? 'Given' : 'And'}</span>
											{step}
										</li>
									{/each}
									{#each scenario.when as step, wi (wi)}
										<li class="text-slate-700">
											<span class="font-bold text-amber-700">{wi === 0 ? 'When' : 'And'}</span>
											{step}
										</li>
									{/each}
									{#each scenario.then as step, ti (ti)}
										<li class="text-slate-700">
											<span class="font-bold text-emerald-700">{ti === 0 ? 'Then' : 'And'}</span>
											{step}
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				{/if}
			</article>
		{/each}
	</div>
</section>
