<script lang="ts">
	import { untrack } from 'svelte';
	import { bgGrid, rand, reducedMotion } from '../ui';
	import { Stacker } from './engine.svelte';
	import Tower from './Tower.svelte';

	// a row of cranes building towers behind the headline, forever
	let { w, h }: { w: number; h: number } = $props();

	const grid = $derived(bgGrid(w, h));
	let lanes = $state<Stacker[]>([]);

	$effect(() => {
		if (!w) return;
		const { cols, rows } = grid;
		const ls = untrack(() =>
			Array.from({ length: Math.ceil(cols / 10) }, () => {
				const s = new Stacker(10, rows, true);
				s.prefill(rand(rows / 2));
				return s;
			})
		);
		lanes = ls;
		if (reducedMotion()) return;
		const id = setInterval(() => ls.forEach((s) => s.tick()), 90);
		return () => clearInterval(id);
	});
</script>

<div class="absolute inset-0 flex">
	{#each lanes as game, i (i)}
		<Tower {game} cell={grid.cell} variant="bg" />
	{/each}
</div>
