import { defineParams } from '@sveltejs/kit/params';
import { AVAILABLE_GAMES } from './env.ts';

export const params = defineParams({
	/** /tetris, /stacker, … : known games; only enabled ones get prerendered (see +page.ts) */
	game: (param) => AVAILABLE_GAMES.find((g) => g === param)
});
