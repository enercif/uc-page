<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
	import type { HTMLAttributes } from 'svelte/elements';
	import { AUTHOR_NAME } from '$app/env/public';
	import { btn, chip, lbl, pad, reducedMotion } from './ui';

	// everything around a game's field: HUD, pause/game over overlay, intro, high score
	type Props = HTMLAttributes<HTMLDivElement> & {
		/** game id: aria label and high score key */
		name: string;
		game: { score: number; over: boolean; paused: boolean };
		/** shown below the score, on mobile only the first one */
		stats: [string, string][];
		controls: [string, string][];
		/** mobile controls line */
		hint: string;
		mobile: boolean;
		/** field width in px, the mobile stats bar matches it */
		width: number;
		onrestart: () => void;
		onquit: () => void;
		field: Snippet;
		/** extra panel (e.g. next pieces), compact in the mobile bar */
		aside?: Snippet<[compact: boolean]>;
	};
	let {
		name,
		game,
		stats,
		controls,
		hint,
		mobile,
		width,
		onrestart,
		onquit,
		field,
		aside,
		...rest
	}: Props = $props();

	const num = 'font-mono font-medium leading-tight tabular-nums';
	const val = `${num} mb-7 text-[26px]`;

	// only rendered in the browser (after ▶ play), so localStorage is there
	let best = $derived(Number(localStorage.getItem(`best:${name}`)) || 0);
	$effect(() => {
		if (game.over && game.score > untrack(() => best)) {
			best = game.score;
			localStorage.setItem(`best:${name}`, String(best));
		}
	});

	function onkeydown(e: KeyboardEvent) {
		const keys: Record<string, () => unknown> = {
			p: () => !game.over && (game.paused = !game.paused),
			Enter: () => game.over && onrestart(),
			Escape: onquit
		};
		if (!keys[e.key]) return;
		e.preventDefault();
		keys[e.key]();
	}

	// intro: a frame closes in from the screen edges onto the field, then the rest fades in
	function build(node: HTMLElement) {
		const m = node.getBoundingClientRect();
		const f = node.querySelector('[role=application]')!.getBoundingClientRect();
		const end = [f.top - m.top, m.right - f.right, m.bottom - f.bottom, f.left - m.left];
		return {
			duration: reducedMotion() ? 0 : 800,
			css: (t: number) => {
				const e = cubicInOut(Math.min(1, t / 0.7));
				const frame = end.map((d) => `${d * e}px`).join(' ');
				return `--frame:${frame};--fo:${Math.max(0, (t - 0.7) / 0.3)}`;
			}
		};
	}
</script>

<svelte:window {onkeydown} />
<svelte:document onvisibilitychange={() => document.hidden && !game.over && (game.paused = true)} />

<!-- ::before is the intro frame, parked just off-screen (clipped) when not animating -->
<main
	class="fixed inset-0 overflow-hidden *:opacity-[var(--fo,1)] before:absolute before:[inset:var(--frame,-2px)] before:border before:border-ink {mobile
		? 'flex flex-col items-center gap-3.5 pt-18'
		: 'grid grid-cols-[200px_auto_200px] place-content-center items-start gap-14'}"
	in:build|global
	out:fade|global={{ duration: 250 }}
>
	<button class="{chip} left-5 sm:left-7" onclick={onquit}>{mobile ? '← back' : '← esc'}</button>

	{#if mobile}
		<div
			class="grid divide-x divide-ink/25 border border-ink *:px-3 *:py-2.5 {aside
				? 'grid-cols-[1fr_1fr_auto]'
				: 'grid-cols-2'}"
			style:width="{width + 2}px"
		>
			<div>
				<p class={lbl}>Score</p>
				<p class="{num} text-lg">{pad(game.score)}</p>
			</div>
			<div>
				<p class={lbl}>{stats[0][0]}</p>
				<p class="{num} text-lg">{stats[0][1]}</p>
			</div>
			{#if aside}<div>{@render aside(true)}</div>{/if}
		</div>
	{:else}
		<p
			class="absolute top-7.5 left-1/2 -translate-x-1/2 font-mono text-xs tracking-[0.16em] text-ink/60 uppercase"
		>
			Under Construction · built by {AUTHOR_NAME}
		</p>
		<div class="text-right">
			<p class={lbl}>Score</p>
			<p class={val}>{pad(game.score, ' ')}</p>
			{#each stats as [label, value] (label)}
				<p class={lbl}>{label}</p>
				<p class={val}>{value}</p>
			{/each}
			<p class={lbl}>Best</p>
			<p class={val}>{pad(Math.max(best, game.score), ' ')}</p>
		</div>
	{/if}

	<div class="relative touch-none select-none" role="application" aria-label={name} {...rest}>
		{@render field()}
		{#if game.over || game.paused}
			<div
				class="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-paper/80"
			>
				<p class={lbl}>{game.over ? 'Game over' : 'Paused'}</p>
				{#if game.over}
					<button class={btn} onclick={onrestart}>↻ Again</button>
				{:else}
					<button class={btn} onclick={() => (game.paused = false)}>▶ Resume</button>
				{/if}
			</div>
		{/if}
	</div>

	{#if mobile}
		<p class="font-mono text-[11px] text-ink/50">{hint}</p>
	{:else}
		<div>
			{#if aside}<div class="mb-9">{@render aside(false)}</div>{/if}
			<p class={lbl}>Controls</p>
			<p
				class="font-mono text-xs leading-loose text-ink/60 *:inline-block *:w-14 *:font-medium *:text-ink"
			>
				{#each controls as [key, action] (key)}<b>{key}</b>{action}<br />{/each}
			</p>
		</div>
	{/if}
</main>
