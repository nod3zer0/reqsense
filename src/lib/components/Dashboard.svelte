<script lang="ts">
	import { onMount } from 'svelte';
	import { Chart, registerables, type ChartConfiguration } from 'chart.js';

	Chart.register(...registerables);

	import type { BatchItem } from '$lib/types';

	let { items = [], threshold } = $props<{ items: BatchItem[]; threshold: number }>();

	let histogramCanvas: HTMLCanvasElement;
	let pieCanvas: HTMLCanvasElement;
	let categoriesCanvas: HTMLCanvasElement;

	let histogramChart: Chart | null = null;
	let pieChart: Chart | null = null;
	let categoriesChart: Chart | null = null;

	const getHistogramData = (dataItems: BatchItem[]): number[] => {
		const bins = Array(10).fill(0);
		dataItems.forEach((item) => {
			const bin = Math.min(9, Math.floor(item.result.score / 10));
			bins[bin]++;
		});
		return bins;
	};

	const getPassFailData = (dataItems: BatchItem[]): number[] => {
		const passed = dataItems.filter((i) => i.result.score >= threshold).length;
		const failed = dataItems.length - passed;
		return [passed, failed];
	};

	const getCategoriesData = (dataItems: BatchItem[]): number[] => {
		const ambiguities = dataItems.reduce((acc, i) => acc + i.result.ambiguities.length, 0);
		const consistency = dataItems.filter(
			(i) =>
				i.result.consistency &&
				!i.result.consistency.toLowerCase().includes('no significant') &&
				!i.result.consistency.toLowerCase().includes('no consistency')
		).length;
		const traceability = dataItems.filter(
			(i) =>
				i.result.traceability &&
				!i.result.traceability.toLowerCase().includes('no significant') &&
				!i.result.traceability.toLowerCase().includes('no traceability')
		).length;
		return [ambiguities, consistency, traceability];
	};

	let lowScorers = $derived(
		[...items]
			.sort((a, b) => a.result.score - b.result.score)
			.slice(0, 5)
			.filter((i) => i.result.score < threshold)
	);

	function updateCharts(): void {
		if (!items.length) return;

		if (histogramChart) {
			histogramChart.data.datasets[0].data = getHistogramData(items);
			histogramChart.update();
		}

		if (pieChart) {
			pieChart.data.datasets[0].data = getPassFailData(items);
			pieChart.update();
		}

		if (categoriesChart) {
			categoriesChart.data.datasets[0].data = getCategoriesData(items);
			categoriesChart.update();
		}
	}

	$effect(() => {
		// Reference both items and threshold so the effect re-runs when either changes
		void items;
		void threshold;
		updateCharts();
	});

	onMount(() => {
		const histConfig: ChartConfiguration<'bar'> = {
			type: 'bar',
			data: {
				labels: [
					'0-10',
					'10-20',
					'20-30',
					'30-40',
					'40-50',
					'50-60',
					'60-70',
					'70-80',
					'80-90',
					'90-100'
				],
				datasets: [
					{
						label: 'Requirements',
						data: getHistogramData(items),
						backgroundColor: '#3b82f6',
						borderRadius: 6
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: { legend: { display: false } },
				scales: {
					y: { beginAtZero: true, grid: { display: false } },
					x: { grid: { display: false } }
				}
			}
		};

		const pieConfig: ChartConfiguration<'doughnut'> = {
			type: 'doughnut',
			data: {
				labels: ['Passed', 'Failed'],
				datasets: [
					{
						data: getPassFailData(items),
						backgroundColor: ['#10b981', '#ef4444'],
						borderWidth: 0
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				cutout: '70%',
				plugins: { legend: { position: 'bottom' } }
			}
		};

		const catConfig: ChartConfiguration<'bar'> = {
			type: 'bar',
			data: {
				labels: ['Ambiguity', 'Consistency', 'Traceability'],
				datasets: [
					{
						data: getCategoriesData(items),
						backgroundColor: ['#f59e0b', '#f97316', '#6366f1'],
						borderRadius: 6
					}
				]
			},
			options: {
				indexAxis: 'y',
				responsive: true,
				maintainAspectRatio: false,
				plugins: { legend: { display: false } },
				scales: {
					x: { beginAtZero: true, grid: { display: false } },
					y: { grid: { display: false } }
				}
			}
		};

		histogramChart = new Chart(histogramCanvas, histConfig);
		pieChart = new Chart(pieCanvas, pieConfig);
		categoriesChart = new Chart(categoriesCanvas, catConfig);

		return () => {
			histogramChart?.destroy();
			pieChart?.destroy();
			categoriesChart?.destroy();
		};
	});
</script>

<div class="grid gap-6 md:grid-cols-2">
	<!-- Histogram -->
	<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
		<h3 class="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
			Score Distribution
		</h3>
		<div class="h-64">
			<canvas bind:this={histogramCanvas}></canvas>
		</div>
	</div>

	<!-- Pass/Fail Pie -->
	<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
		<h3 class="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
			Quality Pass Rate
		</h3>
		<div class="h-64">
			<canvas bind:this={pieCanvas}></canvas>
		</div>
	</div>

	<!-- Issues per Category -->
	<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
		<h3 class="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
			Issues by Category
		</h3>
		<div class="h-64">
			<canvas bind:this={categoriesCanvas}></canvas>
		</div>
	</div>

	<!-- Low Scorers — full width -->
	<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
		<h3 class="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
			Priority Fixes (Low Scorers)
		</h3>
		<div class="grid gap-3 overflow-x-hidden overflow-y-auto max-h-80 pr-2">
			{#if lowScorers.length === 0}
				<div class="flex flex-col items-center justify-center py-12 text-slate-400">
					<p class="text-sm">All requirements passed the threshold! 🎉</p>
				</div>
			{:else}
				{#each lowScorers as item, i (i)}
					<div
						class="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
					>
						<div
							class="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-red-100 text-sm font-bold text-red-700"
						>
							{item.result.score}
						</div>
						<div class="min-w-0 flex-1">
							<p
								class="m-0 line-clamp-2 text-sm font-medium leading-snug text-slate-800"
								title={item.requirement}
							>
								{item.requirement}
							</p>
							<p class="m-0 mt-1 text-xs text-slate-500">
								{item.result.ambiguities.length} ambiguity issue{item.result.ambiguities.length === 1
									? ''
									: 's'}
							</p>
						</div>
					</div>
				{/each}
			{/if}
		</div>
	</div>
</div>
