import { rand } from '../ui';

export type P = [number, number];
export type Worm = { body: P[]; dir: P; turns: P[]; grow: number };

export const DIRS: P[] = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1]
];
const START = 4;

/** head glyph looking where the snake goes */
export const head = ([x, y]: P) => (x > 0 ? ':>' : x < 0 ? '<:' : y > 0 ? '\\/' : '/\\');
const same = (a: P, b: P) => a[0] === b[0] && a[1] === b[1];

/**
 * One snake pit. `bots > 0` = that many snakes steering to the nearest food,
 * respawning forever (background). `bots = 0` = one player-controlled snake.
 */
export class Snake {
	cols: number;
	rows: number;
	bot: boolean;
	worms = $state<Worm[]>([]);
	food = $state<P[]>([]);
	score = $state(0);
	over = $state(false);
	paused = $state(false);
	length = $derived(this.worms[0]?.body.length ?? 0);
	level = $derived(Math.floor(this.score / 50) + 1);
	speed = $derived(Math.max(60, 180 - (this.level - 1) * 15));

	constructor(cols: number, rows: number, { bots = 0, food = 1 } = {}) {
		this.cols = cols;
		this.rows = rows;
		this.bot = bots > 0;
		if (this.bot) for (let i = 0; i < bots; i++) this.worms.push(this.spawn(this.free()!));
		// player: bottom half, heading up, grows out of a single cell
		else
			this.worms = [
				{ body: [[cols >> 1, Math.floor((rows * 2) / 3)]], dir: [0, -1], turns: [], grow: 3 }
			];
		for (let i = 0; i < food; i++) this.feed();
	}

	private spawn(at: P): Worm {
		return { body: [at], dir: DIRS[rand(4)], turns: [], grow: START - 1 };
	}

	/** a random empty cell, null if the pit is full */
	private free(): P | null {
		// ponytail: scans the whole grid, fine for a few thousand cells
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local scratch, not state
		const taken = new Set(
			[...this.worms.flatMap((w) => w.body), ...this.food].map(([x, y]) => y * this.cols + x)
		);
		const out: P[] = [];
		for (let i = 0; i < this.cols * this.rows; i++)
			if (!taken.has(i)) out.push([i % this.cols, Math.floor(i / this.cols)]);
		return out.length ? out[rand(out.length)] : null;
	}

	private feed() {
		const p = this.free();
		if (p) this.food.push(p);
		else if (!this.bot) this.over = true; // pit full: nothing left to eat
	}

	/** wall or any body; a tail that moves away this step doesn't count */
	private blocked([x, y]: P, self: Worm) {
		if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return true;
		return this.worms.some((w) =>
			w.body.some((b, i) => same(b, [x, y]) && !(w === self && !w.grow && i === w.body.length - 1))
		);
	}

	/** player input, up to two queued so quick double turns work */
	turn(d: P) {
		const w = this.worms[0];
		const last = w.turns.at(-1) ?? w.dir;
		if (this.over || this.paused || w.turns.length > 1) return;
		if (same(d, last) || same(d, [-last[0], -last[1]])) return;
		w.turns.push(d);
	}

	/** bots: the safe step closest to the nearest food, ties broken randomly */
	private steer(w: Worm): P {
		const [hx, hy] = w.body[0];
		const dist = ([x, y]: P) =>
			Math.min(...this.food.map(([fx, fy]) => Math.abs(fx - x) + Math.abs(fy - y)));
		const opts = DIRS.filter((d) => !same(d, [-w.dir[0], -w.dir[1]]))
			.map((d) => ({ d, p: [hx + d[0], hy + d[1]] as P }))
			.filter(({ p }) => !this.blocked(p, w))
			.map((o) => ({ ...o, s: dist(o.p) + Math.random() }));
		return opts.sort((a, b) => a.s - b.s)[0]?.d ?? w.dir;
	}

	tick() {
		if (this.over || this.paused) return;
		for (let i = 0; i < this.worms.length; i++) {
			const w = this.worms[i];
			w.dir = this.bot ? this.steer(w) : (w.turns.shift() ?? w.dir);
			const n: P = [w.body[0][0] + w.dir[0], w.body[0][1] + w.dir[1]];
			if (this.blocked(n, w)) {
				if (!this.bot) return void (this.over = true);
				this.worms[i] = this.spawn(this.free() ?? [0, 0]);
				continue;
			}
			w.body.unshift(n);
			const f = this.food.findIndex((p) => same(p, n));
			if (f >= 0) {
				this.food.splice(f, 1);
				this.score += 10;
				w.grow++;
				this.feed();
			}
			if (w.grow) w.grow--;
			else w.body.pop();
		}
	}
}
