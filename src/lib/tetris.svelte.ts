export type Type = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
type Cells = [number, number][];
type Cell = Type | null;

export const SHAPES: Record<Type, Cells> = {
	I: [
		[0, 0],
		[1, 0],
		[2, 0],
		[3, 0]
	],
	O: [
		[0, 0],
		[1, 0],
		[0, 1],
		[1, 1]
	],
	T: [
		[0, 0],
		[1, 0],
		[2, 0],
		[1, 1]
	],
	S: [
		[1, 0],
		[2, 0],
		[0, 1],
		[1, 1]
	],
	Z: [
		[0, 0],
		[1, 0],
		[1, 1],
		[2, 1]
	],
	J: [
		[0, 0],
		[0, 1],
		[1, 1],
		[2, 1]
	],
	L: [
		[2, 0],
		[0, 1],
		[1, 1],
		[2, 1]
	]
};
// colorless pieces, told apart by dots / strokes
export const GLYPH: Record<Type, string> = {
	I: '[]',
	O: '##',
	T: '::',
	S: '//',
	Z: '\\\\',
	J: '==',
	L: '||'
};
export const TYPES = Object.keys(SHAPES) as Type[];

// effect timings, the Board animations are tuned to these
export const DROP_MS = 90;
export const CLEAR_MS = 280;

export const rand = (n: number) => Math.floor(Math.random() * n);
const randType = () => TYPES[rand(7)];
const size = (cells: Cells, i: 0 | 1) => Math.max(...cells.map((c) => c[i])) + 1;

/** rotate clockwise n times, normalized to the top-left corner */
export function rotate(cells: Cells, n = 1): Cells {
	for (let i = 0; i < n; i++) cells = cells.map(([x, y]) => [-y, x]);
	const mx = Math.min(...cells.map((c) => c[0]));
	const my = Math.min(...cells.map((c) => c[1]));
	return cells.map(([x, y]) => [x - mx, y - my]);
}

type Piece = {
	t: Type;
	cells: Cells;
	x: number;
	y: number;
	/** bots only: lane bounds and where they want to go */
	lane?: [number, number];
	goal?: { rot: number; x: number };
	/** hard drop in flight: already at its landing row, locks after DROP_MS */
	dropping?: boolean;
};

const SCORE = [0, 100, 300, 500, 800];

/**
 * One tetris field. `bots > 0` = autoplay with that many pieces falling in parallel lanes
 * (background), restarting forever. `bots = 0` = one player-controlled piece.
 */
export class Tetris {
	cols: number;
	rows: number;
	bots: number;
	fill: number;
	board = $state<Cell[][]>([]);
	pieces = $state<Piece[]>([]);
	queue = $state<Type[]>([randType(), randType(), randType()]);
	score = $state(0);
	lines = $state(0);
	over = $state(false);
	paused = $state(false);
	/** full rows playing their clear effect before they collapse */
	clearing = $state<number[]>([]);
	level = $derived(Math.floor(this.lines / 10) + 1);
	speed = $derived(Math.max(80, 800 - (this.level - 1) * 70));

	constructor(cols: number, rows: number, { bots = 0, fill = 0 } = {}) {
		this.cols = cols;
		this.rows = rows;
		this.bots = bots;
		this.fill = fill;
		this.reset();
	}

	reset(): void {
		this.board = Array.from({ length: this.rows }, () => Array<Cell>(this.cols).fill(null));
		this.pieces = [];
		if (this.fill) this.prefill();
		if (!this.bots) return this.spawn();
		const w = this.cols / this.bots;
		for (let k = 0; k < this.bots; k++) this.spawn([Math.round(k * w), Math.round((k + 1) * w)]);
	}

	fits(cells: Cells, x: number, y: number) {
		return cells.every(([cx, cy]) => this.board[y + cy]?.[x + cx] === null);
	}

	/** lowest y the piece drops to from the top, -1 if it can't enter */
	private land(cells: Cells, x: number) {
		if (!this.fits(cells, x, 0)) return -1;
		let y = 0;
		while (this.fits(cells, x, y + 1)) y++;
		return y;
	}

	/** the "AI": best of 3 random (rotation, x) by landing depth — random but not hopeless */
	private plan(t: Type, [lo, hi]: [number, number]) {
		let best: { rot: number; x: number; y: number } | null = null;
		for (let i = 0; i < 3; i++) {
			const rot = rand(4);
			const cells = rotate(SHAPES[t], rot);
			const x = lo + rand(Math.max(1, hi - lo - size(cells, 0) + 1));
			const y = this.land(cells, x);
			if (y >= 0 && (!best || y > best.y)) best = { rot, x, y };
		}
		return best;
	}

	private prefill() {
		const lane: [number, number] = [0, this.cols];
		const height = () => {
			const top = this.board.findIndex((r) => r.some(Boolean));
			return top < 0 ? 0 : this.rows - top;
		};
		for (let k = 0; k < 5000 && height() <= this.rows * this.fill; k++) {
			const t = randType();
			const p = this.plan(t, lane);
			if (!p) break;
			const cells = rotate(SHAPES[t], p.rot);
			this.lock({ t, cells, x: p.x, y: p.y }, false);
		}
	}

	private spawn(lane?: [number, number]): void {
		const t = lane ? randType() : this.queue[0];
		if (!lane) this.queue = [...this.queue.slice(1), randType()];
		const cells = SHAPES[t];
		const [lo, hi] = lane ?? [0, this.cols];
		const x = Math.floor((lo + hi - size(cells, 0)) / 2);
		if (!this.fits(cells, x, 0)) {
			if (this.bots) return this.reset();
			this.over = true;
			return;
		}
		const goal = lane ? (this.plan(t, lane) ?? undefined) : undefined;
		this.pieces.push({ t, cells, x, y: 0, lane, goal: goal && { rot: goal.rot, x: goal.x } });
	}

	/** returns true when a line clear effect is pending (the caller must not spawn yet) */
	private lock(p: Piece, scored = true) {
		for (const [cx, cy] of p.cells) this.board[p.y + cy][p.x + cx] = p.t;
		const full = this.board.flatMap((r, y) => (r.every(Boolean) ? [y] : []));
		if (!full.length) return false;
		if (scored) {
			this.score += SCORE[full.length] * this.level;
			this.lines += full.length;
			// player: let the rows play their effect, then collapse and spawn
			this.clearing = full;
			setTimeout(() => {
				this.collapse();
				this.clearing = [];
				this.spawn();
			}, CLEAR_MS);
			return true;
		}
		this.collapse();
		// other falling pieces may now overlap the shifted stack
		for (const q of this.pieces) while (q !== p && q.y > 0 && !this.fits(q.cells, q.x, q.y)) q.y--;
		return false;
	}

	private collapse() {
		const keep = this.board.filter((r) => !r.every(Boolean));
		this.board = [
			...Array.from({ length: this.rows - keep.length }, () => Array<Cell>(this.cols).fill(null)),
			...keep
		];
	}

	move(p: Piece, dx: number) {
		if (!this.fits(p.cells, p.x + dx, p.y)) return false;
		p.x += dx;
		return true;
	}

	turn(p: Piece) {
		const cells = rotate(p.cells);
		// rotate around the center, then try small wall kicks
		const x = p.x + Math.floor((size(p.cells, 0) - size(cells, 0)) / 2);
		const y = p.y + Math.floor((size(p.cells, 1) - size(cells, 1)) / 2);
		for (const k of [0, -1, 1, -2, 2]) {
			if (this.fits(cells, x + k, Math.max(0, y))) {
				Object.assign(p, { cells, x: x + k, y: Math.max(0, y) });
				return true;
			}
		}
		return false;
	}

	/** where the piece would land right now (for the shadow) */
	landing(p: Piece) {
		let y = p.y;
		while (this.fits(p.cells, p.x, y + 1)) y++;
		return y;
	}

	/** one gravity step; locks + respawns when it lands */
	fall(p: Piece) {
		const i = this.pieces.indexOf(p);
		if (i < 0) return false;
		if (this.fits(p.cells, p.x, p.y + 1)) {
			p.y++;
			return true;
		}
		this.pieces.splice(i, 1);
		if (!this.lock(p, !this.bots)) this.spawn(p.lane);
		return false;
	}

	tick() {
		if (this.over || this.paused) return;
		for (const p of [...this.pieces]) {
			if (!this.pieces.includes(p) || p.dropping) continue; // reset this tick / hard drop in flight
			const g = p.goal;
			if (g && g.rot > 0) g.rot = this.turn(p) ? g.rot - 1 : 0;
			else if (g && g.x !== p.x && !this.move(p, Math.sign(g.x - p.x))) g.x = p.x;
			this.fall(p);
		}
	}

	// player controls
	get current() {
		return this.pieces[0];
	}
	act(fn: (p: Piece) => unknown) {
		if (!this.over && !this.paused && this.current && !this.current.dropping) fn(this.current);
	}
	soft() {
		this.act((p) => this.fall(p) && this.score++);
	}
	/** jump to the landing row now (Board slides it there), lock once the slide is done */
	hard() {
		this.act((p) => {
			const y = this.landing(p);
			this.score += 2 * (y - p.y);
			p.y = y;
			p.dropping = true;
			setTimeout(() => this.fall(p), DROP_MS);
		});
	}
}
