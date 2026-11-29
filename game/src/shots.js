// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a slow autopilot that turns the dial toward the nearest wandering light
// and waits for it to settle, so the frame is what a short session really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_BLOOM, EVENT_REST, PHASE_BREATHE, angleGap } from './world.js';
import { SCREEN_BREATHE, SCREEN_PLAY, SCREEN_REST, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
/** How long each scene is allowed to play before the frame is taken. */
const LIMIT_SECONDS = 600;

/**
 * The gentle hand: turn toward the nearest unsettled light's hollow, asking
 * for a speed in proportion to how far away it is, so the dial slows as it
 * arrives and the light can settle instead of swinging past its hollow.
 */
export function autopilotSteer(state) {
  let nearest = null;
  let nearestGap = Infinity;
  for (const mote of state.motes) {
    if (mote.settled) continue;
    const gap = angleGap(state.angle + mote.angle, mote.slotAngle);
    if (Math.abs(gap) < Math.abs(nearestGap)) {
      nearestGap = gap;
      nearest = mote;
    }
  }
  if (nearest === null) return { drag: 0, keys: 0 };
  if (Math.abs(nearestGap) < 0.03) return { drag: 0, keys: 0 };
  // The gap is (ring position − hollow), so the dial must turn against its
  // sign to close it.
  const wanted = Math.max(-0.5, Math.min(0.5, -nearestGap * 1.2));
  return { drag: wanted, keys: 0 };
}

/**
 * Set `world` to the named scene (start, play, dim or breathe; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name !== 'play' && name !== 'dim' && name !== 'breathe') {
    // The title screen, a few seconds in: the dial breathing behind the words.
    for (let index = 0; index < 5 / STEP; index += 1) world.step(STEP, { drag: 0, keys: 0 });
    return { screen: SCREEN_TITLE };
  }

  world.begin();
  const target = name === 'play' ? 3 : name === 'dim' ? 7 : state.motes.length;
  for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, autopilotSteer(state));
    if (state.settled >= target) break;
    if (events & EVENT_BLOOM) break;
  }

  if (name === 'breathe') {
    // Through the bloom hush and into the first slow breath, halfway in.
    for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, { drag: 0, keys: 0 });
      if (events & EVENT_REST) break;
      if (state.phase === PHASE_BREATHE && state.breathProgress >= 0.55) break;
    }
    return { screen: state.phase === PHASE_BREATHE ? SCREEN_BREATHE : SCREEN_REST };
  }

  // Let the dusk catch up with the settled lights before the frame is taken.
  for (let index = 0; index < 4 / STEP; index += 1) world.step(STEP, { drag: 0, keys: 0 });
  return { screen: SCREEN_PLAY };
}
