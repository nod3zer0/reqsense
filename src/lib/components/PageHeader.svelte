<script lang="ts">
	let { title, description }: { title: string; description: string } = $props();
</script>

<section class="mb-4">
	<h1 class="m-0 text-[clamp(1.45rem,1.1rem+1.2vw,2rem)] leading-tight tracking-tight">{title}</h1>
	<p class="mt-2 max-w-[72ch] text-slate-700">{description}</p>
</section>
