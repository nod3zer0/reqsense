<script lang="ts">
	type Phase = 'idle' | 'busy' | 'result' | 'error';

	let {
		phase,
		submitLabel,
		busyLabel,
		statusBusy,
		statusResult,
		statusIdle = 'Ready',
		statusError = 'Please resolve the issue and retry',
		error
	}: {
		phase: Phase;
		submitLabel: string;
		busyLabel: string;
		statusBusy: string;
		statusResult: string;
		statusIdle?: string;
		statusError?: string;
		error?: string;
	} = $props();
</script>

<div class="flex flex-wrap items-center gap-3">
	<button
		type="submit"
		disabled={phase === 'busy'}
		class="cursor-pointer rounded-xl border-0 bg-linear-to-br from-blue-700 to-teal-700 px-4 py-2 text-[0.95rem] font-semibold text-white disabled:cursor-wait disabled:opacity-75"
	>
		{phase === 'busy' ? busyLabel : submitLabel}
	</button>
	<span
		class="text-sm text-slate-700"
		class:text-blue-700={phase === 'busy'}
		class:text-teal-700={phase === 'result'}
		class:text-red-700={phase === 'error'}
	>
		{#if phase === 'idle'}
			{statusIdle}
		{:else if phase === 'busy'}
			{statusBusy}
		{:else if phase === 'result'}
			{statusResult}
		{:else}
			{statusError}
		{/if}
	</span>
</div>

{#if error}
	<p class="m-0 rounded-xl border border-red-200 bg-red-100 px-3 py-2 text-red-800">
		{error}
	</p>
{/if}
