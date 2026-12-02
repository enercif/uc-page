<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { FAVICON } from '$app/env/public';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={FAVICON || favicon} />
</svelte:head>

<ModeWatcher />
{@render children()}
