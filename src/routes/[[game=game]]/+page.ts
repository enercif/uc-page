import { GAMES } from '$app/env/public';
import type { EntryGenerator } from './$types';

// prerender / (random game) and one page per enabled game
export const entries: EntryGenerator = () => [{}, ...GAMES.map((game) => ({ game }))];
