<script lang="ts">
	import type { EffortEstimation } from '$lib/types';

	let { items } = $props<{ items: EffortEstimation[] }>();

    let sortedItems = $derived.by(() => {
        return [...items].sort((a, b) => b.storyPoints - a.storyPoints);
    });

    let totalPoints = $derived(items.reduce((sum: number, item: EffortEstimation) => sum + item.storyPoints, 0));
</script>

<div class="space-y-4">
    <div class="rounded-2xl border border-blue-200 bg-blue-50 p-4 shadow-sm flex items-center justify-between">
        <h3 class="m-0 text-lg font-semibold text-blue-900">Total Estimated Effort</h3>
        <span class="text-2xl font-bold text-blue-700">{totalPoints} <span class="text-base font-normal text-blue-600">Story Points</span></span>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm">
        <h3 class="mb-3 flex items-center gap-2 text-lg font-bold text-slate-800">
            Estimation Results
        </h3>
        
        <div class="overflow-x-auto">
            <table class="w-full border-collapse text-sm">
                <thead>
                    <tr class="border-b border-slate-200 text-left">
                        <th class="w-1/12 px-3 py-2 font-semibold text-slate-600">Points</th>
                        <th class="w-5/12 px-3 py-2 font-semibold text-slate-600">Requirement</th>
                        <th class="w-6/12 px-3 py-2 font-semibold text-slate-600">Justification</th>
                    </tr>
                </thead>
                <tbody>
                    {#each sortedItems as item, index}
                        <tr class={index !== sortedItems.length - 1 ? 'border-b border-slate-100' : ''}>
                            <td class="px-3 py-3 align-top">
                                <span class="inline-flex items-center justify-center rounded-full bg-indigo-100 w-8 h-8 font-bold text-indigo-700">
                                    {item.storyPoints}
                                </span>
                            </td>
                            <td class="px-3 py-3 align-top">
                                <p class="m-0 text-slate-900">{item.requirement}</p>
                            </td>
                            <td class="px-3 py-3 align-top">
                                <p class="m-0 text-slate-600">{item.justification}</p>
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    </div>
</div>
