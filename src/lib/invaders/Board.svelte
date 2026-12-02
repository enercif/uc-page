<script lang="ts">
	import { GLYPH, type Invaders } from './engine.svelte';

	let { game, cell, variant }: { game: Invaders; cell: number; variant: 'bg' | 'field' } = $props();

	const STYLE = {
		bg: {
			root: 'absolute inset-0',
			empty: 'text-ink/9',
			alien: 'text-ink/30 bg-ink/3',
			ship: 'text-ink/48',
			shot: 'text-ink/40'
		},
		field: {
			root: 'relative box-content border border-ink',
			empty: 'text-ink/12',
			alien: 'text-ink/70 bg-ink/8',
			ship: 'text-ink',
			shot: 'text-ink'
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

<!-- dot grid, formation, cannons, shots and bombs as translated overlays -->
<div
	class="grid font-mono {s.root}"
	style:--c="{cell}px"
	style:grid-template-columns="repeat({game.cols}, var(--c))"
	aria-hidden="true"
>
	{#each { length: game.cols * game.rows }, i (i)}
		<span class="cell text-[length:min(calc(var(--c)*0.8),16px)] {s.empty}" data-g="."></span>
	{/each}
	{#each game.aliens as a, i (i)}
		{@render at(a.x, a.y, s.alien, GLYPH[a.t][game.frame])}
	{/each}
	{#each game.shots as b, i (i)}
		{@render at(b.x, b.y, s.shot, '|')}
	{/each}
	{#each game.bombs as b, i (i)}
		{@render at(b.x, b.y, s.shot, ':')}
	{/each}
	{#each game.ships as p, i (i)}
		{#if !p.dead}{@render at(p.x, game.rows - 1, s.ship, '/\\')}{/if}
	{/each}
	{#each game.booms as b (b.id)}
		{@render at(b.x, b.y, s.ship, '**')}
	{/each}
</div>
