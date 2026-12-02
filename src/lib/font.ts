// pixel font for the headline, each game decides how to cut and animate the cells

const FONT: Record<string, string[]> = {
	U: ['X..X', 'X..X', 'X..X', 'X..X', '.XX.'],
	N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
	D: ['XXX.', 'X..X', 'X..X', 'X..X', 'XXX.'],
	E: ['XXXX', 'X...', 'XXX.', 'X...', 'XXXX'],
	R: ['XXX.', 'X..X', 'XXX.', 'X.X.', 'X..X'],
	C: ['.XXX', 'X...', 'X...', 'X...', '.XXX'],
	O: ['.XX.', 'X..X', 'X..X', 'X..X', '.XX.'],
	S: ['.XXX', 'X...', '.XX.', '...X', 'XXX.'],
	T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
	I: ['XXX', '.X.', '.X.', '.X.', 'XXX']
};
const LINE = 7; // 5 rows letter + 2 rows gap

/** lines centered on a grid of `cols`×`rows` cells; per letter its filled cells in reading order */
export function pixels(lines: string[]) {
	const widths = lines.map((w) => [...w].reduce((s, ch) => s + FONT[ch][0].length + 1, -1));
	const cols = Math.max(...widths);
	const letters: [number, number][][] = [];
	lines.forEach((word, li) => {
		let x0 = (cols - widths[li]) >> 1;
		for (const ch of word) {
			const cells: [number, number][] = [];
			FONT[ch].forEach((row, y) =>
				[...row].forEach((c, x) => c === 'X' && cells.push([x0 + x, li * LINE + y]))
			);
			letters.push(cells);
			x0 += FONT[ch][0].length + 1;
		}
	});
	return { cols, rows: lines.length * LINE - 2, letters };
}
