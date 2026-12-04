[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Dekarizq/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Dekarizq/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Tumblewords

Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

A word game with a chain twist: letters rain into a tray, and you type words from the
letters on the tray — but every new word must start with the last letter of the word
before it. Each link in the chain multiplies the score: ×2, ×3, ×4…

## How to play

- Letters fall into the 7-column tray. Type letters on your keyboard to spell a word
  from the letters in the tray (each keystroke claims the lowest matching tile).
- Press **Enter** to submit. A word counts when it is 3+ letters and on the word list
  (4,000 common English words, `game/src/dictionary.js`).
- A submitted word clears its letters from the tray and scores
  (sum of letter values) × (word length) × (chain multiplier).
- **Backspace** takes back the last letter, **Esc** clears the word, **P** pauses.

## The twist: the chain

After your first word, the next word must start with its last letter — `CRANE` →
`EAGER` → `RUST`… Break the chain and the multiplier resets to ×1. Gold letters are
worth double. Plan two words ahead: a short word that ends on a friendly letter keeps
the chain alive; a long word ending on Q or Z can strand you.

The letter you must play next is the biggest thing on screen: a pulsing badge in the
HUD (`NEXT WORD STARTS WITH "E" ×3`) and a matching tile in the side panel. Every
submit answers on the spot — a scored word flashes the tray green and floats its
`+points!` off the word bar; a word that is not in the dictionary says so plainly
(`NOT IN DICTIONARY`), and a valid word that breaks the chain says `CHAIN BROKEN`
instead of resetting the multiplier in silence.

## Round goals

Each round (60 seconds) sets a score goal — Round 1: 500, Round 2: 1,500, and so on —
shown under the timer and checked off when you hit it. The letters fall faster every
round, and every 25 seconds a surge drops three letters at once.

## Losing

A letter falling into a full column spills the tray and costs 1 of 3 lives. Game over
shows your final score, words found, best word, and Fun Stats: longest word, max
chain, and total words.

## Play it

Serve `game/` with any static server — `node serve.ts` serves it on
http://localhost:8080 — and open `index.html` in desktop Chrome. No network, no build
step, no install. `?shot=start|play|end&seed=N` stages the title, mid-game, and
game-over scenes for screenshots.
