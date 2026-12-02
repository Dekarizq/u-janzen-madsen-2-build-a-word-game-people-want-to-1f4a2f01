// The letter bag: which letter falls next, what it is worth, and whether it is golden.
// Letters fall by English frequency, so the tray usually holds the makings of a word.
import { GOLDEN_CHANCE, LETTER_FREQUENCY, LETTER_VALUES } from './config.js';

const BAG = [];
for (const [letter, weight] of LETTER_FREQUENCY) {
  for (let index = 0; index < weight; index += 1) BAG.push(letter);
}

/** The point value of one tile: its letter value, doubled when it is golden. */
export function tileValue(tile) {
  return LETTER_VALUES[tile.letter] * (tile.golden ? 2 : 1);
}

/** Draw one falling letter from the bag with the seeded random. */
export function drawLetter(random) {
  const letter = BAG[Math.floor(random() * BAG.length)];
  return { letter, golden: random() < GOLDEN_CHANCE };
}
