<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { toggleMode } from 'mode-watcher';
	import {
		AUTHOR_NAME,
		AUTHOR_URL,
		GAMES,
		HEAD_DESC,
		HEAD_TAGS,
		HEAD_TITLE
	} from '$app/env/public';
	import { pixels } from '#lib/font.js';
	import { games, type Game } from '#lib/games.js';
	import { btn, chip, rand } from '#lib/ui.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// per deployment via env, see src/env.ts / .env.example
	const HEAD = { title: HEAD_TITLE, desc: HEAD_DESC, tags: HEAD_TAGS };
	const AUTHOR = { name: AUTHOR_NAME, url: AUTHOR_URL };
	const LINES = ['UNDER', 'CONSTRUCTION'];
	const { cols, rows } = pixels(LINES);

	let w = $state(0);
	let h = $state(0);
	let playing = $state(false);

	// /tetris, /stacker force a game; / picks one in the browser, so the prerendered page stays neutral
	let random = $state<Game | null>(null);
	onMount(() => (random = GAMES[rand(GAMES.length)]));
	const name = $derived(params.game ?? random);
	const G = $derived(name && games[name]);
</script>

<svelte:head>
	<title>{HEAD.title}</title>
	<meta name="description" content={HEAD.desc} />
	{#if HEAD.tags}<meta name="keywords" content={HEAD.tags} />{/if}
	<meta name="author" content={AUTHOR.name} />
	<meta property="og:title" content={HEAD.title} />
	<meta property="og:description" content={HEAD.desc} />
</svelte:head>
<svelte:window bind:innerWidth={w} bind:innerHeight={h} />

<button class="{chip} right-5 sm:right-7" onclick={toggleMode} aria-label="Toggle dark mode">
	<span class="dark:hidden">[ dark ]</span><span class="hidden dark:inline">[ light ]</span>
</button>

{#if !playing}
	<main
		class="fixed inset-0 grid place-items-center overflow-hidden"
		transition:fade={{ duration: 250 }}
	>
		{#if G}<G.Background {w} {h} />{/if}
		<div
			class="relative grid justify-items-center gap-5.5 bg-[radial-gradient(closest-side,var(--paper)_62%,transparent)] px-4 py-17.5 sm:gap-7 sm:px-35 sm:py-22.5"
		>
			<!-- --c: fills the phone width, caps at 16px on desktop -->
			<h1
				class="relative m-0 h-[calc(var(--c)*var(--rows))] w-[calc(var(--c)*var(--cols))] font-mono font-semibold [--c:clamp(4px,(100vw_-_32px)/var(--cols),16px)]"
				style:--cols={cols}
				style:--rows={rows}
			>
				<span class="sr-only">Under Construction</span>
				{#if G}
					<div class="absolute inset-0" in:fade={{ duration: 400 }}>
						<G.Headline lines={LINES} />
					</div>
				{/if}
			</h1>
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
			<button class={btn} onclick={() => (playing = true)}>▶ Play in the meanwhile</button>
		</div>
	</main>
{:else if G}
	<G.Play {w} {h} onquit={() => (playing = false)} />
{/if}
