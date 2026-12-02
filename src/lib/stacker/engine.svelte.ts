import { rand } from '../ui';

export type Span = { x: number; w: number };
export type Bit = Span & { level: number; id: number };

/** screen row the block hangs in, below the crane */
export const HANG = 3;
/** at least this many levels between the hanging block and the tower top */
const GAP = 4;
const START = 4;
/** fall speed per row */
const ROW_MS = 18;

let ids = 0;

/**
 * One crane over one tower. Levels count up from the foundation (0); the view shows
 * `rows` levels from `top` down and follows the tower once it gets close to the crane.
 * `bot` = autoplay with the occasional miss, restarting forever (background).
 */
export class Stacker {
	cols = 0;
	rows = 0;
	bot = false;
	floors = $state<Span[]>([]);
	block = $state({ x: 0, w: START, dir: 1 });
	/** > 0 while the block falls: it is drawn at its landing level, sliding there for dropMs */
	dropMs = $state(0);
	/** cut-off overhang of the last drop, plays its fall effect */
	bits = $state<Bit[]>([]);
	score = $state(0);
	over = $state(false);
	paused = $state(false);
	height = $derived(this.floors.length - 1);
	top = $derived(Math.max(this.rows - 1, this.floors.length - 1 + GAP + HANG));
	speed = $derived(Math.max(40, 140 - this.height * 4));
	private aim = 0;

	constructor(cols: number, rows: number, bot = false) {
		this.cols = cols;
		this.rows = rows;
		this.bot = bot;
		this.reset();
	}

	reset(): void {
		this.floors = [{ x: (this.cols - START) >> 1, w: START }];
		this.bits = [];
		this.score = 0;
		this.over = false;
		this.spawn(START);
	}

	/** bots: stack `n` floors instantly, so the background starts with towers */
	prefill(n: number) {
		for (let i = 0; i < n && !this.over; i++) {
			this.block.x = this.aim;
			this.land();
		}
		this.bits = [];
	}

	private spawn(w: number) {
		const right = rand(2) === 1;
		this.block = { x: right ? this.cols - w : 0, w, dir: right ? -1 : 1 };
		const t = this.floors.at(-1)!;
		const miss = [0, 0, 0, 0, 0, 0, 1, -1][rand(8)];
		this.aim = Math.max(0, Math.min(this.cols - w, t.x + miss));
	}

	/** one crane step: the block swings to the other side and back */
	tick() {
		if (this.over || this.paused || this.dropMs) return;
		const b = this.block;
		if (this.bot && b.x === this.aim) return this.drop();
		if (b.x + b.dir < 0 || b.x + b.dir > this.cols - b.w) b.dir = -b.dir;
		b.x += b.dir;
	}

	drop() {
		if (this.over || this.paused || this.dropMs) return;
		const rows = this.top - HANG - this.floors.length;
		this.dropMs = Math.max(60, rows * ROW_MS);
		setTimeout(() => this.land(), this.dropMs);
	}

	private land() {
		this.dropMs = 0;
		const b = this.block;
		const t = this.floors.at(-1)!;
		const level = this.floors.length;
		const lo = Math.max(b.x, t.x);
		const hi = Math.min(b.x + b.w, t.x + t.w);
		if (hi <= lo) {
			this.bits = [{ x: b.x, w: b.w, level, id: ids++ }];
			this.over = true;
			if (this.bot) setTimeout(() => this.reset(), 1500);
			return;
		}
		const cut = [
			{ x: b.x, w: lo - b.x },
			{ x: hi, w: b.x + b.w - hi }
		];
		this.bits = cut.filter((c) => c.w > 0).map((c) => ({ ...c, level, id: ids++ }));
		this.score += this.bits.length ? 10 : 25; // perfect drop bonus
		this.floors.push({ x: lo, w: hi - lo });
		this.spawn(hi - lo);
	}
}
