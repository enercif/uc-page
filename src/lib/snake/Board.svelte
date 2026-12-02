<script lang="ts">
	import { head, type Snake } from './engine.svelte';

	let { game, cell, variant }: { game: Snake; cell: number; variant: 'bg' | 'field' } = $props();

	const STYLE = {
		bg: {
			root: 'absolute inset-0',
			empty: 'text-ink/9',
			food: 'text-ink/30',
			body: 'text-ink/22 bg-ink/3',
			head: 'text-ink/48 bg-ink/3'
		},
		field: {
			root: 'relative box-content border border-ink',
			empty: 'text-ink/12',
			food: 'text-ink',
			body: 'text-ink/70 bg-ink/8',
			head: 'text-ink bg-ink/8'
		}
	};
	const s = $derived(STYLE[variant]);
</script>

{#snippet at(x: number, y: number, cls: string, glyph: string)}
	<span
		class="absolute top-0 left-0 cell {cls}"
		style:translate="{x * cell}px {y * cell}px"
		data-g={glyph}
	></span>
{/snippet}

<!-- dot grid, food and snakes as translated overlays -->
<div
	class="grid font-mono {s.root}"
	style:--c="{cell}px"
	style:grid-template-columns="repeat({game.cols}, var(--c))"
	aria-hidden="true"
>
	{#each { length: game.cols * game.rows }, i (i)}
		<span class="cell text-[length:min(calc(var(--c)*0.8),16px)] {s.empty}" data-g="."></span>
	{/each}
	{#each game.food as [x, y], i (i)}
		{@render at(x, y, s.food, '<>')}
	{/each}
	{#each game.worms as w, i (i)}
		{#each w.body as [x, y], j (j)}
			{@render at(x, y, j ? s.body : s.head, j ? '[]' : game.over ? 'xx' : head(w.dir))}
		{/each}
	{/each}
</div>
