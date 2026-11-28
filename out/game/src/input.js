// Keyboard and mouse (plus basic touch) input. The game reads a snapshot each step:
// whether jump is held/pressed, whether duck is held, and one-shot actions
// (confirm, pause, mute) that the loop consumes once.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let jumpQueued = false;
  let actions = 0;
  let duckHeld = false;

  function isJump(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }
  function isDuck(code) {
    return code === 'ArrowDown' || code === 'KeyS';
  }

  function onKeyDown(e) {
    if (isJump(e.code) || isDuck(e.code) || e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (isJump(e.code)) {
      jumpQueued = true;
      // Space / Up also starts (or restarts) the game from a menu screen.
      actions |= ACTION_CONFIRM;
    }
    if (isDuck(e.code)) duckHeld = true;
    if (e.code === 'Enter') actions |= ACTION_CONFIRM;
    if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    if (e.code === 'KeyM') actions |= ACTION_MUTE;
  }
  function onKeyUp(e) {
    keys.delete(e.code);
    if (isDuck(e.code)) duckHeld = keys.has('ArrowDown') || keys.has('KeyS');
  }
  // A click is a confirm (start / restart); a press on the canvas also queues a jump
  // so mouse players can hop. Touch: tap jumps, holding the lower half ducks.
  function onPointerDown(e) {
    actions |= ACTION_CONFIRM;
    jumpQueued = true;
  }
  function onPointerUp() {
    duckHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    /** True once per jump press (with a small buffer the world applies). */
    takeJump() {
      const j = jumpQueued;
      jumpQueued = false;
      return j;
    },
    isDucking() {
      return duckHeld;
    },
    /** One-shot actions, cleared when read. */
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
  };
}
