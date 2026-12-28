// Everything that is drawn. The canyon itself is painted once into tall strips; the living things are drawn each frame.
import { C, backdrop, cactus, coyote } from '../../src/draw.js';
import { outline, tops, solid, THORNS, CAVES, RIM, X0, X1, HB } from './level.js';
export const TAU = Math.PI * 2, rand = n => { const x = Math.sin(n * 127.1 + 4.7) * 43758.5453; return x - Math.floor(x); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

// colour by height: purple shade at the floor, red in the middle, orange sun at the rim
const HS = [0, 650, 1300, 1950, 2530], PAL = { rock: ['#43204f', '#5f2145', '#8a2c36', '#b5433a', '#cf5b41'], glow: ['#8a4c8c', '#b14a60', '#d05a44', '#f08250', '#ffa964'], back: ['#241238', '#3a1639', '#6a2a40', '#ad4c42', '#dd8058'], lip: ['#a86a9c', '#dd8472', '#f6a35c', '#ffbb70', '#ffd08a'], dust: ['#d9a9c4', '#f0b49a', '#ffd0a0', '#ffe0b0', '#fff0cc'] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const tint = (key, h) => { const l = PAL[key]; let i = 0; while (i < 3 && h > HS[i + 1]) i++; const k = clamp((h - HS[i]) / (HS[i + 1] - HS[i])), a = rgb(l[i]), b = rgb(l[i + 1]); return `rgb(${a.map((v, q) => Math.round(mix(v, b[q], k)))})`; };
const ramp = (g, key) => { const d = g.createLinearGradient(0, 0, 0, -RIM); HS.forEach((h, i) => d.addColorStop(h / RIM, PAL[key][i])); return d; };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };

/** Tall picture strips, painted when first needed and reused while they are near the view. */
function strips(paint, keep) {
  const map = new Map(); let scale = 0, S = 340, x0 = 0, x1 = 1, wp = 0, hp = 0; // whole device pixels, so a strip is copied, not resampled
  return { size(s, a0, a1) { if (s !== scale || a0 !== x0 || a1 !== x1) { scale = s; x0 = a0; x1 = a1; hp = Math.round(340 * s); S = hp / s; wp = Math.round((x1 - x0) * s); map.clear(); } },
    /** Paint one missing strip of a place that will be shown soon. */
    warm(top, bottom) { for (let i = Math.floor(top / S); i <= Math.floor(bottom / S); i++) if (!map.has(i)) { get(i); return; } },
    draw(g, top, bottom, spare, more = 0) { const a = Math.floor(top / S), b = Math.floor(bottom / S), m = g.getTransform(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = a; i <= b; i++) { const c = get(i); const x = Math.round(m.a * x0 + m.e), y = Math.round(m.d * i * S + m.f); if (Math.abs(m.a - scale) < 1e-6) g.drawImage(c, x, y); else g.drawImage(c, x, y, m.a * (x1 - x0), Math.round(m.d * (i + 1) * S + m.f) - y); } g.restore(); if (spare) { if (!map.has(a - 1)) get(a - 1); } for (const k of map.keys()) if (map.size > keep + more && (k < a - 1 || k > b + 1)) map.delete(k); } };
  function get(i) { let c = map.get(i); if (c) return c; c = document.createElement('canvas'); c.width = wp; c.height = hp; const g = c.getContext('2d'); g.scale(scale, scale); g.translate(-x0, -i * S); paint(g, i * S, i * S + S, x0, x1); map.set(i, c); return c; }
}

// openings in the far wall: [camera height where it is level, x, width, height]
const PAR = 0.88, HOLES = [[330, -96, 44, 170], [660, -60, 92, 230], [940, -108, 60, 150], [935, 300, 120, 110], [1130, 446, 66, 210], [1400, 66, 210, 170], [1585, -96, 96, 190], [1790, 96, 84, 240], [1960, -90, 100, 230], [2130, 60, 130, 170], ...CAVES.filter(c => c[4] === 'open').map(([a, b, h, t]) => [h + t / 2, (a + b) / 2, b - a + 60, t + 60])];
const hole = (g, x, y, w, h, s) => { g.beginPath(); g.moveTo(x - w * 0.1, y - h / 2); g.bezierCurveTo(x + w * 0.5, y - h * 0.42, x + w * (0.4 + s * 0.2), y - h * 0.1, x + w * 0.46, y + h * 0.16); g.bezierCurveTo(x + w * 0.5, y + h * 0.45, x + w * 0.1, y + h * 0.5, x - w * 0.12, y + h * 0.48); g.bezierCurveTo(x - w * 0.55, y + h * 0.44, x - w * 0.5, y + h * 0.05, x - w * (0.34 + s * 0.15), y - h * 0.14); g.bezierCurveTo(x - w * 0.28, y - h * 0.4, x - w * 0.3, y - h * 0.48, x - w * 0.1, y - h / 2); };
function paintBack(g, y0, y1) {
  const rim = x => -2175 - 26 * Math.sin(x * 0.011) - 14 * Math.sin(x * 0.037 + 1);
  g.beginPath(); g.moveTo(-1000, y1 + 9); for (let x = -1000; x <= 1200; x += 25) g.lineTo(x, Math.max(y0 - 9, rim(x))); g.lineTo(1200, y1 + 9); g.closePath(); g.fillStyle = ramp(g, 'back'); g.save(); g.fill(); g.clip();
  // the smooth folds that water cuts into a slot canyon
  for (let k = 0; k < 17; k++) {
    const edge = (y, o) => -960 + k * 128 + 46 * Math.sin(y * 0.0052 + k * 1.7) + 17 * Math.sin(y * 0.0171 + k * 2.3) + o * (1 + 0.35 * Math.sin(y * 0.009 + k));
    for (const [o0, o1, c, al] of [[0, 62, '#ffcf9a', 0.09], [0, 22, '#ffdcae', 0.1], [-46, 0, C.ink, 0.17], [-14, 0, C.ink, 0.16]]) { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); for (let y = y0 - 20; y <= y1 + 20; y += 20) g.lineTo(edge(y, o0), y); for (let y = y1 + 20; y >= y0 - 20; y -= 20) g.lineTo(edge(y, o1), y); g.fill(); }
  }
  g.globalAlpha = 0.1; g.strokeStyle = C.ink; g.lineWidth = 3; for (let b = Math.floor(y0 / 74) - 1; b < y1 / 74 + 1; b++) { g.beginPath(); for (let x = -1000; x < 1200; x += 40) g.lineTo(x, b * 74 + 9 * Math.sin(x * 0.012 + b * 2)); g.stroke(); }
  g.globalAlpha = 1; HOLES.forEach(([c, x, w, h], i) => { const y = -c * PAR; if (y + h < y0 || y - h > y1) return; const s = rand(i); g.fillStyle = tint('glow', c + 300); hole(g, x, y, w + 26, h + 26, s); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; hole(g, x - 4, y + 3, w + 11, h + 11, s); g.fill(); g.globalCompositeOperation = 'destination-out'; hole(g, x + 3, y - 3, w, h, s); g.fill(); g.globalCompositeOperation = 'source-over'; });
  g.restore(); beams(g, y0, y1); g.strokeStyle = '#ffd08a'; g.lineWidth = 5; g.beginPath(); for (let x = -1000; x <= 1200; x += 25) g.lineTo(x, rim(x) + 2); g.stroke();
}

let shape, flats;
/** Wide soft strokes along the rock's edge, painted small and enlarged: cheap, and smooth without banding. */
function softEdge(g, rim, y0, y1, x0, x1, style, alpha, widths, dy = 0) { const q = 0.25, m = 16, c = document.createElement('canvas'), k = c.getContext('2d'); c.width = Math.ceil((x1 - x0) * q); c.height = Math.ceil((y1 - y0 + 2 * m) * q); k.scale(q, q); k.translate(-x0, m - y0 + dy); k.lineJoin = 'round'; k.globalAlpha = alpha; for (const w of widths) { k.lineWidth = w; k.stroke(rim); } k.globalAlpha = 1; k.globalCompositeOperation = 'source-in'; k.fillStyle = style; k.fillRect(x0 - 9, y0 - 99, x1 - x0 + 18, y1 - y0 + 198); g.drawImage(c, x0, y0 - m, c.width / q, c.height / q); }
const steps = (a, b, d) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d), DARK = steps(4, 60, 4), LIT = steps(12, 120, 7);
function paintFront(g, y0, y1, x0, x1) {
  shape ??= outline(); flats ??= tops(); const rim = shape.near(y0 - 80, y1 + 80), near = y => y > y0 - 160 && y < y1 + 160;
  // what sits in the side hollows, against the far wall
  for (const [a, b, h, t, kind] of CAVES) { const y = -h; if (!near(y)) continue; if (kind !== 'open') { const d = g.createLinearGradient(0, y - t, 0, y); d.addColorStop(0, 'rgba(20,6,26,.72)'); d.addColorStop(1, 'rgba(20,6,26,.3)'); g.fillStyle = d; g.fillRect(a - 20, y - t - 20, b - a + 40, t + 20); } }
  const fade = g.createLinearGradient(0, -2440, 0, -2240); fade.addColorStop(0, 'rgba(24,8,28,0)'); fade.addColorStop(1, 'rgba(24,8,28,1)'); softEdge(g, rim, y0, y1, x0, x1, fade, 0.026, DARK, 6);
  g.fillStyle = ramp(g, 'rock'); g.fill(shape.all, 'evenodd'); g.fillRect(X0, -HB - 2, X1 - X0, 400);
  g.save(); g.clip(shape.all, 'evenodd');
  for (let b = Math.floor(y0 / 58) - 2; b < y1 / 58 + 1; b++) { const r = rand(b), th = 14 + r * 26; g.globalAlpha = 0.1 + r * 0.08; g.fillStyle = b % 2 ? '#ffb07a' : C.ink; g.beginPath(); for (let x = X0; x <= X1; x += 40) g.lineTo(x, b * 58 + 12 * Math.sin(x * 0.0075 + r * 6) + 4 * Math.sin(x * 0.03 + b)); for (let x = X1; x >= X0; x -= 40) g.lineTo(x, b * 58 + th + 12 * Math.sin(x * 0.0075 + r * 6 + 0.4)); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = ramp(g, 'glow'); g.lineJoin = 'round'; softEdge(g, rim, y0, y1, x0, x1, g.strokeStyle, 0.036, LIT); g.lineWidth = 9; g.globalAlpha = 0.5; g.stroke(rim);
  // stones, cracks and old shells
  for (let j = Math.floor(y0 / 46) - 1; j < y1 / 46 + 1; j++) for (let i = -12; i < 15; i++) { const r = rand(i * 3.1 + j * 17.7), q = rand(i * 9.3 + j * 5.1), x = i * 74 + r * 50, y = j * 46 + q * 30; if (!solid(x - 12, y) || !solid(x + 34, y) || !solid(x + 10, y - 18)) continue; g.globalAlpha = 0.3; g.fillStyle = r > 0.5 ? C.ink : '#ffc08c'; if (q > 0.35) { g.globalAlpha = r > 0.5 ? 0.24 : 0.13; box(g, x, y, 14 + r * 24, 5 + q * 4, 5); } if (q < 0.05) { g.globalAlpha = 0.34; g.strokeStyle = '#ffd9b0'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a < 15; a += 0.4) g.lineTo(x + Math.cos(a) * (2 + a * 0.85), y + Math.sin(a) * (2 + a * 0.85)); g.stroke(); } }
  g.globalAlpha = 1; g.restore();
  // lit tops, with a little life growing on them
  for (const [x, y, w] of flats) {
    if (!near(y)) continue; const h = -y; g.fillStyle = tint('lip', h); g.globalAlpha = 0.55; box(g, x + 1, y - 0.5, w - 2, 8, 5); g.globalAlpha = 1; g.fillStyle = tint('lip', h + 420); box(g, x + 3, y - 1, w - 6, 3.4, 2);
    g.lineCap = 'round'; for (let i = 0; i < w / 26; i++) { const r = rand(x + i * 7.7 + y); if (r < 0.52) continue; const px = x + 8 + (w - 16) * rand(i + x * 0.3 + y); g.strokeStyle = h < 1000 ? '#3f8f86' : h < 1900 ? '#7d9a4a' : '#d9a441'; g.lineWidth = 2; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(px + k * 2, y + 1); g.quadraticCurveTo(px + k * 3, y - 5, px + k * (5 + r * 3), y - 6 - r * 6 + Math.abs(k) * 2.5); g.stroke(); } }
  }
  for (const q of THORNS) if (near(q.y)) thorns(g, q);
  for (const [a, b, h, t, kind] of CAVES) if (near(-h)) dress(g, a, b, -h, t, kind);
  if (y0 < -2300) { cactus(g, -178, -RIM, 1.15); cactus(g, 190, -RIM, 0.9); cactus(g, 380, -RIM, 1.3); cactus(g, -420, -RIM, 1); headframe(g); }
}
function thorns(g, q) {
  const flat = q.side === 'down', n = Math.round((flat ? q.w : q.h) / 9), P = (a, d) => flat ? [q.x + a, q.y + d] : q.side === 'right' ? [q.x + d, q.y + a] : [q.x + q.w - d, q.y + a], L = flat ? q.w : q.h;
  g.fillStyle = C.cream; for (let i = 0; i < n; i++) { const a = (i + 0.5) * L / n, l = 14 + rand(i + q.x) * 6, s = rand(i * 3 + q.y) * 6 - 3; g.beginPath(); g.moveTo(...P(a - 3.4, 3)); g.lineTo(...P(a + s, l)); g.lineTo(...P(a + 3.4, 3)); g.fill(); }
  g.lineCap = g.lineJoin = 'round'; for (const [c, w, o] of [['#12463f', 8.5, 0], [C.cactus, 5.5, -0.8], ['#4fb39a', 1.6, -2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let a = 2; a <= L - 2; a += 4) g.lineTo(...P(a, 4 + Math.sin(a * 0.19 + q.x) * 2.6 + o)); g.stroke(); }
  g.fillStyle = '#ff6f7d'; for (let i = 1; i < L / 46; i++) { const [x, y] = P(i * 44 - 12, 5); for (let k = 0; k < 5; k++) disc(g, x + Math.cos(k * 1.256) * 3, y + Math.sin(k * 1.256) * 3, 2.2); g.fillStyle = C.yellow; disc(g, x, y, 1.8); g.fillStyle = '#ff6f7d'; }
}
function dress(g, a, b, y, t, kind) {
  const w = b - a, m = (a + b) / 2;
  if (kind === 'shrooms') for (const [f, k, c] of [[0.24, 1.5, '#5fe0c8'], [0.36, 0.9, '#8ff0dc'], [0.62, 1.15, '#ff9ac0'], [0.72, 0.7, '#5fe0c8'], [0.5, 0.55, '#ff9ac0']]) { const x = a + w * f; g.fillStyle = '#f0dcea'; box(g, x - 2.6 * k, y - 20 * k, 5.2 * k, 21 * k, 2); g.fillStyle = c; g.beginPath(); g.ellipse(x, y - 19 * k, 14 * k, 12 * k, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; disc(g, x - 5 * k, y - 25 * k, 2 * k); disc(g, x + 4 * k, y - 23 * k, 1.5 * k); }
  if (kind === 'crystals') for (const [f, l, r, c] of [[0.3, 44, -0.35, '#8a7bff'], [0.36, 62, 0.05, '#a99cff'], [0.43, 38, 0.4, '#6d5ce0'], [0.7, 30, -0.2, '#a99cff'], [0.75, 22, 0.35, '#8a7bff']]) { g.save(); g.translate(a + w * f, y + 3); g.rotate(r); g.fillStyle = c; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-7, -l + 10); g.lineTo(0, -l); g.lineTo(7, -l + 10); g.lineTo(8, 0); g.fill(); g.globalAlpha = 0.45; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-4, -l + 10); g.lineTo(0, -l); g.lineTo(-1, 0); g.fill(); g.restore(); }
  if (kind === 'cart') { g.strokeStyle = '#8b6a72'; g.lineWidth = 3; line(g, a + 16, y - 2, b - 16, y - 2); g.fillStyle = C.yellow; for (let i = 0; i < 9; i++) disc(g, m - 28 + i * 7, y - 44 - Math.sin(i * 0.39) * 9, 6); g.fillStyle = '#6b4a5a'; g.beginPath(); g.moveTo(m - 42, y - 44); g.lineTo(m + 42, y - 44); g.lineTo(m + 32, y - 13); g.lineTo(m - 32, y - 13); g.fill(); g.fillStyle = '#8b6a7a'; box(g, m - 45, y - 48, 90, 7, 3); for (const x of [-20, 20]) { g.fillStyle = C.ink; disc(g, m + x, y - 10, 9); g.fillStyle = '#c9a7b0'; disc(g, m + x, y - 10, 3); } }
  if (kind === 'fossil') { g.strokeStyle = '#f3dcc4'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(m - 50, y - 26); g.quadraticCurveTo(m, y - 46, m + 58, y - 16); g.stroke(); g.lineWidth = 4; for (let i = 0; i < 7; i++) { const x = m - 34 + i * 12; g.beginPath(); g.moveTo(x, y - 34); g.quadraticCurveTo(x + 9, y - 22, x + 3, y - 6); g.stroke(); } g.fillStyle = '#f3dcc4'; g.beginPath(); g.ellipse(m - 62, y - 22, 20, 14, -0.2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(m - 74, y - 26); g.lineTo(m - 98, y - 11); g.lineTo(m - 62, y - 10); g.fill(); g.fillStyle = C.ink; disc(g, m - 62, y - 25, 4); }
  if (kind === 'cactus') { cactus(g, a + w * 0.34, y, 0.95); cactus(g, a + w * 0.66, y, 0.6); }
  if (kind === 'open') { cactus(g, a + w * 0.24, y, 0.7); }
}
function headframe(g) { // the winch over the opening
  const y = -RIM; g.lineCap = 'round'; for (const [c, w] of [['#6b3a22', 12], ['#a8642f', 7]]) { g.strokeStyle = c; g.lineWidth = w; line(g, -92, y, -74, y - 92); line(g, 142, y, 124, y - 92); line(g, -88, y - 86, 138, y - 86); line(g, -80, y - 52, -48, y - 84); line(g, 130, y - 52, 98, y - 84); }
}

export function scenery() {
  const back = strips(paintBack, 4), front = strips(paintFront, 4), sky = document.createElement('canvas'); let key = '';
  return { resize(w, h, z, dpr) { const s = Math.min(z * dpr, 2); const half = Math.ceil(w / z / 2); back.size(s, -half - 90 - Math.ceil(half * 0.3), half + 445); front.size(s, -half - 90 - Math.ceil(half * 0.3), half + 505); const k = `${w},${h}`; if (k === key) return; key = k; const H = Math.round(h * 1.4), q = Math.min(1, 1600 / Math.max(w, H)); sky.width = Math.round(w * q); sky.height = Math.round(H * q); const g = sky.getContext('2d'); g.scale(q, q); backdrop(g, w, H, 340, H * 0.66, 0); sky.sheets = null; },
    sky: (g, w, h, k) => g.drawImage(sky, 0, Math.round(-h * 0.4 * (1 - k)), w, Math.round(h * 1.4)), back, front };
}

const beam = (() => { let c; return () => { if (c) return c; c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, 'rgba(255,226,160,0)'); a.addColorStop(0.3, 'rgba(255,226,160,.7)'); a.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-in'; const b = g.createLinearGradient(0, 0, 64, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.3, '#000'); b.addColorStop(0.7, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, 0, 64, 128); return c; }; })();
/** Sun through the openings, slanting down and to the right. */
function beams(g, y0, y1) { const c = beam(); g.save(); g.globalCompositeOperation = 'lighter'; HOLES.forEach(([ch, x, w, h], i) => { const y = -ch * PAR; if (y - h > y1 || y + h * 1.3 + 180 < y0) return; g.save(); g.translate(x, y - h * 0.1); g.rotate(-0.42); g.globalAlpha = 0.32; g.drawImage(c, -w * 0.42, 0, w * 0.84, h * 1.3 + 170); g.restore(); }); g.restore(); }

const soft = (() => { let c; return () => { if (c) return c; c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, '#fff'); a.addColorStop(0.35, 'rgba(255,255,255,.72)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return c; }; })();
/** The shade of the canyon floor, with holes in it wherever something gives light. */
export function shade() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), Q = 8;
  return { begin(w, h, a) { const cw = Math.ceil(w / Q), ch = Math.ceil(h / Q); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cw, ch); g.fillStyle = `rgba(22,7,40,${a})`; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'destination-out'; },
    light(x, y, r, k = 1) { g.globalAlpha = k; g.drawImage(soft(), (x - r) / Q, (y - r) / Q, r * 2 / Q, r * 2 / Q); }, end(o, w, h) { o.drawImage(c, 0, 0, w, h); } };
}
let warm; export function glow(g, x, y, r, a) { if (!warm) { warm = document.createElement('canvas'); warm.width = warm.height = 128; const q = warm.getContext('2d'); q.drawImage(soft(), 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffb648'; q.fillRect(0, 0, 128, 128); } g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(warm, x - r, y - r, r * 2, r * 2); g.restore(); }

export function lamp(g, l, t) {
  const y = -l.h, x = l.x - 15, a = Math.sin(t * 0.045 + l.x) * 0.07 + (l.at ? Math.exp(-(t - l.at) * 0.03) * Math.sin((t - l.at) * 0.22) * 0.8 : 0); g.lineCap = 'round';
  g.strokeStyle = '#4d2a22'; g.lineWidth = 6; line(g, x, y + 2, x, y - 54, x + 17, y - 54); g.strokeStyle = '#9a5a30'; g.lineWidth = 3; line(g, x - 0.6, y, x - 0.6, y - 53, x + 16, y - 54.6);
  g.save(); g.translate(x + 15, y - 52); g.rotate(a); g.strokeStyle = C.ink; g.lineWidth = 2; line(g, 0, 0, 0, 6); g.fillStyle = C.ink; box(g, -7, 5, 14, 4, 2); box(g, -6, 21, 12, 4, 2); g.fillStyle = l.lit ? '#fff0a8' : '#5a4257'; box(g, -5, 8, 10, 14, 3); if (l.lit) { g.fillStyle = C.yellow; g.beginPath(); g.ellipse(0, 16 - Math.sin(t * 0.3) * 0.6, 3, 5, 0, 0, TAU); g.fill(); } g.restore();
}
export function board(g, b, t) {
  const age = b.born ? clamp((t - b.born) / 14) : 1, shake = b.touch && !b.gone ? Math.sin(t * 2.4) * 1.5 * b.touch / 24 : 0, y = b.y, m = b.x + b.w / 2; if (b.gone > 60) return;
  g.lineCap = 'round'; if (!b.wall && !b.gone) { g.strokeStyle = '#8d5b3c'; g.lineWidth = 2.4; line(g, b.x + 7 + shake, y + 2, b.x + 7, -b.rope); line(g, b.x + b.w - 7 + shake, y + 2, b.x + b.w - 7, -b.rope); }
  g.save(); g.translate(m + shake, y); if (b.gone) g.rotate(b.gone * 0.016 * (b.x > 0 ? 1 : -1)); g.scale(age, age); const w = b.w, x = -w / 2;
  if (b.wall) { const s = b.wall; g.scale(s, 1); g.fillStyle = '#5b2130'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2, 24); g.lineTo(w * 0.1, 15); g.lineTo(-w / 2 + 5, 11); g.fill(); g.fillStyle = tint('glow', -b.home + 300); box(g, -w / 2, 0, w, 8, 4); g.fillStyle = tint('lip', -b.home + 400); box(g, -w / 2 + 2, -0.5, w - 4, 3, 2); g.strokeStyle = C.ink; g.lineWidth = 2; line(g, -w * 0.2, 1, -w * 0.12, 7, -w * 0.22, 12); if (b.touch) { line(g, w * 0.12, 0, w * 0.05, 9, w * 0.16, 16); line(g, -w * 0.36, 1, -w * 0.3, 9); } }
  else { g.fillStyle = '#7a4526'; box(g, x, 0, w, 12, 4); g.fillStyle = b.firm ? '#d99a52' : '#c9803f'; box(g, x, 0, w, 7, 3.5); g.fillStyle = '#ffd08a'; box(g, x + 2, 0, w - 4, 2.4, 1.2); g.fillStyle = '#5a2f1c'; for (let k = 1; k < 3; k++) g.fillRect(x + w * k / 3 - 0.8, 1, 1.8, 10); disc(g, x + 7, 4, 2); disc(g, x + w - 7, 4, 2); if (b.touch) { g.strokeStyle = C.ink; g.lineWidth = 1.8; line(g, -5, 0, 1, 6, -4, 12); } }
  g.restore();
}
export function lift(g, l, t) {
  const m = l.x + l.w / 2, y = l.y, top = -l.rope; g.strokeStyle = '#8d5b3c'; g.lineWidth = 2.6; g.lineCap = 'round'; line(g, m, y - 34, m, top); line(g, l.x + 4, y + 3, m, y - 34, l.x + l.w - 4, y + 3);
  if (l.rope !== 2612) { g.strokeStyle = '#4d2a22'; g.lineWidth = 7; if (solid(m, top - 14)) line(g, m, top - 12, m, top); else line(g, m - (l.x < 40 && l.rope === 1800 ? 24 : 14), top - 9, m + 6, top - 9); }
  g.fillStyle = '#4d2a22'; disc(g, m, top, 10); g.fillStyle = '#d99a52'; disc(g, m, top, 7); g.save(); g.translate(m, top); g.rotate(-y * 0.1); g.strokeStyle = '#4d2a22'; g.lineWidth = 2; line(g, -6, 0, 6, 0); line(g, 0, -6, 0, 6); g.restore();
  g.fillStyle = '#7a4526'; box(g, l.x, y, l.w, 13, 4); g.fillStyle = '#e0a458'; box(g, l.x, y, l.w, 7, 3.5); g.fillStyle = '#ffd99a'; box(g, l.x + 2, y, l.w - 4, 2.4, 1.2); g.fillStyle = '#4d2a22'; disc(g, l.x + 6, y + 5, 2); disc(g, l.x + l.w - 6, y + 5, 2); g.fillStyle = C.yellow; g.beginPath(); g.moveTo(m - 5, y + 13); g.lineTo(m + 5, y + 13); g.lineTo(m, y + 20 + Math.sin(t * 0.08) * 1.5); g.fill();
}
export function root(g, x, h, len, a) { const y = -h - 3, bx = x + Math.sin(a) * len, by = y + Math.cos(a) * len; g.lineCap = 'round'; g.strokeStyle = tint('rock', h - 250); g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a * 0.3) * len * 0.5 + 5, y + len * 0.5, bx, by); g.stroke(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 2, y + len * 0.3); g.quadraticCurveTo(x + 13, y + len * 0.45, x + 11 + Math.sin(a) * len * 0.6, y + len * 0.72); g.stroke(); g.fillStyle = h < 1000 ? '#3f8f86' : '#7d9a4a'; g.save(); g.translate(bx, by); g.rotate(-a); g.beginPath(); g.ellipse(-4, 1, 5.5, 2.8, 0.7, 0, TAU); g.ellipse(4, 2, 5.5, 2.8, -0.7, 0, TAU); g.fill(); g.restore(); }
export function bat(g, x, y, fly, t) { g.fillStyle = '#1c0d26'; if (!fly) { g.beginPath(); g.ellipse(x, y + 9, 5, 9, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 4, y + 15); g.lineTo(x - 4, y + 21); g.lineTo(x, y + 17); g.lineTo(x + 4, y + 21); g.lineTo(x + 4, y + 15); g.fill(); return; } const f = Math.sin(t * 0.75) * 9; g.beginPath(); g.moveTo(x, y - 3); g.quadraticCurveTo(x - 9, y - 9 - f, x - 19, y - 2 - f); g.quadraticCurveTo(x - 12, y - 1 - f * 0.3, x - 10, y + 4 - f * 0.4); g.quadraticCurveTo(x - 5, y + 1, x, y + 6); g.quadraticCurveTo(x + 5, y + 1, x + 10, y + 4 - f * 0.4); g.quadraticCurveTo(x + 12, y - 1 - f * 0.3, x + 19, y - 2 - f); g.quadraticCurveTo(x + 9, y - 9 - f, x, y - 3); g.fill(); g.fillStyle = C.yellow; disc(g, x - 2, y, 1.1); disc(g, x + 2, y, 1.1); }
export function owl(g, x, y, t) { g.fillStyle = '#8a5a3c'; g.beginPath(); g.ellipse(x, y - 17, 14, 18, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 12, y - 28); g.lineTo(x - 12, y - 41); g.lineTo(x, y - 33); g.lineTo(x + 12, y - 41); g.lineTo(x + 12, y - 28); g.fill(); g.fillStyle = '#e8c89a'; g.beginPath(); g.ellipse(x, y - 12, 8, 11, 0, 0, TAU); g.fill(); const open = t % 260 > 14; for (const s of [-1, 1]) { g.fillStyle = open ? '#fff3dc' : '#6d4630'; disc(g, x + s * 5.5, y - 26, 5.6); if (open) { g.fillStyle = C.ink; disc(g, x + s * 5.5 + Math.sin(t * 0.011) * 1.6, y - 26, 2.8); } } g.fillStyle = C.yellow; g.beginPath(); g.moveTo(x - 2.5, y - 23); g.lineTo(x + 2.5, y - 23); g.lineTo(x, y - 18); g.fill(); }
export function eyes(g, x, y, t, k) { const c = (t + k * 90) % 230; if (c < 9 || (c > 14 && c < 20)) return; g.fillStyle = '#ffe27a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 6 + Math.sin(t * 0.012 + k) * 2.4, y, 3.4, 4.6, 0, 0, TAU); g.fill(); } g.fillStyle = C.ink; for (const s of [-1, 1]) disc(g, x + s * 6 + Math.sin(t * 0.012 + k) * 3.6, y, 1.6); }
export function flag(g, x, t, won) { const y = -RIM; g.lineCap = 'round'; g.strokeStyle = '#6b3a22'; g.lineWidth = 6; line(g, x, y + 2, x, y - 84); g.strokeStyle = '#d99a52'; g.lineWidth = 2.6; line(g, x - 0.8, y, x - 0.8, y - 83); const s = won ? 0.3 : 0.12; g.fillStyle = C.yellow; g.beginPath(); g.moveTo(x + 2, y - 82); for (let i = 0; i <= 8; i++) g.lineTo(x + 2 + i * 7, y - 82 + i * 1.6 + Math.sin(t * s - i * 0.7) * i * 0.8); for (let i = 8; i >= 0; i--) g.lineTo(x + 2 + i * 7, y - 50 - i * 1.6 + Math.sin(t * s - i * 0.7) * i * 0.8); g.fill(); g.fillStyle = C.ink; g.save(); g.translate(x + 20, y - 65 + Math.sin(t * s - 1.6) * 2); disc(g, 0, 2, 4.4); for (const [a, b] of [[-5, -3], [-1.8, -6], [2, -6], [5.2, -3]]) disc(g, a, b, 1.9); g.restore(); g.fillStyle = '#ffd99a'; disc(g, x, y - 86, 4); }

const pose = {};
/** The site's coyote, turned and stretched for the wall, the edge and the howl. */
export function hero(g, p, t, { nudge = 0, howl = 0, blink = false, flat = null } = {}) {
  Object.assign(pose, p); let a = 0; const cx = p.x + 12, cy = p.y + 17;
  if (p.hang || p.climb) { pose.ground = false; pose.vx = 0; pose.vy = p.climb ? -2 : Math.sin(t * 0.12) * 0.5; a = -1.15 * (p.climb ? 1 - clamp((p.climb - 5) / 9) : 1); }
  else if (p.sliding) { pose.face = p.wall; pose.ground = false; pose.vx = 0; pose.vy = 1; a = -1.02; }
  else if (howl) { pose.ground = true; pose.vx = 0; a = -0.62 * howl; }
  if (p.hang || (p.climb && p.climb < 9)) { const c = p.c; g.strokeStyle = C.furDark; g.lineWidth = 4.6; g.lineCap = 'round'; for (const o of [2, 8]) line(g, cx + p.face * (1 - o * 0.4), cy - 8, c.ex + p.face * o, c.top - 1); }
  g.save(); if (a) { g.translate(cx, cy); g.rotate(a * pose.face); g.translate(-cx, -cy); } g.translate(nudge, 0); coyote(g, pose, { blink, flat }); g.restore();
  if (p.hang || (p.climb && p.climb < 9)) { const c = p.c; g.fillStyle = C.cream; for (const o of [2, 8]) disc(g, c.ex + p.face * o, c.top - 1, 2.8); }
}
