// Keyboard and pointer input: arrows or WASD to fly, Space for the surge blast,
// Enter/Space/click to confirm, P or Escape to pause. A mouse or touch drag steers
// the ship straight at the pointer, so the game plays with keyboard and mouse alike.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SURGE = 4;

const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  let actions = 0;
  /** Where the pointer last pointed, in playfield coordinates, or null. */
  let pointer = null;
  let pointerDown = false;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onKeyDown(event) {
    const dir = KEYS[event.code];
    if (dir) {
      held[dir] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      actions |= ACTION_SURGE;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    }
  }

  function onKeyUp(event) {
    const dir = KEYS[event.code];
    if (dir) held[dir] = false;
  }

  function onPointerDown(event) {
    pointerDown = true;
    pointer = toField(event);
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (pointerDown) pointer = toField(event);
  }

  function onPointerUp() {
    pointerDown = false;
    pointer = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  return {
    /** -1/0/1 along each axis from the keys held down. */
    direction() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
      };
    },
    /** The pointer's playfield position while dragging, else null. */
    pointer() {
      return pointerDown ? pointer : null;
    },
    /** Actions pressed since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
