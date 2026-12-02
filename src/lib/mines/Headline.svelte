<script lang="ts">
	import { onMount } from 'svelte';
	import { pixels } from '../font';
	import { rand, reducedMotion } from '../ui';
	import { around } from './engine.svelte';

	// headline hidden under tiles, its letters are the mines: a sweeper clears the field
	// and flags them. The cursor covers tiles again, the sweeper follows it.
	let { lines }: { lines: string[] } = $props();

	const px = $derived(pixels(lines));
	const size = $derived(px.cols * px.rows);
	const nb = (i: number) => around(i, px.cols, px.rows);
	const mine = $derived.by(() => {
		const m = Array<boolean>(size).fill(false);
		for (const [x, y] of px.letters.flat()) m[y * px.cols + x] = true;
		return m;
	});
	const n = $derived(mine.map((_, i) => nb(i).filter((j) => mine[j]).length));
	let shown = $state<boolean[]>([]);
	let cursor: number | null = null;
	let last = 0;
	let el: HTMLElement;

	/** uncover a cell, zeros flood like in the game */
	function show(i: number) {
		const todo = [i];
		shown[i] = true;
		while (todo.length) {
			const k = todo.pop()!;
			if (mine[k] || n[k]) continue;
			for (const j of nb(k))
				if (!shown[j]) {
					shown[j] = true;
					todo.push(j);
				}
		}
	}

	/** next covered cell on the edge of the cleared area, nearest to the cursor or the last move */
	function tick() {
		const from = cursor ?? last;
		const [fx, fy] = [from % px.cols, (from / px.cols) | 0];
		let best = -1;
		let d = Infinity;
		for (let i = 0; i < size; i++) {
			if (shown[i] || !nb(i).some((j) => shown[j])) continue;
			const di = Math.hypot((i % px.cols) - fx, ((i / px.cols) | 0) - fy);
			if (di < d) [best, d] = [i, di];
		}
		if (best < 0) {
			if (shown.some(Boolean)) return; // all clear
			const zeros = n.flatMap((v, i) => (v || mine[i] ? [] : [i]));
			best = zeros[rand(zeros.length)];
		}
		show((last = best));
	}

	onMount(() => {
		if (reducedMotion()) return void (shown = Array<boolean>(size).fill(true));
		const id = setInterval(tick, 20); // ~9s to clear the whole headline
		return () => clearInterval(id);
	});

	function cover(e: PointerEvent) {
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const c = rect.width / px.cols; // cell size is CSS-driven (clamp), so measure it
		const x = Math.floor((e.clientX - rect.left) / c);
		const y = Math.floor((e.clientY - rect.top) / c);
		const inside = x >= 0 && y >= 0 && x < px.cols && y < px.rows;
		cursor = inside ? y * px.cols + x : null;
		if (!inside || reducedMotion()) return;
		for (let i = 0; i < size; i++)
			if (((i % px.cols) - x) ** 2 + (((i / px.cols) | 0) - y) ** 2 <= 5) shown[i] = false;
	}
</script>

<svelte:window onpointermove={cover} />
<svelte:document onpointerleave={() => (cursor = null)} />

<div
	bind:this={el}
	class="absolute inset-0 grid"
	style:grid-template-columns="repeat({px.cols}, var(--c))"
	aria-hidden="true"
>
	{#each { length: size }, i (i)}
		<span
			class="cell {!shown[i] ? 'bg-ink/4 text-ink/20' : mine[i] ? 'bg-ink/8' : 'text-ink/25'}"
			data-g={!shown[i] ? '[]' : mine[i] ? '|>' : n[i] || ''}
		></span>
	{/each}
</div>
