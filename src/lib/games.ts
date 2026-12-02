import type { Component } from 'svelte';
import type { GAMES } from '$app/env/public';
import InvadersBackground from './invaders/Background.svelte';
import InvadersHeadline from './invaders/Headline.svelte';
import InvadersPlay from './invaders/Play.svelte';
import MinesBackground from './mines/Background.svelte';
import MinesHeadline from './mines/Headline.svelte';
import MinesPlay from './mines/Play.svelte';
import StackerBackground from './stacker/Background.svelte';
import StackerHeadline from './stacker/Headline.svelte';
import StackerPlay from './stacker/Play.svelte';
import SnakeBackground from './snake/Background.svelte';
import SnakeHeadline from './snake/Headline.svelte';
import SnakePlay from './snake/Play.svelte';
import TetrisBackground from './tetris/Background.svelte';
import TetrisHeadline from './tetris/Headline.svelte';
import TetrisPlay from './tetris/Play.svelte';

type View = { w: number; h: number };
export type Game = (typeof GAMES)[number];

/** what every game brings: autoplay background, its take on the headline, the play screen */
export const games = {
	tetris: { Background: TetrisBackground, Headline: TetrisHeadline, Play: TetrisPlay },
	stacker: { Background: StackerBackground, Headline: StackerHeadline, Play: StackerPlay },
	snake: { Background: SnakeBackground, Headline: SnakeHeadline, Play: SnakePlay },
	invaders: { Background: InvadersBackground, Headline: InvadersHeadline, Play: InvadersPlay },
	mines: { Background: MinesBackground, Headline: MinesHeadline, Play: MinesPlay }
} satisfies Record<
	Game,
	{
		Background: Component<View>;
		Headline: Component<{ lines: string[] }>;
		Play: Component<View & { onquit: () => void }>;
	}
>;
