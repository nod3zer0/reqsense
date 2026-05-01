<script lang="ts">
	import type { Operation } from '$lib/types';

	let {
		value,
		onChange,
		available
	}: {
		value: Operation;
		onChange: (op: Operation) => void;
		available?: Operation[];
	} = $props();

	const allTabs: { id: Operation; label: string }[] = [
		{ id: 'analyze', label: 'Analyze quality' },
		{ id: 'generate', label: 'Generate requirements' },
		{ id: 'testcases', label: 'Generate test cases' },
		{ id: 'classify', label: 'Classify (FR / NFR)' },
		{ id: 'ears', label: 'EARS Compliance' },
		{ id: 'contradictions', label: 'Contradictions' },
		{ id: 'moscow', label: 'MoSCoW Prioritization' },
		{ id: 'estimation', label: 'Effort Estimation' }
	];

	let tabs = $derived(available ? allTabs.filter((t) => available.includes(t.id)) : allTabs);
</script>

<div class="mb-3 flex gap-2">
	{#each tabs as tab (tab.id)}
		<button
			type="button"
			class="cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-semibold {value === tab.id
				? 'bg-blue-100 text-blue-800'
				: 'bg-slate-100 text-slate-600'}"
			onclick={() => onChange(tab.id)}
		>
			{tab.label}
		</button>
	{/each}
</div>
