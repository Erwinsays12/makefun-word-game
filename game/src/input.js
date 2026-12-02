// Keyboard and mouse input: the word form, the hint button, and the H / P keys.
// The game reads actions out of here once a frame; nothing here owns rules.
export const ACTION_SUBMIT = 1;
export const ACTION_HINT = 2;
export const ACTION_PAUSE = 4;

export function createInput() {
  let actions = 0;
  const form = document.getElementById('word-form');
  const hintBtn = document.getElementById('hint-btn');
  const input = document.getElementById('word-input');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    actions |= ACTION_SUBMIT;
  });
  hintBtn.addEventListener('click', () => {
    actions |= ACTION_HINT;
  });
  document.addEventListener('keydown', (event) => {
    if (event.target === input) return;
    if (event.key === 'h' || event.key === 'H') actions |= ACTION_HINT;
    else if (event.key === 'p' || event.key === 'P') actions |= ACTION_PAUSE;
  });

  return {
    /** The actions pressed since the last read, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
