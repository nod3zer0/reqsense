<script lang="ts">
	import type { MoscowPrioritization } from '$lib/types';

	let { items } = $props<{ items: MoscowPrioritization[] }>();

	const priorityColors: Record<string, string> = {
		Must: 'bg-red-100 text-red-800 border-red-200',
		Should: 'bg-orange-100 text-orange-800 border-orange-200',
		Could: 'bg-blue-100 text-blue-800 border-blue-200',
		"Won't": 'bg-slate-100 text-slate-800 border-slate-200'
	};
    
    const priorityOrder = ['Must', 'Should', 'Could', "Won't"];

    let groupedItems = $derived.by(() => {
        const groups: Record<string, MoscowPrioritization[]> = {
            Must: [],
            Should: [],
            Could: [],
            "Won't": []
        };
        for (const item of items) {
            if (groups[item.priority]) {
                groups[item.priority].push(item);
            } else {
                // Fallback if AI hallucinates priority
                groups["Won't"].push(item);
            }
        }
        return groups;
    });
</script>

<div class="space-y-6">
    {#each priorityOrder as priority}
        {#if groupedItems[priority].length > 0}
            <div class="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm">
                <h3 class="mb-3 flex items-center gap-2 text-lg font-bold text-slate-800">
                    <span class="inline-block rounded-lg border px-2 py-1 text-sm {priorityColors[priority]}">
                        {priority}
                    </span>
                    ({groupedItems[priority].length})
                </h3>
                
                <div class="overflow-x-auto">
                    <table class="w-full border-collapse text-sm">
                        <thead>
                            <tr class="border-b border-slate-200 text-left">
                                <th class="w-1/2 px-3 py-2 font-semibold text-slate-600">Requirement</th>
                                <th class="w-1/2 px-3 py-2 font-semibold text-slate-600">Justification</th>
                            </tr>
                        </thead>
                        <tbody>
                            {#each groupedItems[priority] as item, index}
                                <tr class={index !== groupedItems[priority].length - 1 ? 'border-b border-slate-100' : ''}>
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
        {/if}
    {/each}
</div>
