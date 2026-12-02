<script lang="ts">
	import PlayScreen from '../PlayScreen.svelte';
	import { fieldCell, isMobile } from '../ui';
	import Board from './Board.svelte';
	import { Snake, type P } from './engine.svelte';

	let { w, h, onquit }: { w: number; h: number; onquit: () => void } = $props();

	const mobile = $derived(isMobile(w));
	const cell = $derived(fieldCell(w, h));
	let game = $state(new Snake(10, 20));

	$effect(() => {
		const g = game;
		if (g.over || g.paused) return;
		const id = setInterval(() => g.tick(), g.speed);
		return () => clearInterval(id);
	});

	const KEYS: Record<string, P> = {
		ArrowUp: [0, -1],
		ArrowDown: [0, 1],
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		w: [0, -1],
		s: [0, 1],
		a: [-1, 0],
		d: [1, 0]
	};
	function onkeydown(e: KeyboardEvent) {
		const d = KEYS[e.key];
		if (!d) return;
		e.preventDefault();
		game.turn(d);
	}

	// touch: swipe to turn, several turns without lifting the finger
	let touch: { x: number; y: number } | null = null;
	function drag(e: PointerEvent) {
		if (!touch) return;
		const dx = e.clientX - touch.x;
		const dy = e.clientY - touch.y;
		if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
		game.turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
		touch = { x: e.clientX, y: e.clientY };
	}
</script>

<svelte:window {onkeydown} />

<PlayScreen
	name="snake"
	{game}
	{mobile}
	width={cell * 10}
	stats={[
		['Length', String(game.length)],
		['Level', String(game.level).padStart(2, '0')]
	]}
	controls={[
		['← → ↑ ↓', 'turn'],
		['wasd', 'turn'],
		['p', 'pause']
	]}
	hint="swipe to turn · don't bite yourself"
	onrestart={() => (game = new Snake(10, 20))}
	{onquit}
	onpointerdown={(e: PointerEvent) => (touch = { x: e.clientX, y: e.clientY })}
	onpointermove={drag}
	onpointerup={() => (touch = null)}
	onpointercancel={() => (touch = null)}
>
	{#snippet field()}
		<Board {game} {cell} variant="field" />
	{/snippet}
</PlayScreen>
