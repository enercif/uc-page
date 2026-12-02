<script lang="ts">
	import PlayScreen from '../PlayScreen.svelte';
	import { fieldCell, isMobile } from '../ui';
	import { Stacker } from './engine.svelte';
	import Tower from './Tower.svelte';

	let { w, h, onquit }: { w: number; h: number; onquit: () => void } = $props();

	const mobile = $derived(isMobile(w));
	const cell = $derived(fieldCell(w, h));
	let game = $state(new Stacker(10, 20));

	$effect(() => {
		const g = game;
		if (g.over || g.paused) return;
		const id = setInterval(() => g.tick(), g.speed);
		return () => clearInterval(id);
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== ' ' && e.key !== 'ArrowDown') return;
		e.preventDefault();
		game.drop();
	}
</script>

<svelte:window {onkeydown} />

<PlayScreen
	name="stacker"
	{game}
	{mobile}
	width={cell * 10}
	stats={[
		['Floors', String(game.height)],
		['Width', String(game.block.w)]
	]}
	controls={[
		['space', 'drop'],
		['p', 'pause']
	]}
	hint="tap to drop · line it up exactly for a bonus"
	onrestart={() => (game = new Stacker(10, 20))}
	{onquit}
	onpointerdown={() => game.drop()}
>
	{#snippet field()}
		<Tower {game} {cell} variant="field" />
	{/snippet}
</PlayScreen>
