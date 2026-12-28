// A small looping scene for each game term. The ground is the rule under the term's row, so y = 0 is that line.
// Every scene is a function of the frame number alone: { n: frames in the loop, still: the frame to show without motion, draw(g, t) }.
import { C, beetle, coyote, cactus } from '../src/draw.js';
import { H, W, makePlayer, step } from '../src/engine.js';

const ALL = { coyote: true, buffer: true, variable: true, hitstop: true };
const GROUND = { x: -400, y: 0, w: 1400, h: 400 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => 1 - (1 - clamp(k)) ** 3, lerp = (a, b, k) => a + (b - a) * clamp(k);
const rand = n => { const x = Math.sin(n * 91.7) * 4375.85; return x - Math.floor(x); };

/** Plays the site's real platformer physics and keeps every frame. */
function record({ x = 0, y = -H, vx = 0, vy = 0, ground = true }, solids, input, n, opt = ALL, foes = []) {
  const p = Object.assign(makePlayer(x, y), { vx, vy, ground, air: ground ? 0 : 40, jumped: !ground }), out = [];
  for (let i = 0; i < n; i++) { const ev = step(p, input(p, i), solids, foes, opt); out.push({ p: { ...p }, ev, foes: foes.map(f => ({ ...f })) }); }
  return out;
}
/** Repeats frames so the moment that matters can be seen. */
const slow = (rec, k) => rec.flatMap((r, i) => Array(k(r, i)).fill(r));
const lazy = make => { let v; return () => v ??= make(); };
const at = (list, t) => list[Math.min(list.length - 1, t)];

function block(g, x, y, w, h) { g.fillStyle = C.rock; g.beginPath(); g.roundRect(x, y, w, h + 2, [6, 6, 0, 0]); g.fill(); g.fillStyle = '#f6a35c'; g.fillRect(x, y, w, 6); g.fillStyle = '#ffd08a'; g.fillRect(x, y, w, 2.5); }
function ring(g, x, y, k, col = C.yellow, r = 26) { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.arc(x, y, 6 + ease(k) * r, 0, 7); g.stroke(); g.restore(); }
function key(g, x, y, label, down) { g.save(); g.font = "600 13px 'Be Vietnam Pro',sans-serif"; const w = g.measureText(label).width + 22; g.translate(x - w / 2, y); g.fillStyle = C.ink; g.beginPath(); g.roundRect(0, 4, w, 28, 8); g.fill(); g.fillStyle = down ? C.yellow : C.cream; g.beginPath(); g.roundRect(0, down ? 4 : 0, w, 27, 8); g.fill(); g.fillStyle = C.ink; g.fillText(label, 11, down ? 22 : 18); g.restore(); }
function bits(g, x, y, t, n, col, { speed = 3.4, up = 2.4, life = 26, size = 5 } = {}) { if (t < 0 || t > life) return; for (let i = 0; i < n; i++) { const a = rand(i + 2) * 6.3, v = speed * (0.5 + rand(i + 20)), r = size * (1 - t / life) * (0.6 + rand(i + 9) * 0.8); g.fillStyle = Array.isArray(col) ? col[i % col.length] : col; g.beginPath(); g.arc(x + Math.cos(a) * v * t, Math.min(-r, y + Math.sin(a) * v * t * 0.7 - up * t + 0.13 * t * t), r, 0, 7); g.fill(); } }
function puff(g, x, t, life = 26) { if (t < 0 || t > life) return; const k = t / life; g.fillStyle = C.cream; for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, j = i % 3, r = (5 + j * 1.6) * (1 - k * k); g.globalAlpha = 0.95 * (1 - k * k); g.beginPath(); g.arc(x + s * (8 + ease(k) * (14 + j * 12)), -r * 0.7 - ease(k) * (3 + j * 3), r, 0, 7); g.fill(); } g.globalAlpha = 1; }
const hero = (x, y, o = {}) => ({ x: x - W / 2, y: y - H, vx: 0, vy: 0, face: 1, ground: true, sx: 1, sy: 1, step: 0, t: 0, ...o });
const bug = (x, dead = 0, y = 0) => ({ x, y: y - 14, r: 14, dead });
function whiteBug(g, x, y) { g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 1, y - 5, 15, 20, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x - 12, y - 8, 6, 6, 0, 0, 7); g.fill(); g.beginPath(); for (const i of [-1, 0, 1]) { g.moveTo(x + i * 7, y - 5); g.lineTo(x + i * 9, y); } g.stroke(); }
/** A swipe in front of the coyote; k runs 0 to 1. */
function slash(g, x, y, k, col = C.cream) { if (k <= 0 || k >= 1) return; g.save(); g.translate(x, y); g.fillStyle = col; g.globalAlpha = 1 - k * k; const a = -1.5 + ease(k) * 1.2; g.beginPath(); g.arc(0, 0, 40, a - 0.4, a + 1.5); g.arc(-7, 0, 27, a + 1.4, a - 0.1, true); g.fill(); g.restore(); }

const coyoteTime = lazy(() => {
  const solids = [{ x: -400, y: 0, w: 580, h: 400 }, { x: 318, y: 0, w: 500, h: 400 }], go = opt => record({ x: -34 }, solids, p => ({ right: true, jump: (p.air >= 4 && p.air < 30) || (p.jumped && p.vy < 0) }), 128, opt);
  const pace = (r, i) => (i > 48 && i < 57 ? 6 : 1), a = go(ALL), b = go({ ...ALL, coyote: false });
  return { on: slow(a, pace), off: slow(b, pace), press: slow(a, pace).findIndex(r => r.ev.some(e => e.type === 'coyote')) };
});
const jumpBuffer = lazy(() => {
  const press = (p, i) => ({ jump: (i > 6 && i < 24) || (p.jumped && p.vy > 0 && p.y > -66 && i < 60) || (i >= 42 && i < 64), right: false });
  const a = record({ x: 200 }, [GROUND], press, 110), b = record({ x: 200 }, [GROUND], press, 110, { ...ALL, buffer: false }), pace = (r, i) => (i > 37 && i < 48 ? 5 : 1);
  return { on: slow(a, pace), off: slow(b, pace) };
});
const heights = lazy(() => [4, 40].map(hold => record({ x: 0 }, [GROUND], (p, i) => ({ jump: i > 12 && i < 12 + hold }), 92)));
const stomp = lazy(() => { const go = o => record({ x: 60, vx: 4.2 }, [GROUND], (p, i) => ({ right: i < 60, jump: i > 8 && i < 40 }), 120, o, [{ x: 229, y: -14, r: 14, dead: 0 }]); return slow(go(ALL), r => (r.p.freeze > 0 ? 3 : 1)); });

export const SCENES = {
  'coyote-time': { get n() { return coyoteTime().on.length + 14; }, still: 108, draw(g, t) {
    const { on, off, press } = coyoteTime();
    coyote(g, at(off, t).p, { flat: '#fff', alpha: 0.5 }); coyote(g, at(on, t).p);
    const p = on[press].p; ring(g, p.x + 12, -6, (t - press) / 34); key(g, 232, -150, 'Jump', t >= press && t < press + 22);
  } },
  'jump-buffer': { get n() { return jumpBuffer().on.length; }, still: 100, draw(g, t) {
    const { on, off } = jumpBuffer(), r = at(on, t).p; const land = on.findIndex(r => r.ev.some(e => e.type === 'buffer'));
    coyote(g, { ...at(off, t).p, x: 268 }, { flat: '#fff', alpha: 0.55 }); coyote(g, { ...r, x: 150 });
    key(g, 222, -176, 'Jump', r.held); ring(g, 162, -4, (t - land) / 26);
  } },
  'variable-jump-height': { n: 92, still: 32, draw(g, t) {
    const [tap, hold] = heights(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.setLineDash([2, 7]); g.lineCap = 'round';
    for (const [rec, x] of [[tap, 100], [hold, 270]]) { const top = Math.min(...rec.slice(0, t + 1).map(r => r.p.y)); if (t > 14) { g.beginPath(); g.moveTo(x - 34, top); g.lineTo(x + 58, top); g.stroke(); } }
    g.setLineDash([]); coyote(g, { ...tap[t].p, x: 100 }); coyote(g, { ...hold[t].p, x: 270 }); key(g, 46, -40, 'Tap', t > 12 && t < 17); key(g, 356, -40, 'Hold', t > 12 && t < 50);
  } },
  'wall-jump': { n: 150, still: 58, draw(g, t) {
    block(g, 96, -172, 40, 172); block(g, 304, -172, 40, 172);
    const L = 148, R = 292, hop = 27, i = Math.floor((t - 16) / hop), k = ((t - 16) % hop) / hop, base = j => -j * 37;
    if (t < 16) { coyote(g, hero(L + 34, 0, { face: -1, t, sy: t > 8 ? 0.85 : 1, sx: t > 8 ? 1.12 : 1 })); return; }
    if (i >= 5) return;
    const from = i ? (i % 2 ? L : R) : L + 34, to = i % 2 ? R : L, x = lerp(from, to, k), y = base(i) - 37 * k - Math.sin(k * Math.PI) * 24, d = Math.sign(to - from), cling = k > 0.84;
    if (i && k < 0.5) bits(g, i % 2 ? 138 : 302, base(i) - 10, k * hop, 5, C.cream, { speed: 1.2, up: 0.3, life: 14, size: 5 });
    coyote(g, hero(x, y, { face: d, ground: false, vx: d * 4, vy: cling ? 1 : (k - 0.5) * 12, sx: cling ? 0.86 : 1, sy: cling ? 1.1 : 1, t }));
  } },
  'ledge-grab': { n: 140, still: 56, draw(g, t) {
    block(g, 268, -104, 200, 104); const edge = 268;
    let p;
    if (t < 30) p = hero(lerp(40, 150, t / 30), 0, { vx: 4, step: t * 0.26, t });
    else if (t < 50) { const k = (t - 30) / 20; p = hero(lerp(150, edge - 12, k), -72 * Math.sin(k * 1.72), { ground: false, vx: 4, vy: (k - 0.8) * 12, t }); }
    else if (t < 84) { const s = Math.sin((t - 50) * 0.22) * Math.exp((50 - t) / 16) * 6; p = hero(edge - 12 + s * 0.3, -70 + Math.max(0, 5 - (t - 50)), { ground: false, vy: 0, sy: 1.12, sx: 0.92, t }); }
    else if (t < 104) { const k = ease((t - 84) / 20); p = hero(lerp(edge - 12, edge + 34, (k - 0.4) / 0.6), lerp(-70, -104, k / 0.7), { ground: k > 0.95, vy: -2, t }); }
    else p = hero(edge + 34 + (t - 104) * 4.2, -104, { vx: 4, step: t * 0.26, t });
    coyote(g, p); if (t >= 50 && t < 88) { g.strokeStyle = C.furDark; g.lineWidth = 5; g.lineCap = 'round'; for (const o of [0, 6]) { g.beginPath(); g.moveTo(p.x + 20, p.y + 14); g.lineTo(edge + 3 + o, -102); g.stroke(); } }
    ring(g, edge + 4, -104, (t - 50) / 24);
  } },
  'animation-priority': { n: 130, still: 34, draw(g, t) {
    const a = t - 20, x = 130, commit = clamp(1 - a / 40), dodge = t - 60, k = ease(dodge / 24);
    if (dodge > 0 && dodge < 26) for (let i = 1; i < 4; i++) coyote(g, hero(x + ease((dodge - i * 3) / 24) * 190, 0, { vx: 4, step: t * 0.3, t }), { flat: '#fff', alpha: 0.2 });
    coyote(g, hero(x + (dodge > 0 ? k * 190 : 0) + (a > 0 && a < 12 ? 6 : 0), 0, { t, vx: dodge > 0 && dodge < 20 ? 4 : 0, step: t * 0.3, sx: a > 0 && a < 8 ? 1.16 : dodge > 0 && dodge < 16 ? 1.25 : 1, sy: dodge > 0 && dodge < 16 ? 0.8 : 1 }));
    slash(g, x + 18, -20, a / 16);
    if (a > 0 && commit > 0) { g.fillStyle = C.ink; g.beginPath(); g.roundRect(x - 34, -66, 68, 12, 6); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.roundRect(x - 31, -63, 62 * commit, 6, 3); g.fill(); }
    key(g, 104, -130, 'Attack', t > 18 && t < 30); key(g, 186, -130, 'Dodge', t > 38 && t < 62);
  } },
  cooldown: { n: 150, still: 60, draw(g, t) {
    const half = t % 150, d1 = ease((half - 14) / 16), d2 = ease((half - 114) / 16), x = 70 + d1 * 150 + d2 * 150, ready = half < 14 ? 1 : half < 114 ? clamp((half - 20) / 80) : 0, dash = (half > 14 && half < 28) || (half > 114 && half < 128);
    if (dash) for (let i = 1; i < 4; i++) coyote(g, hero(x - i * 15, 0, { vx: 4, t }), { flat: '#fff', alpha: 0.24 });
    const refuse = half > 54 && half < 66 ? Math.sin(half * 2) * 2 : 0;
    coyote(g, hero(x + refuse, 0, { t, vx: dash ? 4 : 0, step: t * 0.3, sx: dash ? 1.25 : 1, sy: dash ? 0.82 : 1 }));
    g.lineWidth = 7; g.strokeStyle = C.ink; g.beginPath(); g.arc(x, -72, 15, 0, 7); g.stroke(); g.strokeStyle = C.yellow; g.lineWidth = 5; g.beginPath(); g.arc(x, -72, 15, -Math.PI / 2, -Math.PI / 2 + ready * 6.283); g.stroke(); if (ready === 1) { g.fillStyle = C.yellow; g.beginPath(); g.arc(x, -72, 7, 0, 7); g.fill(); }
    key(g, 390, -150, 'Dash', (half > 12 && half < 20) || (half > 52 && half < 64) || (half > 112 && half < 120));
  } },
  hitbox: { n: 110, still: 38, draw(g, t) {
    const a = t - 30, live = a > 2 && a < 16, x = 150, hit = t - 36, off = hit > 0 ? ease(hit / 16) * 26 * (1 - clamp((t - 80) / 24)) : 0;
    coyote(g, hero(x, 0, { t, sx: a > 0 && a < 8 ? 1.14 : 1 })); if (hit > 0 && hit < 8) whiteBug(g, 218 + off, 0); else beetle(g, bug(218 + off), t);
    slash(g, x + 18, -20, a / 16); g.lineWidth = 3; g.setLineDash([7, 5]);
    g.strokeStyle = C.ink; g.strokeRect(198 + off, -31, 38, 31);
    g.setLineDash([]); if (live) { g.fillStyle = 'rgba(255,209,57,.5)'; g.strokeStyle = C.rockDark; g.fillRect(x + 14, -62, 54, 62); g.strokeRect(x + 14, -62, 54, 62); }
  } },
  knockback: { n: 120, still: 44, draw(g, t) {
    const a = t - 24, k = clamp((a - 5) / 34), back = clamp((t - 78) / 36), x = 196 + ease(k) * 130 * (1 - back), y = -Math.sin(k * Math.PI) * 40;
    coyote(g, hero(128, 0, { t, sx: a > 0 && a < 8 ? 1.14 : 1 })); slash(g, 146, -20, a / 16);
    if (k > 0 && k < 1) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 26 - i * 4, y - 6 - i * 8); g.lineTo(x - 46 - i * 6, y * 0.8 - 6 - i * 8); g.stroke(); } }
    g.save(); g.translate(x, y - 10); g.rotate(k < 1 ? Math.sin(k * Math.PI) * 0.7 : 0); beetle(g, { x: 0, y: -4, r: 14 }, back > 0 && back < 1 ? t * 3 : 0); g.restore(); puff(g, 326, a - 38, 20);
  } },
  'mercy-invincibility': { n: 150, still: 57, draw(g, t) {
    const bx = 370 - t * 2.6, hit = t - 50, x = 200 - (hit > 0 ? ease(hit / 12) * 34 : 0), safe = hit > 0 && hit < 76, y = hit > 0 && hit < 16 ? -Math.sin(hit / 16 * Math.PI) * 18 : 0;
    beetle(g, bug(bx), t); if (!safe || hit % 10 < 6) coyote(g, hero(x, y, { t, ground: y === 0 }), { flat: hit > 0 && hit < 5 ? '#fff' : null });
    if (safe) { g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 27, 30, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - hit / 76)); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = i === 2 && hit > 0 ? C.ink : '#d8443c'; const hx = 176 + i * 26, s = i === 2 && hit > 0 && hit < 12 ? 1.3 : 1; g.save(); g.translate(hx, -128); g.scale(s, s); g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-15, -3, -8, -13, 0, -5); g.bezierCurveTo(8, -13, 15, -3, 0, 8); g.fill(); g.restore(); }
  } },
  hitstop: { get n() { return stomp().length; }, still: 62, draw(g, t) {
    const list = stomp(), r = at(list, t), first = list.findIndex(r => r.p.freeze > 0), last = list.findLastIndex(r => r.p.freeze > 0), f = r.foes[0], on = t >= first && t <= last;
    const when = t - first; if (on) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; g.beginPath(); g.moveTo(229 + Math.cos(a) * 34, -26 + Math.sin(a) * 24); g.lineTo(229 + Math.cos(a) * 62, -26 + Math.sin(a) * 46); g.stroke(); } }
    if (!f.dead || on) beetle(g, on ? { ...bug(229 + (when % 4 < 2 ? 2 : -2)), dead: 0 } : bug(f.x), t); else if (t - last < 14) beetle(g, bug(229, 1), 5);
    if (t > last) bits(g, 229, -16, t - last, 10, [C.cactus, '#4fb39a', C.cream]); coyote(g, r.p, { flat: on && when < 5 ? '#fff' : null });
  } },
  'screen-shake': { n: 120, still: 35, draw(g, t) {
    const hit = t - 32, k = hit > 0 ? Math.exp(-hit / 9) : 0; g.translate(Math.sin(hit * 2.1) * 9 * k, Math.cos(hit * 2.7) * 6 * k);
    cactus(g, 372, -3, 1); const y = hit < 0 ? -210 + (t / 32) ** 2 * 178 : -32; g.fillStyle = C.rock; g.beginPath(); g.roundRect(206, y - 28, 72, 60, 18); g.fill(); g.fillStyle = C.rockDark; g.beginPath(); g.roundRect(252, y - 20, 18, 40, 8); g.fill(); g.fillStyle = '#f6a35c'; g.beginPath(); g.roundRect(216, y - 24, 40, 7, 4); g.fill();
    coyote(g, hero(110, hit > 0 && hit < 18 ? -Math.sin(hit / 18 * Math.PI) * 30 : 0, { t, ground: !(hit > 0 && hit < 18), vy: 0 })); puff(g, 242, hit, 30); bits(g, 242, -8, hit, 9, [C.rock, '#f6a35c', C.cream], { life: 30 });
  } },
  'hit-particles': { n: 100, still: 38, draw(g, t) {
    const a = t - 26, wob = a > 3 ? Math.sin(a * 0.7) * Math.exp(-a / 12) * 0.22 : 0; g.save(); g.translate(212, 0); g.rotate(wob); cactus(g, 0, -4, 1.15); g.restore();
    coyote(g, hero(150, 0, { t, sx: a > 0 && a < 8 ? 1.14 : 1 })); slash(g, 168, -22, a / 16); bits(g, 208, -36, a - 3, 15, [C.yellow, C.cream, '#4fb39a', '#ff6f7d'], { speed: 4.4, up: 2.6, life: 34, size: 6 });
  } },
  'hit-flash': { n: 90, still: 32, draw(g, t) {
    const a = t - 24, x = 216; coyote(g, hero(148, 0, { t, sx: a > 0 && a < 8 ? 1.14 : 1 })); g.save(); g.translate(x, 0); g.scale(1.5, 1.5); if (a > 3 && a < 14) whiteBug(g, 0, 0); else beetle(g, bug(0), t); g.restore(); slash(g, 166, -20, a / 16);
  } },
  'landing-dust': { n: 100, still: 45, draw(g, t) {
    const k = clamp((t - 6) / 30), land = t - 36, y = land < 0 ? -210 + k * k * 210 : 0, s = land >= 0 ? Math.exp(-land / 5) : 0; coyote(g, hero(214, y, { t, ground: land >= 0, vy: k * 12, sx: 1 + s * 0.34 - (land < 0 ? k * 0.14 : 0), sy: 1 - s * 0.32 + (land < 0 ? k * 0.14 : 0) })); puff(g, 214, land, 34);
  } },
  'squash-and-stretch': { n: 66, still: 52, draw(g, t) {
    const air = clamp((t - 14) / 38), up = t > 14 && t < 52, y = up ? -Math.sin(air * Math.PI) * 120 : 0, speed = Math.abs(Math.cos(air * Math.PI)); let q = up ? 0.34 * speed ** 2 : 0; if (t <= 14) q = -0.34 * Math.sin(t / 14 * Math.PI * 0.5) ** 2; if (t >= 52) q = -0.42 * Math.exp((52 - t) / 5); if (t > 14 && t < 17) q = 0.1;
    g.save(); g.translate(214, y); g.scale(1.35, 1.35); coyote(g, hero(0, 0, { t, ground: !up, vy: up ? (air - 0.5) * 8 : 0, sx: 1 - q * 0.8, sy: 1 + q })); g.restore();
  } },
  'delta-time': { n: 110, still: 60, draw(g, t) {
    const x = f => -20 + f * 4.6, coarse = Math.floor(t / 11) * 11; g.font = "600 14px 'Be Vietnam Pro',sans-serif"; g.fillStyle = C.ink; g.fillRect(0, -84, 440, 4); g.fillText('60 fps', 8, -140); g.fillText('6 fps', 8, -54);
    coyote(g, hero(x(t), -84, { vx: 4, step: t * 0.26, t })); coyote(g, hero(x(coarse), 0, { vx: 4, step: coarse * 0.26, t: coarse }));
    g.strokeStyle = C.ink; g.lineWidth = 2.5; g.setLineDash([2, 8]); g.lineCap = 'round'; g.beginPath(); g.moveTo(x(coarse) + 12, -78); g.lineTo(x(coarse) + 12, -44); g.stroke(); g.setLineDash([]);
  } },
};

const VW = 440;
/** Draw one frame. The canvas covers the last 16 px of its row, where the ground is, and paints that strip itself so a scene can cut a hole in it. */
export function paint(cv, id, t, bg) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'), k = w / VW, base = h - 16; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(0, base); g.scale(k, k);
  // holes: cover the row's own ground with the row's colour
  g.save(); const cut = id === 'coyote-time' ? [180, 138] : null; if (cut) { g.fillStyle = bg; g.fillRect(cut[0], -0.5, cut[1], 40); g.fillStyle = C.rockDark; g.fillRect(cut[0] - 4, 7 / k, 4, 20); g.fillRect(cut[0] + cut[1], 7 / k, 4, 20); } g.restore();
  SCENES[id].draw(g, t); g.restore();
}
