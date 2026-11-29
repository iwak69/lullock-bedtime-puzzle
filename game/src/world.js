// The puzzle's rules and state, with no drawing and no browser in it: one slow
// ring of dream lights turning around a moon dial, each light settling into its
// own hollow, the night dimming and quieting one light at a time, and the
// session closing on three slow breaths. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (a chime, a
// word) without the world knowing about screens or sound. There is no score,
// no timer and no fail state: a light that is not settled yet is simply
// still waiting, and the session ends only when the player has settled them all.

import { BREATH, DIAL, DUSK, MOTES, SLOT_ANGLES, STEP, TURN } from './config.js';

export const EVENT_SETTLE = 1;
export const EVENT_BLOOM = 2;
export const EVENT_BREATH = 4;
export const EVENT_REST = 8;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BLOOM = 'bloom';
export const PHASE_BREATHE = 'breathe';
export const PHASE_REST = 'rest';

/** Shortest signed distance between two angles, in radians. */
export function angleGap(a, b) {
  let gap = (a - b) % (Math.PI * 2);
  if (gap > Math.PI) gap -= Math.PI * 2;
  if (gap < -Math.PI) gap += Math.PI * 2;
  return gap;
}

export function createWorld(random) {
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 560,
      radius: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
    });
  }
  const drifts = [];
  for (let index = 0; index < 14; index += 1) {
    drifts.push({
      x: random() * 1280,
      y: 120 + random() * 560,
      radius: 1.5 + random() * 3,
      drift: 2 + random() * 5,
      phase: random() * Math.PI * 2,
    });
  }

  const motes = MOTES.map((mote, index) => ({
    name: mote.name,
    color: mote.color,
    glow: mote.glow,
    note: mote.note,
    slotAngle: SLOT_ANGLES[index],
    /** Where the mote starts on the ring, deliberately far from its hollow. */
    angle: SLOT_ANGLES[index] + Math.PI * (0.55 + index * 0.09),
    settled: false,
    /** 0 while it rides the ring, 1 once it rests in its hollow. */
    rest: 0,
  }));

  const state = {
    phase: PHASE_TITLE,
    phaseTime: 0,
    elapsed: 0,
    angle: 0,
    velocity: 0,
    motes,
    stars,
    drifts,
    settled: 0,
    dusk: 0,
    duskTarget: 0,
    /** Which breath of the closing cue is being drawn, 0-based. */
    breath: 0,
    /** 0 at the start of a breath, 1 at its end. */
    breathProgress: 0,
    /** 'in', 'hold' or 'out' while breathing. */
    breathPart: 'in',
    /** The mote that settled most recently, for the chime. */
    lastSettled: -1,
  };

  function reset() {
    state.phase = PHASE_TITLE;
    state.phaseTime = 0;
    state.elapsed = 0;
    state.angle = 0;
    state.velocity = 0;
    state.settled = 0;
    state.dusk = 0;
    state.duskTarget = 0;
    state.breath = 0;
    state.breathProgress = 0;
    state.breathPart = 'in';
    state.lastSettled = -1;
    for (let index = 0; index < motes.length; index += 1) {
      const mote = motes[index];
      mote.angle = SLOT_ANGLES[index] + Math.PI * (0.55 + index * 0.09);
      mote.settled = false;
      mote.rest = 0;
    }
  }

  function begin() {
    if (state.phase !== PHASE_TITLE) return;
    state.phase = PHASE_PLAY;
    state.phaseTime = 0;
  }

  /** Where a mote sits on the screen: on the ring while it rides, gliding home once settled. */
  function motePosition(mote) {
    const ringAngle = state.angle + mote.angle;
    const ringX = DIAL.x + Math.cos(ringAngle) * DIAL.ringRadius;
    const ringY = DIAL.y + Math.sin(ringAngle) * DIAL.ringRadius;
    const slotX = DIAL.x + Math.cos(mote.slotAngle) * DIAL.ringRadius;
    const slotY = DIAL.y + Math.sin(mote.slotAngle) * DIAL.ringRadius;
    const t = mote.rest;
    const ease = t * t * (3 - 2 * t);
    return { x: ringX + (slotX - ringX) * ease, y: ringY + (slotY - ringY) * ease };
  }

  /**
   * One fixed step. `steer` is the player's hand on the dial: { drag: radians per
   * second the pointer asks for, keys: -1, 0 or 1 from the arrow keys }.
   * Dragging leads; the keys drift the ring on their own.
   */
  function step(dt, steer) {
    let events = 0;
    state.elapsed += dt;
    state.phaseTime += dt;

    if (state.phase === PHASE_TITLE) {
      // The dial breathes almost imperceptibly behind the title, so the first
      // screen is alive without ever hurrying.
      state.angle += Math.sin(state.elapsed * 0.12) * 0.0004;
      return events;
    }

    if (state.phase === PHASE_PLAY) {
      const wanted = steer.drag !== 0 ? steer.drag : steer.keys * TURN.maxSpeed;
      const clamped = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, wanted));
      state.velocity += (clamped - state.velocity) * Math.min(1, TURN.ease * dt);
      state.angle += state.velocity * dt;

      for (let index = 0; index < motes.length; index += 1) {
        const mote = motes[index];
        if (mote.settled) {
          if (mote.rest < 1) mote.rest = Math.min(1, mote.rest + dt / 1.4);
          continue;
        }
        const gap = angleGap(state.angle + mote.angle, mote.slotAngle);
        if (Math.abs(gap) < TURN.settleWindow && Math.abs(state.velocity) < TURN.settleMaxSpeed) {
          mote.settled = true;
          mote.rest = 0;
          state.settled += 1;
          state.lastSettled = index;
          state.duskTarget = state.settled / motes.length;
          events |= EVENT_SETTLE;
        }
      }
      state.dusk += (state.duskTarget - state.dusk) * Math.min(1, DUSK.ease * dt);

      if (state.settled === motes.length) {
        state.phase = PHASE_BLOOM;
        state.phaseTime = 0;
        events |= EVENT_BLOOM;
      }
      return events;
    }

    if (state.phase === PHASE_BLOOM) {
      state.velocity *= Math.max(0, 1 - 2 * dt);
      state.angle += state.velocity * dt;
      state.dusk += (1 - state.dusk) * Math.min(1, DUSK.ease * dt);
      for (const mote of motes) if (mote.rest < 1) mote.rest = Math.min(1, mote.rest + dt / 1.4);
      if (state.phaseTime >= BREATH.bloomSeconds) {
        state.phase = PHASE_BREATHE;
        state.phaseTime = 0;
        state.breath = 0;
        state.breathPart = 'in';
        state.breathProgress = 0;
        events |= EVENT_BREATH;
      }
      return events;
    }

    if (state.phase === PHASE_BREATHE) {
      // The night keeps deepening through the breathing cue, toward full dark.
      state.dusk += (1 - state.dusk) * Math.min(1, DUSK.ease * dt);
      const partSeconds =
        state.breathPart === 'in' ? BREATH.inSeconds : state.breathPart === 'hold' ? BREATH.holdSeconds : BREATH.outSeconds;
      state.breathProgress = Math.min(1, state.phaseTime / partSeconds);
      if (state.breathProgress >= 1) {
        if (state.breathPart === 'in') {
          state.breathPart = 'hold';
          state.phaseTime = 0;
        } else if (state.breathPart === 'hold') {
          state.breathPart = 'out';
          state.phaseTime = 0;
        } else {
          state.breath += 1;
          if (state.breath >= BREATH.breaths) {
            state.phase = PHASE_REST;
            state.phaseTime = 0;
            events |= EVENT_REST;
          } else {
            state.breathPart = 'in';
            state.phaseTime = 0;
          }
        }
        state.breathProgress = 0;
      }
      return events;
    }

    // PHASE_REST: the night holds still, at its darkest.
    state.dusk += (1 - state.dusk) * Math.min(1, DUSK.ease * dt);
    return events;
  }

  reset();
  return { state, reset, begin, step, motePosition };
}
