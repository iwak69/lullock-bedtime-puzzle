// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The session moves through five screens — title, play,
// bloom, breathe and rest — and never shows a score, a timer or a fail state.
//
// ?seed=N fixes the night's stars. ?shot=start|play|dim|breathe (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOOM, EVENT_BREATH, EVENT_REST, EVENT_SETTLE } from './world.js';
import { ACTION_BEGIN, ACTION_MUTE, createInput } from './input.js';
import { createLullaby } from './audio.js';
import {
  createRenderer,
  SCREEN_BLOOM,
  SCREEN_BREATHE,
  SCREEN_PLAY,
  SCREEN_REST,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const lullaby = createLullaby();

function phaseScreen(phase) {
  if (phase === 'title') return SCREEN_TITLE;
  if (phase === 'play') return SCREEN_PLAY;
  if (phase === 'bloom') return SCREEN_BLOOM;
  if (phase === 'breathe') return SCREEN_BREATHE;
  return SCREEN_REST;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  renderer.sizeCanvas();
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // A quiet handle for automated checks: the live world, nothing more.
  window.__lullock = { world, input };

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    if (world.state.phase !== 'title') return;
    lullaby.ensure();
    world.begin();
    announce('Playing. Turn the dial slowly and settle each light into its hollow.');
  }

  function beginAgain() {
    world.reset();
    lullaby.setDusk(0);
    announce('Lullock. Click anywhere to begin.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = lullaby.toggleMuted();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_BEGIN) {
      const phase = world.state.phase;
      if (phase === 'title') beginSession();
      else if (phase === 'rest') beginAgain();
      else lullaby.ensure();
    }
  }

  function react(events) {
    if (events & EVENT_SETTLE) {
      lullaby.chime(world.state.lastSettled);
      const remaining = world.state.motes.length - world.state.settled;
      announce(
        remaining === 0
          ? 'Every light is home.'
          : remaining === 1
            ? 'One light left.'
            : `${world.state.settled} lights settled. The night grows darker.`,
      );
    }
    if (events & EVENT_BLOOM) {
      lullaby.hush();
      announce('Every light is home. Breathe with the moon.');
    }
    if (events & EVENT_BREATH) announce('Breathe in… and out… three slow breaths.');
    if (events & EVENT_REST) announce('Sleep well.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      const events = world.step(STEP, input.steer());
      react(events);
      accumulator -= STEP;
    }
    lullaby.setDusk(world.state.dusk);
    renderer.draw(world.state, phaseScreen(world.state.phase));
  }

  function resize() {
    renderer.sizeCanvas();
  }
  window.addEventListener('resize', resize);
  resize();

  // Leaving the tab pauses nothing — the night simply waits — but the sound
  // is hushed while the player is away.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lullaby.setDusk(1);
    else lullaby.setDusk(world.state.dusk);
  });

  announce('Lullock. Click anywhere to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
