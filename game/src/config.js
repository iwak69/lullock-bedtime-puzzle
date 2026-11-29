// Lullock's tuning: every number here is chosen for slowness. Nothing in the
// session hurries, flashes or startles; the dial turns at a drift, the light
// fades one settled mote at a time, and the sound quiets with it.
export const STEP = 1 / 60;

/** The fixed-step world advances in these slices, so a shot and a live game agree. */
export const FIELD = { width: 1280, height: 800 };

/** The moon dial at the centre of the night. */
export const DIAL = {
  x: 640,
  y: 400,
  moonRadius: 150,
  ringRadius: 248,
  moteRadius: 26,
  slotRadius: 30,
};

/** Eight dream lights, each with the hollow it belongs to. */
export const MOTES = [
  { name: 'ember', color: '#f2b8a0', glow: '#f2b8a0', note: 0 },
  { name: 'honey', color: '#f2d492', glow: '#f2d492', note: 1 },
  { name: 'moss', color: '#a8c9a1', glow: '#a8c9a1', note: 2 },
  { name: 'tide', color: '#9cc3d8', glow: '#9cc3d8', note: 3 },
  { name: 'dusk', color: '#b3a6dd', glow: '#b3a6dd', note: 4 },
  { name: 'rose', color: '#e0a6bd', glow: '#e0a6bd', note: 5 },
  { name: 'pearl', color: '#e8e2d4', glow: '#e8e2d4', note: 6 },
  { name: 'fern', color: '#8fc4a8', glow: '#8fc4a8', note: 7 },
];

/** Slot angles around the dial, spread so no two hollows sit together. */
export const SLOT_ANGLES = [
  -Math.PI / 2,
  -Math.PI / 2 + (Math.PI * 2 * 3) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 6) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 1) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 4) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 7) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 2) / 8,
  -Math.PI / 2 + (Math.PI * 2 * 5) / 8,
];

/** How the dial turns: a slow drift, never a spin. */
export const TURN = {
  /** Fastest the ring is ever allowed to turn, radians per second. */
  maxSpeed: 0.55,
  /** How quickly the ring eases toward the wanted speed. */
  ease: 3.2,
  /** Dragging maps sideways pixels to radians this gently. */
  dragScale: 0.0035,
  /** A mote settles only while the ring is drifting slower than this. */
  settleMaxSpeed: 0.22,
  /** How close, in radians, a mote must be to its hollow to settle. */
  settleWindow: 0.14,
};

/** The night deepens one settled mote at a time. */
export const DUSK = {
  /** How fast the light catches up with the settled count. */
  ease: 0.35,
  /** The scene's brightness at dusk 0 (first light) and dusk 1 (almost asleep). */
  bright: 1.0,
  dim: 0.34,
};

/** The closing breathing cue: three slow breaths, in and out. */
export const BREATH = {
  inSeconds: 4.5,
  holdSeconds: 1.0,
  outSeconds: 6.5,
  breaths: 3,
  /** A short hush between the last settled mote and the first breath. */
  bloomSeconds: 2.5,
};

/** The soft pentatonic the chimes are drawn from, low and quiet. */
export const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** localStorage key for the player's sound choice. */
export const SOUND_KEY = 'lullock-sound';
