import { W, H } from './engine.js';
export const C = { sky: '#6cc9dc', skyLow: '#d6f1ea', sun: '#fff6cf', far: '#f3b7a0', mid: '#ea8468', near: '#cf5440', rock: '#a5342f', rockDark: '#7c2230', ink: '#2a1220', yellow: '#ffd139', cream: '#fff3dc', fur: '#e79a45', furDark: '#b9672b', cactus: '#1f7a68' };
const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const mod = (a, n) => ((a % n) + n) % n;

/** The coyote. (x, y) is the top left of its collision box. */
export function coyote(g, p, { alpha = 1, flat = null, blink = false } = {}) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(p.x + W / 2, p.y + H);
  g.scale(p.face * p.sx, p.sy);
  const col = c => flat || c;
  const run = p.ground && Math.abs(p.vx) > 0.4, a = run ? p.step : 0;
  const bob = run ? Math.abs(Math.sin(a * 2)) * -1.6 : 0;
  const tilt = p.ground ? 0 : Math.max(-0.3, Math.min(0.3, p.vy * 0.022));
  // legs
  g.strokeStyle = col(C.furDark); g.lineWidth = 4.6; g.lineCap = 'round';
  const legs = p.ground ? [Math.sin(a * 2) * 7, Math.sin(a * 2 + Math.PI) * 7] : [-7, 7];
  legs.forEach((d, i) => { const hx = i ? 5 : -6; g.beginPath(); g.moveTo(hx, -10); g.lineTo(hx + d * 0.55, p.ground ? -2 - Math.max(0, Math.cos(a * 2 + i * Math.PI)) * (run ? 3 : 0) : -4 + (i ? -2 : 2)); g.stroke(); });
  g.translate(0, bob); g.rotate(tilt);
  // tail
  const wag = Math.sin(p.t * 0.16) * 2 - p.vy * 0.7;
  g.fillStyle = col(C.furDark); g.beginPath(); g.moveTo(-8, -14); g.quadraticCurveTo(-20, -16 + wag, -25, -23 + wag); g.quadraticCurveTo(-24, -10 + wag, -8, -9); g.fill();
  g.fillStyle = col(C.cream); g.beginPath(); g.moveTo(-19.5, -18 + wag); g.lineTo(-25, -23 + wag); g.lineTo(-22.4, -14 + wag); g.fill();
  // body
  g.fillStyle = col(C.fur); g.beginPath(); g.ellipse(-1, -13.5, 11.5, 7.6, -0.12, 0, 7); g.fill();
  g.fillStyle = col(C.cream); g.beginPath(); g.ellipse(4, -11.5, 6, 4.6, -0.3, 0, 7); g.fill();
  // head
  g.fillStyle = col(C.furDark); g.beginPath(); g.moveTo(1, -26); g.lineTo(-1.5, -39); g.lineTo(7, -29); g.fill();
  g.fillStyle = col(C.fur); g.beginPath(); g.moveTo(5, -27); g.lineTo(7, -40); g.lineTo(13, -27); g.fill();
  g.beginPath(); g.ellipse(7, -23, 8.6, 7.4, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(10, -27); g.quadraticCurveTo(20, -24, 21, -20.5); g.quadraticCurveTo(17, -16.6, 9, -17); g.fill();
  g.fillStyle = col(C.cream); g.beginPath(); g.moveTo(9, -19.6); g.quadraticCurveTo(16, -18.6, 20.6, -20); g.quadraticCurveTo(17, -16, 9, -16.6); g.fill();
  g.fillStyle = col(C.ink); g.beginPath(); g.arc(20.4, -21.4, 1.9, 0, 7); g.fill();
  if (blink) g.fillRect(8, -24, 4.6, 1.4); else { g.beginPath(); g.ellipse(10.4, -24, 1.5, 2.2, 0, 0, 7); g.fill(); }
  // scarf
  g.fillStyle = col(C.yellow); g.beginPath(); g.ellipse(2.6, -17.6, 7, 3, 0.35, 0, 7); g.fill();
  const flap = Math.sin(p.t * 0.32) * 2.2;
  g.beginPath(); g.moveTo(-2, -19); g.quadraticCurveTo(-10, -22 + flap - p.vy * 0.5, -17 - Math.abs(p.vx) * 1.2, -19 - flap - p.vy); g.lineTo(-14 - Math.abs(p.vx) * 1.2, -14 - flap - p.vy); g.quadraticCurveTo(-9, -17 + flap, -3, -15.4); g.fill();
  g.restore();
}

export function beetle(g, f, t) {
  if (f.dead && t - f.dead > 16) return;
  g.save(); g.translate(f.x, f.y + f.r);
  if (f.dead) { g.scale(1.45, 0.24); }
  g.strokeStyle = C.ink; g.lineWidth = 2.6; g.lineCap = 'round';
  for (const i of [-1, 0, 1]) { const s = Math.sin(t * 0.3 + i * 2) * 2.4; g.beginPath(); g.moveTo(i * 7, -5); g.lineTo(i * 9 + s, 0); g.stroke(); }
  g.fillStyle = C.ink; g.beginPath(); g.ellipse(-f.r + 2, -8, 5.4, 5, 0, 0, 7); g.fill();
  g.fillStyle = C.cactus; g.beginPath(); g.ellipse(1, -5, f.r, f.r * 1.35, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#4fb39a'; g.beginPath(); g.ellipse(-2, -11, f.r * 0.5, f.r * 0.5, -0.5, Math.PI, 0); g.fill();
  g.fillStyle = C.cream; g.beginPath(); g.arc(-f.r + 0.6, -9, 1.7, 0, 7); g.fill();
  g.restore();
}

export function rock(g, s, depth = 900) {
  const h = s.h > 60 ? depth : s.h;
  g.fillStyle = C.rock; round(g, s.x, s.y, s.w, h, s.h > 60 ? [10, 10, 0, 0] : 10); g.fill();
  g.save(); g.clip();
  g.fillStyle = C.rockDark;
  g.beginPath(); g.moveTo(s.x + s.w - 16, s.y); g.lineTo(s.x + s.w, s.y); g.lineTo(s.x + s.w, s.y + h); g.lineTo(s.x + s.w - 30, s.y + h); g.fill();
  for (let i = 0; i < s.w / 58; i++) { const r = rand(s.x + i * 3.7); g.globalAlpha = 0.55; round(g, s.x + 14 + i * 58 + r * 20, s.y + 34 + r * 60, 20 + r * 26, 7, 4); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = '#f6a35c'; g.fillRect(s.x, s.y, s.w, 7);
  g.fillStyle = '#ffd08a'; g.fillRect(s.x, s.y, s.w, 2.6);
  g.restore();
}
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export function cactus(g, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = C.cactus; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 11; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -46); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(0, -16); g.lineTo(-15, -18); g.lineTo(-15, -32); g.moveTo(0, -24); g.lineTo(14, -26); g.lineTo(14, -39); g.stroke();
  g.strokeStyle = '#4fb39a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-2.4, -2); g.lineTo(-2.4, -45); g.stroke();
  g.fillStyle = '#ff6f7d'; g.beginPath(); g.arc(0, -53, 4.6, 0, 7); g.fill();
  g.restore();
}

const LAYERS = [[C.far, 0.1, 0.25, 430, 1], [C.mid, 0.2, 0.19, 520, 31], [C.near, 0.36, 0.1, 460, 77]];
const sheet = (w, h, dpr, paint) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); paint(g); return { c, w, h }; };

function mesa(g, x, mw, mh, h, horizon, r2, color) {
  const path = () => { g.beginPath(); g.moveTo(x - mw * 0.28, h); g.quadraticCurveTo(x - mw * 0.02, horizon - mh * 0.35, x + mw * 0.05, horizon - mh * 0.62); g.lineTo(x + mw * 0.08, horizon - mh + 6); g.quadraticCurveTo(x + mw * 0.09, horizon - mh, x + mw * 0.14, horizon - mh); g.lineTo(x + mw * 0.84, horizon - mh * (0.96 + r2 * 0.06)); g.quadraticCurveTo(x + mw * 0.9, horizon - mh, x + mw * 0.91, horizon - mh * 0.9); g.lineTo(x + mw * 0.95, horizon - mh * 0.6); g.quadraticCurveTo(x + mw * 1.04, horizon - mh * 0.3, x + mw * 1.3, h); g.closePath(); };
  g.fillStyle = color; path(); g.fill();
  g.save(); path(); g.clip();
  g.globalAlpha = 0.16; g.fillStyle = C.ink; g.beginPath(); g.moveTo(x + mw * 0.7, horizon - mh * 1.2); g.lineTo(x + mw * 1.4, horizon - mh * 1.2); g.lineTo(x + mw * 1.4, h); g.lineTo(x + mw * 0.58, h); g.fill();
  g.globalAlpha = 0.2; g.fillStyle = '#fff'; g.fillRect(x, horizon - mh * 0.8, mw * 0.7, mh * 0.05); g.fillRect(x - 20, horizon - mh * 0.5, mw * 0.68, mh * 0.03);
  g.restore();
}

/** The scenery is painted once per size into sheets, then only moved. Five mesas per layer repeat. */
function sheets(cv, w, h, horizon, pitTop) {
  const dpr = cv.width / w, key = [w, h, dpr, horizon, pitTop].join();
  if (cv.sheets?.key === key) return cv.sheets;
  const r = Math.min(w, h) * 0.17;
  const back = sheet(w, h, dpr, g => {
    const sky = g.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, C.sky); sky.addColorStop(1, C.skyLow);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
  });
  const sun = sheet(r * 2 + 4, r * 2 + 4, dpr, g => { g.fillStyle = C.sun; g.beginPath(); g.arc(r + 2, r + 2, r, 0, 7); g.fill(); });
  const cloud = sheet(180, 56, dpr * 1.4, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(90, 40, 78, 13, 0, 0, 7); g.ellipse(72, 29, 34, 16, 0, 0, 7); g.ellipse(114, 33, 30, 12, 0, 0, 7); g.fill(); });
  const layers = LAYERS.map(([color, speed, height, gap, seed]) => ({ speed, ...sheet(gap * 5, h, dpr, g => {
    for (let i = -2; i < 7; i++) { const n = ((i % 5) + 5) % 5, r1 = rand(n + seed), r2 = rand(n * 2.3 + seed); mesa(g, i * gap + r1 * 120, gap * (0.42 + r2 * 0.45), h * height * (0.55 + r1 * 0.75), h, horizon, r2, color); }
  }) }));
  const pit = sheet(8, h, dpr, g => { if (pitTop == null) return; const d = g.createLinearGradient(0, pitTop, 0, pitTop + (h - pitTop) * 0.7); d.addColorStop(0, 'rgba(42,18,32,0)'); d.addColorStop(1, 'rgba(42,18,32,.94)'); g.fillStyle = d; g.fillRect(0, pitTop, 8, h - pitTop); });
  return (cv.sheets = { key, back, sun, cloud, layers, pit });
}

/** Sky, clouds and mesas, in screen pixels. Below pitTop it darkens, so gaps read as a drop. */
export function backdrop(g, w, h, cam, horizon, t, pitTop = null, rise = 1) {
  const s = sheets(g.canvas, w, h, horizon, pitTop);
  const up = (from, to) => { const k = Math.max(0, Math.min(1, (rise - from) / (to - from))); return (1 - k) ** 3; }; // 1 = still below, 0 = in place
  g.drawImage(s.back.c, 0, 0, w, h);
  g.drawImage(s.sun.c, w * 0.74 - s.sun.w / 2, horizon - h * 0.34 - s.sun.h / 2 + up(0, 0.9) * h * 0.6, s.sun.w, s.sun.h);
  for (let i = 0; i < 6; i++) {
    const span = w + 500, x = mod(i * span / 6 + rand(i) * 160 - cam * 0.05 - t * 0.12, span) - 250, k = 0.7 + rand(i + 4) * 0.8;
    g.drawImage(s.cloud.c, x - 90 * k, h * (0.1 + rand(i + 9) * 0.3) - 40 * k, 180 * k, 56 * k);
  }
  s.layers.forEach((l, i) => { const y = up(0.05 + i * 0.12, 0.6 + i * 0.12) * h * (0.4 + i * 0.12); for (let x = -mod(cam * l.speed, l.w); x < w; x += l.w) g.drawImage(l.c, x, y, l.w, h); });
  if (pitTop != null) g.drawImage(s.pit.c, 0, 0, 8, s.pit.c.height, 0, 0, w, h);
}

/** Match the backing store to the element. Returns CSS size. */
export function fit(cv, cap = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, cap), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w, h, dpr };
}

export function tumbleweed(g, x, y, r, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#8a5a2b'; g.lineWidth = 1.7;
  for (let i = 0; i < 6; i++) { g.rotate(1.05); g.beginPath(); g.ellipse(0, r * 0.2, r * (0.55 + (i % 3) * 0.2), r * 0.8, i, 0, 5.4); g.stroke(); }
  g.restore();
}
export function birds(g, cam, w, t) {
  g.strokeStyle = C.ink; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const x = cam + mod(i * 47 + 380 - cam * 0.25 + t * 0.35, w + 160) - 80, y = -64 - i * 13 + Math.sin(t * 0.03 + i) * 9, f = Math.sin(t * 0.13 + i * 1.3) * 5; g.beginPath(); g.moveTo(x - 11, y - f); g.quadraticCurveTo(x - 5, y - 4, x, y); g.quadraticCurveTo(x + 5, y - 4, x + 11, y - f); g.stroke(); }
}
