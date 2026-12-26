// Vague words walk in on beetles. The coyote lands on them and the real term pops out.
import { coyote, beetle, rock, cactus, backdrop, fit, C } from './draw.js';
import { H } from './engine.js';
import { motion, ticker } from './motion.js';

export function stompGame(canvas, words, onHit) {
  let t = 0, next = 0, bugs = [], parts = [], pops = [], shake = 0, freeze = 0, size = { w: 900, h: 420 }, flash = 0;
  const c = { x: 120, y: 0, from: 0, k: 1, dur: 1, high: 0, target: null, phase: 'idle', sx: 1, sy: 1, step: 0, face: 1, wait: 40 };
  const Z = () => size.w < 700 ? 1.25 : 1.8, home = () => size.w / Z() * (size.w < 700 ? 0.16 : 0.2), gap = () => size.w < 700 ? 250 : 350;
  const spawn = x => { const [q, term] = words[next++ % words.length]; bugs.push({ x, y: -14, r: 16, dead: 0, q, term }); };
  const go = (b, dur) => { c.target = b; c.from = c.x; c.fromY = c.y; c.k = 0; c.dur = dur; c.high = 74; c.phase = 'jump'; c.sx = 0.7; c.sy = 1.32; };
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / Z();
    const b = bugs.filter(b => !b.dead).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (motion.still) { // no motion: just show the answer
      bugs = bugs.filter(b => !b.dead); pops = []; parts = [];
      if (b && Math.abs(b.x - x) < 130) { b.dead = t || 1; pops.push({ text: b.term, x: b.x, t: 16 }); onHit(b); }
      if (!bugs.some(b => !b.dead && b.x < size.w / Z())) { bugs = []; }
      return draw();
    }
    if (b && Math.abs(b.x - x) < 130 && c.phase !== 'jump') go(b, 26);
  });
  function tick() {
    t++; shake *= 0.82; flash *= 0.85;
    if (freeze > 0) { freeze--; return; }
    const w = size.w / Z();
    if (!bugs.length) for (let i = 0; i < 5; i++) spawn(w * 0.62 + i * gap());
    const lastX = Math.max(...bugs.map(b => b.x)); if (lastX < w + 60) spawn(lastX + gap());
    for (const b of bugs) if (!b.dead) b.x -= 1.7;
    bugs = bugs.filter(b => b.dead ? t - b.dead < 40 : b.x > -200);
    c.sx += (1 - c.sx) * 0.16; c.sy += (1 - c.sy) * 0.16;
    if (c.phase === 'idle') {
      c.x += (home() - c.x) * 0.04; c.step += 0.2; if (--c.wait < 0) { const b = bugs.find(b => !b.dead && b.x > c.x + 40 && b.x < w * 0.62); if (b) go(b, 36); }
    } else {
      c.k = Math.min(1, c.k + 1 / c.dur);
      const tx = c.phase === 'jump' ? c.target.x : home(), ty = c.phase === 'jump' ? -26 : 0, y0 = c.fromY;
      const nx = c.from + (tx - c.from) * c.k; c.face = nx >= c.x ? 1 : -1; c.x = nx; c.y = y0 + (ty - y0) * c.k - Math.sin(c.k * Math.PI) * c.high;
      if (c.k >= 1 && c.phase === 'jump') {
        const b = c.target; b.dead = t; freeze = 7; shake = 9; flash = 1; c.sx = 1.45; c.sy = 0.6;
        const n = b.q.length; for (let i = 0; i < n; i++) if (b.q[i] !== ' ') parts.push({ ch: b.q[i], x: b.x + (i - n / 2) * 6.4, y: -88, vx: (i - n / 2) * 0.16 + (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 4, a: 0, va: (Math.random() - 0.5) * 0.3, life: 1 });
        for (let i = 0; i < 16; i++) parts.push({ x: b.x, y: -14, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 6, r: 2 + Math.random() * 4, life: 1, color: i % 2 ? C.yellow : C.cactus });
        pops.push({ text: b.term, x: b.x, t: 0 }); onHit(b);
        c.phase = 'back'; c.from = c.x; c.fromY = c.y; c.k = 0; c.dur = 32; c.high = 52;
      } else if (c.k >= 1) { c.phase = 'idle'; c.y = 0; c.face = 1; c.wait = 46; c.sx = 1.3; c.sy = 0.74; }
    }
    for (const q of parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.24; q.life -= 0.02; if (q.va) q.a += q.va; } parts = parts.filter(q => q.life > 0);
    for (const p of pops) p.t++; pops = pops.filter(p => p.t < 130);
  }
  function draw() {
    const { g, w, h } = fit(canvas, 1.5); if (!w) return; size = { w, h }; const z = Z(), base = h - 74;
    if (!bugs.length) { c.x = home(); for (let i = 0; i < 5; i++) spawn(w / z * 0.62 + i * gap()); }
    backdrop(g, w, h, 900, base + 16, t);
    g.save(); g.translate((Math.random() - 0.5) * shake, base + (Math.random() - 0.5) * shake); g.scale(z, z);
    cactus(g, w / z * 0.06, 0, 1); cactus(g, w / z * 0.93, 0, 0.8);
    rock(g, { x: -40, y: 0, w: w / z + 80, h: 200 }, 200);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const b of bugs) {
      if (!b.dead) { // the sign it carries
        const sway = Math.sin(t * 0.08 + b.x * 0.05) * 0.035; g.save(); g.translate(b.x, -24); g.rotate(sway);
        g.font = "600 12.5px 'Be Vietnam Pro',sans-serif"; const lines = wrap(g, `“${b.q}”`, 168), tw = Math.max(...lines.map(l => g.measureText(l).width)) + 26, th = lines.length * 17 + 16;
        g.fillStyle = C.ink; g.fillRect(-2, -44, 4, 46); g.beginPath(); g.roundRect(-tw / 2, -44 - th, tw, th, 9); g.fillStyle = C.cream; g.fill();
        g.fillStyle = C.ink; lines.forEach((l, i) => g.fillText(l, 0, -44 - th + 17 + i * 17)); g.restore();
      }
      beetle(g, { ...b, dead: b.dead }, t);
    }
    for (const q of parts) { g.globalAlpha = Math.max(0, q.life); if (q.ch) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = C.ink; g.font = "600 14px 'Be Vietnam Pro',sans-serif"; g.fillText(q.ch, 0, 0); g.restore(); } else { g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r * q.life, 0, 7); g.fill(); } }
    g.globalAlpha = 1;
    coyote(g, { x: c.x - 12, y: c.y - H, vx: c.phase === 'idle' ? 3 : 0, vy: c.phase === 'idle' ? 0 : (c.k - 0.5) * 16, face: c.face, ground: c.phase === 'idle', sx: c.sx, sy: c.sy, step: c.step, t }, { flat: freeze > 4 ? '#fff' : null });
    for (const p of pops) {
      const k = Math.min(1, p.t / 16), s = 1 + Math.sin(k * Math.PI) * 0.45 - (1 - k) * 0.7, half = Math.min(150, w / z / 2 - 6);
      g.save(); g.globalAlpha = p.t > 105 ? (130 - p.t) / 25 : 1; g.translate(Math.max(half, Math.min(w / z - half, p.x)), -112 - k * 30 - p.t * 0.12); g.scale(s, s); g.rotate((1 - k) * -0.2);
      g.font = "400 27px 'Dela Gothic One',sans-serif"; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.strokeText(p.text, 0, 0); g.fillStyle = C.yellow; g.fillText(p.text, 0, 0); g.restore();
    }
    g.restore();
    if (flash > 0.05) { g.globalAlpha = flash * 0.22; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  }
  ticker(canvas, tick, draw);
}
function wrap(g, text, max) { const out = ['']; for (const word of text.split(' ')) { const n = out.at(-1) ? `${out.at(-1)} ${word}` : word; if (g.measureText(n).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = n; } return out; }
