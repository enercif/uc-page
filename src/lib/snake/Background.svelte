<script lang="ts">
	import { untrack } from 'svelte';
	import { bgGrid, reducedMotion } from '../ui';
	import Board from './Board.svelte';
	import { Snake } from './engine.svelte';

	// bot snakes grazing behind the headline, forever
	let { w, h }: { w: number; h: number } = $props();

	const grid = $derived(bgGrid(w, h));
	let bg = $state<Snake | null>(null);

	$effect(() => {
		if (!w) return;
		const { cols, rows } = grid;
		const g = untrack(
			() =>
				new Snake(cols, rows, {
					bots: Math.max(2, Math.round(cols / 16)),
					food: Math.max(3, Math.round((cols * rows) / 60))
				})
		);
		bg = g;
		if (reducedMotion()) return;
		const id = setInterval(() => g.tick(), 110);
		return () => clearInterval(id);
	});
</script>

{#if bg}<Board game={bg} cell={grid.cell} variant="bg" />{/if}
