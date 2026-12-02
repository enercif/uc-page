<script lang="ts">
	import { onMount } from 'svelte';
	import { scale } from 'svelte/transition';
	import { pixels } from '../font';
	import { rand, reducedMotion } from '../ui';
	import { DIRS, head, type P } from './engine.svelte';

	// headline made of food; a snake eats its way through, toward the cursor when close. Bites grow back.
	let { lines }: { lines: string[] } = $props();

	const px = $derived(pixels(lines));
	const cells = $derived(px.letters.flat());
	let gone = $state<boolean[]>([]);
	let body = $state<P[]>([]);
	let dir = $state<P>([1, 0]);
	let target: P | null = null;
	let el: HTMLElement;

	const inside = ([x, y]: P) => x >= 0 && y >= 0 && x < px.cols && y < px.rows;
	const dist = ([x, y]: P, [tx, ty]: P) => Math.abs(x - tx) + Math.abs(y - ty);

	/** cursor cell, else a random uneaten letter cell, picked anew once it's eaten */
	let prey = -1;
	function goal(h: P): P {
		if (target) return target;
		if (prey < 0 || gone[prey]) {
			const left = cells.flatMap((_, i) => (gone[i] ? [] : [i]));
			prey = left.length ? left[rand(left.length)] : -1;
		}
		return cells[prey] ?? [h[0] + dir[0], h[1] + dir[1]];
	}

	function step() {
		const h = body[0];
		const g = goal(h);
		const opts = DIRS.filter((d) => d[0] !== -dir[0] || d[1] !== -dir[1])
			.map((d) => ({ d, p: [h[0] + d[0], h[1] + d[1]] as P }))
			.filter(({ p }) => inside(p))
			.map((o) => ({ ...o, s: dist(o.p, g) + Math.random() }));
		const { d, p } = opts.sort((a, b) => a.s - b.s)[0];
		dir = d;
		body = [p, ...body.slice(0, -1)];
		const i = cells.findIndex(([x, y]) => x === p[0] && y === p[1]);
		if (i >= 0 && !gone[i]) {
			gone[i] = true;
			setTimeout(() => (gone[i] = false), 4000);
		}
	}

	onMount(() => {
		if (reducedMotion()) return;
		// slides in through the gap between the lines
		body = Array.from({ length: 7 }, (_, i) => [-i, 5] as P);
		const id = setInterval(step, 90);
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
			x >= -m && y >= -m && x < px.cols + m && y < px.rows + m
				? [Math.max(0, Math.min(px.cols - 1, x)), Math.max(0, Math.min(px.rows - 1, y))]
				: null;
	}
	const rest = () => (target = null);
</script>

<svelte:window
	onpointermove={aim}
	onpointerup={(e: PointerEvent) => e.pointerType !== 'mouse' && rest()}
/>
<svelte:document onpointerleave={rest} />

<div bind:this={el} class="absolute inset-0" aria-hidden="true">
	{#each cells as [x, y], i (i)}
		{#if !gone[i]}
			<span
				class="absolute cell bg-ink/8"
				style:left="calc(var(--c) * {x})"
				style:top="calc(var(--c) * {y})"
				data-g="<>"
				in:scale={{ duration: 300, start: 0.2 }}
			></span>
		{/if}
	{/each}
	{#each body as [x, y], j (j)}
		<span
			class="absolute cell text-paper {j ? 'bg-ink/75' : 'bg-ink'}"
			style:left="calc(var(--c) * {x})"
			style:top="calc(var(--c) * {y})"
			data-g={j ? '[]' : head(dir)}
		></span>
	{/each}
</div>
