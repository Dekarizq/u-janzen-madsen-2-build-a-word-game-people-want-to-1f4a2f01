// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The tray the letters fall into: columns across, rows deep. */
export const TRAY = { cols: 7, rows: 8, tile: 52, gap: 6, x: 437, y: 92 };

/** The danger line is the tray's top row: a column that is full when a letter falls into it spills. */
export const LIVES = 3;

/** Seconds of play per round; each new round the letters fall faster. */
export const ROUND_SECONDS = 60;
export const MAX_ROUND = 12;

/** Letters fall one at a time this often at first, faster every round; a surge drops three at once. */
export const SPAWN = { firstInterval: 1.15, perRound: 0.88, minInterval: 0.4, surgeEvery: 25 };

/** How many letters the tray starts with, so the first word is spellable at once. */
export const START_LETTERS = 14;

/** A word must be at least this long and on the word list to count. */
export const MIN_WORD = 3;

/** A golden letter is worth double; this often a falling letter is golden. */
export const GOLDEN_CHANCE = 0.07;

/** Scrabble-style letter values. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter falls, out of 100: English letter frequency, rounded. */
export const LETTER_FREQUENCY = [
  ['E', 12], ['A', 9], ['I', 9], ['O', 8], ['N', 6], ['R', 6], ['T', 6],
  ['L', 4], ['S', 4], ['U', 4], ['D', 4], ['G', 3],
  ['B', 2], ['C', 2], ['M', 2], ['P', 2], ['F', 2], ['H', 2], ['V', 2], ['W', 2], ['Y', 2],
  ['K', 1], ['J', 1], ['X', 1], ['Q', 1], ['Z', 1],
];

export const PALETTE = {
  backdrop: '#14161f',
  sky: '#1c2030',
  tray: '#232838',
  trayEdge: '#39415a',
  danger: '#e5534b',
  tile: '#f4ead5',
  tileText: '#232838',
  tileClaimed: '#ffd166',
  tileGolden: '#f2c94c',
  tileGoldenText: '#4a3200',
  panel: '#252b38',
  text: '#eef1f5',
  muted: '#9aa3b5',
  good: '#7ee081',
  bad: '#ff8a80',
  accent: '#4fc3f7',
  chain: '#ff9f43',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'tumblewords.best';
