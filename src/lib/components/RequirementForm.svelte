<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import FormFooter from './FormFooter.svelte';
	import type { Snippet } from 'svelte';

	let {
		action,
		inputName,
		value = $bindable(''),
		label,
		placeholder,
		submitLabel,
		busyLabel,
		statusBusy,
		statusResult,
		phase,
		error,
		onSubmit,
		onValidationFail,
		children
	}: {
		action: string;
		inputName: string;
		value?: string;
		label: string;
		placeholder: string;
		submitLabel: string;
		busyLabel: string;
		statusBusy: string;
		statusResult: string;
		phase: 'idle' | 'busy' | 'result' | 'error';
		error?: string;
		onSubmit?: () => void;
		onValidationFail?: () => void;
		children?: Snippet;
	} = $props();
</script>

<form
	method="POST"
	{action}
	class="grid gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-[0_12px_40px_-30px_#0f172a]"
	use:enhance={({ cancel }) => {
		if (!value.trim()) {
			onValidationFail?.();
			cancel();
			return;
		}

		onSubmit?.();

		return async ({ result }) => {
			await applyAction(result);
		};
	}}
>
	{@render children?.()}

	<label for={inputName} class="text-[0.95rem] font-semibold">{label}</label>
	<textarea
		id={inputName}
		name={inputName}
		bind:value
		class="box-border min-h-56 w-full resize-y rounded-2xl border border-slate-300 bg-white p-3 leading-relaxed text-slate-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
		{placeholder}
		required
	></textarea>

	<FormFooter {phase} {submitLabel} {busyLabel} {statusBusy} {statusResult} {error} />
</form>
