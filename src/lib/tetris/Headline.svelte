<script module lang="ts">
	import { pixels } from '../font';
	import { GLYPH, TYPES, type Type } from './engine.svelte';

	type Block = { x: number; y: number; t: Type; piece: number };

	/** each letter cut into 4-cell pieces along a DFS walk. Seeded → same on server and client. */
	function build(lines: string[]) {
		const { cols, letters } = pixels(lines);
		let seed = 42;
		const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
		const blocks: Block[] = [];
		let t: Type = 'I';
		let piece = -1;
		for (const cells of letters) {
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local scratch, not state
			const left = new Map(cells.map(([x, y]) => [`${x},${y}`, [x, y] as [number, number]]));
			let i = 0;
			while (left.size) {
				const stack = [left.values().next().value!];
				while (stack.length) {
					const [x, y] = stack.pop()!;
					if (!left.delete(`${x},${y}`)) continue;
					if (i++ % 4 === 0) {
						const prev: Type = t;
						while (t === prev) t = TYPES[Math.floor(rnd() * 7)];
						piece++;
					}
					blocks.push({ x, y, t, piece });
					for (const [dx, dy] of [
						[0, -1],
						[-1, 0],
						[0, 1],
						[1, 0]
					])
						if (left.has(`${x + dx},${y + dy}`)) stack.push([x + dx, y + dy]);
				}
			}
		}
		// piece centers (cell units) for the repel math
		const centers = Array.from({ length: piece + 1 }, (_, p) => {
			const own = blocks.filter((b) => b.piece === p);
			return [
				own.reduce((s, b) => s + b.x + 0.5, 0) / own.length,
				own.reduce((s, b) => s + b.y + 0.5, 0) / own.length
			];
		});
		return { cols, blocks, centers };
	}
</script>

<script lang="ts">
	// headline made of tetrominoes that scatter around the cursor
	let { lines }: { lines: string[] } = $props();

	const { cols, blocks, centers } = $derived(build(lines));
	let el: HTMLElement;
	let offsets = $state<{ x: number; y: number; r: number }[]>([]);

	function repel(e: PointerEvent) {
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const c = rect.width / cols; // cell size is CSS-driven (clamp), so measure it
		const mx = e.clientX - rect.left;
		const my = e.clientY - rect.top;
		const R = c * 7;
		offsets = centers.map(([cx, cy]) => {
			const dx = cx * c - mx;
			const dy = cy * c - my;
			const d = Math.hypot(dx, dy) || 1;
			if (d >= R) return { x: 0, y: 0, r: 0 };
			const f = R - d; // push out onto the circle around the cursor
			return { x: (dx / d) * f, y: (dy / d) * f, r: (dx >= 0 ? 1 : -1) * (f / R) * 30 };
		});
	}
	const rest = () => (offsets = []);
</script>

<svelte:window
	onpointermove={repel}
	onpointerup={(e: PointerEvent) => e.pointerType !== 'mouse' && rest()}
/>
<svelte:document onpointerleave={rest} />

<div bind:this={el} class="absolute inset-0" aria-hidden="true">
	{#each blocks as b, i (i)}
		{@const o = offsets[b.piece]}
		{@const [cx, cy] = centers[b.piece]}
		<span
			class="absolute cell bg-ink/8 transition-transform duration-450 ease-[cubic-bezier(0.2,0.9,0.25,1)] motion-reduce:transition-none"
			style:left="calc(var(--c) * {b.x})"
			style:top="calc(var(--c) * {b.y})"
			style:transform-origin="calc(var(--c) * {cx - b.x}) calc(var(--c) * {cy - b.y})"
			style:transform={o ? `translate(${o.x}px, ${o.y}px) rotate(${o.r}deg)` : null}
			data-g={GLYPH[b.t]}
		></span>
	{/each}
</div>
