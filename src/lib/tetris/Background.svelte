<script lang="ts">
	import { untrack } from 'svelte';
	import { bgGrid, reducedMotion } from '../ui';
	import Board from './Board.svelte';
	import { Tetris } from './engine.svelte';

	// endless autoplay behind the headline
	let { w, h }: { w: number; h: number } = $props();

	const grid = $derived(bgGrid(w, h));
	let bg = $state<Tetris | null>(null);

	$effect(() => {
		if (!w) return;
		const { cols, rows } = grid;
		const g = untrack(
			() => new Tetris(cols, rows, { bots: Math.max(1, Math.round(cols / 24)), fill: 0.3 })
		);
		bg = g;
		if (reducedMotion()) return;
		const id = setInterval(() => g.tick(), 3000 / rows); // a piece crosses the screen in ~3s
		return () => clearInterval(id);
	});
</script>

{#if bg}<Board game={bg} cell={grid.cell} variant="bg" />{/if}
