<script lang="ts">
	import type { Cell, Mines } from './engine.svelte';

	let { game, cell, variant }: { game: Mines; cell: number; variant: 'bg' | 'field' } = $props();

	const STYLE = {
		bg: {
			root: 'absolute inset-0',
			hidden: 'text-ink/16 bg-ink/3',
			empty: 'text-ink/9',
			num: 'text-ink/30',
			flag: 'text-ink/48 bg-ink/3',
			boom: 'text-paper bg-ink/40'
		},
		field: {
			root: 'relative box-content border border-ink cursor-pointer',
			hidden: 'text-ink/45 bg-ink/8',
			empty: 'text-ink/12',
			num: 'text-ink',
			flag: 'text-ink bg-ink/8',
			boom: 'text-paper bg-ink'
		}
	};
	const s = $derived(STYLE[variant]);
	const ended = $derived(game.over || game.boom >= 0);

	/** [class, glyph]: covered tiles, flags, numbers; mines and wrong flags show once it went off */
	function look(c: Cell, i: number): [string, string] {
		if (i === game.boom) return [s.boom, '**'];
		if (c.open) return c.n ? [s.num, String(c.n)] : [s.empty, '.'];
		if (c.flag) return [s.flag, ended && !c.mine ? 'x' : '|>'];
		return ended && c.mine ? [s.flag, '*'] : [s.hidden, '[]'];
	}
</script>

<div
	class="grid font-mono {s.root}"
	style:--c="{cell}px"
	style:grid-template-columns="repeat({game.cols}, var(--c))"
	aria-hidden="true"
>
	{#each game.cells as c, i (i)}
		{@const [cls, g] = look(c, i)}
		<span class="cell text-[length:min(calc(var(--c)*0.8),16px)] {cls}" data-g={g}></span>
	{/each}
</div>
