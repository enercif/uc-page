import { rand } from '../ui';

export type Alien = { x: number; y: number; t: number };
export type Ship = { x: number; aim: number; dead: number; next: number };
type Shot = { x: number; y: number; s: number };
type Boom = { x: number; y: number; id: number; t: number };

/** per alien type two march frames, top rows first */
export const GLYPH = [
	['}{', '{}'],
	[')(', '()'],
	['><', '<>']
];
const POINTS = [30, 20, 10];
/** ticks a hit cannon stays down */
const RESPAWN = 25;
/** ticks per cannon step while a direction is held, the first one waits twice as long */
const MOVE = 3;
/** ticks per bomb row */
const FALL = 4;

let ids = 0;

/**
 * A formation marching down onto a row of cannons. `bots > 0` = that many cannons
 * aiming at columns and dodging bombs, new formation forever (background).
 * `bots = 0` = one player cannon. Call tick() every ~40ms.
 */
export class Invaders {
	cols: number;
	rows: number;
	bot: boolean;
	aliens = $state<Alien[]>([]);
	ships = $state<Ship[]>([]);
	shots = $state<Shot[]>([]);
	bombs = $state<Shot[]>([]);
	booms = $state<Boom[]>([]);
	frame = $state(0);
	wave = $state(0);
	lives = $state(3);
	score = $state(0);
	over = $state(false);
	paused = $state(false);
	/** player: keep firing while held */
	firing = false;
	private dir = 1;
	private t = 0;
	private total = 0;

	constructor(cols: number, rows: number, bots = 0) {
		this.cols = cols;
		this.rows = rows;
		this.bot = bots > 0;
		const n = Math.max(1, bots);
		this.ships = Array.from({ length: n }, (_, i) => {
			const x = Math.floor(((i + 0.5) * cols) / n);
			return { x, aim: x, dead: 0, next: 0 };
		});
		this.next();
	}

	/** new formation: dense 6×4 on the field, airy over two thirds of the background (room to march) */
	private next() {
		this.wave++;
		const g = this.bot ? 2 : 1;
		const w = this.bot ? Math.ceil(this.cols / 3) : this.cols - 4;
		const h = this.bot ? Math.max(3, Math.floor(this.rows / 8)) : 4;
		const x0 = (this.cols - (w - 1) * g - 1) >> 1;
		this.dir = 1;
		this.shots = [];
		this.bombs = [];
		this.total = w * h;
		this.aliens = Array.from({ length: w * h }, (_, i) => ({
			x: x0 + (i % w) * g,
			y: 2 + Math.floor(i / w) * g,
			t: Math.min(2, Math.floor((Math.floor(i / w) * 3) / h))
		}));
	}

	/** ticks per march step: fewer aliens and later waves march faster */
	private get pace() {
		const left = this.aliens.length / this.total;
		return Math.max(1, Math.round((2 + 14 * left) * 0.85 ** Math.min(this.wave - 1, 6)));
	}

	private boom(x: number, y: number) {
		this.booms.push({ x, y, id: ids++, t: this.t + 6 });
	}

	private march() {
		const edge = this.aliens.some((a) => a.x + this.dir < 0 || a.x + this.dir >= this.cols);
		for (const a of this.aliens)
			if (edge) a.y++;
			else a.x += this.dir;
		if (edge) this.dir = -this.dir;
		this.frame ^= 1;
		if (this.aliens.some((a) => a.y >= this.rows - 1)) {
			if (!this.bot) return void (this.over = true);
			this.wave = 0;
			return this.next();
		}
		// the lowest alien of a random column drops a bomb
		const cap = this.bot ? this.ships.length * 2 : 1 + this.wave;
		if (this.bombs.length < cap && Math.random() < 0.5) {
			const c = this.aliens[rand(this.aliens.length)].x;
			const low = this.aliens.filter((a) => a.x === c).reduce((p, a) => (a.y > p.y ? a : p));
			this.bombs.push({ x: low.x, y: low.y + 1, s: -1 });
		}
	}

	/** shots vs aliens, bombs vs cannons */
	private collide() {
		this.shots = this.shots.filter((s) => {
			const i = this.aliens.findIndex((a) => a.x === s.x && a.y === s.y);
			if (i < 0) return s.y >= 0;
			const [a] = this.aliens.splice(i, 1);
			this.boom(a.x, a.y);
			if (!this.bot) this.score += POINTS[a.t];
			return false;
		});
		if (!this.aliens.length) return this.next();
		for (const b of this.bombs) {
			const s = b.y === this.rows - 1 && this.ships.find((s) => !s.dead && s.x === b.x);
			if (!s) continue;
			s.dead = RESPAWN;
			b.y = this.rows; // dropped by the filter below
			this.boom(s.x, this.rows - 1);
			if (!this.bot && --this.lives <= 0) this.over = true;
		}
		if (this.bombs.some((b) => b.y >= this.rows))
			this.bombs = this.bombs.filter((b) => b.y < this.rows);
	}

	/** one shot in flight per cannon */
	fire(i = 0) {
		const s = this.ships[i];
		if (this.over || this.paused || s.dead || this.shots.some((o) => o.s === i)) return;
		this.shots.push({ x: s.x, y: this.rows - 2, s: i });
		this.collide();
	}

	/** player: step now, keep going toward the wall while held (stop() on release) */
	move(d: -1 | 1) {
		const s = this.ships[0];
		if (this.over || this.paused || s.dead) return;
		s.x = Math.max(0, Math.min(this.cols - 1, s.x + d));
		s.aim = d < 0 ? 0 : this.cols - 1;
		s.next = this.t + MOVE * 2;
	}

	stop() {
		this.ships[0].aim = this.ships[0].x;
	}

	/** bots: dodge bombs right above, else walk to a random alien's column */
	private steer(s: Ship) {
		if (this.bombs.some((b) => b.x === s.x && b.y >= this.rows - 6))
			s.aim = s.x === 0 || (s.x < this.cols - 1 && rand(2)) ? s.x + 1 : s.x - 1;
		else if (s.aim === s.x && this.aliens.length) s.aim = this.aliens[rand(this.aliens.length)].x;
	}

	tick() {
		if (this.over || this.paused) return;
		const t = ++this.t;
		for (const s of this.shots) s.y--;
		if (t % FALL === 0) for (const b of this.bombs) b.y++;
		this.collide();
		if (t % this.pace === 0) {
			this.march();
			this.collide();
		}
		this.ships.forEach((s, i) => {
			if (s.dead) return void s.dead--;
			if (this.bot) this.steer(s);
			if (s.aim !== s.x && t >= s.next) {
				s.x += Math.sign(s.aim - s.x);
				s.next = t + MOVE;
			}
			if (this.bot ? this.aliens.some((a) => a.x === s.x) : this.firing) this.fire(i);
		});
		if (this.booms.some((b) => b.t <= t)) this.booms = this.booms.filter((b) => b.t > t);
	}
}
