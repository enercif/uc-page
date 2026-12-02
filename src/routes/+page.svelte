<script lang="ts">
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
	import { toggleMode } from 'mode-watcher';
	import { AUTHOR_NAME, AUTHOR_URL, HEAD_DESC, HEAD_TAGS, HEAD_TITLE } from '$app/env/public';
	import Board from '#lib/Board.svelte';
	import Headline from '#lib/Headline.svelte';
	import { GLYPH, SHAPES, Tetris, type Type } from '#lib/tetris.svelte.js';

	// per deployment via env, see src/env.ts / .env.example
	const HEAD = { title: HEAD_TITLE, desc: HEAD_DESC, tags: HEAD_TAGS };
	const AUTHOR = { name: AUTHOR_NAME, url: AUTHOR_URL };

	const chip =
		'fixed top-5 z-10 cursor-pointer border border-ink/25 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink sm:top-6';
	const btn =
		'cursor-pointer border border-ink bg-paper px-6 py-3 text-sm font-medium text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper';
	const lbl = 'mb-1.5 font-mono text-[11px] tracking-[0.16em] text-ink/55 uppercase';
	const num = 'font-mono font-medium leading-tight tabular-nums';
	const val = `${num} mb-7 text-[26px]`;

	let w = $state(0);
	let h = $state(0);
	const mobile = $derived(w < 640);

	// background: endless autoplay, a wide field on desktop, a real 10-column field on phones
	const bgCell = $derived(mobile ? w / 10 : 20);
	const bgCols = $derived(mobile ? 10 : Math.ceil(w / 20));
	const bgRows = $derived(Math.ceil(h / bgCell));
	let bg = $state<Tetris | null>(null);

	// player game
	let game = $state<Tetris | null>(null);
	let best = $state(0);
	const playCell = $derived(
		mobile
			? Math.max(14, Math.min(32, Math.floor((w - 48) / 10), Math.floor((h - 230) / 20)))
			: Math.max(16, Math.min(30, Math.floor((h - 200) / 20)))
	);

	$effect(() => {
		if (game || !w) return;
		const [cols, rows] = [bgCols, bgRows];
		const g = untrack(
			() => new Tetris(cols, rows, { bots: Math.max(1, Math.round(cols / 24)), fill: 0.3 })
		);
		bg = g;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const id = setInterval(() => g.tick(), 3000 / rows); // a piece crosses the screen in ~3s
		return () => clearInterval(id);
	});

	$effect(() => {
		const g = game;
		if (!g || g.over || g.paused) return;
		const id = setInterval(() => g.tick(), g.speed);
		return () => clearInterval(id);
	});

	$effect(() => {
		if (game?.over && game.score > untrack(() => best)) {
			best = game.score;
			localStorage.setItem('best', String(best));
		}
	});

	function play() {
		best = Number(localStorage.getItem('best')) || 0;
		game = new Tetris(10, 20);
	}
	const quit = () => (game = null);

	// game intro: a frame closes in from the screen edges onto the field, then the rest fades in
	function build(node: HTMLElement) {
		const m = node.getBoundingClientRect();
		const f = node.querySelector('[role=application]')!.getBoundingClientRect();
		const end = [f.top - m.top, m.right - f.right, m.bottom - f.bottom, f.left - m.left];
		return {
			duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800,
			css: (t: number) => {
				const e = cubicInOut(Math.min(1, t / 0.7));
				const frame = end.map((d) => `${d * e}px`).join(' ');
				return `--frame:${frame};--fo:${Math.max(0, (t - 0.7) / 0.3)}`;
			}
		};
	}
	const pad = (n: number, sep = '') =>
		String(n)
			.padStart(6, '0')
			.replace(/(\d{3})$/, `${sep}$1`);

	function onkeydown(e: KeyboardEvent) {
		const g = game;
		if (!g) return;
		const keys: Record<string, () => unknown> = {
			ArrowLeft: () => g.act((p) => g.move(p, -1)),
			ArrowRight: () => g.act((p) => g.move(p, 1)),
			ArrowUp: () => g.act((p) => g.turn(p)),
			ArrowDown: () => g.soft(),
			' ': () => g.hard(),
			p: () => !g.over && (g.paused = !g.paused),
			Enter: () => g.over && play(),
			Escape: quit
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
		if (!touch || !g) return;
		const dx = e.clientX - touch.x;
		if (Math.abs(dx) < playCell) return;
		g.act((p) => g.move(p, Math.sign(dx)));
		touch.x += Math.sign(dx) * playCell;
		touch.moved = true;
	}
	function up(e: PointerEvent) {
		const g = game;
		if (!touch || !g) return;
		const dy = e.clientY - touch.y;
		if (!touch.moved && dy > 50) g.hard();
		else if (!touch.moved && Math.abs(dy) < 10) g.act((p) => g.turn(p));
		touch = null;
	}
</script>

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

<svelte:head>
	<title>{HEAD.title}</title>
	<meta name="description" content={HEAD.desc} />
	{#if HEAD.tags}<meta name="keywords" content={HEAD.tags} />{/if}
	<meta name="author" content={AUTHOR.name} />
	<meta property="og:title" content={HEAD.title} />
	<meta property="og:description" content={HEAD.desc} />
</svelte:head>
<svelte:window bind:innerWidth={w} bind:innerHeight={h} {onkeydown} />
<svelte:document
	onvisibilitychange={() => document.hidden && game && !game.over && (game.paused = true)}
/>

<button class="{chip} right-5 sm:right-7" onclick={toggleMode} aria-label="Toggle dark mode">
	<span class="dark:hidden">[ dark ]</span><span class="hidden dark:inline">[ light ]</span>
</button>

{#if !game}
	<main
		class="fixed inset-0 grid place-items-center overflow-hidden"
		transition:fade={{ duration: 250 }}
	>
		{#if bg}<Board game={bg} cell={bgCell} variant="bg" />{/if}
		<div
			class="relative grid justify-items-center gap-5.5 bg-[radial-gradient(closest-side,var(--paper)_62%,transparent)] px-4 py-17.5 sm:gap-7 sm:px-35 sm:py-22.5"
		>
			<Headline lines={['UNDER', 'CONSTRUCTION']} text="Under Construction" />
			<p class="text-[15px] text-ink/60">
				built by
				{#if AUTHOR.url}
					<!-- external link from env, resolve() is for app routes -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a class="text-ink underline underline-offset-3" href={AUTHOR.url}>{AUTHOR.name}</a>
				{:else}
					<span class="text-ink">{AUTHOR.name}</span>
				{/if}
			</p>
			<button class={btn} onclick={play}>▶ Play in the meanwhile</button>
		</div>
	</main>
{:else}
	<!-- ::before is the intro frame, parked just off-screen (clipped) when not animating -->
	<main
		class="fixed inset-0 overflow-hidden *:opacity-[var(--fo,1)] before:absolute before:border before:border-ink before:[inset:var(--frame,-2px)] {mobile
			? 'flex flex-col items-center gap-3.5 pt-18'
			: 'grid grid-cols-[200px_auto_200px] place-content-center items-start gap-14'}"
		in:build
		out:fade={{ duration: 250 }}
	>
		<button class="{chip} left-5 sm:left-7" onclick={quit}>{mobile ? '← back' : '← esc'}</button>

		{#if mobile}
			<div
				class="grid grid-cols-[1fr_1fr_auto] divide-x divide-ink/25 border border-ink *:px-3 *:py-2.5"
				style:width="{playCell * 10 + 2}px"
			>
				<div>
					<p class={lbl}>Score</p>
					<p class="{num} text-lg">{pad(game.score)}</p>
				</div>
				<div>
					<p class={lbl}>Lines</p>
					<p class="{num} text-lg">{game.lines}</p>
				</div>
				<div>
					<p class={lbl}>Next</p>
					{@render preview(game.queue[0], 13)}
				</div>
			</div>
		{:else}
			<p
				class="absolute top-7.5 left-1/2 -translate-x-1/2 font-mono text-xs tracking-[0.16em] text-ink/60 uppercase"
			>
				Under Construction · built by {AUTHOR.name}
			</p>
			<div class="text-right">
				<p class={lbl}>Score</p>
				<p class={val}>{pad(game.score, ' ')}</p>
				<p class={lbl}>Lines</p>
				<p class={val}>{game.lines}</p>
				<p class={lbl}>Level</p>
				<p class={val}>{String(game.level).padStart(2, '0')}</p>
				<p class={lbl}>Best</p>
				<p class={val}>{pad(Math.max(best, game.score), ' ')}</p>
			</div>
		{/if}

		<div
			class="relative touch-none select-none"
			role="application"
			aria-label="Tetris"
			onpointerdown={down}
			onpointermove={drag}
			onpointerup={up}
			onpointercancel={() => (touch = null)}
		>
			<Board {game} cell={playCell} variant="field" />
			{#if game.over || game.paused}
				<div
					class="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-paper/80"
				>
					<p class={lbl}>{game.over ? 'Game over' : 'Paused'}</p>
					{#if game.over}
						<button class={btn} onclick={play}>↻ Again</button>
					{:else}
						<button class={btn} onclick={() => game && (game.paused = false)}>▶ Resume</button>
					{/if}
				</div>
			{/if}
		</div>

		{#if mobile}
			<p class="font-mono text-[11px] text-ink/50">tap rotate · swipe ← → move · swipe ↓ drop</p>
		{:else}
			<div>
				<p class={lbl}>Next</p>
				<div class="mb-9 grid gap-4.5">
					{#each game.queue as t, i (i)}
						{@render preview(t, i ? 16 : 22)}
					{/each}
				</div>
				<p class={lbl}>Controls</p>
				<p
					class="font-mono text-xs leading-loose text-ink/60 *:inline-block *:w-14 *:font-medium *:text-ink"
				>
					<b>← →</b>move<br /><b>↑</b>rotate<br /><b>↓</b>soft drop<br /><b>space</b>hard drop<br
					/><b>p</b>pause
				</p>
			</div>
		{/if}
	</main>
{/if}
