<script lang="ts">
	let {
		value = $bindable(65),
		label = 'Rewrite Threshold',
		description = 'If the quality score falls below this value, a rewrite will be suggested.'
	}: {
		value?: number;
		label?: string;
		description?: string;
	} = $props();
</script>

<div class="grid gap-2">
	<label for="threshold" class="text-[0.95rem] font-semibold">
		{label}: <span class="text-blue-700">{value}</span>
	</label>
	<p class="m-0 text-xs text-slate-500">{description}</p>
	<input
		id="threshold"
		name="threshold"
		type="range"
		min="0"
		max="100"
		step="5"
		bind:value
		class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
	/>
</div>
