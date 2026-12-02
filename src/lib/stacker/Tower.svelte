<script lang="ts">
	import { HANG, type Stacker } from './engine.svelte';

	let { game, cell, variant }: { game: Stacker; cell: number; variant: 'bg' | 'field' } = $props();

	const STYLE = {
		bg: {
			root: 'shrink-0',
			empty: 'text-ink/9',
			crane: 'text-ink/22',
			floor: 'text-ink/22 bg-ink/3',
			block: 'text-ink/48 bg-ink/3'
		},
		field: {
			root: 'box-content border border-ink',
			empty: 'text-ink/12',
			crane: 'text-ink/50',
			floor: 'text-ink/70 bg-ink/8',
			block: 'text-ink bg-ink/8'
		}
	};
	const s = $derived(STYLE[variant]);

	/** px offset of a level in the current view */
	const y = (level: number) => (game.top - level) * cell;
	const visible = $derived(
		game.floors.flatMap((f, level) => (game.top - level < game.rows ? [{ ...f, level }] : []))
	);
	const b = $derived(game.block);
	const blockLevel = $derived(game.dropMs ? game.floors.length : game.top - HANG);
</script>

{#snippet span(w: number, glyph: string, cls: string)}
	{#each { length: w }, i (i)}<span class="cell {cls}" data-g={glyph}></span>{/each}
{/snippet}

<!-- dot grid with the crane jib as top row; floors, block and cut-offs as translated overlays -->
<div
	class="relative grid overflow-hidden font-mono {s.root}"
	style:--c="{cell}px"
	style:grid-template-columns="repeat({game.cols}, var(--c))"
	style:height="{game.rows * cell}px"
	aria-hidden="true"
>
	{#each { length: game.cols * game.rows }, i (i)}
		{#if i < game.cols}
			<span class="cell {s.crane}" data-g="/\"></span>
		{:else}
			<span class="cell text-[length:min(calc(var(--c)*0.8),16px)] {s.empty}" data-g="."></span>
		{/if}
	{/each}

	<!-- cable, centered over the block -->
	{#each { length: HANG - 1 }, i (i)}
		<span
			class="absolute top-0 left-0 cell {s.crane}"
			style:translate="{(b.x + b.w / 2 - 0.5) * cell}px {(i + 1) * cell}px"
			data-g="|"
		></span>
	{/each}

	{#each visible as f (f.level)}
		<div
			class="absolute top-0 left-0 flex transition-[translate] duration-200 ease-out"
			style:translate="{f.x * cell}px {y(f.level)}px"
		>
			{@render span(f.w, f.level ? '[]' : '##', s.floor)}
		</div>
	{/each}

	{#if !game.over}
		<div
			class="absolute top-0 left-0 flex"
			style:translate="{b.x * cell}px {y(blockLevel)}px"
			style:transition={game.dropMs ? `translate ${game.dropMs}ms ease-in` : null}
		>
			{@render span(b.w, '[]', s.block)}
		</div>
	{/if}

	{#each game.bits as bit (bit.id)}
		<div class="absolute top-0 left-0" style:translate="{bit.x * cell}px {y(bit.level)}px">
			<div class="flex animate-fall motion-reduce:hidden">
				{@render span(bit.w, '[]', s.block)}
			</div>
		</div>
	{/each}
</div>
