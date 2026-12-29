// The way home: the cabin leaves its lower half on the ground, climbs, lines up with the orbiter and latches on.
import * as THREE from 'three';
import { clamp, smooth } from './moon.js';
import { DOCK, clock, ease, mix } from './rules.js';
import { CABIN } from './props.js';

const ALT = 430, AHEAD = 175, FROM = 25, FAST = 2.1 / 60, SLOW = 0.42 / 60, PUSH = 1.1 / 60, NOSE = 4.24 - CABIN;
export function orbit(g) {
  const { opt, sfx } = g, o = {}, port = new THREE.Vector3(), v = new THREE.Vector3(), nose = new THREE.Vector3(), rim = new THREE.Vector3(), turn = new THREE.Euler(); let k = 0, n = 0, tries = 0, miss = 0, latched = 0, over = 0, drift = 0; const m = (a, b) => a + (b - a) * g.tall;
  const start = () => ({ rx: 3.1, ry: -1.9, d: FROM });
  /** Lift-off. The cabin becomes free of the lander here. */
  function lift() { k = n = 0; tries = miss = latched = over = drift = 0; Object.assign(o, start(), { vx: 0, vy: 0, v: FAST, tx: 0, ty: 0, give: 0, giveV: 0, thr: 0 }); port.set(g.base.x, g.padY + ALT, -(g.base.s + AHEAD)); const c = g.W.ship.cabin; g.scene.add(c); c.position.set(g.base.x, g.padY + CABIN, -g.base.s); g.W.orb.root.visible = true; g.H.done('home'); place(); }
  function dock(quick) { if (quick) { lift(); k = 1; } n = 0; }
  const f = q => q ** 2.3;
  function place() {
    const c = g.W.ship.cabin, q = f(k), roll = ease(clamp((k - 0.3) / 0.6, 0, 1)), orb = g.W.orb.root; orb.position.copy(port); orb.position.z -= drift; orb.position.z -= o.give * 0.4;
    c.position.set(port.x + o.rx, port.y + o.ry, port.z - drift + o.d + NOSE - o.give); if (k < 1) { c.position.set(mix(g.base.x, c.position.x, q), mix(g.padY + CABIN, c.position.y, q), mix(-g.base.s, c.position.z, k ** 2.8)); } turn.set(-Math.PI / 2 * roll - o.ty * 0.25, -0.4 * (1 - roll), -o.tx * 0.25, 'ZXY'); c.rotation.copy(turn); const s = opt['squash-and-stretch'] ? 1 - o.give * 0.9 : 1; c.scale.set(1, s, 1);
    g.W.fire2.visible = o.thr > 0.03; g.W.fire2.scale.set(1, Math.max(0.05, o.thr), 1);
  }
  function climb(i) {
    n++; g.H.hint('climb', 'jump', 'Space', 'Hold to climb faster'); const on = i.held.jump ? 1 : 0.55; if (i.held.jump && n > 40) g.H.done('climb'); const go = n > 26; if (n === 26) { sfx.play('hit'); g.shake(0.08, 'Bolts blew and the picture stayed still.'); if (opt['landing-dust']) for (let j = 0; j < 22; j++) { const a = j / 22 * 6.28; g.W.dust.fling(g.base.x + Math.cos(a) * 2.4, g.padY + 0.1, g.base.s + Math.sin(a) * 2.4, Math.cos(a) * 0.1, 0.01, Math.sin(a) * 0.1, 0.08, 80); } }
    const want = go ? on : 0; o.thr = opt.easing ? o.thr + (want - o.thr) * 0.1 : want; if (go) k = Math.min(1, k + o.thr / 330); g.W.sheet.set(opt['landing-dust'] && go ? smooth(0.32, 0.05, k) * 0.9 : 0, g.base.x, g.padY, g.base.s); if (go && n % 7 === 0) g.rumble(0.6 * o.thr); g.H.num(`Height ${Math.round(f(k) * ALT)} m`); place(); aimLift(); if (k >= 1) { g.W.sheet.set(0); g.to('dock', { view: 30 }); }
  }
  function aimLift() { const { eye, look } = g.view, c = g.W.ship.cabin.position, a = mix(0.75, 0.14, ease(clamp(k * 1.6, 0, 1))), d = m(9.5, 14) - smooth(0.7, 1, k) * 0.8; eye.set(c.x + Math.sin(a) * d, c.y + mix(0.2, 2.6, smooth(0, 0.5, k)), c.z + Math.cos(a) * d); const under = g.moon.solid(eye.x, -eye.z) + 0.7; if (eye.y < under) eye.y = under; look.set(c.x - Math.sin(a) * 3, c.y + mix(0.6, -0.6, smooth(0, 0.6, k)), c.z - 8); Object.assign(g.view, { fov: m(52, 66), sx: m(-50, 0), dy: m(0, -70) }); }

  function step(i) {
    n++; drift += 0.045; o.giveV += -o.give * 0.09 - o.giveV * 0.24; o.give += o.giveV; o.thr *= 0.9; if (latched) return after(i); if (miss) return again();
    const help = clamp((tries - 1) * 0.3, 0, 0.8), wob = opt.easing ? 0.0011 : 0.0011, wx = i.x * PUSH + Math.sin(n * 0.017 + 1) * wob - o.rx * help * 0.02, wy = i.y * PUSH + Math.cos(n * 0.021) * wob - o.ry * help * 0.02;
    o.vx = opt.easing ? o.vx + (wx - o.vx) * 0.07 : o.vx + clamp(wx - o.vx, -0.0005, 0.0005); o.vy = opt.easing ? o.vy + (wy - o.vy) * 0.07 : o.vy + clamp(wy - o.vy, -0.0005, 0.0005); o.rx = clamp(o.rx + o.vx, -5, 5); o.ry = clamp(o.ry + o.vy, -4, 4); o.tx = g.follow(o.tx, i.x, 0.12, 0.06); o.ty = g.follow(o.ty, i.y, 0.12, 0.06);
    const want = i.held.jump ? SLOW : FAST; o.v = opt.easing ? o.v + (want - o.v) * 0.045 : o.v + clamp(want - o.v, -0.0006, 0.0006); o.d -= o.v; const off = Math.hypot(o.rx, o.ry), speed = o.v * 60;
    if (n > 20) g.H.hint('line', '', g.H.coarse ? '' : '← ↑ ↓ →', 'Steer the rings together'); if (n > 90 && off < 1.6) g.H.done('line'); if (o.d < 13) g.H.hint('brake', 'jump', 'Space', 'Hold to brake'); if (i.held.jump && o.d < 14 && o.v < 0.02) g.H.done('brake'); if (Math.hypot(i.x, i.y) > 0.5 && n % 12 === 0) g.rumble(0.12);
    g.H.num(`Closing ${speed.toFixed(1)} m/s`, `Off centre ${off.toFixed(1)} m`); if (o.d <= 0) meet(off, speed); place(); aim();
  }
  function meet(off, speed) {
    const area = opt.hitbox ? DOCK.wide : DOCK.exact;
    if (off <= area && speed <= DOCK.fast) {
      o.d = 0; o.v = o.vx = o.vy = 0; latched = 1; sfx.play('latch'); if (opt.hitstop) g.freeze(7); g.shake(0.06, 'Two ships met and the picture stayed still.'); if (opt['squash-and-stretch']) o.giveV = 0.022; g.W.orb.lamp.color.set('#7fe8b0'); g.W.orb.glow.material.color.set('#7fe8b0'); g.H.quiet(); g.H.num(null);
      if (opt.hitbox && off > DOCK.exact) g.speak('hitbox', `${off.toFixed(2)} m off centre. The latches reach ${DOCK.wide} m.`); else g.speak('hitstop', opt.hitstop ? 'The picture held for 7 frames as the latches closed.' : 'The latches closed and nothing held.'); return; }
    tries++; g.retries++; sfx.play('no'); if (off <= area) { miss = 1; o.kind = 'fast'; g.say(`Too fast: ${speed.toFixed(1)} m/s. Brake to under ${DOCK.fast}.`, 150); g.shake(0.08, 'Bumped the port and the picture stayed still.'); } else { miss = 1; o.kind = 'wide'; g.say('Drifted past. Coming round again.', 150); if (!opt.hitbox && off <= DOCK.wide) g.speak('hitbox', `${off.toFixed(2)} m off centre. The port only takes ${DOCK.exact} m.`, false); } o.from = { rx: o.rx, ry: o.ry };
  }
  /** Past the port or bounced off it, then back in line, in a second and a half. */
  function again() {
    miss++; const l = Math.hypot(o.from.rx, o.from.ry) || 1, ux = o.from.rx / l, uy = o.from.ry / l, a = ease(Math.min(1, miss / 42)), b = ease(clamp((miss - 40) / 48, 0, 1)); if (o.kind === 'wide') { o.rx = mix(mix(o.from.rx, ux * 3.1, a), ux * 1.7, b); o.ry = mix(mix(o.from.ry, uy * 3.1, a), uy * 1.3, b); o.d = mix(-3.2 * a, 13, b); } else { o.d = 12 * ease(Math.min(1, miss / 80)); o.rx = mix(o.from.rx, o.from.rx + 0.9, a); }
    if (miss >= (o.kind === 'wide' ? 88 : 80)) { miss = 0; o.v = FAST * 0.6; o.vx = o.vy = 0; } place(); aim();
  }
  function after() { latched++; const e = clamp((latched - 46) / 200, 0, 1); over = ease(e); if (latched === 60) sfx.play('win'); if (latched === 170) { g.win(); g.H.ending(`Home in ${clock(g.time)}, ${g.falls === 0 ? 'no falls' : g.falls === 1 ? 'one fall' : `${g.falls} falls`}`); } place(); aim(); if (over) { const { eye, look } = g.view, q = g.W.orb.root.position; v.set(q.x + m(6.5, 4) + latched * 0.0012, q.y - m(3, 4), q.z + m(16, 24)); eye.lerp(v, over); v.set(q.x + m(0.4, 0), q.y - m(2.1, 1.8), q.z - 6); look.lerp(v, over); g.view.fov = mix(g.view.fov, m(46, 62), over); } }
  function aim() { const { eye, look } = g.view, c = g.W.ship.cabin.position, q = g.W.orb.root.position, d = m(8.2, 12); eye.set(c.x * 0.72 + q.x * 0.28 + m(4.6, 1.6), c.y * 0.72 + q.y * 0.28 + m(1.9, 3), c.z + d); look.set(mix(c.x, q.x, 0.55), mix(c.y, q.y, 0.55) + m(0.5, -0.8), q.z - 2); Object.assign(g.view, { fov: m(52, 64), sx: 0, dy: m(16, 54) * (1 - over) }); }
  function draw(camera) { if (g.phase !== 'dock' || latched || miss) { g.H.sight(null); return; } const q = g.W.orb.root.position; nose.set(q.x + o.rx, q.y + o.ry, q.z); rim.set(q.x + (opt.hitbox ? DOCK.wide : DOCK.exact), q.y, q.z); const ok = Math.hypot(o.rx, o.ry) <= (opt.hitbox ? DOCK.wide : DOCK.exact); g.H.sight({ port: q, rim, nose, ok }, camera); }
  function bot(i) { if (g.phase === 'lift') { i.held.jump = true; return; } if (latched || miss) return; const s = 0.9; i.x = clamp(-o.rx * s - o.vx * 40, -1, 1); i.y = clamp(-o.ry * s - o.vy * 40, -1, 1); i.held.jump = o.d < 7.5; }
  function reset() { const s = g.W.ship; s.root.add(s.cabin); s.cabin.position.set(0, CABIN, 0); s.cabin.rotation.set(0, 0, 0); s.cabin.scale.set(1, 1, 1); g.W.orb.root.visible = false; g.W.fire2.visible = false; g.W.orb.lamp.color.set('#ffb45a'); g.W.orb.glow.material.color.set('#ffb45a'); latched = miss = over = 0; k = 0; }
  return { o, lift, dock, climb, step, draw, bot, reset, aim, aimLift, get k() { return k; }, get latched() { return latched; }, get at() { return g.W.ship.cabin.position; } };
}
