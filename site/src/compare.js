import { step, makePlayer, H, W } from './engine.js';
import { coyote, beetle, rock, cactus, backdrop, fit, C } from './draw.js';

const ALL = { coyote: true, buffer: true, variable: true, hitstop: true };
const run = (scene, opt, jump, frames) => {
  const p = makePlayer(...scene.start); p.ground = true; p.air = 0;
  const foes = (scene.foes || []).map(f => ({ ...f })), out = [];
  for (let f = 0; f < frames; f++) {
    const ev = step(p, { left: false, right: scene.right(f), jump: jump.some(([a, b]) => f >= a && f < b) }, scene.solids, foes, opt);
    out.push({ p: { ...p }, foes: foes.map(x => ({ ...x })), ev });
  }
  return out;
};
const first = (rec, fn) => rec.findIndex(fn);

const DEFS = {
  coyote: {
    start: [40, -H], solids: [{ x: -40, y: 0, w: 290, h: 900 }, { x: 384, y: 0, w: 300, h: 900 }], right: () => true, frames: 104, plants: [[90, 0, 0.8], [470, 0, 0.9]],
    plan(probe) { const edge = first(probe, s => !s.p.ground); return { jump: [[edge + 3, edge + 25]], mark: edge, markText: 'leaves the edge', note: 'Jump is pressed 3 frames after the edge.' }; },
    off: 'The press is ignored. Straight down.', on: 'The press still counts for 6 frames.',
  },
  buffer: {
    start: [10, -128 - H], solids: [{ x: -60, y: -128, w: 180, h: 900 }, { x: 170, y: 0, w: 110, h: 900 }, { x: 376, y: 0, w: 300, h: 900 }], right: () => true, frames: 112, plants: [[30, -128, 0.8], [470, 0, 0.8]],
    plan(probe) { const land = first(probe, (s, i) => i > 30 && s.p.ground); return { jump: [[land - 5, land + 18]], mark: land, markText: 'lands', note: 'Jump is pressed 5 frames before landing.' }; },
    off: 'Pressed too early, so nothing happens.', on: 'The press is remembered until the landing.',
  },
  variable: {
    start: [40, -H], solids: [{ x: -60, y: 0, w: 700, h: 900 }], right: f => f > 10, frames: 124, plants: [[30, 0, 0.7], [488, 0, 0.9]],
    plan() { return { jump: [[24, 29], [74, 96]], mark: 74, markText: 'second press', note: 'First a quick tap, then a long hold.' }; },
    off: 'Tap or hold, every jump is the same.', on: 'A tap hops. A hold goes all the way up.',
  },
  hitstop: {
    start: [30, -H], solids: [{ x: -60, y: 0, w: 700, h: 900 }], foes: [{ x: 306, y: -11, r: 13, dead: 0 }], right: () => true, frames: 112, plants: [[80, 0, 0.8], [470, 0, 0.9]],
    plan(probe) { const f = first(probe, s => s.p.x > 306 - 158); const rec = run(DEFS.hitstop, ALL, [[f, f + 22]], 112); return { jump: [[f, f + 22]], mark: first(rec, s => s.ev.some(e => e.type === 'stomp')), markText: 'hits the beetle', note: 'The same stomp on the same beetle.' }; },
    off: 'The hit passes in a single frame.', on: 'Everything freezes for 7 frames, then moves on.',
  },
};

export const SCENES = Object.fromEntries(Object.entries(DEFS).map(([id, d]) => {
  const plan = d.plan(run(d, ALL, [], d.frames));
  return [id, { ...d, ...plan, recs: [run(d, { ...ALL, [id]: false }, plan.jump, d.frames), run(d, ALL, plan.jump, d.frames)] }];
}));

export function drawScene(canvas, id, side, frame) {
  const { g, w, h } = fit(canvas); if (!w) return;
  const s = SCENES[id], rec = s.recs[side], f = Math.min(rec.length - 1, Math.floor(frame)), cur = rec[f];
  const z = w / 520, base = h * (id === 'buffer' ? 0.76 : 0.7);
  backdrop(g, w, h, 260, base + 20, 0, base - 6);
  g.save(); g.translate(0, base); g.scale(z, z);
  s.plants.forEach(a => cactus(g, ...a));
  s.solids.forEach(r => rock(g, r));
  // trail: one dot every other frame, so a freeze shows up as a gap in time, not in space
  for (let i = 0; i <= f; i += 2) { const q = rec[i].p; g.fillStyle = C.ink; g.globalAlpha = 0.32; g.beginPath(); g.arc(q.x + W / 2, q.y + H / 2, 2.2, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  if (id === 'variable') for (const [a, b] of [[24, 72], [74, 123]]) {
    if (f < a + 6) continue;
    let top = rec[a]; for (let i = a; i <= Math.min(b, f); i++) if (rec[i].p.y < top.p.y) top = rec[i];
    const y = top.p.y + H; g.strokeStyle = C.ink; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(top.p.x - 34, y); g.lineTo(top.p.x + 58, y); g.stroke(); g.setLineDash([]);
  }
  for (const [a, b] of s.jump) if (f >= a) { // where the button went down
    const q = rec[a].p, r = Math.min(1, (f - a) / 8), x = q.x + W / 2, y = q.y + H / 2;
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = 0.95; g.beginPath(); g.arc(x, y, 9 + 15 * (1 - (1 - r) ** 3), 0, 7); g.stroke(); g.globalAlpha = 1;
  }
  cur.foes.forEach(b => beetle(g, b, cur.p.t));
  if (cur.p.y < 400) coyote(g, cur.p, { flat: cur.p.freeze > 4 ? '#fff' : null });
  g.restore();
}
