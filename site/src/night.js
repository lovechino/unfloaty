// The last screen: night falls and the coyote howls at the moon. Click for a howl.
import { cactus, fit, C } from './draw.js';
import { motion, ticker } from './motion.js';
const r = n => { const x = Math.sin(n * 91.7) * 9301.13; return x - Math.floor(x); };
export function night(canvas) {
  let t = 0, howl = 0, next = 90, rings = [], star = null, rise = 0;
  const cry = () => { if (howl <= 0) { howl = 96; } };
  canvas.addEventListener('pointerdown', cry);
  const tick = () => {
    t++; rise = Math.min(1, rise + 0.007); if (--next < 0) { cry(); next = 330; }
    if (howl > 0) { howl--; if (howl > 14 && howl % 15 === 0) rings.push(0); }
    rings = rings.map(k => k + 0.012).filter(k => k < 1);
    if (!star && Math.random() < 0.006) star = { x: r(t), y: r(t + 3) * 0.3, k: 0 }; if (star && (star.k += 0.03) > 1) star = null;
  };
  const draw = () => {
    if (motion.still) rise = 1;
    const { g, w, h } = fit(canvas, 1.5); if (!w) return; const small = w < 700, z = small ? 1.7 : 2.7;
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a1220'); sky.addColorStop(0.55, '#5c2447'); sky.addColorStop(1, '#b8504a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = C.cream; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.02 + i * 1.7)); const s = 1 + r(i + 5) * 1.8; g.beginPath(); g.arc(r(i) * w, r(i + 50) * h * 0.6, s, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (star) { const x = star.x * w + star.k * 260, y = (star.y + 0.04) * h + star.k * 90; g.strokeStyle = C.cream; g.lineWidth = 2.4; g.globalAlpha = Math.sin(star.k * Math.PI); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 80, y - 28); g.stroke(); g.globalAlpha = 1; }
    const e = 1 - (1 - rise) ** 3, mx = w * (small ? 0.6 : 0.56), my = h * (0.92 - 0.55 * e), mr = Math.min(w, h) * 0.24;
    g.fillStyle = C.sun; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = '#f3dfae'; for (const [a, b, c] of [[-0.4, -0.2, 0.17], [0.3, 0.32, 0.22], [0.22, -0.45, 0.1]]) { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, 7); g.fill(); }
    for (const [color, hh, seed, gap] of [['#7c2f4d', 0.3, 3, 330], ['#5e2140', 0.2, 8, 260]]) { g.fillStyle = color; for (let i = -1; i < w / gap + 1; i++) { const q = r(i + seed), a = i * gap + q * 90, b = gap * (0.5 + q * 0.4), y = h - h * hh * (0.7 + q * 0.7); g.beginPath(); g.moveTo(a - 50, h); g.lineTo(a, y + 20); g.quadraticCurveTo(a + 4, y, a + 20, y); g.lineTo(a + b, y + q * 8); g.quadraticCurveTo(a + b + 14, y, a + b + 18, y + 24); g.lineTo(a + b + 80, h); g.fill(); } }
    // the ledge and the coyote, dark against the moon
    const lx = w * (small ? 0.42 : 0.47), ly = h * 0.74; g.fillStyle = '#2a0f1f'; g.beginPath(); g.moveTo(-10, h); g.lineTo(-10, ly + 26); g.quadraticCurveTo(lx * 0.5, ly - 4, lx + 60 * z / 2, ly); g.quadraticCurveTo(lx + 92 * z / 2, ly + 4, lx + 74 * z / 2, ly + 40); g.quadraticCurveTo(lx + 20, ly + 80, lx + 40, h); g.fill();
    const up = howl > 0 ? Math.min(1, (96 - howl) / 12, howl / 14) : 0;
    g.save(); g.translate(lx + 8, ly + 2); g.scale(z, z); howler(g, up, t); g.restore();
    const hx = lx + 8 + (13 + up * 3) * z, hy = ly - (38 + up * 11) * z; g.strokeStyle = C.yellow; g.lineCap = 'round';
    for (const k of rings) { g.globalAlpha = (1 - k) * 0.9; g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.arc(hx, hy, 18 + k * h * 0.45, -1.25, -0.2); g.stroke(); } g.globalAlpha = 1;
    g.save(); g.globalAlpha = 1; g.translate(w * 0.86, h + 4); g.filter = 'none'; cactus(g, 0, 0, small ? 1.6 : 2.4); g.restore();
  };
  ticker(canvas, tick, draw);
}
function howler(g, up, t) {
  const wag = Math.sin(t * 0.08) * 3;
  g.fillStyle = C.furDark; g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-22, -3, -27, -13 + wag); g.quadraticCurveTo(-18, 3, -7, 0); g.fill();
  g.fillStyle = C.fur; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-14, -15, -2, -22); g.quadraticCurveTo(4, -28, 8, -25); g.quadraticCurveTo(10, -12, 7, 0); g.fill();
  g.fillStyle = C.cream; g.beginPath(); g.ellipse(6, -13, 3, 8, -0.1, 0, 7); g.fill();
  g.strokeStyle = C.furDark; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(5, -10); g.lineTo(6.5, -1); g.moveTo(-6, -1); g.lineTo(1, -1); g.stroke();
  g.save(); g.translate(3, -26); g.rotate(-up * 0.95 + Math.sin(t * 0.05) * 0.03);
  g.fillStyle = C.furDark; g.beginPath(); g.moveTo(-5, -5); g.lineTo(-10, -17); g.lineTo(0, -9); g.fill();
  g.fillStyle = C.fur; g.beginPath(); g.moveTo(-3, -6); g.lineTo(-4, -19); g.lineTo(5, -8); g.fill(); g.beginPath(); g.ellipse(1, -3, 8, 7, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(4, -8); g.quadraticCurveTo(13, -5, 16, -2.5); g.quadraticCurveTo(11, 1, 3, 1); g.fill();
  if (up > 0.2) { g.fillStyle = C.rockDark; g.beginPath(); g.moveTo(6, 0); g.quadraticCurveTo(12, 0, 14, 1 + up * 1); g.quadraticCurveTo(10, 4 + up * 3, 5, 3); g.fill(); }
  g.fillStyle = C.ink; g.beginPath(); g.arc(15.4, -3.6, 1.7, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.ink; g.beginPath(); if (up > 0.2) g.arc(4.6, -3.6, 2, 3.4, 6); else { g.arc(4.6, -4, 1.1, 0, 7); } g.stroke(); g.restore();
  g.fillStyle = C.yellow; g.beginPath(); g.ellipse(2, -20.5, 8, 3.2, 0.2, 0, 7); g.fill(); const f = Math.sin(t * 0.09) * 3; g.beginPath(); g.moveTo(-4, -22); g.quadraticCurveTo(-13, -24 + f, -20, -19 - f); g.lineTo(-18, -14 - f); g.quadraticCurveTo(-11, -18 + f, -4, -18); g.fill();
}
