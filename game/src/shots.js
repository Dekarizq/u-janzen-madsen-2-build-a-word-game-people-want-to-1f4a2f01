// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple bot: it looks at the
// letters in the tray, picks a word from the list it can spell, types it and submits it —
// honouring the chain (next word starts with the last letter) whenever it can — so the frame
// is what a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { WORDS } from './dictionary.js';
import { EVENT_OVER } from './tray.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;
// 2.4 s (was 0.9 s): the bot used to clear tiles faster than they fell, so the
// play shot showed a nearly empty tray. A slower bot lets the tray fill up,
// the way a human player's tray looks.
const BOT_EVERY = 2.4;

/** Can `word` be spelled from the letters on the tray (each tile used once)? */
function spellable(word, letters) {
  const pool = letters.split('');
  for (const letter of word.toUpperCase()) {
    const at = pool.indexOf(letter);
    if (at === -1) return false;
    pool.splice(at, 1);
  }
  return true;
}

/** The bot's move: the longest chain-linking word it can spell, else the longest word it can.
 * Once a chain has started, only a chain-linking word is played: submitting a
 * non-linking word breaks the chain on camera, so the bot waits for the right
 * letter instead (returning '' skips that turn and lets letters keep falling). */
function pickWord(state, trayLetters, random) {
  const chainLetter = state.chainLetter;
  let best = '';
  let bestChain = '';
  const start = Math.floor(random() * WORDS.length);
  for (let offset = 0; offset < WORDS.length; offset += 1) {
    const word = WORDS[(start + offset) % WORDS.length];
    if (word.length < 3 || word.length > 6) continue;
    if (!spellable(word, trayLetters)) continue;
    if (chainLetter && word[0] === chainLetter.toLowerCase() && word.length > bestChain.length) bestChain = word;
    if (word.length > best.length) best = word;
    if (best.length >= 6 && bestChain.length >= 5) break;
  }
  if (chainLetter) return bestChain.toUpperCase();
  return best.toUpperCase();
}

function botPlay(world, trayLettersFn, random, seconds) {
  let timer = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    timer += STEP;
    if (timer >= BOT_EVERY) {
      timer = 0;
      const state = world.state;
      if (state.currentWord === '') {
        const word = pickWord(state, trayLettersFn(state), random);
        if (word !== '') {
          for (const letter of word) world.typeLetter(letter);
          world.submitWord();
        }
      }
    }
    if (world.step(STEP, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world, trayLettersFn, random) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A player who scores a few words, then stops keeping up: the tray fills,
    // spills three times, game over — with a real score on the board.
    botPlay(world, trayLettersFn, random, 20);
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  botPlay(world, trayLettersFn, random, PLAY_SECONDS);
  // The last scored word's floating "+N!" has usually faded by now, so re-raise it:
  // the play shot should show the floating score, not just the word bar.
  const state = world.state;
  if (state.lastWords.length > 0) {
    const match = state.lastWords[0].match(/\+(\d+)$/);
    if (match) {
      state.floatText = `+${match[1]}!`;
      state.floatTimer = 1.0;
    }
  }
  // Restore the feedback line to the last scored word's chain success: the
  // last event during bot play is often a SURGE warning, which reads as a
  // failure on a still screenshot even though the chain is alive and ×2+.
  if (state.maxChain >= 2 && state.lastWords.length > 0) {
    const last = state.lastWords[0].match(/^(\w+) \+(\d+)$/);
    if (last) {
      state.feedback = `+${last[2]}  "${last[1]}" — CHAIN ×${state.maxChain}! Next word starts with "${state.chainLetter}".`;
      state.feedbackGood = true;
    }
  }
  const word = pickWord(state, trayLettersFn(state), random);
  if (word !== '') {
    for (const letter of word.slice(0, Math.max(3, word.length - 1))) world.typeLetter(letter);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
