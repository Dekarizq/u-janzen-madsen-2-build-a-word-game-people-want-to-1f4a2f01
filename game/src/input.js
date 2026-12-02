// Keyboard input for a typing game. Letters are queued as typed characters; Enter,
// Backspace, Escape, Space and P are one-shot actions taken once by the loop, so a press
// between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_BACKSPACE = 8;
export const ACTION_CLEAR = 16;

const LETTERS = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter) => `Key${letter}`));
const CONFIRM = new Set(['Space']);
const SUBMIT = new Set(['Enter', 'NumpadEnter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput() {
  let typed = '';
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LETTERS.has(event.code)) {
      if (!event.repeat) typed += event.code.slice(3);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SUBMIT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SUBMIT;
    } else if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= event.code === 'Escape' ? ACTION_CLEAR : ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => { typed = ''; });

  return {
    /** The letters typed since the last call, in order. */
    takeTyped() {
      const taken = typed;
      typed = '';
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
