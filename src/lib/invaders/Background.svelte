<script lang="ts">
	import { untrack } from 'svelte';
	import { bgGrid, reducedMotion } from '../ui';
	import Board from './Board.svelte';
	import { Invaders } from './engine.svelte';

	// bot cannons shooting down formation after formation behind the headline, forever
	let { w, h }: { w: number; h: number } = $props();

	const grid = $derived(bgGrid(w, h));
	let bg = $state<Invaders | null>(null);

	$effect(() => {
		if (!w) return;
		const { cols, rows } = grid;
		const g = untrack(() => new Invaders(cols, rows, Math.max(1, Math.round(cols / 18))));
		bg = g;
		if (reducedMotion()) return;
		const id = setInterval(() => g.tick(), 40);
		return () => clearInterval(id);
	});
</script>

{#if bg}<Board game={bg} cell={grid.cell} variant="bg" />{/if}
