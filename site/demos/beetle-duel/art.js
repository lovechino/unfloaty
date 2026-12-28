// Drawing only: the night scenery, the fighting coyote and the beetle. Same flat, rounded style as src/draw.js, in moonlight.
import { C } from '../../src/draw.js';
export const N = { top: '#160c33', mid: '#33195c', low: '#8a4080', moon: '#fff0cc', moonDark: '#f0d5a8', far: '#5b2f73', near: '#3d1f5c', close: '#2a1547', ground: '#43214f', groundDark: '#241038', lip: '#f4cf9c', shell: '#23857f', shellDark: '#12535d', shellLight: '#6fd6bd', horn: '#ffe2a6', ink: '#1a0a24', yellow: '#ffd139', hot: '#ff5d73', cream: '#fff3dc' };
const TAU = Math.PI * 2, rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h, d, paint) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * d)); c.height = Math.max(1, Math.ceil(h * d)); const g = c.getContext('2d'); g.scale(d, d); paint(g); return { c, w, h }; };

let glowSprites = {};
/** A soft round light, painted once per colour. */
export function glow(g, x, y, r, color, a = 1) {
  const s = glowSprites[color] ??= sheet(64, 64, 1, q => { const k = q.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, color); k.addColorStop(0.35, color + '66'); k.addColorStop(1, color + '00'); q.fillStyle = k; q.fillRect(0, 0, 64, 64); }).c;
  const old = g.globalAlpha; g.globalAlpha = old * a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = old;
}

function ridge(g, w, h, base, height, seed, color, rim) {
  const n = Math.ceil(w / 210) + 1; 
  for (let i = -1; i < n; i++) {
    const a = rand(i + seed), b = rand(i * 1.7 + seed + 9), x = i * 210 + a * 110, mw = 120 + b * 150, mh = height * (0.45 + a * 0.65), y = base - mh;
    g.fillStyle = color; g.beginPath(); g.moveTo(x - mw * 0.35, h); g.quadraticCurveTo(x - mw * 0.03, base - mh * 0.3, x + mw * 0.05, y + mh * 0.35); g.lineTo(x + mw * 0.08, y + 7); g.quadraticCurveTo(x + mw * 0.09, y, x + mw * 0.15, y); g.lineTo(x + mw * 0.86, y + b * 5); g.quadraticCurveTo(x + mw * 0.92, y + b * 5, x + mw * 0.93, y + 10); g.lineTo(x + mw * 0.96, y + mh * 0.4); g.quadraticCurveTo(x + mw * 1.05, base - mh * 0.25, x + mw * 1.4, h); g.fill();
    g.strokeStyle = rim; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + mw * 0.14, y + 1); g.lineTo(x + mw * 0.86, y + 1 + b * 5); g.stroke();
  }
  g.fillStyle = color; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 40; x += 40) g.lineTo(x, base - height * (0.3 + 0.1 * Math.sin(x * 0.011 + seed))); g.lineTo(w + 40, h); g.fill();
}

let cache; const flies = new Float32Array(18);
/** Everything that does not move, painted once per size. */
export function scenery(g, w, h, ground, cam, t, z) {
  const d = g.canvas.width / w, key = `${w},${h},${ground},${d}`, tall = w < 700, r = tall ? w * 0.4 : Math.min(h * 0.29, w * 0.21);
  if (cache?.key !== key) {
    const W = w + 120;
    cache = { key,
      sky: sheet(w, h, d, q => {
        const s = q.createLinearGradient(0, 0, 0, ground); s.addColorStop(0, N.top); s.addColorStop(0.5, N.mid); s.addColorStop(1, N.low); q.fillStyle = s; q.fillRect(0, 0, w, h);
        for (let i = 0; i < 130; i++) { const a = rand(i + 3), y = rand(i * 1.9) ** 1.5 * ground * 0.85; q.globalAlpha = 0.25 + a * 0.6; q.fillStyle = i % 9 ? N.cream : N.yellow; q.beginPath(); q.arc(rand(i * 2.7 + 5) * w, y, 0.6 + a * 1.2, 0, TAU); q.fill(); }
      }),
      moon: sheet(r * 4, r * 4, d, q => {
        const c = r * 2, k = q.createRadialGradient(c, c, r * 0.9, c, c, r * 2); k.addColorStop(0, 'rgba(255,214,170,.5)'); k.addColorStop(0.3, 'rgba(255,160,170,.18)'); k.addColorStop(1, 'rgba(255,140,170,0)'); q.fillStyle = k; q.fillRect(0, 0, r * 4, r * 4);
        q.fillStyle = N.moon; q.beginPath(); q.arc(c, c, r, 0, TAU); q.fill(); q.save(); q.clip();
        q.fillStyle = N.moonDark; for (const [x, y, s] of [[-0.42, -0.38, 0.2], [0.1, -0.62, 0.11], [0.42, -0.2, 0.25], [-0.12, 0.02, 0.12], [-0.62, 0.18, 0.15], [0.66, 0.34, 0.1], [0.16, 0.44, 0.17], [-0.3, 0.6, 0.12]]) { q.globalAlpha = 0.62; q.beginPath(); q.ellipse(c + x * r, c + y * r, s * r, s * r * 0.86, -0.3, 0, TAU); q.fill(); }
        q.globalAlpha = 0.35; q.fillStyle = '#ffb9a0'; q.beginPath(); q.arc(c, c, r, 0, TAU); q.arc(c - r * 0.13, c - r * 0.13, r * 1.02, 0, TAU, true); q.fill('evenodd'); q.restore();
      }),
      top: Math.round(ground - h * 0.27), far: sheet(W, h * 0.45, d, q => { q.translate(0, -Math.round(ground - h * 0.27)); ridge(q, W, h, ground - h * 0.07, h * 0.16, 31, N.far, '#a8618e'); const m = q.createLinearGradient(0, ground - h * 0.2, 0, ground); m.addColorStop(0, 'rgba(232,132,150,0)'); m.addColorStop(1, 'rgba(232,132,150,.34)'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = m; q.fillRect(0, ground - h * 0.2, W, h * 0.2); }),
      near: sheet(W, h - Math.round(ground - h * 0.27), d, q => { q.translate(0, -Math.round(ground - h * 0.27)); ridge(q, W, h, ground + h * 0.01, h * 0.12, 64, N.near, '#7a4384'); const k = q.createLinearGradient(0, ground, 0, h); k.addColorStop(0, 'rgba(26,10,48,0)'); k.addColorStop(0.6, 'rgba(18,8,36,.95)'); q.fillStyle = k; q.fillRect(0, ground, W, h - ground); }),
      cloud: sheet(300, 40, d, q => { q.fillStyle = '#6d3a7d'; q.beginPath(); q.roundRect(0, 18, 300, 13, 7); q.roundRect(52, 8, 170, 14, 7); q.roundRect(120, 27, 140, 11, 6); q.fill(); }),
    };
  }
  const s = cache, mx = (tall ? 0.56 : 0.72) * w - cam * z * 0.03, my = ground - r * (tall ? 1.22 : 0.98);
  g.drawImage(s.sky.c, 0, 0, w, h); g.drawImage(s.moon.c, mx - r * 2, my - r * 2, r * 4, r * 4);
  for (let i = 0; i < 4; i++) { const span = w + 700, x = ((i * span / 4 + t * (0.1 + i * 0.035)) % span) - 330, k = 0.7 + rand(i) * 0.6; g.globalAlpha = 0.75; g.drawImage(s.cloud.c, x, my + r * [0.36, -0.55, 0.62, -0.05][i], 300 * k, 40 * k); } g.globalAlpha = 1;
  if (t) for (let i = 0; i < 9; i++) { const x = (rand(i + 50) * w + Math.sin(t * 0.006 + i * 2) * 60 + w) % w, y = ground - 20 - rand(i + 70) * h * 0.22 + Math.sin(t * 0.011 + i) * 16; flies[i * 2] = x; flies[i * 2 + 1] = y; }
  g.drawImage(s.far.c, -60 - Math.max(-50, Math.min(50, cam * z * 0.08)), s.top, s.far.w, s.far.h); g.drawImage(s.near.c, -60 - Math.max(-55, Math.min(55, cam * z * 0.16)), s.top, s.near.w, s.near.h);
  if (t) for (let i = 0; i < 9; i++) glow(g, flies[i * 2], flies[i * 2 + 1], 9, '#ffe58a', 0.45 + 0.4 * Math.sin(t * 0.03 + i * 1.8));
}

/** The mesa top the duel stands on. World units, ground at y = 0. */
let light;
export function arena(g, half, t, lit, moonX = 0) {
  const e = half + 48; g.fillStyle = N.ground; g.beginPath(); g.moveTo(-e, 10); g.quadraticCurveTo(-e, 0, -e + 12, 0); g.lineTo(e - 12, 0); g.quadraticCurveTo(e, 0, e, 10); g.lineTo(e - 14, 70); g.lineTo(e - 30, 130); g.lineTo(e - 18, 700); g.lineTo(-e + 22, 700); g.lineTo(-e + 34, 150); g.lineTo(-e + 12, 74); g.fill();
  g.save(); g.clip(); g.fillStyle = N.groundDark; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(-e, 66); for (let i = 0; i <= 16; i++) g.lineTo(-e + i * e / 8, 56 + (i % 2) * 14 + rand(i) * 12); g.lineTo(e, 700); g.lineTo(-e, 700); g.fill();
  g.globalAlpha = 0.5; g.beginPath(); g.moveTo(-e, 150); for (let i = 0; i <= 12; i++) g.lineTo(-e + i * e / 6, 132 + (i % 2) * 20 + rand(i + 7) * 12); g.lineTo(e, 700); g.lineTo(-e, 700); g.fill();
  g.globalAlpha = 0.5; g.fillStyle = '#6a3566'; for (let i = 0; i < 18; i++) { const a = rand(i + 40); g.beginPath(); g.roundRect(-e + 20 + i * 52 + a * 24, 20 + rand(i * 3.1) * 22, 14 + a * 26, 5, 3); g.fill(); }
  g.globalAlpha = 1; light ??= sheet(700, 80, 1, q => { const k = q.createRadialGradient(350, 0, 0, 350, 0, 350); k.addColorStop(0, 'rgba(255,190,150,.5)'); k.addColorStop(1, 'rgba(255,150,150,0)'); q.scale(1, 0.23); q.fillStyle = k; q.fillRect(0, 0, 700, 350); }).c; g.drawImage(light, moonX - 420, 0, 840, 80); g.fillStyle = '#9a5276'; g.fillRect(-e, 0, e * 2, 8); g.fillStyle = N.lip; g.fillRect(-e, 0, e * 2, 3); g.restore();
  // tufts of grass
  g.strokeStyle = '#7b4a86'; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 13; i++) { const x = -half + 40 + i * 62 + rand(i + 2) * 30, s = Math.sin(t * 0.03 + i) * 1.6; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k * 3, 1); g.quadraticCurveTo(x + k * 4, -5, x + k * 7 + s, -9 - (k ? 0 : 4)); } g.stroke(); }
  for (const s of [-1, 1]) stone(g, s * (half + 14), s, t, lit);
}
function stone(g, x, s, t, lit) {
  g.save(); g.translate(x, 0); g.scale(s, 1); g.fillStyle = '#2c1442'; g.beginPath(); g.moveTo(-24, 4); g.lineTo(-20, -86); g.quadraticCurveTo(-18, -108, 2, -112); g.quadraticCurveTo(20, -110, 21, -90); g.lineTo(27, 4); g.fill();
  g.fillStyle = '#5a2d66'; g.beginPath(); g.moveTo(-24, 4); g.lineTo(-20, -86); g.quadraticCurveTo(-18, -108, 2, -112); g.quadraticCurveTo(-7, -104, -7, -84); g.lineTo(-6, 4); g.fill();
  g.strokeStyle = N.lip; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-19, -92); g.quadraticCurveTo(-16, -109, 2, -112); g.stroke();
  g.globalAlpha = 0.55 + Math.sin(t * 0.04 + s) * 0.15; g.strokeStyle = lit ? N.hot : N.yellow; g.lineWidth = 3; g.beginPath(); g.arc(8, -76, 8, 0.6, 5.2); g.moveTo(8, -56); g.lineTo(8, -40); g.moveTo(2, -49); g.lineTo(14, -49); g.stroke(); glow(g, 8, -68, 34, lit ? N.hot : N.yellow, 0.35); g.restore();
}

const limb = (g, x0, y0, x1, y1, len, bend, w) => { const dx = x1 - x0, dy = y1 - y0, d = Math.max(0.01, Math.hypot(dx, dy)), o = Math.sqrt(Math.max(0, len * len - d * d / 4)) * bend; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo((x0 + x1) / 2 - dy / d * o, (y0 + y1) / 2 + dx / d * o); g.lineTo(x1, y1); g.stroke(); };
/**
 * The duelling coyote. q is a pose: c crouch, l lean, h head tilt, hx hy hand, a staff angle (0 = ahead, negative = up), len staff length,
 * fx fy front foot, bx by back foot, r whole-body roll. Origin at the feet, facing right.
 */
export function fighter(g, p, q, { flat = null, ready = 1, t = 0, alpha = 1, blink = false } = {}) {
  g.save(); g.globalAlpha = alpha; g.translate(p.x, p.y); g.scale(p.face * p.sx, p.sy); if (q.r) { g.translate(0, -20); g.rotate(q.r); g.translate(0, 20); }
  const c = x => flat || x, hipX = -2 - q.l * 5, hipY = -23 + q.c, sl = Math.sin(q.l), cl = Math.cos(q.l), at = (x, y) => [hipX + x * cl - y * sl, hipY + x * sl + y * cl], [sx, sy] = at(1, -19), [hx, hy] = at(5, -32);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // tail
  const wag = Math.sin(t * 0.13) * 3 - p.vy * 1.2, back = Math.min(8, Math.abs(p.vx)) * 1.2; g.fillStyle = c(C.furDark); g.beginPath(); g.moveTo(hipX - 3, hipY - 8); g.bezierCurveTo(hipX - 18, hipY - 2 + wag * 0.4, hipX - 24 - back, hipY - 24 + wag, hipX - 39 - back, hipY - 21 + wag); g.bezierCurveTo(hipX - 40 - back, hipY + 2 + wag, hipX - 20, hipY + 12 + wag * 0.4, hipX - 1, hipY + 3); g.fill();
  g.fillStyle = c(C.cream); g.beginPath(); g.moveTo(hipX - 30 - back, hipY - 20 + wag); g.lineTo(hipX - 39 - back, hipY - 21 + wag); g.quadraticCurveTo(hipX - 39 - back, hipY - 6 + wag, hipX - 31 - back, hipY - 1 + wag); g.quadraticCurveTo(hipX - 35 - back, hipY - 10 + wag, hipX - 30 - back, hipY - 20 + wag); g.fill();
  // far arm and leg
  g.strokeStyle = c('#8f4c25'); limb(g, hipX - 3, hipY, q.bx, q.by - 3, 12.5, -1, 7); g.fillStyle = c('#8f4c25'); g.beginPath(); g.ellipse(q.bx + 3, q.by - 2.6, 6.4, 3.4, 0, 0, TAU); g.fill(); limb(g, sx - 2, sy + 2, q.hx - Math.cos(q.a) * 9, q.hy - Math.sin(q.a) * 9, 11, 1, 5.4);
  // body
  g.save(); g.translate(hipX, hipY); g.rotate(q.l); g.fillStyle = c(C.fur); g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-12, -18, -4, -26); g.quadraticCurveTo(6, -28, 10, -17); g.quadraticCurveTo(13, -4, 7, 3); g.quadraticCurveTo(-4, 7, -10, 0); g.fill(); g.fillStyle = c(C.cream); g.beginPath(); g.ellipse(5.4, -10, 5.2, 10.5, -0.12, 0, TAU); g.fill(); g.restore();
  // near leg
  g.strokeStyle = c(C.furDark); limb(g, hipX + 3, hipY, q.fx, q.fy - 3, 12.5, -1, 7.6); g.fillStyle = c(C.furDark); g.beginPath(); g.ellipse(q.fx + 3.4, q.fy - 2.8, 7, 3.6, 0, 0, TAU); g.fill();
  // scarf tails, behind the head; grey until the dash is back
  const cloth = c(ready >= 1 ? C.yellow : '#a08a96'), f = Math.sin(t * 0.3) * 2.6, drag = Math.min(12, Math.abs(p.vx) * 1.7);
  g.fillStyle = cloth; for (const k of [0, 1]) { g.beginPath(); g.moveTo(sx - 3, sy - 5 + k * 3); g.quadraticCurveTo(sx - 14, sy - 9 + f + k * 6 - p.vy, sx - 23 - drag, sy - 4 - f + k * 9 - p.vy * 1.5); g.lineTo(sx - 20 - drag, sy + 3 - f + k * 9 - p.vy * 1.5); g.quadraticCurveTo(sx - 11, sy + 1 + f * 0.6 + k * 5, sx - 1, sy + 2 + k * 2); g.fill(); }
  // head, the same drawing as the small coyote
  g.save(); g.translate(hx, hy); g.rotate(q.h + q.l * 0.35); g.scale(1.28, 1.28); g.translate(-7, 23);
  g.fillStyle = c(C.furDark); g.beginPath(); g.moveTo(1, -26); g.lineTo(-2.5, -39.5); g.lineTo(7, -29); g.fill(); g.fillStyle = c(C.fur); g.beginPath(); g.moveTo(4, -27); g.lineTo(6, -41); g.lineTo(13, -27); g.fill(); g.fillStyle = c('#f7c98d'); g.beginPath(); g.moveTo(6.4, -29); g.lineTo(7.2, -37); g.lineTo(10.6, -29); g.fill();
  g.fillStyle = c(C.fur); g.beginPath(); g.ellipse(7, -23, 8.6, 7.4, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(10, -27); g.quadraticCurveTo(20, -24, 21, -20.5); g.quadraticCurveTo(17, -16.6, 9, -17); g.fill();
  g.fillStyle = c(C.cream); g.beginPath(); g.moveTo(9, -19.6); g.quadraticCurveTo(16, -18.6, 20.6, -20); g.quadraticCurveTo(17, -16, 9, -16.6); g.fill(); g.fillStyle = c(C.ink); g.beginPath(); g.arc(20.4, -21.4, 1.9, 0, TAU); g.fill();
  if (blink) g.fillRect(8, -24, 4.8, 1.5); else { g.beginPath(); g.ellipse(10.8, -23.8, 1.5, 2.2, 0, 0, TAU); g.fill(); g.strokeStyle = c(C.ink); g.lineWidth = 1.3; g.beginPath(); g.moveTo(8.4, -27.6); g.lineTo(13, -26.4); g.stroke(); } g.restore();
  g.fillStyle = cloth; g.beginPath(); g.ellipse(sx + 2, sy - 3, 10, 4.6, 0.25 + q.l * 0.5, 0, TAU); g.fill();
  // staff and near arm
  const ca = Math.cos(q.a), sa = Math.sin(q.a), tx = q.hx + ca * q.len, ty = q.hy + sa * q.len; g.strokeStyle = c('#5b2b2e'); g.lineWidth = 6.4; g.beginPath(); g.moveTo(q.hx - ca * 20, q.hy - sa * 20); g.lineTo(tx - ca * 5, ty - sa * 5); g.stroke(); g.strokeStyle = c('#b9763f'); g.lineWidth = 3.4; g.stroke();
  g.strokeStyle = c(N.yellow); g.lineWidth = 6.6; g.beginPath(); g.moveTo(tx - ca * 16, ty - sa * 16); g.lineTo(tx - ca * 12, ty - sa * 12); g.stroke();
  g.save(); g.translate(tx, ty); g.rotate(q.a); g.fillStyle = c(N.yellow); g.beginPath(); g.arc(0, 0, 9.5, 0.75, TAU - 0.75); g.arc(4.2, 0, 7, TAU - 1.1, 1.1, true); g.fill(); g.fillStyle = c('#fffbe8'); g.beginPath(); g.arc(3.4, 0, 3.7, 0, TAU); g.fill(); g.restore(); if (!flat) glow(g, tx, ty, 30, '#ffe58a', 0.62);
  g.strokeStyle = c(C.fur); limb(g, sx + 1, sy + 3, q.hx, q.hy, 11, 1, 6); g.fillStyle = c(C.furDark); g.beginPath(); g.arc(q.hx, q.hy, 4.4, 0, TAU); g.fill();
  g.restore();
}

/** The beetle. b.q: pitch (negative = rears up), by (crouch), bx, head (positive = horn down). Local origin: ground under its middle, facing right. */
export function duke(g, b, t, { flat = null, eye = N.yellow, crack = 0, legs = t, kick = 0 } = {}) {
  const q = b.q, c = x => flat || x; g.save(); g.translate(b.x + q.bx * b.fs, b.y); g.scale(b.fs, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  if (b.flip) { g.translate(0, -58); g.rotate(b.flip); g.translate(0, 58); }
  g.translate(-60, 0); g.rotate(q.pitch); g.translate(60, 0);
  const leg = (hx, i, dark) => { if (!dark) g.translate(0, LIFT - q.by); const w = b.gait, s = Math.sin(legs + i * 2.1), up = Math.max(0, Math.cos(legs + i * 2.1)); let fx = hx * 1.36 + (dark ? 9 : hx < 0 ? -9 : 9) + s * 13 * w, fy = -up * 10 * w; if (kick) { fx = hx * 1.2 + Math.sin(t * 0.35 + i) * 12; fy = -8 + Math.cos(t * 0.4 + i * 2) * 8; } if (i === b.paw) { fx += b.pawX; fy -= Math.abs(b.pawX) * 0.25; } const kx = hx + (fx - hx) * 0.72 + (hx < 0 ? -8 : 8), ky = -36 + q.by * 0.8; g.strokeStyle = c(dark ? '#1c0c2c' : '#54306a'); g.lineWidth = dark ? 9 : 10.5; g.beginPath(); g.moveTo(hx, -34 + q.by); g.lineTo(kx, ky); g.stroke(); g.lineWidth = dark ? 6 : 7; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy - 3); g.stroke(); if (!dark) { g.strokeStyle = c('#a878b0'); g.lineWidth = 2.4; g.beginPath(); g.moveTo(hx + (kx - hx) * 0.3, -39 + q.by); g.lineTo(kx, ky - 3.4); g.stroke(); } if (!dark) g.translate(0, q.by - LIFT); };
  leg(-46, 1, true); leg(2, 3, true); leg(44, 5, true);
  g.translate(0, q.by - LIFT);
  // belly
  g.fillStyle = c('#2c1736'); g.beginPath(); g.ellipse(-14, -26, 72, 17, 0, 0, TAU); g.fill();
  // wing case
  const dome = () => { g.beginPath(); g.moveTo(-92, -27); g.bezierCurveTo(-96, -70, -58, -94, -14, -93); g.bezierCurveTo(26, -92, 52, -72, 54, -30); g.quadraticCurveTo(-20, -17, -92, -27); g.closePath(); };
  g.fillStyle = c(N.shell); dome(); g.fill(); if (!flat) {
    g.save(); g.clip(); g.fillStyle = N.shellDark; g.beginPath(); g.moveTo(-100, -46); g.quadraticCurveTo(-30, -24, 60, -52); g.lineTo(60, 0); g.lineTo(-100, 0); g.fill();
    g.strokeStyle = '#17656a'; g.lineWidth = 3; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(-90 + k * 10, -44 - k * 16); g.quadraticCurveTo(-22, -66 - k * 13, 40, -56 - k * 13); g.stroke(); }
    g.fillStyle = N.shellLight; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(-34, -83, 34, 6, -0.22, 0, TAU); g.fill(); g.beginPath(); g.ellipse(14, -85, 9, 4, 0.2, 0, TAU); g.fill(); g.globalAlpha = 1;
    if (crack) { g.strokeStyle = N.hot; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-70, -78); g.lineTo(-56, -62); g.lineTo(-62, -50); g.lineTo(-44, -36); g.moveTo(-56, -62); g.lineTo(-38, -58); g.moveTo(2, -92); g.lineTo(-4, -76); g.lineTo(10, -64); g.lineTo(4, -48); g.moveTo(10, -64); g.lineTo(24, -60); g.stroke(); g.strokeStyle = '#ffc7a6'; g.lineWidth = 1.2; g.stroke(); }
    g.restore(); if (crack) glow(g, -20, -62, 62, N.hot, 0.24 + Math.sin(t * 0.12) * 0.08);
    g.strokeStyle = N.moon; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-86, -58); g.bezierCurveTo(-76, -84, -46, -94, -14, -93); g.bezierCurveTo(6, -93, 24, -87, 35, -78); g.stroke();
  }
  leg(-40, 0); leg(0, 2);
  // chest plate with its small horn
  g.fillStyle = c('#0f4550'); g.beginPath(); g.moveTo(30, -22); g.bezierCurveTo(20, -58, 26, -88, 46, -88); g.bezierCurveTo(70, -86, 82, -60, 76, -26); g.quadraticCurveTo(54, -16, 30, -22); g.fill();
  g.fillStyle = c(N.horn); g.beginPath(); g.moveTo(44, -84); g.quadraticCurveTo(62, -92, 66, -110); g.quadraticCurveTo(76, -88, 62, -76); g.fill();
  if (!flat) { g.strokeStyle = N.shellLight; g.lineWidth = 2.6; g.beginPath(); g.moveTo(32, -72); g.quadraticCurveTo(36, -87, 46, -87); g.stroke(); g.fillStyle = '#1d6e72'; g.beginPath(); g.ellipse(46, -62, 9, 15, 0.1, 0, TAU); g.fill(); }
  leg(44, 4);
  // head and horn
  g.save(); g.translate(58, -42); g.rotate(q.head); g.translate(-58, 42);
  g.fillStyle = c('#c98f58'); g.beginPath(); g.moveTo(72, -52); g.bezierCurveTo(96, -42, 118, -50, 126, -88); g.lineTo(133, -98); g.quadraticCurveTo(135, -88, 137, -84); g.lineTo(147, -88); g.bezierCurveTo(141, -50, 116, -22, 78, -28); g.fill();
  g.fillStyle = c(N.horn); g.beginPath(); g.moveTo(72, -54); g.bezierCurveTo(96, -45, 117, -52, 126, -88); g.lineTo(133, -98); g.quadraticCurveTo(133, -88, 135, -83); g.bezierCurveTo(128, -50, 108, -33, 80, -37); g.fill();
  g.fillStyle = c('#17303f'); g.beginPath(); g.ellipse(76, -37, 21, 19, 0.15, 0, TAU); g.fill(); g.fillStyle = c('#0e2230'); g.beginPath(); g.moveTo(86, -26); g.quadraticCurveTo(103, -26, 101, -14); g.quadraticCurveTo(92, -20, 80, -20); g.fill();
  if (!flat) { g.strokeStyle = '#4c8f96'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(62, -51); g.quadraticCurveTo(72, -58, 84, -53); g.stroke(); }
  if (b.dizzy) { g.strokeStyle = N.cream; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.7 + t * 0.12, r = i * 0.42; g.lineTo(82 + Math.cos(a) * r, -38 + Math.sin(a) * r); } g.stroke(); }
  else { g.fillStyle = c(eye); g.beginPath(); g.ellipse(83, -38, 6, 6.6, 0, 0, TAU); g.fill(); g.fillStyle = c(N.ink); g.beginPath(); g.ellipse(84.6, -37.4, 2.3, 3.6, 0, 0, TAU); g.fill(); g.strokeStyle = c('#0e2230'); g.lineWidth = 5; g.beginPath(); g.moveTo(74, -47); g.lineTo(90, -41); g.stroke(); if (!flat) glow(g, 84, -38, 22, eye, 0.5); }
  g.strokeStyle = c('#0e2230'); g.lineWidth = 3; g.beginPath(); g.moveTo(88, -22); g.quadraticCurveTo(104, -22 + Math.sin(t * 0.1) * 3, 110, -10 + Math.sin(t * 0.1) * 4); g.stroke();
  g.restore(); g.restore();
}
/** Where the beetle is solid, as circles in the same local space as the drawing: [x, y, r, on the head]. */
export const LIFT = 12;
export const SOLID = [[-60, -46, 31, 0], [-32, -53, 39, 0], [4, -53, 39, 0], [34, -48, 34, 0], [54, -50, 26, 0], [77, -38, 20, 1], [97, -40, 9, 1], [113, -48, 9, 1], [126, -62, 8, 1], [133, -78, 7, 1], [136, -90, 5, 1]];
