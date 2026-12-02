// shared look and sizing for all games

export const chip =
	'fixed top-5 z-10 cursor-pointer border border-ink/25 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink sm:top-6';
export const btn =
	'cursor-pointer border border-ink bg-paper px-6 py-3 text-sm font-medium text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper';
export const lbl = 'mb-1.5 font-mono text-[11px] tracking-[0.16em] text-ink/55 uppercase';

export const rand = (n: number) => Math.floor(Math.random() * n);
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isMobile = (w: number) => w < 640;

export const pad = (n: number, sep = '') =>
	String(n)
		.padStart(6, '0')
		.replace(/(\d{3})$/, `${sep}$1`);

/** background grid: a wide field on desktop, a real 10-column field on phones */
export function bgGrid(w: number, h: number) {
	const cell = isMobile(w) ? w / 10 : 20;
	return { cell, cols: isMobile(w) ? 10 : Math.ceil(w / 20), rows: Math.ceil(h / cell) };
}

/** cell size of a 10×20 play field that leaves room for the HUD */
export const fieldCell = (w: number, h: number) =>
	isMobile(w)
		? Math.max(14, Math.min(32, Math.floor((w - 48) / 10), Math.floor((h - 230) / 20)))
		: Math.max(16, Math.min(30, Math.floor((h - 200) / 20)));
