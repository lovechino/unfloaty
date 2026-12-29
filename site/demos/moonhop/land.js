// Coming down: gravity pulls, one button pushes back, the stick slides the lander over the ground.
import { PAD, clamp, smooth } from './moon.js';
import { EASE, G, TOUCH, ease, mix } from './rules.js';
import { U } from './ground.js';

const UP = G * 2.7, SLIDE = 5 / 60, TOP = 74, START = [-9, -27], INTRO = 146;
export function land(g) {
  const { opt, sfx } = g, l = {}, cam = {}; let intro = 0, done = 0, up = 0, tries = 0, from = 0, high = 0, warned = false; const ground = (x, s) => g.moon.solid(x, s);
  function enter({ quick = false } = {}) {
    Object.assign(l, { x: PAD.x + START[0], s: PAD.s + START[1], y: g.padY + TOP, vx: 0, vs: 0.02, vy: -0.05, tx: 0, ts: 0, thr: 0, c: 0, cv: 0, slid: 0, burnt: 0, blew: 0, told: 0 }); intro = quick || g.reduced() ? 0 : 1; done = up = 0; warned = false; Object.assign(cam, { x: l.x, y: l.y, s: l.s }); tries = 0; g.W.ship.sink(0); g.landed = false; ship(); aim();
  }
  /** Fast enough to be safe at height h. */
  const safe = h => Math.sqrt((1.3 / 60) ** 2 + 2 * (UP - G) * 0.5 * Math.max(0, h - 1));
  function step(i) {
    if (intro) { if (intro > 18 && (i.x || i.y || i.pressed.jump)) intro = Math.max(intro, INTRO - 24); if (++intro >= INTRO) intro = 0; aim(); return; }
    const h = l.y - ground(l.x, l.s); if (done) return down(); if (up) return again(); if (h > 1) g.H.hint('thrust', 'jump', 'Space', g.H.coarse ? 'Hold Thrust to slow down' : 'Hold to slow down'); if (g.H.seen('thrust')) g.H.hint('slide', '', g.H.coarse ? '' : '← ↑ ↓ →', 'Slide over to the lights');
    // engine: eased in and out, or all at once
    let on = i.held.jump ? 1 : 0; if (on && l.burnt++ > 14) g.H.done('thrust'); if (Math.hypot(i.x, i.y) > 0.4 && ++l.slid > 30) g.H.done('slide'); const help = Math.min(1, Math.max(0, tries - 1) * 0.4); if (help && !on && -l.vy > safe(h) * 1.05) on = help;
    l.thr = opt.easing ? l.thr + (on - l.thr) * EASE.engine : on; l.vy += l.thr * UP - G;
    const wx = clamp(i.x + help * clamp((PAD.x - l.x) * 0.12, -0.5, 0.5), -1, 1) * SLIDE, ws = clamp(i.y + help * clamp((PAD.s - l.s) * 0.12, -0.5, 0.5), -1, 1) * SLIDE, ax = opt.easing ? (wx - l.vx) * 0.035 : clamp(wx - l.vx, -0.0013, 0.0013), as = opt.easing ? (ws - l.vs) * 0.035 : clamp(ws - l.vs, -0.0013, 0.0013); l.vx += ax; l.vs += as;
    const lean = (v, to) => opt.easing ? v + (to - v) * EASE.tilt : v + clamp(to - v, -0.012, 0.012); l.tx = lean(l.tx, clamp(ax * 150, -0.34, 0.34)); l.ts = lean(l.ts, clamp(as * 150, -0.34, 0.34)); l.x = clamp(l.x + l.vx, PAD.x - 48, PAD.x + 26); l.s = clamp(l.s + l.vs, PAD.s - 60, PAD.s + 60); l.y = Math.min(l.y + l.vy, g.padY + TOP + 12); if (l.y >= g.padY + TOP + 12) l.vy = Math.min(l.vy, 0);
    if (l.thr > 0.3 && g.t % 7 === 0) g.rumble(0.55 * l.thr); if (!warned && h < 45 && -l.vy > safe(h) * 1.15) { warned = true; g.say('Too fast. Hold to slow down.'); }
    if (l.thr > 0.95 && !l.told) { l.told = 1; g.speak('easing', opt.easing ? 'The engine took 18 frames to reach full power.' : 'The engine went from nothing to full in one frame.'); } blow(h); g.H.num(`Height ${Math.max(0, h).toFixed(h < 10 ? 1 : 0)} m`, `Falling ${Math.max(0, -l.vy * 60).toFixed(1)} m/s`); if (l.y <= ground(l.x, l.s)) touch(); ship(); aim();
  }
  function blow(h) { const k = smooth(13, 1.5, h) * l.thr; g.W.sheet.set(opt['landing-dust'] ? k : 0, l.x, ground(l.x, l.s), l.s); if (k > 0.35 && opt['landing-dust'] && g.t % 5 === 0) { const a = Math.random() * 6.28; g.W.dust.fling(l.x + Math.cos(a) * 2, ground(l.x, l.s) + 0.1, l.s + Math.sin(a) * 2, Math.cos(a) * 0.11, 0.009, Math.sin(a) * 0.11, 0.05 + Math.random() * 0.05, 60); } if (k > 0.6 && !l.blew) { l.blew = 1; g.speak('landing-dust', opt['landing-dust'] ? 'Dust leaves flat and straight, with no air to lift it.' : 'The engine is just above the ground and the dust lies still.'); } }
  function touch() {
    const v = -l.vy * 60, slide = Math.hypot(l.vx, l.vs) * 60, tip = Math.hypot(l.tx, l.ts), off = Math.hypot(l.x - PAD.x, l.s - PAD.s); l.y = ground(l.x, l.s); const why = v > TOUCH.hard ? `Too fast: ${v.toFixed(1)} m/s. Stay under ${TOUCH.hard}.` : off > PAD.r ? `Missed the pad by ${(off - PAD.r).toFixed(1)} m.` : slide > TOUCH.slide ? `Still sliding at ${slide.toFixed(1)} m/s.` : tip > TOUCH.tip ? 'Tipped over too far.' : '';
    if (opt['squash-and-stretch']) l.cv = Math.min(0.06, 0.012 + v * 0.012); sfx.play('land');
    if (why) { tries++; g.retries++; g.say(why, 150); g.shake(0.16, 'That was a crash and the picture stayed still.'); if (opt.hitstop) g.freeze(6); sfx.play('hurt'); up = 1; from = l.y; high = tries > 1 ? 46 : 58; burst(12); l.from = [l.x, l.s, l.tx, l.ts]; return; }
    if (v > TOUCH.soft) { g.shake(0.07, 'A firm touchdown and the picture stayed still.'); if (opt.hitstop) g.freeze(3); } l.soft = v; done = 1; l.thr = 0; burst(8); g.speak('squash-and-stretch', opt['squash-and-stretch'] ? 'The legs gave on touchdown, then pushed back.' : `Down at ${v.toFixed(1)} m/s on legs like iron.`); g.H.quiet(); g.H.num(null);
  }
  function burst(n) { if (opt['landing-dust']) for (let k = 0; k < n; k++) { const a = k / n * 6.28 + Math.random() * 0.4, q = 0.03 + Math.random() * 0.05; g.W.dust.fling(l.x + Math.cos(a) * 2.8, l.y + 0.06, l.s + Math.sin(a) * 2.8, Math.cos(a) * q, 0.008 + Math.random() * 0.01, Math.sin(a) * q, 0.09 + Math.random() * 0.1, 80); } }
  function legs() { l.cv += -l.c * 0.028 - l.cv * 0.13; l.c = clamp(l.c + l.cv, -0.03, 0.3); if (!opt['squash-and-stretch']) l.c = l.cv = 0; }
  /** Thrown back up, upright and still, in under a second and a half. */
  function again() { legs(); const k = ease(Math.min(1, ++up / 80)); l.y = mix(from, g.padY + high, k); l.x = mix(l.from[0], PAD.x - 5, k); l.s = mix(l.from[1], PAD.s - 15, k); l.tx = l.from[2] * (1 - k); l.ts = l.from[3] * (1 - k); l.thr = up < 60 ? 1 : 0.4; blow(l.y - from); if (up >= 80) { up = 0; l.vx = l.vs = 0; l.vy = -0.03; warned = false; l.blew = l.told = 0; } ship(); aim(); }
  function down() { legs(); l.vx = l.vs = 0; l.tx *= 0.8; l.ts *= 0.8; l.thr = 0; blow(0); ship(); aim(); if (++done === 58) { settle(); g.to('foot', { x: g.base.x - 0.9, s: g.base.s - 2.1, y: g.padY + 1.9, yaw: -0.4, vx: -0.022, vs: -0.013, air: true, view: 0 }); g.landedOnce = true; } }
  function settle(x = l.x, s = l.s) { g.base = { x, s }; g.landed = true; l.x = x; l.s = s; l.y = ground(x, s); l.tx = l.ts = l.thr = l.c = 0; g.W.sheet.set(0); ship(); }
  function ship() { const o = g.W.ship; o.root.position.set(l.x, l.y, -l.s); o.root.rotation.set(-l.ts, -0.4, -l.tx, 'XZY'); o.sink(l.c); g.W.fire.visible = l.thr > 0.03; g.W.fire.scale.set(1, Math.max(0.05, l.thr) * (0.92 + 0.08 * Math.sin(g.t * 2.1)), 1); }

  function aim() {
    const { eye, look } = g.view, m = (a, b) => a + (b - a) * g.tall, h = l.y - g.padY, f = g.follow; cam.x = f(cam.x, l.x + l.vx * 8, 0.1, 0.1); cam.y = f(cam.y, l.y, 0.16, 0.3); cam.s = f(cam.s, l.s + l.vs * 8, 0.1, 0.1); const far = smooth(4, 40, h), dist = m(12.5, 17) + far * 3, high = m(3.6, 5) + far * 17, flat = m(0.1, 0.24), dip = flat + (Math.atan2(high, dist) + m(0.12, 0.2) - flat) * smooth(4, 26, h); // from up there: the lander, and the pad below it
    eye.set(cam.x - (PAD.x - cam.x) * 0.12, cam.y + high, -(cam.s - dist)); const under = ground(eye.x, -eye.z) + 1; if (eye.y < under) eye.y = under; look.set(eye.x + clamp((PAD.x - cam.x) * 0.02, -0.2, 0.2) * m(10, 3), eye.y - Math.sin(dip) * 10, eye.z - Math.cos(dip) * 10); let fov = m(50, 62), sx = 0, dy = m(0, -90);
    if (intro) { // from high up, the whole ring in view, down to the lander. The distance shrinks by the same factor each frame.
      const k = ease(clamp((intro - 1) / (INTRO - 4), 0, 1)), n = m(760, 1250), px = l.x, py = l.y + 1, pz = -l.s, ex = eye.x - px, ey = eye.y - py, ez = eye.z - pz, d0 = Math.hypot(ex, ey, ez), d = n * Math.pow(d0 / n, k), a0 = Math.asin(ey / d0), a = 1.3 + (a0 - 1.3) * ease(clamp(k * 1.3 - 0.3, 0, 1)), q = Math.pow(1 - k, 2.2), yaw = -0.5 * (1 - k), cx = px + (-69 - px) * q, cy = py * (1 - q), cz = pz + (-87 - pz) * q;
      const lx = look.x, ly = look.y, lz = look.z; eye.set(cx - Math.sin(yaw) * Math.cos(a) * d + ex * k * (1 - Math.abs(Math.cos(yaw))), cy + Math.sin(a) * d, cz + Math.cos(yaw) * Math.cos(a) * d); look.set(mix(cx, lx, k ** 3), mix(cy, ly, k ** 3), mix(cz, lz, k ** 3)); }
    Object.assign(g.view, { fov, sx, dy });
  }
  /** A thin circle on the ground under the lander shows where it would come down. */
  function draw() { if (done || intro || g.phase !== 'land') return false; const u = U.uPing.value, h = l.y - ground(l.x, l.s), ok = Math.hypot(l.x - PAD.x, l.s - PAD.s) < PAD.r - 0.3; u.set(l.x, -l.s, 1.9 + Math.min(1.6, h * 0.02), 0.55); ok ? U.uPingC.value.set(0.25, 1.1, 0.55, 0.16 + h * 0.012) : U.uPingC.value.set(1.2, 0.72, 0.2, 0.16 + h * 0.012); return true; }
  function bot(i) { const h = l.y - ground(l.x, l.s), hand = window.__moonHand ? 0.8 : 1; i.held.jump = -l.vy > safe(h) * 0.86 * hand; i.x = clamp((PAD.x - l.x) * 0.09 - l.vx * 5, -1, 1); i.y = clamp((PAD.s - l.s) * 0.09 - l.vs * 5, -1, 1); }
  return { l, enter, step, draw, bot, settle, aim, get intro() { return intro; }, get busy() { return !!(done || up || intro); } };
}
