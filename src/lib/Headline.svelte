<script module lang="ts">
	import { GLYPH, TYPES, type Type } from './tetris.svelte';

	const FONT: Record<string, string[]> = {
		U: ['X..X', 'X..X', 'X..X', 'X..X', '.XX.'],
		N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
		D: ['XXX.', 'X..X', 'X..X', 'X..X', 'XXX.'],
		E: ['XXXX', 'X...', 'XXX.', 'X...', 'XXXX'],
		R: ['XXX.', 'X..X', 'XXX.', 'X.X.', 'X..X'],
		C: ['.XXX', 'X...', 'X...', 'X...', '.XXX'],
		O: ['.XX.', 'X..X', 'X..X', 'X..X', '.XX.'],
		S: ['.XXX', 'X...', '.XX.', '...X', 'XXX.'],
		T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
		I: ['XXX', '.X.', '.X.', '.X.', 'XXX']
	};
	const LINE = 7; // 5 rows letter + 2 rows gap

	type Block = { x: number; y: number; t: Type; piece: number };

	/** pixel-font text, each letter cut into 4-cell pieces along a DFS walk. Seeded → same on server and client. */
	function build(lines: string[]) {
		let seed = 42;
		const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
		const widths = lines.map((w) => [...w].reduce((s, ch) => s + FONT[ch][0].length + 1, -1));
		const cols = Math.max(...widths);
		const blocks: Block[] = [];
		let t: Type = 'I';
		let piece = -1;
		lines.forEach((word, li) => {
			let x0 = (cols - widths[li]) >> 1;
			for (const ch of word) {
				// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local scratch, not state
				const left = new Map<string, [number, number]>();
				FONT[ch].forEach((row, y) =>
					[...row].forEach(
						(c, x) => c === 'X' && left.set(`${x0 + x},${li * LINE + y}`, [x0 + x, li * LINE + y])
					)
				);
				let i = 0;
				while (left.size) {
					const stack = [left.values().next().value!];
					while (stack.length) {
						const [x, y] = stack.pop()!;
						if (!left.delete(`${x},${y}`)) continue;
						if (i++ % 4 === 0) {
							const prev = t;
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
				x0 += FONT[ch][0].length + 1;
			}
		});
		// piece centers (cell units) for the repel math
		const centers = Array.from({ length: piece + 1 }, (_, p) => {
			const own = blocks.filter((b) => b.piece === p);
			return [
				own.reduce((s, b) => s + b.x + 0.5, 0) / own.length,
				own.reduce((s, b) => s + b.y + 0.5, 0) / own.length
			];
		});
		return { cols, rows: lines.length * LINE - 2, blocks, centers };
	}
</script>

<script lang="ts">
	let { lines, text }: { lines: string[]; text: string } = $props();

	const { cols, rows, blocks, centers } = $derived(build(lines));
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

<!-- --c: 56 = widest line in cells; fills the phone width, caps at 16px on desktop -->
<h1
	bind:this={el}
	class="relative m-0 h-[calc(var(--c)*var(--rows))] w-[calc(var(--c)*var(--cols))] font-mono font-semibold [--c:clamp(4px,(100vw_-_32px)/56,16px)]"
	style:--cols={cols}
	style:--rows={rows}
>
	<span class="sr-only">{text}</span>
	{#each blocks as b, i (i)}
		{@const o = offsets[b.piece]}
		{@const [cx, cy] = centers[b.piece]}
		<span
			aria-hidden="true"
			class="absolute cell bg-ink/8 transition-transform duration-450 ease-[cubic-bezier(0.2,0.9,0.25,1)] motion-reduce:transition-none"
			style:left="calc(var(--c) * {b.x})"
			style:top="calc(var(--c) * {b.y})"
			style:transform-origin="calc(var(--c) * {cx - b.x}) calc(var(--c) * {cy - b.y})"
			style:transform={o ? `translate(${o.x}px, ${o.y}px) rotate(${o.r}deg)` : null}
			data-g={GLYPH[b.t]}
		></span>
	{/each}
</h1>
