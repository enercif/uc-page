<script lang="ts">
	import PlayScreen from '../PlayScreen.svelte';
	import { fieldCell, isMobile } from '../ui';
	import Board from './Board.svelte';
	import { Mines } from './engine.svelte';

	let { w, h, onquit }: { w: number; h: number; onquit: () => void } = $props();

	const mobile = $derived(isMobile(w));
	const cell = $derived(fieldCell(w, h));
	let game = $state(new Mines(10, 20));

	/** cell under the pointer, the field has a 1px border */
	function at(e: PointerEvent) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = Math.floor((e.clientX - r.left - 1) / cell);
		const y = Math.floor((e.clientY - r.top - 1) / cell);
		return x >= 0 && y >= 0 && x < game.cols && y < game.rows ? y * game.cols + x : -1;
	}

	// click opens, right click flags; touch: tap opens, holding flags
	let press: { i: number; timer: number } | null = null;
	function down(e: PointerEvent) {
		const i = at(e);
		if (i < 0) return;
		if (e.button === 2) return game.toggle(i);
		const timer = window.setTimeout(() => {
			game.toggle(i);
			press = null;
		}, 350);
		press = { i, timer };
	}
	function up() {
		if (!press) return;
		clearTimeout(press.timer);
		game.reveal(press.i);
		press = null;
	}
	function cancel() {
		if (press) clearTimeout(press.timer);
		press = null;
	}
</script>

<PlayScreen
	name="mines"
	{game}
	{mobile}
	width={cell * 10}
	stats={[
		['Mines', String(game.count - game.flags)],
		['Level', String(game.level).padStart(2, '0')]
	]}
	controls={[
		['click', 'open'],
		['right', 'flag'],
		['p', 'pause']
	]}
	hint="tap to open · hold to flag"
	onrestart={() => (game = new Mines(10, 20))}
	{onquit}
	onpointerdown={down}
	onpointerup={up}
	onpointercancel={cancel}
	onpointerleave={cancel}
	oncontextmenu={(e: MouseEvent) => e.preventDefault()}
>
	{#snippet field()}
		<Board {game} {cell} variant="field" />
	{/snippet}
</PlayScreen>
