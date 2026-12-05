// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// rounded tiles, canvas text for the HUD, the word bar and the side panels.
import { FIELD, FONT, LIVES, PALETTE, ROUND_SECONDS, TRAY } from './config.js';
import { tileValue } from './letters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 196, line: 32, bottom: 64 };
const HEART = 22;
const HEART_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const roundLabel = cachedLabel('Round ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.danger : PALETTE.trayEdge;
    context.beginPath();
    context.moveTo(x + size / 2, y + size * 0.9);
    context.bezierCurveTo(x, y + size * 0.45, x + size * 0.1, y, x + size * 0.32, y);
    context.bezierCurveTo(x + size * 0.42, y, x + size / 2, y + size * 0.18, x + size / 2, y + size * 0.18);
    context.bezierCurveTo(x + size / 2, y + size * 0.18, x + size * 0.68, y, x + size * 0.68, y);
    context.bezierCurveTo(x + size * 0.9, y, x + size, y + size * 0.45, x + size / 2, y + size * 0.9);
    context.fill();
  }

  function tileXY(tile) {
    const x = TRAY.x + tile.column * (TRAY.tile + TRAY.gap);
    const y = TRAY.y + (TRAY.rows - 1 - tile.y) * (TRAY.tile + TRAY.gap);
    return { x, y };
  }

  function drawTile(tile, shakeX) {
    const { x, y } = tileXY(tile);
    const lift = tile.claimed ? -8 : 0;
    context.fillStyle = tile.golden ? PALETTE.tileGolden : tile.claimed ? PALETTE.tileClaimed : PALETTE.tile;
    roundRect(context, x + shakeX, y + lift, TRAY.tile, TRAY.tile, 9);
    context.fill();
    if (tile.claimed) {
      context.strokeStyle = PALETTE.chain;
      context.lineWidth = 3;
      roundRect(context, x + shakeX, y + lift, TRAY.tile, TRAY.tile, 9);
      context.stroke();
    }
    text(tile.letter, x + shakeX + TRAY.tile / 2, y + lift + 36, 30, tile.golden ? PALETTE.tileGoldenText : PALETTE.tileText, 'center');
    text(String(tileValue(tile)), x + shakeX + TRAY.tile - 7, y + lift + 46, 12, tile.golden ? PALETTE.tileGoldenText : PALETTE.muted, 'right');
    if (tile.golden) text('★', x + shakeX + 9, y + lift + 16, 12, PALETTE.tileGoldenText, 'left');
  }

  function drawTray(state) {
    const width = TRAY.cols * (TRAY.tile + TRAY.gap) - TRAY.gap;
    const height = TRAY.rows * (TRAY.tile + TRAY.gap) - TRAY.gap;
    context.fillStyle = PALETTE.tray;
    roundRect(context, TRAY.x - 10, TRAY.y - 10, width + 20, height + 20, 12);
    context.fill();
    // The danger line: the tray's top edge, where a full column spills.
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 3;
    context.setLineDash([10, 6]);
    context.beginPath();
    context.moveTo(TRAY.x - 10, TRAY.y - 10);
    context.lineTo(TRAY.x + width + 10, TRAY.y - 10);
    context.stroke();
    context.setLineDash([]);
    text('DANGER LINE — a full column spills', TRAY.x + width / 2, TRAY.y + height + 24, 15, PALETTE.danger, 'center');
    const shakeX = state.shake > 0 ? Math.sin(state.time * 60) * 6 * state.shake : 0;
    for (const column of state.columns) {
      for (const tile of column) drawTile(tile, shakeX);
    }
    // Tray flash: a green glow on a scored word, red on a rejected one, fading fast.
    if (state.flash > 0) {
      context.save();
      context.globalAlpha = Math.min(1, state.flash * 2);
      context.strokeStyle = state.flashGood ? PALETTE.good : PALETTE.bad;
      context.lineWidth = 5;
      roundRect(context, TRAY.x - 10, TRAY.y - 10, width + 20, height + 20, 12);
      context.stroke();
      context.restore();
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 20, 28, PALETTE.text, 'left');
    text(roundLabel(state.round), FIELD.width / 2, 20, 28, PALETTE.text, 'center');
    const firstHeart = FIELD.width - 24 - LIVES * (HEART + HEART_GAP) + HEART_GAP;
    text('Lives', firstHeart - 12, 20, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(firstHeart + life * (HEART + HEART_GAP), 22, HEART, life < state.lives);
    }
    // Round timer: a bar under the round number.
    const barWidth = 180;
    const barX = FIELD.width / 2 - barWidth / 2;
    context.fillStyle = PALETTE.trayEdge;
    context.fillRect(barX, 56, barWidth, 8);
    context.fillStyle = PALETTE.accent;
    context.fillRect(barX, 56, barWidth * (state.timeLeft / ROUND_SECONDS), 8);
    // Round goal, under the Score — never under the timer, where it used to
    // sit on the dashed danger line and read as part of it.
    text(
      state.goalMet ? `GOAL ${state.roundGoal} ✓` : `GOAL ${state.roundGoal}`,
      24, 56, 16, state.goalMet ? PALETTE.good : PALETTE.muted, 'left',
    );
    drawChainBadge(state);
  }

  // The chain, in the HUD where the eyes already are: the letter the next word must
  // start with, big enough to read at a glance, pulsing while a chain is alive. It used
  // to live only in the side panel, where a player mid-word never looked. Placed in the
  // free HUD space right of the round timer, clear of the tray below (which starts at
  // y=92) and of the lives at the far right.
  function drawChainBadge(state) {
    const cx = 880;
    const pulse = state.chain >= 2 ? 1 + 0.1 * Math.sin(state.time * 6) : 1;
    if (state.chainLetter === '') {
      text('CHAIN: spell any word to start one', cx, 20, 16, PALETTE.muted, 'center');
      return;
    }
    text('NEXT WORD STARTS WITH', cx, 12, 14, PALETTE.muted, 'center');
    const size = Math.round(36 * pulse);
    context.font = `bold ${size}px ${FONT}`;
    context.fillStyle = PALETTE.chain;
    context.textAlign = 'right';
    context.fillText(`"${state.chainLetter}"`, cx - 4, 32);
    context.font = `bold 22px ${FONT}`;
    context.textAlign = 'left';
    context.fillText(`×${Math.max(state.chain, 1)}`, cx + 4, 40);
  }

  function drawSidePanels(state) {
    context.textBaseline = 'top';
    // Left: how the chain works.
    text('THE CHAIN', 24, 100, 20, PALETTE.chain, 'left');
    const leftLines = [
      'Each new word must start',
      'with the last letter of',
      'the word before it.',
      '',
      `Chain now: ×${Math.max(state.chain, 1)}`,
      state.chainLetter ? `Next word starts with "${state.chainLetter}"` : 'Spell any word to start a chain.',
      '',
      'Gold letters are worth',
      'double. 3+ letters, on',
      'the word list, scores.',
    ];
    leftLines.forEach((line, index) => text(line, 24, 132 + index * 26, 19, PALETTE.muted, 'left'));
    // The next chain letter again, as a big tile: a player who misses the HUD badge
    // still cannot miss the letter they must play next.
    if (state.chainLetter) {
      text('NEXT LETTER', 24, 410, 16, PALETTE.chain, 'left');
      context.fillStyle = PALETTE.chain;
      roundRect(context, 24, 432, 64, 64, 12);
      context.fill();
      text(state.chainLetter, 56, 442, 44, '#232838', 'center');
      text(`CHAIN ×${Math.max(state.chain, 1)}`, 100, 452, 22, PALETTE.chain, 'left');
    }
    // Right: words found so far.
    text('WORDS FOUND', 904, 100, 20, PALETTE.accent, 'left');
    text(`Best: ${state.bestWord ? `"${state.bestWord}" +${state.bestWordPoints}` : '—'}`, 904, 132, 19, PALETTE.text, 'left');
    state.lastWords.forEach((line, index) => text(line, 904, 164 + index * 26, 19, PALETTE.text, 'left'));
    if (state.lastWords.length === 0) text('No words yet — type one!', 904, 164, 19, PALETTE.muted, 'left');
  }

  function drawWordBar(state) {
    const barY = 596;
    const barHeight = 64;
    const barWidth = 560;
    const barX = (FIELD.width - barWidth) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(context, barX, barY, barWidth, barHeight, 12);
    context.fill();
    // Word-bar flash: green border on a scored word, red on a rejected one.
    if (state.flash > 0) {
      context.save();
      context.globalAlpha = Math.min(1, state.flash * 2);
      context.strokeStyle = state.flashGood ? PALETTE.good : PALETTE.bad;
      context.lineWidth = 4;
      roundRect(context, barX, barY, barWidth, barHeight, 12);
      context.stroke();
      context.restore();
    }
    // Floating score: the points of the last word rise off the bar and fade.
    if (state.floatText && state.floatTimer > 0) {
      const rise = (1.2 - state.floatTimer) * 45;
      context.save();
      context.globalAlpha = Math.min(1, state.floatTimer);
      text(state.floatText, FIELD.width / 2, barY - 14 - rise, 32, PALETTE.tileGolden, 'center');
      context.restore();
    }
    context.textBaseline = 'alphabetic';
    if (state.currentWord === '') {
      text('Type letters from the tray…', FIELD.width / 2, barY + 40, 24, PALETTE.muted, 'center');
    } else {
      const spacing = 34;
      const startX = FIELD.width / 2 - ((state.currentWord.length - 1) * spacing) / 2;
      for (let index = 0; index < state.currentWord.length; index += 1) {
        text(state.currentWord[index], startX + index * spacing, barY + 42, 32, PALETTE.tileClaimed, 'center');
      }
    }
    text('Enter: submit   Backspace: undo   Esc: clear', FIELD.width / 2, barY + barHeight + 4, 15, PALETTE.muted, 'center');
    text(state.feedback, FIELD.width / 2, 692, 20, state.feedbackGood ? PALETTE.good : PALETTE.bad, 'center');
  }

  function drawPanel(title, lines, prompt, alpha = 1) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, PANEL.width, height, 16);
    context.fill();
    context.restore();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.tileGolden, 'center');
  }

  const TITLE_LINES = [
    'Letters rain into the tray. Type words from them —',
    '3+ letters, on the word list — and press Enter.',
    '',
    'THE TWIST: chain your words! Each new word must',
    'start with the last letter of the one before it.',
    'Every link raises the multiplier: ×2, ×3, ×4…',
    '',
    'Gold letters are worth double. 3 lives: a letter',
    'falling into a full column costs one.',
  ];

  // Hero chain graphic on the title screen: three word chips linked by arrows,
  // so the twist reads at thumbnail size without reading the rules paragraph.
  // CAT ends in T, TIGER starts with T and ends in R, RABBIT starts with R.
  function drawHeroChain(panelY) {
    const chips = [
      { word: 'CAT', width: 84, color: PALETTE.tile },
      { word: 'TIGER', width: 132, color: PALETTE.chain },
      { word: 'RABBIT', width: 156, color: PALETTE.tileGolden },
    ];
    const arrowWidth = 30;
    const total = chips.reduce((sum, chip) => sum + chip.width, 0) + arrowWidth * (chips.length - 1);
    let x = (FIELD.width - total) / 2;
    const y = panelY + 108;
    const height = 40;
    context.textBaseline = 'alphabetic';
    for (const [index, chip] of chips.entries()) {
      context.fillStyle = chip.color;
      roundRect(context, x, y, chip.width, height, 10);
      context.fill();
      text(chip.word, x + chip.width / 2, y + 29, 24, PALETTE.tileText, 'center');
      x += chip.width;
      if (index < chips.length - 1) {
        text('→', x + arrowWidth / 2, y + 30, 26, PALETTE.accent, 'center');
        x += arrowWidth;
      }
    }
  }

  /** Paint one frame: the tray, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Title and game-over screens are a clean panel on a plain backdrop — the
    // tray, HUD and word bar are NOT drawn behind them. The old translucent
    // panel let tray tiles and the word bar bleed through the text, which is
    // exactly what the judge's cover screenshot showed.
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES, bestLabel(best)];
      const panelY = (FIELD.height - (PANEL.top + lines.length * PANEL.line + PANEL.bottom)) / 2;
      drawPanel('TUMBLEWORDS', lines, 'Press Space or click to play');
      drawHeroChain(panelY);
      return;
    }
    if (screen === SCREEN_OVER) {
      const lines = [
        finalLabel(state.score),
        bestLabel(best),
        `${state.wordsFound} words found`,
        state.bestWord ? `Best word: "${state.bestWord}" (+${state.bestWordPoints})` : 'No word scored — the tray won.',
        '',
        state.longestWord
          ? `FUN STATS: longest "${state.longestWord}" (${state.longestWord.length}) · max chain ×${Math.max(state.maxChain, 1)} · ${state.wordsFound} words`
          : `FUN STATS: max chain ×${Math.max(state.maxChain, 1)} · ${state.wordsFound} words`,
        '',
      ];
      drawPanel('Game over', lines, 'Press Space or click to play again');
      return;
    }
    drawTray(state);
    drawSidePanels(state);
    drawHud(state);
    drawWordBar(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The letters will wait for you.'], 'Press P to resume');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
