<script lang="ts">
	import PlayScreen from '../PlayScreen.svelte';
	import { fieldCell, isMobile } from '../ui';
	import Board from './Board.svelte';
	import { Invaders } from './engine.svelte';

	let { w, h, onquit }: { w: number; h: number; onquit: () => void } = $props();

	const mobile = $derived(isMobile(w));
	const cell = $derived(fieldCell(w, h));
	let game = $state(new Invaders(10, 20));

	$effect(() => {
		const g = game;
		if (g.over || g.paused) return;
		const id = setInterval(() => g.tick(), 40);
		return () => clearInterval(id);
	});

	const LEFT = ['ArrowLeft', 'a'];
	const RIGHT = ['ArrowRight', 'd'];
	const FIRE = [' ', 'ArrowUp', 'w'];
	function onkeydown(e: KeyboardEvent) {
		const d = LEFT.includes(e.key) ? -1 : RIGHT.includes(e.key) ? 1 : 0;
		if (!d && !FIRE.includes(e.key)) return;
		e.preventDefault();
		if (e.repeat) return; // held keys are handled by the engine
		if (d) game.move(d);
		else {
			game.firing = true;
			game.fire();
		}
	}
	function onkeyup(e: KeyboardEvent) {
		if (LEFT.includes(e.key) || RIGHT.includes(e.key)) game.stop();
		if (FIRE.includes(e.key)) game.firing = false;
	}

	// touch: the cannon follows the finger and fires while it's down
	function aim(e: PointerEvent) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = Math.floor((e.clientX - r.left) / cell);
		game.ships[0].aim = Math.max(0, Math.min(game.cols - 1, x));
	}
	function down(e: PointerEvent) {
		aim(e);
		game.firing = true;
	}
	const up = () => (game.firing = false);
</script>

<svelte:window {onkeydown} {onkeyup} />

<PlayScreen
	name="invaders"
	{game}
	{mobile}
	width={cell * 10}
	stats={[
		['Wave', String(game.wave).padStart(2, '0')],
		['Lives', String(game.lives)]
	]}
	controls={[
		['← →', 'move'],
		['space', 'fire'],
		['p', 'pause']
	]}
	hint="drag to move · hold to fire"
	onrestart={() => (game = new Invaders(10, 20))}
	{onquit}
	onpointerdown={down}
	onpointermove={(e: PointerEvent) => game.firing && aim(e)}
	onpointerup={up}
	onpointercancel={up}
>
	{#snippet field()}
		<Board {game} {cell} variant="field" />
	{/snippet}
</PlayScreen>
