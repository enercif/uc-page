<script lang="ts">
	import { DROP_MS, GLYPH, type Tetris } from './tetris.svelte';

	let { game, cell, variant }: { game: Tetris; cell: number; variant: 'bg' | 'field' } = $props();

	const STYLE = {
		bg: {
			root: 'absolute inset-0',
			empty: 'text-ink/9',
			f: 'text-ink/22 bg-ink/3',
			a: 'text-ink/48 bg-ink/3'
		},
		field: {
			root: 'relative box-content border border-ink',
			empty: 'text-ink/12',
			f: 'text-ink/70 bg-ink/8',
			a: 'text-ink bg-ink/8'
		}
	};
	const s = $derived(STYLE[variant]);
</script>

<!-- locked cells as a fine-grained grid, falling pieces as a translated overlay -->
<div
	class="grid font-mono {s.root}"
	style:--c="{cell}px"
	style:grid-template-columns="repeat({game.cols}, var(--c))"
	aria-hidden="true"
>
	{#each game.board as row, y (y)}
		{@const clearing = game.clearing.includes(y)}
		{#each row as t, x (x)}
			{#if t && clearing}
				<!-- full row: flash, then dissolve from the center outwards -->
				<span
					class="cell animate-clear {s.f}"
					style:animation-delay="{Math.abs(x - (game.cols - 1) / 2) * 12}ms"
					data-g={GLYPH[t]}
				></span>
			{:else if t}
				<span class="cell {s.f}" data-g={GLYPH[t]}></span>
			{:else}
				<!-- keep the dot small on big phone cells -->
				<span class="cell text-[length:min(calc(var(--c)*0.8),16px)] {s.empty}" data-g="."></span>
			{/if}
		{/each}
	{/each}
	{#each game.pieces as p, i (i)}
		{#if variant === 'field' && !p.dropping}
			{@const gy = game.landing(p)}
			<!-- shadow: where the piece will land -->
			{#each p.cells as [cx, cy], j (j)}
				<span
					class="absolute top-0 left-0 cell border border-dashed border-ink/40 text-ink/20"
					style:translate="{(p.x + cx) * cell}px {(gy + cy) * cell}px"
					data-g={GLYPH[p.t]}
				></span>
			{/each}
		{/if}
		{#each p.cells as [cx, cy], j (j)}
			<span
				class="absolute top-0 left-0 cell {s.a}"
				style:translate="{(p.x + cx) * cell}px {(p.y + cy) * cell}px"
				style:transition={p.dropping ? `translate ${DROP_MS}ms ease-in` : null}
				data-g={GLYPH[p.t]}
			></span>
		{/each}
	{/each}
</div>
