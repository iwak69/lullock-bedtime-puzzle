// The player's hand on the dial: a slow sideways drag, the arrow keys, a
// click to begin, and M to hush the sound. Nothing here is fast: a drag asks
// for a gentle speed and the world eases toward it, and the keys drift the
// ring at the same unhurried pace.
import { TURN } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_MUTE = 2;

export function createInput(canvas) {
  let dragging = false;
  let lastX = 0;
  let dragVelocity = 0;
  let keyDirection = 0;
  const keysHeld = new Set();
  let actions = 0;
  let pointerSeen = false;

  function onPointerDown(event) {
    pointerSeen = true;
    dragging = true;
    lastX = event.clientX;
    dragVelocity = 0;
    actions |= ACTION_BEGIN;
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    // A sideways pull asks for a slow turn; the world eases into it.
    const wanted = dx * TURN.dragScale * 60;
    dragVelocity = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, wanted));
  }

  function onPointerUp() {
    dragging = false;
    dragVelocity = 0;
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      keysHeld.add(event.key);
      keyDirection = (keysHeld.has('ArrowRight') ? 1 : 0) - (keysHeld.has('ArrowLeft') ? 1 : 0);
      event.preventDefault();
    }
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    }
    if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      keysHeld.delete(event.key);
      keyDirection = (keysHeld.has('ArrowRight') ? 1 : 0) - (keysHeld.has('ArrowLeft') ? 1 : 0);
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    /** The steer for this frame: the drag's asked speed, else the keys' drift. */
    steer() {
      return { drag: dragging ? dragVelocity : 0, keys: keyDirection };
    },
    /** Actions since the last read, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True once the player has touched the dial at all. */
    hasPointer() {
      return pointerSeen;
    },
  };
}
