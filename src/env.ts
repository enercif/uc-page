import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (fallback: string) => (value: string | undefined) => value || fallback;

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
	AUTHOR_URL: { public: true, static: true, schema: optional(''), description: 'no link if empty' }
});
