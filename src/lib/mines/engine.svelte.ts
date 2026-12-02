import { rand } from '../ui';

export type Cell = { mine: boolean; n: number; open: boolean; flag: boolean };

/** bot: ticks it looks at a finished or blown field before the next one */
const REST = 40;

/** indices of the up to 8 neighbors of cell i */
export function around(i: number, cols: number, rows: number) {
	const x = i % cols;
	const y = (i / cols) | 0;
	const out: number[] = [];
	for (let dy = -1; dy <= 1; dy++)
		for (let dx = -1; dx <= 1; dx++) {
			const nx = x + dx;
			const ny = y + dy;
			if ((dx || dy) && nx >= 0 && ny >= 0 && nx < cols && ny < rows) out.push(ny * cols + nx);
		}
	return out;
}

/**
 * A minefield. Mines are laid on the first open, never next to it. Without bot the player
 * opens/flags and a cleared field starts the next level; with `bot` call tick() and it
 * solves field after field: sure moves next to its last one, a guess when stuck.
 */
export class Mines {
	cols: number;
	rows: number;
	bot: boolean;
	cells = $state<Cell[]>([]);
	/** the mine that went off, -1 = none */
	boom = $state(-1);
	level = $state(0);
	flags = $state(0);
	score = $state(0);
	over = $state(false);
	paused = $state(false);
	count = 0;
	private left = 0;
	private laid = false;
	private last = 0;
	private wait = 0;
	/** bot: open numbers that may still have covered neighbors */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bot bookkeeping, not state
	private edge = new Set<number>();

	constructor(cols: number, rows: number, bot = false) {
		this.cols = cols;
		this.rows = rows;
		this.bot = bot;
		this.next();
	}

	/** fresh covered field, more mines per level (player) */
	private next() {
		this.level++;
		const size = this.cols * this.rows;
		this.count = this.bot ? Math.round(size * 0.12) : Math.min(50, 16 + 4 * this.level);
		this.cells = Array.from({ length: size }, () => ({
			mine: false,
			n: 0,
			open: false,
			flag: false
		}));
		this.left = size - this.count;
		this.laid = false;
		this.boom = -1;
		this.flags = 0;
		this.edge.clear();
	}

	private nb = (i: number) => around(i, this.cols, this.rows);

	private lay(safe: number) {
		const keep = [safe, ...this.nb(safe)];
		const spots = this.cells.flatMap((_, i) => (keep.includes(i) ? [] : [i]));
		for (let k = 0; k < this.count; k++) {
			const [i] = spots.splice(rand(spots.length), 1);
			this.cells[i].mine = true;
			for (const j of this.nb(i)) this.cells[j].n++;
		}
		this.laid = true;
	}

	/** open a cell (zeros flood), an open number with all its flags set opens its neighbors */
	reveal(i: number) {
		const c = this.cells[i];
		if (this.over || this.paused || c.flag || this.boom >= 0 || !this.left) return;
		if (!this.laid) this.lay(i);
		if (c.open) {
			const nb = this.nb(i);
			if (nb.filter((j) => this.cells[j].flag).length === c.n)
				for (const j of nb) if (!this.cells[j].open && !this.cells[j].flag) this.reveal(j);
			return;
		}
		if (c.mine) {
			this.boom = i;
			if (!this.bot) this.over = true;
			return;
		}
		const todo = [i];
		c.open = true;
		while (todo.length) {
			const k = todo.pop()!;
			this.left--;
			if (!this.bot) this.score += this.level;
			if (this.cells[k].n) {
				this.edge.add(k);
				continue;
			}
			for (const j of this.nb(k)) {
				const o = this.cells[j];
				if (o.open || o.flag) continue;
				o.open = true;
				todo.push(j);
			}
		}
		if (this.left || this.bot) return;
		this.score += 100 * this.level;
		setTimeout(() => this.next(), 800); // ponytail: ignores pause, the field is done anyway
	}

	toggle(i: number) {
		const c = this.cells[i];
		if (this.over || this.paused || c.open || this.boom >= 0) return;
		c.flag = !c.flag;
		this.flags += c.flag ? 1 : -1;
	}

	/** bot: one move per tick */
	tick() {
		if (this.boom >= 0 || !this.left) {
			if (++this.wait < REST) return;
			this.wait = this.level = 0;
			return this.next();
		}
		if (!this.laid) return this.reveal((this.last = rand(this.cells.length)));
		// sure moves around open numbers, the one nearest the last move
		let best = -1;
		let flag = false;
		let d = Infinity;
		const lx = this.last % this.cols;
		const ly = (this.last / this.cols) | 0;
		for (const i of this.edge) {
			const nb = this.nb(i);
			const hidden = nb.filter((j) => !this.cells[j].open && !this.cells[j].flag);
			if (!hidden.length) {
				this.edge.delete(i);
				continue;
			}
			const need = this.cells[i].n - nb.filter((j) => this.cells[j].flag).length;
			if (need && need !== hidden.length) continue;
			for (const j of hidden) {
				const dj = Math.abs((j % this.cols) - lx) + Math.abs(((j / this.cols) | 0) - ly);
				if (dj < d) [best, flag, d] = [j, need > 0, dj];
			}
		}
		// ponytail: stuck = random guess, a real solver (subsets, probabilities) would blow up less
		if (best < 0) {
			const hidden = this.cells.flatMap((c, i) => (c.open || c.flag ? [] : [i]));
			best = hidden[rand(hidden.length)];
		}
		this.last = best;
		if (flag) this.toggle(best);
		else this.reveal(best);
	}
}
