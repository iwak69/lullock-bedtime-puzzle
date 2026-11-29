// The night, drawn: a low-contrast dusk that deepens as the lights settle,
// stars that wake as the room darkens, the moon dial and its slow ring of
// dream lights, and the closing breathing circle. Nothing flashes or jumps:
// every light and colour eases toward where it is going, and the text stays
// readable even at the darkest dusk.

import { BREATH, DIAL, FIELD } from './config.js';
import { PHASE_BLOOM, PHASE_BREATHE, PHASE_PLAY, PHASE_REST, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BLOOM = 'bloom';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_REST = 'rest';

/** Mix two hex colours by t (0 gives a, 1 gives b). */
export function mixHex(a, b, t) {
  const parse = (hex) => [Number.parseInt(hex.slice(1, 3), 16), Number.parseInt(hex.slice(3, 5), 16), Number.parseInt(hex.slice(5, 7), 16)];
  const from = parse(a);
  const to = parse(b);
  const mixed = from.map((value, index) => Math.round(value + (to[index] - value) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

/** The palette at a dusk value: sky top, sky bottom, hill, ink and paper. */
export function paletteAt(dusk) {
  return {
    skyTop: mixHex('#2e3358', '#0b0d1f', dusk),
    skyBottom: mixHex('#4a4370', '#141530', dusk),
    hillFar: mixHex('#33305c', '#0e0f26', dusk),
    hillNear: mixHex('#262448', '#090a1a', dusk),
    ink: mixHex('#e9e4f5', '#c9c2de', dusk),
    soft: mixHex('#b9b2d6', '#8f88ad', dusk),
    moon: mixHex('#f4ead2', '#e6d9b8', dusk),
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function sizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawStars(state, palette) {
    const dusk = state.dusk;
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * star.speed + star.twinkle);
      const alpha = Math.min(1, dusk * 1.4) * twinkle;
      if (alpha <= 0.02) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#e8e6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawDrifts(state) {
    const dusk = state.dusk;
    for (const mote of state.drifts) {
      const x = mote.x + Math.sin(state.elapsed * 0.05 + mote.phase) * mote.drift * 4;
      const y = mote.y + Math.sin(state.elapsed * 0.04 + mote.phase * 2) * 6;
      ctx.globalAlpha = 0.05 + dusk * 0.16;
      ctx.fillStyle = '#d8d2f0';
      ctx.beginPath();
      ctx.arc(x, y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHills(palette) {
    ctx.fillStyle = palette.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 800);
    ctx.lineTo(0, 668);
    ctx.bezierCurveTo(220, 612, 420, 700, 640, 656);
    ctx.bezierCurveTo(860, 612, 1060, 700, 1280, 648);
    ctx.lineTo(1280, 800);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 800);
    ctx.lineTo(0, 726);
    ctx.bezierCurveTo(260, 690, 520, 748, 780, 716);
    ctx.bezierCurveTo(1000, 690, 1150, 736, 1280, 712);
    ctx.lineTo(1280, 800);
    ctx.closePath();
    ctx.fill();
  }

  function drawMoon(state, palette) {
    const glow = ctx.createRadialGradient(DIAL.x, DIAL.y, DIAL.moonRadius * 0.4, DIAL.x, DIAL.y, DIAL.moonRadius * 2.1);
    glow.addColorStop(0, 'rgba(244, 234, 210, 0.20)');
    glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.moonRadius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.moonRadius, 0, Math.PI * 2);
    ctx.fill();

    // The moon's quiet face: two closed eyes and a small smile, drawn, never startled.
    ctx.strokeStyle = 'rgba(90, 78, 110, 0.55)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const eyeX of [DIAL.x - 52, DIAL.x + 52]) {
      ctx.beginPath();
      ctx.arc(eyeX, DIAL.y - 18, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y + 34, 26, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();

    // The ring the lights ride on.
    ctx.strokeStyle = 'rgba(233, 228, 245, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.ringRadius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawSlots(state, palette) {
    for (const mote of state.motes) {
      const x = DIAL.x + Math.cos(mote.slotAngle) * DIAL.ringRadius;
      const y = DIAL.y + Math.sin(mote.slotAngle) * DIAL.ringRadius;
      ctx.strokeStyle = mote.settled ? mote.color : 'rgba(233, 228, 245, 0.4)';
      ctx.lineWidth = mote.settled ? 3 : 2;
      ctx.globalAlpha = mote.settled ? 0.95 : 0.55;
      ctx.beginPath();
      ctx.arc(x, y, DIAL.slotRadius, 0, Math.PI * 2);
      ctx.stroke();
      if (!mote.settled) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = mote.color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawMotes(state) {
    for (const mote of state.motes) {
      const pos = motePositionOf(state, mote);
      const pulse = 1 + 0.08 * Math.sin(state.elapsed * 0.9 + mote.note);
      const radius = DIAL.moteRadius * pulse;
      const glow = ctx.createRadialGradient(pos.x, pos.y, radius * 0.2, pos.x, pos.y, radius * 2.4);
      glow.addColorStop(0, mote.glow + 'cc');
      glow.addColorStop(1, mote.glow + '00');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = mote.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(pos.x - radius * 0.32, pos.y - radius * 0.34, radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The world's own mote positions, recomputed here so the renderer never
  // carries state of its own. Kept beside drawMotes for one clear reason.
  function motePositionOf(state, mote) {
    const ringAngle = state.angle + mote.angle;
    const ringX = DIAL.x + Math.cos(ringAngle) * DIAL.ringRadius;
    const ringY = DIAL.y + Math.sin(ringAngle) * DIAL.ringRadius;
    const slotX = DIAL.x + Math.cos(mote.slotAngle) * DIAL.ringRadius;
    const slotY = DIAL.y + Math.sin(mote.slotAngle) * DIAL.ringRadius;
    const t = mote.rest;
    const ease = t * t * (3 - 2 * t);
    return { x: ringX + (slotX - ringX) * ease, y: ringY + (slotY - ringY) * ease };
  }

  function drawProgress(state, palette) {
    const total = state.motes.length;
    const gap = 26;
    const startX = DIAL.x - ((total - 1) * gap) / 2;
    const y = 748;
    for (let index = 0; index < total; index += 1) {
      const settled = state.motes[index].settled;
      ctx.globalAlpha = settled ? 0.95 : 0.3;
      ctx.fillStyle = settled ? state.motes[index].color : palette.soft;
      ctx.beginPath();
      ctx.arc(startX + index * gap, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawText(state, palette, screen) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = palette.ink;
      ctx.font = '300 84px Georgia, "Times New Roman", serif';
      ctx.fillText('Lullock', DIAL.x, 132);
      ctx.fillStyle = palette.soft;
      ctx.font = 'italic 400 24px Georgia, serif';
      ctx.fillText('the bedtime puzzle that dims you to sleep', DIAL.x, 186);
      ctx.fillStyle = palette.soft;
      ctx.font = '400 19px Georgia, serif';
      ctx.fillText('drag slowly — or use the arrow keys — to turn the dial', DIAL.x, 664);
      ctx.fillText('settle each light into its hollow, and the night will dim', DIAL.x, 692);
      ctx.fillStyle = palette.ink;
      ctx.font = '400 21px Georgia, serif';
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.elapsed * 1.1);
      ctx.fillText('click anywhere to begin', DIAL.x, 742);
      ctx.globalAlpha = 1;
      return;
    }
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = palette.soft;
      ctx.font = 'italic 400 22px Georgia, serif';
      const remaining = state.motes.length - state.settled;
      const line =
        state.settled === 0
          ? 'turn the dial slowly… let a light find its hollow'
          : remaining === 1
            ? 'one light left… almost asleep'
            : `${remaining} lights still wandering… no hurry`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(line, DIAL.x, 108);
      ctx.globalAlpha = 1;
      return;
    }
    if (screen === SCREEN_BLOOM) {
      ctx.fillStyle = palette.ink;
      ctx.font = 'italic 400 26px Georgia, serif';
      ctx.globalAlpha = 0.9;
      ctx.fillText('every light is home…', DIAL.x, 108);
      ctx.globalAlpha = 1;
      return;
    }
    if (screen === SCREEN_BREATHE) {
      ctx.fillStyle = palette.ink;
      ctx.font = 'italic 400 26px Georgia, serif';
      ctx.fillText('now, breathe with the moon', DIAL.x, 108);
      const word = state.breathPart === 'in' ? 'breathe in…' : state.breathPart === 'hold' ? 'hold…' : 'breathe out…';
      ctx.font = '300 34px Georgia, serif';
      ctx.globalAlpha = 0.95;
      ctx.fillText(word, DIAL.x, 664);
      ctx.globalAlpha = 1;
      return;
    }
    // SCREEN_REST
    ctx.fillStyle = palette.ink;
    ctx.font = '300 52px Georgia, "Times New Roman", serif';
    ctx.fillText('sleep well.', DIAL.x, 132);
    ctx.fillStyle = palette.soft;
    ctx.font = 'italic 400 22px Georgia, serif';
    ctx.fillText('the night will keep your lights', DIAL.x, 186);
    ctx.fillStyle = palette.ink;
    ctx.font = '400 20px Georgia, serif';
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.elapsed * 1.1);
    ctx.fillText('press any key, or click, to begin again', DIAL.x, 742);
    ctx.globalAlpha = 1;
  }

  function drawBreathCircle(state, palette) {
    let progress = 0;
    if (state.breathPart === 'in') progress = state.breathProgress;
    else if (state.breathPart === 'hold') progress = 1;
    else progress = 1 - state.breathProgress;
    const eased = progress * progress * (3 - 2 * progress);
    const radius = 84 + eased * 118;
    const glow = ctx.createRadialGradient(DIAL.x, DIAL.y, radius * 0.3, DIAL.x, DIAL.y, radius * 1.6);
    glow.addColorStop(0, 'rgba(244, 234, 210, 0.16)');
    glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 234, 210, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 234, 210, 0.10)';
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
    ctx.fill();
    // Breath count: three small dots, filling one breath at a time.
    for (let index = 0; index < BREATH.breaths; index += 1) {
      ctx.globalAlpha = index < state.breath ? 0.9 : 0.3;
      ctx.fillStyle = palette.ink;
      ctx.beginPath();
      ctx.arc(DIAL.x - 26 + index * 26, 712, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawVignette(state) {
    const vignette = ctx.createRadialGradient(640, 400, 300, 640, 400, 780);
    vignette.addColorStop(0, 'rgba(5, 6, 18, 0)');
    vignette.addColorStop(1, `rgba(5, 6, 18, ${0.25 + state.dusk * 0.45})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** Paint one frame of the session. `screen` names what the player is seeing. */
  function draw(state, screen) {
    const palette = paletteAt(state.dusk);
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(state, palette);
    drawDrifts(state);
    drawHills(palette);
    drawMoon(state, palette);
    if (screen === SCREEN_BREATHE || screen === SCREEN_REST) drawBreathCircle(state, palette);
    if (screen !== SCREEN_BREATHE && screen !== SCREEN_REST) {
      drawSlots(state, palette);
      drawMotes(state);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_BLOOM) drawProgress(state, palette);
    drawText(state, palette, screen);
    drawVignette(state);
  }

  return { draw, sizeCanvas };
}
