<script lang="ts">
	import { onMount } from 'svelte';
	import { scale } from 'svelte/transition';
	import { pixels } from '../font';
	import { rand, reducedMotion } from '../ui';
	import { GLYPH } from './engine.svelte';

	// headline as a marching formation; a cannon below shoots it cell by cell, aimed by the cursor. Hits grow back.
	let { lines }: { lines: string[] } = $props();

	const SWAY = [0, 1, 0, -1];
	const px = $derived(pixels(lines));
	const cells = $derived(px.letters.flat());
	let gone = $state<boolean[]>([]);
	let booms = $state<{ x: number; y: number; id: number }[]>([]);
	let step = $state(0);
	let gun = $state<number | null>(null); // cannon column, stays null under reduced motion
	let shot = $state<[number, number] | null>(null);
	let target: number | null = null;
	let wander = 0;
	let t = 0;
	let ids = 0;
	let el: HTMLElement;

	const dx = $derived(SWAY[step]);
	const alive = (x: number) => cells.some(([cx], i) => !gone[i] && cx + dx === x);

	function tick() {
		if (++t % 15 === 0) step = (step + 1) % SWAY.length;
		let g = gun!;
		// no cursor: walk to a random column that still has cells
		if (target === null && (g === wander || !alive(wander))) {
			const left = cells.filter((_, i) => !gone[i]);
			if (left.length) wander = left[rand(left.length)][0] + dx;
		}
		const goal = target ?? wander;
		if (goal !== g) gun = g += Math.sign(goal - g);
		if (!shot && alive(g)) shot = [g, px.rows];
		if (!shot) return;
		const [x, y] = [shot[0], shot[1] - 1];
		const i = cells.findIndex(([cx, cy], j) => !gone[j] && cx + dx === x && cy === y);
		shot = i < 0 && y >= 0 ? [x, y] : null;
		if (i < 0) return;
		gone[i] = true;
		const id = ids++;
		booms.push({ x, y, id });
		setTimeout(() => (booms = booms.filter((b) => b.id !== id)), 200);
		setTimeout(() => (gone[i] = false), 4000);
	}

	onMount(() => {
		if (reducedMotion()) return;
		gun = wander = px.cols >> 1;
		const id = setInterval(tick, 40);
		return () => clearInterval(id);
	});

	function aim(e: PointerEvent) {
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const c = rect.width / px.cols; // cell size is CSS-driven (clamp), so measure it
		const x = Math.floor((e.clientX - rect.left) / c);
		const y = Math.floor((e.clientY - rect.top) / c);
		const m = 4; // follow the cursor a few cells beyond the letters
		target =
			x >= -m && y >= -m && x < px.cols + m && y <= px.rows + m
				? Math.max(0, Math.min(px.cols - 1, x))
				: null;
	}
	const rest = () => (target = null);
</script>

<svelte:window
	onpointermove={aim}
	onpointerup={(e: PointerEvent) => e.pointerType !== 'mouse' && rest()}
/>
<svelte:document onpointerleave={rest} />

{#snippet at(x: number, y: number, cls: string, glyph: string)}
	<span
		class="absolute cell {cls}"
		style:left="calc(var(--c) * {x})"
		style:top="calc(var(--c) * {y})"
		data-g={glyph}
	></span>
{/snippet}

<div bind:this={el} class="absolute inset-0" aria-hidden="true">
	<!-- the formation steps sideways as a whole, glyphs flip with every step -->
	<div class="absolute inset-0" style:translate="calc(var(--c) * {dx}) 0">
		{#each cells as [x, y], i (i)}
			{#if !gone[i]}
				<span
					class="absolute cell bg-ink/8"
					style:left="calc(var(--c) * {x})"
					style:top="calc(var(--c) * {y})"
					data-g={GLYPH[y % 3][step % 2]}
					in:scale={{ duration: 300, start: 0.2 }}
				></span>
			{/if}
		{/each}
	</div>
	{#each booms as b (b.id)}{@render at(b.x, b.y, '', '**')}{/each}
	{#if shot}{@render at(shot[0], shot[1], '', '|')}{/if}
	{#if gun !== null}{@render at(gun, px.rows, 'text-paper bg-ink', '/\\')}{/if}
</div>
