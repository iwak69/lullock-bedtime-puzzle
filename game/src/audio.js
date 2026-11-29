// Lullock's sound, made from nothing but oscillators: a low two-note hum that
// sits under the session and a soft chime each time a light settles. There are
// no audio files, no network, nothing loud: the whole of it starts quiet and
// gets quieter as the night deepens. The context is only created after the
// player's first gesture, so a browser never plays before it is invited to.
import { CHIME_NOTES } from './config.js';

export function createLullaby() {
  let context = null;
  let master = null;
  let padGain = null;
  let muted = false;
  let started = false;

  function loadMuted() {
    try {
      return window.localStorage.getItem('lullock-sound') === 'off';
    } catch {
      return false;
    }
  }
  muted = loadMuted();

  function saveMuted() {
    try {
      window.localStorage.setItem('lullock-sound', muted ? 'off' : 'on');
    } catch {
      // Storage can be off: the choice then lasts this visit only.
    }
  }

  /** Build the hum: two low sines a fifth apart, through a low-pass, barely there. */
  function startPad() {
    const pad = context.createGain();
    pad.gain.value = 0.5;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(pad);
    pad.connect(master);
    padGain = pad;
    for (const frequency of [174.61, 261.63]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.connect(filter);
      voice.start();
    }
    // A slow swell, one breath a minute, so the hum never sits flat.
    const swell = context.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 1 / 60;
    const swellGain = context.createGain();
    swellGain.gain.value = 0.12;
    swell.connect(swellGain);
    swellGain.connect(pad.gain);
    swell.start();
  }

  /** Open the context on the player's first gesture and start the hum. */
  function ensure() {
    if (started) {
      if (context.state === 'suspended') void context.resume();
      return;
    }
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.09;
      master.connect(context.destination);
      startPad();
      started = true;
    } catch {
      context = null;
    }
  }

  /** The night deepens: the hum fades from a whisper to almost nothing. */
  function setDusk(dusk) {
    if (!context || !master) return;
    const target = muted ? 0 : 0.09 * (1 - dusk * 0.82);
    master.gain.setTargetAtTime(target, context.currentTime, 1.2);
  }

  /** One soft chime, a single note of the lullaby scale, fading on its own. */
  function chime(noteIndex) {
    if (!context || !master || muted) return;
    const frequency = CHIME_NOTES[noteIndex % CHIME_NOTES.length];
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const noteGain = context.createGain();
    const now = context.currentTime;
    noteGain.gain.setValueAtTime(0, now);
    noteGain.gain.linearRampToValueAtTime(0.16, now + 0.03);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    voice.connect(noteGain);
    noteGain.connect(master);
    voice.start(now);
    voice.stop(now + 3.4);
    // A quiet fifth above, a breath later, so the note feels round.
    const echo = context.createOscillator();
    echo.type = 'sine';
    echo.frequency.value = frequency * 1.5;
    const echoGain = context.createGain();
    echoGain.gain.setValueAtTime(0, now + 0.12);
    echoGain.gain.linearRampToValueAtTime(0.05, now + 0.18);
    echoGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    echo.connect(echoGain);
    echoGain.connect(master);
    echo.start(now + 0.12);
    echo.stop(now + 2.8);
  }

  /** A hush when the last light settles: the hum dips before the breathing cue. */
  function hush() {
    if (!context || !master) return;
    master.gain.setTargetAtTime(muted ? 0 : 0.02, context.currentTime, 1.5);
  }

  function toggleMuted() {
    muted = !muted;
    saveMuted();
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.09, context.currentTime, 0.4);
    return muted;
  }

  return { ensure, setDusk, chime, hush, toggleMuted, isMuted: () => muted };
}
