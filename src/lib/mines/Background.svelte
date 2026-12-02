<script lang="ts">
	import { untrack } from 'svelte';
	import { bgGrid, reducedMotion } from '../ui';
	import Board from './Board.svelte';
	import { Mines } from './engine.svelte';

	// a bot sweeping field after field behind the headline, forever
	let { w, h }: { w: number; h: number } = $props();

	const grid = $derived(bgGrid(w, h));
	let bg = $state<Mines | null>(null);

	$effect(() => {
		if (!w) return;
		const { cols, rows } = grid;
		const g = untrack(() => new Mines(cols, rows, true));
		bg = g;
		if (reducedMotion()) return;
		const id = setInterval(() => g.tick(), 50);
		return () => clearInterval(id);
	});
</script>

{#if bg}<Board game={bg} cell={grid.cell} variant="bg" />{/if}
