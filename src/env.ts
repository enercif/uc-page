import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (fallback: string) => (value: string | undefined) => value || fallback;

export const AVAILABLE_GAMES = ['tetris', 'stacker', 'snake', 'invaders', 'mines'] as const;
type Game = (typeof AVAILABLE_GAMES)[number];

/** comma separated list of enabled games; fails the build on unknown names */
function games(value: string | undefined): Game[] {
	const list = (value || AVAILABLE_GAMES.join(','))
		.split(',')
		.map((g) => g.trim().toLowerCase())
		.filter(Boolean);
	const unknown = list.filter((g) => !(AVAILABLE_GAMES as readonly string[]).includes(g));
	if (unknown.length || !list.length)
		throw new Error(
			`unknown game(s) "${unknown.join(', ')}", available: ${AVAILABLE_GAMES.join(', ')}`
		);
	return list as Game[];
}

// static: inlined at build time — the page is prerendered, so set them before `pnpm build`
export const variables = defineEnvVars({
	HEAD_TITLE: { public: true, static: true, schema: optional('Under Construction') },
	HEAD_DESC: {
		public: true,
		static: true,
		schema: optional('A new website is being built here. Check back soon.')
	},
	HEAD_TAGS: {
		public: true,
		static: true,
		schema: optional(''),
		description: 'meta keywords, comma separated'
	},
	AUTHOR_NAME: { public: true, static: true, schema: optional('@enercif') },
	AUTHOR_URL: { public: true, static: true, schema: optional(''), description: 'no link if empty' },
	GAMES: {
		public: true,
		static: true,
		schema: games,
		description: 'enabled games, comma separated'
	},
	FAVICON: {
		public: true,
		static: true,
		schema: optional(''),
		description: 'URL or path of a file in static/, bundled icon if empty'
	}
});
