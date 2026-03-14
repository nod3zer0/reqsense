<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<title>ReqSense AI · IEEE 29148 Requirement Analyzer</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<div
	class="grid min-h-dvh grid-rows-[auto_1fr] bg-[radial-gradient(circle_at_top_left,_#f8fbff,_#eef4ff_42%,_#e8edf7_100%)] text-slate-900"
>
	<header class="flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-4 backdrop-blur-sm">
		<div class="flex items-center gap-3">
			<div
				class="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-blue-600 to-teal-500 ring-4 ring-blue-100"
				aria-hidden="true"
			></div>
			<div>
				<p class="m-0 text-base font-bold">ReqSense AI</p>
				<p class="m-0 mt-0.5 text-xs text-slate-600">Software Requirements Engineering Platform</p>
			</div>
		</div>
		<nav aria-label="Primary">
			<a
				href="/"
				aria-current="page"
				class="inline-block rounded-lg bg-blue-100 px-3 py-1.5 text-sm font-semibold text-blue-800 no-underline"
				>Analyzer</a
			>
		</nav>
	</header>

	<main class="mx-auto my-6 w-[min(1100px,calc(100%-2rem))]">
		{@render children()}
	</main>
</div>
