<script lang="ts">
	import PlayScreen from '../PlayScreen.svelte';
	import { fieldCell, isMobile, lbl } from '../ui';
	import Board from './Board.svelte';
	import { GLYPH, SHAPES, Tetris, type Type } from './engine.svelte';

	let { w, h, onquit }: { w: number; h: number; onquit: () => void } = $props();

	const mobile = $derived(isMobile(w));
	const cell = $derived(fieldCell(w, h));
	let game = $state(new Tetris(10, 20));

	$effect(() => {
		const g = game;
		if (g.over || g.paused) return;
		const id = setInterval(() => g.tick(), g.speed);
		return () => clearInterval(id);
	});

	function onkeydown(e: KeyboardEvent) {
		const g = game;
		const keys: Record<string, () => unknown> = {
			ArrowLeft: () => g.act((p) => g.move(p, -1)),
			ArrowRight: () => g.act((p) => g.move(p, 1)),
			ArrowUp: () => g.act((p) => g.turn(p)),
			ArrowDown: () => g.soft(),
			' ': () => g.hard()
		};
		if (!keys[e.key]) return;
		e.preventDefault();
		keys[e.key]();
	}

	// touch: tap = rotate, drag sideways = move per cell, swipe down = hard drop
	let touch: { x: number; y: number; moved: boolean } | null = null;
	function down(e: PointerEvent) {
		touch = { x: e.clientX, y: e.clientY, moved: false };
	}
	function drag(e: PointerEvent) {
		const g = game;
		if (!touch) return;
		const dx = e.clientX - touch.x;
		if (Math.abs(dx) < cell) return;
		g.act((p) => g.move(p, Math.sign(dx)));
		touch.x += Math.sign(dx) * cell;
		touch.moved = true;
	}
	function up(e: PointerEvent) {
		const g = game;
		if (!touch) return;
		const dy = e.clientY - touch.y;
		if (!touch.moved && dy > 50) g.hard();
		else if (!touch.moved && Math.abs(dy) < 10) g.act((p) => g.turn(p));
		touch = null;
	}
</script>

<svelte:window {onkeydown} />

{#snippet preview(t: Type, c: number)}
	<div
		class="grid font-mono"
		style:--c="{c}px"
		style:grid-template-columns="repeat(4, var(--c))"
		aria-hidden="true"
	>
		{#each [0, 1] as y (y)}
			{#each [0, 1, 2, 3] as x (x)}
				{@const filled = SHAPES[t].some(([a, b]) => a === x && b === y)}
				<span class="cell {filled ? 'bg-ink/8 text-ink' : 'invisible'}" data-g={GLYPH[t]}></span>
			{/each}
		{/each}
	</div>
{/snippet}

<PlayScreen
	name="tetris"
	{game}
	{mobile}
	width={cell * 10}
	stats={[
		['Lines', String(game.lines)],
		['Level', String(game.level).padStart(2, '0')]
	]}
	controls={[
		['← →', 'move'],
		['↑', 'rotate'],
		['↓', 'soft drop'],
		['space', 'hard drop'],
		['p', 'pause']
	]}
	hint="tap rotate · swipe ← → move · swipe ↓ drop"
	onrestart={() => (game = new Tetris(10, 20))}
	{onquit}
	onpointerdown={down}
	onpointermove={drag}
	onpointerup={up}
	onpointercancel={() => (touch = null)}
>
	{#snippet field()}
		<Board {game} {cell} variant="field" />
	{/snippet}
	{#snippet aside(compact)}
		<p class={lbl}>Next</p>
		{#if compact}
			{@render preview(game.queue[0], 13)}
		{:else}
			<div class="grid gap-4.5">
				{#each game.queue as t, i (i)}
					{@render preview(t, i ? 16 : 22)}
				{/each}
			</div>
		{/if}
	{/snippet}
</PlayScreen>
