<script module lang="ts">
	import { pixels } from '../font';

	/** each letter row cut into beams: runs of filled cells */
	function beams(lines: string[]) {
		const { cols, rows, letters } = pixels(lines);
		const out: { x: number; y: number; w: number }[] = [];
		for (const cells of letters)
			for (const [x, y] of cells) {
				const last = out.at(-1);
				if (last && last.y === y && last.x + last.w === x) last.w++;
				else out.push({ x, y, w: 1 });
			}
		return { cols, rows, beams: out };
	}
</script>

<script lang="ts">
	// headline lowered into place beam by beam, bottom row first; beams swing away from the cursor
	let { lines }: { lines: string[] } = $props();

	const b = $derived(beams(lines));
	let el: HTMLElement;
	let shove = $state<number[]>([]);

	function push(e: PointerEvent) {
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const c = rect.width / b.cols; // cell size is CSS-driven (clamp), so measure it
		const mx = e.clientX - rect.left;
		const my = e.clientY - rect.top;
		const R = c * 6;
		shove = b.beams.map(({ x, y, w }) => {
			const dx = (x + w / 2) * c - mx;
			const d = Math.hypot(dx, (y + 0.5) * c - my);
			return d < R ? Math.sign(dx || 1) * (R - d) * 0.7 : 0;
		});
	}
	const rest = () => (shove = []);
</script>

<svelte:window
	onpointermove={push}
	onpointerup={(e: PointerEvent) => e.pointerType !== 'mouse' && rest()}
/>
<svelte:document onpointerleave={rest} />

<div bind:this={el} class="absolute inset-0" aria-hidden="true">
	{#each b.beams as beam, i (i)}
		<div
			class="absolute flex animate-lower transition-transform duration-600 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:animate-none motion-reduce:transition-none"
			style:left="calc(var(--c) * {beam.x})"
			style:top="calc(var(--c) * {beam.y})"
			style:animation-delay="{(b.rows - 1 - beam.y) * 70 + beam.x * 4}ms"
			style:transform={shove[i] ? `translateX(${shove[i]}px)` : null}
		>
			{#each { length: beam.w }, j (j)}<span class="cell bg-ink/8" data-g="[]"></span>{/each}
		</div>
	{/each}
</div>
