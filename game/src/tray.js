// The world: letters fall into a tray, the player types words from them, and a chain of
// words that link last-letter to first-letter multiplies the score. One spill (a letter
// falling into a full column) costs a life; three spills end the game.
import {
  LIVES, MAX_ROUND, MIN_WORD, ROUND_GOALS, ROUND_SECONDS, SPAWN, START_LETTERS, TRAY,
} from './config.js';
import { WORD_SET } from './dictionary.js';
import { drawLetter, tileValue } from './letters.js';

export const EVENT_SPILL = 1;
export const EVENT_OVER = 2;
export const EVENT_WORD = 4;
export const EVENT_ROUND = 8;

/** Rows a tile falls each second while it settles onto its stack. */
const FALL_SPEED = 14;

let nextTileId = 1;

function makeTile(random, column, row) {
  const drawn = drawLetter(random);
  return {
    id: nextTileId, letter: drawn.letter, golden: drawn.golden,
    column, row, y: -1.5, claimed: false, born: 0,
  };
}

/** The lowest unclaimed tile of a letter, or null when the tray holds none. */
export function findTile(state, letter) {
  let found = null;
  for (const column of state.columns) {
    for (const tile of column) {
      if (!tile.claimed && tile.letter === letter && (found === null || tile.row > found.row)) found = tile;
    }
  }
  return found;
}

/** Every letter on the tray, as a string, for the bot and for word checks. */
export function trayLetters(state) {
  let letters = '';
  for (const column of state.columns) {
    for (const tile of column) {
      if (!tile.claimed) letters += tile.letter;
    }
  }
  return letters;
}

export function createWorld(random) {
  const state = {
    columns: [],
    score: 0,
    lives: LIVES,
    round: 1,
    timeLeft: ROUND_SECONDS,
    chain: 0,
    chainLetter: '',
    maxChain: 0,
    wordsFound: 0,
    bestWord: '',
    bestWordPoints: 0,
    longestWord: '',
    lastWords: [],
    currentWord: '',
    claimed: [],
    feedback: '',
    feedbackGood: true,
    // Tray flash: a short green/red glow after a submit, so every move reads at a glance.
    flash: 0,
    flashGood: true,
    // Floating score: the "+450!" text the renderer lifts off the word bar after a word.
    floatText: '',
    floatTimer: 0,
    // Round goal: the score this round is aiming for, and whether it has been hit already.
    roundGoal: ROUND_GOALS[1],
    goalMet: false,
    shake: 0,
    spawnTimer: SPAWN.firstInterval,
    surgeTimer: SPAWN.surgeEvery,
    spawnInterval: SPAWN.firstInterval,
    time: 0,
  };

  function spawnInto(columnIndex) {
    const column = state.columns[columnIndex];
    if (column.length >= TRAY.rows) return false;
    const tile = makeTile(random, columnIndex, column.length);
    tile.born = state.time;
    column.push(tile);
    return true;
  }

  function spill(columnIndex) {
    state.lives -= 1;
    state.shake = 0.5;
    // The fullest column sheds its top half, so the player gets room back.
    let tallest = state.columns[0];
    for (const column of state.columns) if (column.length > tallest.length) tallest = column;
    tallest.splice(3);
    tallest.forEach((tile, index) => { tile.row = index; });
    state.feedback = `SPILL! Column ${columnIndex + 1} overflowed — 1 life lost.`;
    state.feedbackGood = false;
    if (state.lives <= 0) return EVENT_OVER;
    return EVENT_SPILL;
  }

  function spawnOne() {
    const columnIndex = Math.floor(random() * TRAY.cols);
    if (!spawnInto(columnIndex)) return spill(columnIndex);
    return 0;
  }

  function settleTiles(dt) {
    for (const column of state.columns) {
      for (const tile of column) {
        if (tile.y < tile.row) tile.y = Math.min(tile.row, tile.y + FALL_SPEED * dt);
      }
    }
  }

  function reset() {
    state.columns = Array.from({ length: TRAY.cols }, () => []);
    state.score = 0;
    state.lives = LIVES;
    state.round = 1;
    state.timeLeft = ROUND_SECONDS;
    state.chain = 0;
    state.chainLetter = '';
    state.maxChain = 0;
    state.wordsFound = 0;
    state.bestWord = '';
    state.bestWordPoints = 0;
    state.longestWord = '';
    state.lastWords = [];
    state.currentWord = '';
    state.claimed = [];
    state.feedback = 'Type a word from the falling letters, then press Enter.';
    state.feedbackGood = true;
    state.flash = 0;
    state.flashGood = true;
    state.floatText = '';
    state.floatTimer = 0;
    state.roundGoal = ROUND_GOALS[1];
    state.goalMet = false;
    state.shake = 0;
    state.spawnInterval = SPAWN.firstInterval;
    state.spawnTimer = SPAWN.firstInterval;
    state.surgeTimer = SPAWN.surgeEvery;
    state.time = 0;
    for (let index = 0; index < START_LETTERS; index += 1) {
      const columnIndex = Math.floor(random() * TRAY.cols);
      if (!spawnInto(columnIndex)) index -= 1;
      else {
        const tile = state.columns[columnIndex][state.columns[columnIndex].length - 1];
        tile.y = tile.row;
      }
    }
  }

  /** Type one letter: claim the lowest matching tile, if the tray holds one. */
  function typeLetter(letter) {
    const tile = findTile(state, letter);
    if (tile === null) {
      state.feedback = `No "${letter}" in the tray right now.`;
      state.feedbackGood = false;
      return false;
    }
    tile.claimed = true;
    state.claimed.push(tile);
    state.currentWord += letter;
    return true;
  }

  /** Take back the last typed letter. */
  function backspace() {
    const tile = state.claimed.pop();
    if (tile === undefined) return;
    tile.claimed = false;
    state.currentWord = state.currentWord.slice(0, -1);
  }

  /** Give back every claimed tile without submitting. */
  function clearWord() {
    for (const tile of state.claimed) tile.claimed = false;
    state.claimed = [];
    state.currentWord = '';
  }

  /** Submit the typed word: score it, clear its tiles, and grow (or break) the chain.
   * A rejected word says exactly why — NOT IN DICTIONARY vs CHAIN BROKEN are different
   * failures, and a player who cannot tell them apart thinks the game is broken. */
  function submitWord() {
    const word = state.currentWord;
    if (word.length < MIN_WORD) {
      state.feedback = `"${word}" is too short — words need ${MIN_WORD}+ letters.`;
      state.feedbackGood = false;
      state.flash = 0.4;
      state.flashGood = false;
      state.shake = 0.3;
      return 0;
    }
    if (!WORD_SET.has(word.toLowerCase())) {
      state.feedback = `"${word}" — NOT IN DICTIONARY. It is a real word, but not on this game's list — try another.`;
      state.feedbackGood = false;
      state.flash = 0.4;
      state.flashGood = false;
      state.shake = 0.3;
      return 0;
    }
    const base = state.claimed.reduce((sum, tile) => sum + tileValue(tile), 0);
    const links = state.chain > 0 && word[0] === state.chainLetter;
    const broken = state.chain > 0 && !links;
    const brokenLetter = state.chainLetter;
    state.chain = links ? state.chain + 1 : 1;
    if (state.chain > state.maxChain) state.maxChain = state.chain;
    if (word.length > state.longestWord.length) state.longestWord = word;
    const points = base * word.length * state.chain;
    state.score += points;
    state.wordsFound += 1;
    if (points > state.bestWordPoints) {
      state.bestWord = word;
      state.bestWordPoints = points;
    }
    state.lastWords.unshift(`${word} +${points}`);
    if (state.lastWords.length > 5) state.lastWords.pop();
    state.chainLetter = word[word.length - 1];
    state.floatText = `+${points}!`;
    state.floatTimer = 1.2;
    state.flash = 0.4;
    state.flashGood = true;
    if (links) {
      state.feedback = `+${points}  "${word}" — CHAIN ×${state.chain}! Next word starts with "${state.chainLetter}".`;
    } else if (broken) {
      // The word scores, but it did not start with the chain letter, so the multiplier
      // restarts at ×1 — say so out loud instead of resetting it silently.
      state.feedback = `+${points}  "${word}" — CHAIN BROKEN! It needed to start with "${brokenLetter}". New chain ×1 — next word starts with "${state.chainLetter}".`;
    } else {
      state.feedback = `+${points}  "${word}" — start a chain: next word starts with "${state.chainLetter}".`;
    }
    if (!state.goalMet && state.score >= state.roundGoal) {
      state.goalMet = true;
      state.feedback += `  GOAL HIT — ${state.roundGoal} points!`;
    }
    state.feedbackGood = true;
    for (const tile of state.claimed) {
      const column = state.columns[tile.column];
      const at = column.indexOf(tile);
      if (at !== -1) column.splice(at, 1);
    }
    for (const column of state.columns) column.forEach((tile, index) => { tile.row = index; });
    state.claimed = [];
    state.currentWord = '';
    return EVENT_WORD;
  }

  function step(dt, attract) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.floatTimer > 0) state.floatTimer = Math.max(0, state.floatTimer - dt);
    settleTiles(dt);
    let events = 0;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer += state.spawnInterval;
      events |= spawnOne();
      if (events & EVENT_OVER) return events;
    }
    state.surgeTimer -= dt;
    if (state.surgeTimer <= 0) {
      state.surgeTimer += SPAWN.surgeEvery;
      state.feedback = 'SURGE! Three letters fall at once.';
      state.feedbackGood = false;
      for (let count = 0; count < 3; count += 1) {
        events |= spawnOne();
        if (events & EVENT_OVER) return events;
      }
    }
    if (!attract) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft += ROUND_SECONDS;
        if (state.round < MAX_ROUND) {
          state.round += 1;
          state.spawnInterval = Math.max(SPAWN.minInterval, state.spawnInterval * SPAWN.perRound);
          state.roundGoal = ROUND_GOALS[state.round] ?? ROUND_GOALS[MAX_ROUND];
          state.goalMet = state.score >= state.roundGoal;
          state.feedback = `Round ${state.round} — GOAL: score ${state.roundGoal}! The letters fall faster!`;
          state.feedbackGood = true;
          events |= EVENT_ROUND;
        }
      }
    }
    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    typeLetter,
    backspace,
    clearWord,
    submitWord,
  };
}
