import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import { fit } from '../../src/draw.js';
import { scenery, arena, fighter, duke, glow, SOLID, LIFT, N } from './art.js';

// Every number is per 1/60 s step, in world units (one unit is about one CSS pixel on a phone).
const HALF = 400, HP = 40, HEARTS = 5, GRAV = 0.58, JUMP = 12.4, RUN = 4.3, STAFF = 72, TIP = 9;
const WIND = 9, CUT = 5, REST = 12, SWING = WIND + CUT + REST;       // animation priority: a swing is 26 frames
const DASH = 16, DASH_V = 10.5, COOL = 54, MERCY = 75, STOP = 5, STOP_LAST = 12, STUN = 18;
const BOX = 40;                                                       // hitbox off: one box by the paws
const FRAME = [-108, -156, 150, 0];                                   // hitbox off: the beetle's whole picture frame
const ARC = [[-2.55, 0.52], [2.72, -1.5]];                            // overhead cut, then the rising cut
const TIMES = [{ chargeW: 50, tossW: 38, slamW: 46, charge: 10, wave: 6.6, stun: 105, rest: 40, wait: 46 }, { chargeW: 33, tossW: 25, slamW: 31, charge: 13, wave: 8.6, stun: 80, rest: 27, wait: 20 }];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), out3 = k => 1 - (1 - k) ** 3, near = (v, to, by) => v < to ? Math.min(to, v + by) : Math.max(to, v - by);
const POSE = {
  idle: { c: 2, l: 0.1, h: 0, hx: 13, hy: -28, a: -0.95, fx: 9, fy: 0, bx: -11, by: 0, r: 0 }, wind0: { c: 6, l: -0.3, h: 0.1, hx: -7, hy: -44, a: -2.55, fx: 5, fy: 0, bx: -14, by: 0, r: 0 }, wind1: { c: 9, l: 0.32, h: -0.2, hx: -8, hy: -25, a: 2.72, fx: 10, fy: 0, bx: -14, by: 0, r: 0 },
  up: { c: -1, l: 0.2, h: -0.15, hx: 12, hy: -34, a: -0.5, fx: 9, fy: -9, bx: -13, by: -1, r: 0 }, down: { c: 0, l: 0.02, h: 0.12, hx: 13, hy: -38, a: -1.2, fx: 10, fy: -3, bx: -12, by: -7, r: 0 }, dash: { c: 9, l: 1, h: -0.55, hx: -4, hy: -21, a: 2.95, fx: 5, fy: -1, bx: -30, by: -7, r: 0 },
  hurt: { c: 3, l: -0.55, h: -0.35, hx: 3, hy: -40, a: -1.9, fx: 13, fy: -5, bx: -8, by: 0, r: -0.15 }, out: { c: 6, l: -0.1, h: -0.2, hx: 9, hy: -22, a: 0.1, fx: 10, fy: -4, bx: 0, by: -1, r: -1.45 }, win: { c: 0, l: -0.08, h: -0.25, hx: 9, hy: -56, a: -1.45, fx: 9, fy: 0, bx: -10, by: 0, r: 0 }, run: { c: 3, l: 0.38, h: -0.1, hx: 3, hy: -25, a: 2.8, fx: 0, fy: 0, bx: 0, by: 0, r: 0 },
};
const KEYS = Object.keys(POSE.idle), staffLen = (hy, a, air) => { const s = Math.sin(a); return s > 0.05 && !air ? Math.min(STAFF, (-hy - 4) / s) : STAFF; }; // sweeping past the ground, the staff turns toward the viewer
const time = f => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, '0')}`;

runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  let p, b, waves, parts = [], trail = [], ghosts = [], t = 0, clock = 0, best = 0, cap = 1.5, slow = 0, drawn = 0, air = 0, live = null, freeze = 0, shake = 0, seed, chip, over, boxes = 0, boxWhat = 0, camX = 0, camZ = 0, shift = null, playing = false, brain = 0, last = [];
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const solid = SOLID.map(() => ({ x: 0, y: 0, r: 0 }));

  function reset() {
    seed = 20261; clock = t = 0; freeze = 0; waves = []; trail = []; ghosts = []; over = 0; chip = HP; boxes = 0; shake = 0; last = ['', ''];
    p = { x: -215, y: 0, vx: 0, vy: 0, face: 1, ground: true, sx: 1, sy: 1, hearts: HEARTS, state: 'free', n: 0, kind: 1, hit: false, cd: 0, mercy: 0, told: false, queue: null, queueAge: 0, step: 0, restarts: 0, chain: 0, chainFrames: 0, dashEnd: -99, dashDir: 1, burst: 0, burstAt: 0, burstLast: -99, landed: 0, falls: 0, q: { ...POSE.idle, len: STAFF }, readyPop: 0 };
    b = { x: 175, y: 0, face: -1, fs: -1, hp: HP, state: 'walk', n: 0, wait: 40, phase: 0, q: { pitch: 0, by: 0, bx: 0, head: 0 }, gait: 0, legs: 0, flip: 0, jolt: 0, white: 0, paw: -1, pawX: 0, dizzy: false, turn: 0 };
    place(); hud('time', playing ? '0:00' : null); hud('best', best && playing ? `Best ${time(best)}` : null);
  }

  // ---- particles are only decoration, so they may use Math.random
  const spark = (x, y, n, color, power, kind = 0, up = 0) => { for (let i = 0; i < n && parts.length < 170; i++) { const a = Math.random() * 6.3, v = power * (0.35 + Math.random() * 0.75); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (kind ? 1 : 0.55) - up, r: 2.5 + Math.random() * 5, life: 1, fade: kind ? 0.045 : 0.032, color, kind }); } };
  const dust = (x, n, power = 2.6) => spark(x, -3, n, '#a87393', power, 0, 1);

  // ---- shapes
  function place() { // put the beetle's solid circles where the drawing is
    const q = b.q, cp = Math.cos(q.pitch), sp = Math.sin(q.pitch), ch = Math.cos(q.head), sh = Math.sin(q.head);
    for (let i = 0; i < SOLID.length; i++) { let [x, y, r, head] = SOLID[i]; if (head) { const dx = x - 58, dy = y + 42; x = 58 + dx * ch - dy * sh; y = -42 + dx * sh + dy * ch; } y += q.by - LIFT; const dx = x + 60; x = -60 + dx * cp - y * sp; y = dx * sp + y * cp; solid[i].x = b.x + (x + q.bx) * b.fs; solid[i].y = b.y + y; solid[i].r = r; }
  }
  /** Gap between the coyote's body and the drawn beetle; negative while they touch. */
  function gap() { let m = 1e9; for (const c of solid) { const dx = Math.max(p.x - 13 - c.x, 0, c.x - p.x - 13), dy = Math.max(p.y - 52 - c.y, 0, c.y - p.y + 2); m = Math.min(m, Math.hypot(dx, dy) - c.r); } return m; }
  const inFrame = () => { const l = b.x + (b.fs < 0 ? -FRAME[2] : FRAME[0]), r = b.x + (b.fs < 0 ? -FRAME[0] : FRAME[2]); return p.x + 13 > l && p.x - 13 < r && p.y > FRAME[1] && p.y - 52 < 0; };
  const arcAt = k => { const [a0, a1] = ARC[p.kind]; return a0 + (a1 - a0) * (1 - (1 - k) ** 1.5); };
  const handAt = a => [4 + Math.cos(a) * 15, -35 + Math.sin(a) * 13];
  /** The staff as it is drawn, swept from the last frame to this one. Returns where it touches the beetle. */
  function sweep(k0, k1) {
    for (let i = 1; i <= 4; i++) {
      const a = arcAt(k0 + (k1 - k0) * i / 4), [hx, hy] = handAt(a), len = staffLen(hy, a, !p.ground), x0 = p.x + hx * p.face, y0 = p.y + hy, x1 = x0 + Math.cos(a) * len * p.face, y1 = y0 + Math.sin(a) * len; let far = null, fd = -1;
      for (const c of solid) { const dx = x1 - x0, dy = y1 - y0, u = clamp(((c.x - x0) * dx + (c.y - y0) * dy) / (dx * dx + dy * dy), 0, 1), px = x0 + dx * u, py = y0 + dy * u; if (Math.hypot(c.x - px, c.y - py) < c.r + TIP && u > fd) { fd = u; far = { x: px, y: py }; } }
      if (far) return far;
    }
    return null;
  }
  const pawBox = () => ({ x: p.face > 0 ? p.x + 12 : p.x - 12 - BOX, y: p.y - 42 });
  function boxTouch() { const q = pawBox(); for (const c of solid) if (Math.hypot(c.x - clamp(c.x, q.x, q.x + BOX), c.y - clamp(c.y, q.y, q.y + BOX)) < c.r) return { x: p.x + p.face * (12 + BOX), y: p.y - 24 }; return null; }

  // ---- the coyote
  const cooling = () => opt.cooldown && p.cd > 0;
  function swing() {
    if (p.state === 'swing' && p.n < WIND) p.restarts++; else { p.kind = p.landed && t - p.landed < 60 || p.state === 'swing' ? 1 - p.kind : 0; p.restarts = 0; }
    if (p.restarts >= 2) say('animation-priority', `${p.restarts + 1} presses, 0 swings. Each one started again before frame ${WIND + 1}, where it cuts.`, false);
    p.state = 'swing'; p.n = 0; p.hit = false; p.touched = null; if (p.x !== b.x && !p.steer) p.face = b.x > p.x ? 1 : -1;
  }
  function dash(dir) {
    p.chain = t - p.dashEnd <= 8 ? p.chain + 1 : 1; if (p.chain === 1) p.chainFrames = 0;
    p.state = 'dash'; p.n = 0; p.dashDir = p.face = dir || p.face; p.cd = COOL; p.vy = Math.min(p.vy, 0) * 0.3; sfx.play('swing'); if (p.ground) dust(p.x - p.face * 12, 7);
  }
  /** Try one press now. Returns true once it has been used. */
  function act(k) {
    if (p.state === 'hurt' || p.state === 'out' || p.state === 'dash' || over) return false;
    if (p.state === 'swing' && opt['animation-priority']) return false;                        // committed: the press waits
    if (k === 'hit') { swing(); return true; }
    if (k === 'dash') { if (cooling()) return false; dash(p.steer); return true; }
    if (!p.ground) return false;
    p.state = 'free'; p.vy = -JUMP; p.ground = false; p.sx = 0.78; p.sy = 1.24; sfx.play('jump'); dust(p.x, 5); return true;
  }
  function hurt(away, power, up, why) {
    if (p.state === 'dash' || p.state === 'out' || p.mercy > 0 || over) { if (p.mercy > 0 && MERCY - p.mercy > 14 && !p.told && p.state !== 'dash') { p.told = true; say('mercy-invincibility', `Touched again after ${MERCY - p.mercy} frames. It did not count: ${p.mercy} frames of blinking left.`); } return; }
    const again = t - p.burstLast < 10; if (!again) { p.burst = 0; p.burstAt = t; } p.burst++; p.burstLast = t; p.hearts--; p.told = false;
    p.state = 'hurt'; p.n = 0; p.queue = null; p.face = -away || p.face; p.vx = away * power; p.vy = -up; p.ground = false; p.sx = 1.2; p.sy = 0.84;
    if (opt['mercy-invincibility']) p.mercy = MERCY;
    if (!again) { sfx.play('hurt'); if (!reduced()) shake = Math.max(shake, 8); spark(p.x, p.y - 30, 12, N.hot, 6, 1); if (opt.hitstop) freeze = Math.max(freeze, STOP); }
    if (why === 'frame') { boxes = 60; boxWhat = 2; say('hitbox', `Hurt from ${Math.round(gap())} px away. The box is the whole picture, not the beetle.`, false); }
    if (p.hearts <= 0) { p.state = 'out'; p.n = 0; p.falls++; p.mercy = 0; sfx.play('fall'); if (p.burst > 1) say('mercy-invincibility', `One touch took ${p.burst} hearts in ${t - p.burstAt + 1} frames.`, false); }
  }
  function land(at) { // the staff connects
    p.hit = true; p.landed = t; b.hp = Math.max(0, b.hp - 1); b.white = 3; b.jolt = 9 * p.face; const lastBlow = b.hp === 0; sfx.play('hit'); spark(at.x, at.y, lastBlow ? 34 : 13, N.yellow, lastBlow ? 12 : 8, 1); spark(at.x, at.y, 5, N.shellLight, 5, 0, 1.5);
    parts.push({ x: at.x, y: at.y, vx: 0, vy: 0, r: lastBlow ? 74 : 46, life: 1, fade: 0.13, color: '#fffbe8', kind: 2, a: p.kind ? 0.6 : -0.5 }); if (!reduced()) shake = Math.max(shake, opt.hitstop ? 6 : 2.5);
    if (opt.hitstop) freeze = Math.max(freeze, lastBlow ? STOP_LAST : STOP);
    const reach = Math.abs(at.x - p.x); b.count = (b.count ?? 0) + 1;
    if (!opt.hitstop) say('hitstop', 'The staff went straight through. Nothing stopped, not even for one frame.', false);
    else if (b.count % 3 === 1 || !opt.hitbox) say('hitstop', `Contact. Everything held still for ${lastBlow ? STOP_LAST : STOP} frames.`);
    else if (reach > 12 + BOX) say('hitbox', `Hit at ${Math.round(reach)} px, right where the staff is drawn.`);
    if (lastBlow) { over = 1; b.state = 'dead'; b.n = 0; b.dizzy = true; waves = []; p.queue = null; if (playing) best = best ? Math.min(best, clock) : clock; }
    else if (b.phase === 0 && b.hp <= HP / 2) { b.phase = 1; go('roar'); }
  }
  function player(i) {
    p.steer = Math.abs(i.x) > 0.25 ? Math.sign(i.x) : 0;
    for (const k of ['hit', 'dash', 'jump']) if (i.pressed[k] && !act(k)) {
      if (k === 'dash' && cooling() && p.cd > 12 && p.state !== 'swing') { sfx.play('no'); p.readyPop = -8; say('cooldown', `Dash is back in ${p.cd} frames. The ring at the paws shows it.`); }
      else if (!over && p.state !== 'out') { p.queue = k; p.queueAge = 0; p.queueSwing = p.state === 'swing'; }
    }
    if (p.queue) { if (act(p.queue)) { if (p.queueSwing && p.queueAge > 1) say('animation-priority', `The swing finished, then used the press you made ${p.queueAge} frames earlier.`); p.queue = null; } else if (p.state !== 'swing' && p.queueAge > (p.queueSwing ? SWING + 8 : 9)) p.queue = null; p.queueAge++; }
    p.n++; if (p.mercy) p.mercy--; if (p.cd) { p.cd--; if (!p.cd && opt.cooldown) { p.readyPop = 10; sfx.play('tap'); } } p.readyPop = near(p.readyPop, 0, 1);
    if (p.burst > 1 && t - p.burstLast === 10 && p.state !== 'out') say('mercy-invincibility', `One touch took ${p.burst} hearts in ${p.burstLast - p.burstAt + 1} frames.`, false);
    const busy = p.state === 'swing' && opt['animation-priority'];
    if (p.state === 'dash') { p.vx = p.dashDir * DASH_V * (p.n > DASH - 3 ? 0.62 : 1); p.vy = 0; p.chainFrames++; if (p.n % 2 === 0) ghosts.push({ x: p.x, y: p.y, face: p.face, sx: 1.12, sy: 0.92, vx: p.vx, vy: 0, life: 1 }); if (p.n >= DASH) { p.state = 'free'; p.dashEnd = t; p.vx *= 0.55; if (p.chain >= 4 && !opt.cooldown) say('cooldown', `${p.chain} dashes in a row, ${p.chainFrames} frames where nothing can hit you. No risk, no fight.`, false); } }
    else if (p.state === 'free' || p.state === 'swing') { if (p.steer && !busy) p.face = p.state === 'swing' ? p.face : p.steer; const want = busy && p.ground ? 0 : i.x * RUN * (p.state === 'swing' ? 0.7 : 1); p.vx = near(p.vx, want, want && Math.sign(want) === Math.sign(p.vx) ? 0.62 : 0.8); }
    else if (p.state === 'hurt') { p.vx *= 0.95; if (p.n > STUN && p.ground) p.state = 'free'; }
    else if (p.state === 'out') { p.vx *= 0.9; if (p.n > 46) { const side = b.x > 0 ? -1 : 1; dust(p.x, 14); p.x = side * 330; p.y = -90; p.vy = 0; p.vx = 0; p.face = -side; p.state = 'free'; p.hearts = HEARTS; p.mercy = MERCY; p.told = true; p.ground = false; p.cd = 0; if (b.state !== 'roar') go('walk'); b.wait = 40; dust(p.x, 14); } }
    if (p.state === 'swing') {
      const f = p.n; if (f === WIND + 1) { sfx.play('swing'); if (p.ground) p.vx = p.face * 3.2; }
      if (f > WIND && f <= WIND + CUT) {
        const k0 = (f - 1 - WIND) / CUT, k1 = (f - WIND) / CUT; for (let j = 1; j <= 5; j++) { const a = arcAt(k0 + (k1 - k0) * j / 5), [hx, hy] = handAt(a), len = staffLen(hy, a, !p.ground); trail.push({ ax: p.x + (hx + Math.cos(a) * len * 0.42) * p.face, ay: p.y + hy + Math.sin(a) * len * 0.42, bx: p.x + (hx + Math.cos(a) * (len + TIP)) * p.face, by: p.y + hy + Math.sin(a) * (len + TIP), age: 0, cut: j === 1 && f === WIND + 1 }); }
        if (!p.hit && b.state !== 'dead') { const seen = sweep(k0, k1), real = opt.hitbox ? seen : boxTouch(); if (real) land(real); else if (seen && !(p.touched && Math.abs(p.touched.x - p.x) >= Math.abs(seen.x - p.x))) p.touched = seen; }
      }
      if (f === WIND + CUT + 1 && !p.hit && p.touched && !opt.hitbox) { const q = pawBox(), edge = p.face > 0 ? q.x + BOX : q.x; boxes = 60; boxWhat = 1; spark(p.touched.x, p.touched.y, 4, '#b9a3c8', 3, 1); sfx.play('tap'); say('hitbox', `The staff touched at ${Math.round(Math.abs(p.touched.x - p.x))} px, but the box ends at ${Math.round(Math.abs(edge - p.x))}. No hit.`, false); }
      if (f >= SWING) { p.state = 'free'; p.n = 0; }
    }
    if (!p.ground && p.state !== 'dash') { p.vy += GRAV * (p.vy < 0 && !i.held.jump && p.state === 'free' ? 1.9 : 1); }
    p.x = clamp(p.x + p.vx, -HALF + 14, HALF - 14); p.y += p.vy;
    if (p.y >= 0 && !p.ground) { p.y = 0; if (p.vy > 4) { sfx.play('land'); dust(p.x, 6); } p.ground = true; p.vy = 0; p.sx = 1.22; p.sy = 0.8; }
    if (p.ground && Math.abs(p.vx) > 1 && p.state === 'free') { const was = p.step; p.step += Math.abs(p.vx) * 0.062; if (Math.floor(was / Math.PI) !== Math.floor(p.step / Math.PI)) { sfx.play('step'); if (Math.abs(p.vx) > 3) dust(p.x - p.face * 8, 1, 1.4); } }
    p.sx += (1 - p.sx) * 0.17; p.sy += (1 - p.sy) * 0.17; pose();
  }
  function pose() {
    let want = POSE.idle, k = 0.26; const q = p.q, s = p.state, f = p.n;
    if (s === 'swing') { if (f <= WIND) { want = p.kind ? POSE.wind1 : POSE.wind0; k = 0.36; } }
    else if (s === 'dash') { want = POSE.dash; k = 0.5; } else if (s === 'hurt') { want = POSE.hurt; k = 0.5; } else if (s === 'out') { want = POSE.out; k = 0.3; } else if (over > 60) { want = POSE.win; k = 0.16; } else if (!p.ground) want = p.vy < 0 ? POSE.up : POSE.down; else if (Math.abs(p.vx) > 1) { want = POSE.run; k = 0.34; }
    if (s === 'swing' && f > WIND) {
      const c = Math.min(1, (f - WIND) / CUT), rest = clamp((f - WIND - CUT) / REST, 0, 1), a = arcAt(c) + (rest ? Math.sin(Math.min(1, rest * 1.6) * Math.PI) * 0.16 * (p.kind ? -1 : 1) : 0), [hx, hy] = handAt(a); q.a = a; q.hx = hx; q.hy = hy; const e = out3(c), up = p.kind;
      q.l = up ? 0.3 - e * 0.5 : -0.3 + e * 0.78; q.c = up ? 8 - e * 9 : 5 + e * 3; q.h = up ? -0.2 * e : 0.1 - e * 0.35; q.fx = 6 + e * 15; q.fy = p.ground ? -Math.sin(c * Math.PI) * 5 : -7; q.bx = -14 - e * 4; q.by = p.ground ? 0 : -5; q.r = 0;
      if (rest > 0.55) { const m = ease((rest - 0.55) / 0.45) * 0.5; for (const j of KEYS) q[j] += (POSE.idle[j] - q[j]) * m; }
    } else { if (Math.abs(q.a - want.a) > Math.PI) q.a += q.a < want.a ? Math.PI * 2 : -Math.PI * 2; for (const j of KEYS) q[j] += (want[j] - q[j]) * k; }
    if (want === POSE.run) { const a = p.step; q.fx = Math.sin(a) * 15 + 3; q.fy = -Math.max(0, Math.cos(a)) * 9; q.bx = -Math.sin(a) * 15 - 1; q.by = -Math.max(0, -Math.cos(a)) * 9; q.c = 3 - Math.abs(Math.sin(a)) * 3; q.hy += Math.sin(a * 2) * 0.8; }
    else if (want === POSE.idle && s === 'free') { q.c += Math.sin(t * 0.07) * 0.22; q.a += Math.sin(t * 0.07) * 0.006; }
    q.len = staffLen(q.hy, q.a, !p.ground);
  }

  // ---- the beetle
  function go(state) { b.state = state; b.n = 0; b.paw = -1; b.pawX = 0; b.dizzy = state === 'stun' || state === 'dead'; }
  function choose(T) {
    const d = Math.abs(p.x - b.x), r = rnd(); let k; if (last[0] === '') k = 'chargeW'; else if (d < 235) k = r < 0.5 ? 'tossW' : r < 0.82 ? 'slamW' : 'chargeW'; else k = r < 0.55 ? 'chargeW' : 'slamW';
    if (last[0] === k && last[1] === k) k = k === 'slamW' ? (d < 235 ? 'tossW' : 'chargeW') : 'slamW'; last = [k, last[0]]; go(k); sfx.play(k === 'slamW' ? 'grab' : k === 'tossW' ? 'tap' : 'no');
  }
  let aim = { pitch: 0, by: 0, bx: 0, head: 0 };
  const set = (pitch, by, bx, head, k) => { aim.pitch = pitch; aim.by = by; aim.bx = bx; aim.head = head; for (const j in aim) b.q[j] += (aim[j] - b.q[j]) * k; };
  function beetleStep() {
    const T = TIMES[b.phase], n = ++b.n; if (b.white) b.white--; b.jolt *= 0.78; b.gait = near(b.gait, b.state === 'walk' ? 0.8 : b.state === 'charge' ? 1.5 : 0, 0.12);
    const breathe = Math.sin(t * 0.06) * 1.6, dir = p.x > b.x ? 1 : -1; let hot = false;
    if (b.state === 'walk') {
      set(0, breathe, 0, Math.sin(t * 0.05) * 0.07, 0.16); hot = n > 22;
      if (dir !== b.face && n > 6) { go('turn'); b.face = dir; } else { if (Math.abs(p.x - b.x) > 175) b.x = clamp(b.x + b.face * (b.phase ? 2.1 : 1.35), -300, 300); b.legs += b.phase ? 0.24 : 0.16; if (n > b.wait && p.state !== 'out') choose(T); }
    } else if (b.state === 'turn') { set(0, 3, 0, 0.1, 0.2); b.legs += 0.3; b.fs = near(b.fs, b.face, 2 / 15); if (Math.abs(b.fs) < 0.12) b.fs = 0.12 * b.face; if (n >= 17) { b.fs = b.face; go('walk'); b.wait = T.wait * 0.6; } }
    else if (b.state === 'chargeW') { const k = n / T.chargeW; set(0.05, 11, -20 * ease(k), 0.6, 0.18); b.paw = 5; b.pawX = Math.sin(n * 0.42) * 15; if (n % 15 === 8) { dust(b.x + b.face * 52, 5, 2.8); sfx.play('step'); } if (n >= T.chargeW) { go('charge'); sfx.play('swing'); dust(b.x - b.face * 60, 14, 5); } }
    else if (b.state === 'charge') {
      set(0.03, 7 + Math.sin(n * 0.9) * 3, 8, 0.56, 0.4); hot = true; b.legs += 0.62; b.x += b.face * T.charge * Math.min(1, 0.45 + n * 0.09); if (n % 3 === 0) dust(b.x - b.face * 70, 2, 3.4);
      if (b.x * b.face >= 268) { b.x = 268 * b.face; go('stun'); sfx.play('hit'); sfx.play('land'); if (!reduced()) shake = 12; spark(b.x + b.face * 140, -50, 16, N.lip, 7, 1); dust(b.x + b.face * 120, 14, 5); b.q.bx = -26; }
    } else if (b.state === 'stun') { set(Math.sin(t * 0.09) * 0.025, 13, -4, 0.42 + Math.sin(t * 0.08) * 0.12, 0.14); if (n >= T.stun) { b.dizzy = false; go('walk'); b.wait = T.wait; } }
    else if (b.state === 'tossW') { set(0.07, 8, -16, 0.84, 0.17); if (n >= T.tossW) { go('toss'); sfx.play('swing'); dust(b.x + b.face * 90, 8, 4); } }
    else if (b.state === 'toss') { const k = Math.min(1, n / 8), e = out3(k); hot = n <= 10; b.q.head = 0.84 - e * 1.79; b.q.pitch = 0.07 - e * 0.32; b.q.bx = -16 + e * 68; b.q.by = 8 - e * 8; if (n <= 8) for (let j = 1; j <= 4; j++) { const m = out3((n - 1 + j / 4) / 8); b.q.head = 0.84 - m * 1.79; b.q.pitch = 0.07 - m * 0.32; b.q.bx = -16 + m * 68; place(); trail.push({ ax: solid[5].x, ay: solid[5].y, bx: solid[10].x, by: solid[10].y, age: 0, cut: n === 1 && j === 1, horn: true }); } if (n >= 15) go('rest'); }
    else if (b.state === 'rest') { set(0, 5 + breathe, 0, 0.18, 0.12); if (n >= T.rest) { go('walk'); b.wait = T.wait; } }
    else if (b.state === 'slamW') { const k = Math.min(1, n / (T.slamW * 0.6)); set(-0.62 * ease(k) + (n > T.slamW - 8 ? -0.05 : 0), 0, -8, -0.25, 0.3); b.legs += 0.1; if (n >= T.slamW) go('slam'); }
    else if (b.state === 'slam') {
      const k = Math.min(1, n / 5); hot = n <= 6; b.q.pitch = -0.66 + k * k * 0.72; b.q.by = k * 8; b.q.head = -0.25 + k * 0.5;
      if (n === 5) { sfx.play('land'); sfx.play('hit'); if (!reduced()) shake = 13; for (const s of [-1, 1]) waves.push({ x: b.x + s * 70, d: s, v: T.wave, n: 0, passed: false }); dust(b.x + b.face * 60, 18, 6); }
      if (n >= 8) go('rest');
    } else if (b.state === 'roar') { set(-0.2 - Math.sin(n * 0.5) * 0.02, 0, Math.sin(n * 1.3) * 2.4, -0.42, 0.2); if (n === 14) { sfx.play('no'); sfx.play('hurt'); if (!reduced()) shake = 10; } if (n % 5 === 0) spark(b.x - 10, -84, 3, N.hot, 4, 0, 2); if (n >= 70) { go('walk'); b.wait = 14; } }
    else if (b.state === 'dead') { const k = Math.min(1, n / 34); b.q.pitch *= 0.8; b.q.bx *= 0.8; b.q.by *= 0.8; b.q.head += (0.1 - b.q.head) * 0.1; b.flip = -Math.PI * ease(k) + (n > 34 ? Math.sin((n - 34) * 0.16) * 0.2 * Math.max(0.25, 1 - (n - 34) / 90) : 0); b.y = -Math.sin(k * Math.PI) * 96 + 10 * k; b.x += (clamp(b.x, -190, 190) - b.x) * 0.06; if (n === 34) { sfx.play('land'); sfx.play('win'); if (!reduced()) shake = 12; dust(b.x, 26, 7); } if (n > 34 && n % 7 === 0 && n < 190) spark(b.x + (Math.random() - 0.5) * 420, -210 - Math.random() * 90, 2, [N.yellow, N.hot, N.shellLight, N.cream][Math.floor(n / 7) % 4], 2.4, 3); }
    place();
    if (b.state !== 'dead' && p.state !== 'out') {
      if (hot) { const g = gap(), away = p.x < b.x ? -1 : 1; if (opt.hitbox ? g < 0 : inFrame()) hurt(b.state === 'toss' ? b.face : away, b.state === 'toss' ? 5 : 7, b.state === 'toss' ? 11 : 6, !opt.hitbox && g > 3 ? 'frame' : ''); }
    }
    for (const w of waves) { w.n++; w.x += w.d * w.v; if (Math.abs(w.x - p.x) < 24 && p.y > -26) hurt(w.d, 5, 8, 'wave'); if (w.n % 2 === 0) spark(w.x, -6, 1, N.lip, 2.6, 0, 1.6); }
    waves = waves.filter(w => Math.abs(w.x) < HALF + 40);
  }

  function step(i) {
    t++; air++; playing = i.playing;
    if (freeze > 0) { freeze--; if (b.white) b.white--; for (const k of ['hit', 'dash', 'jump']) if (i.pressed[k] && !over && p.state !== 'out') { p.queue = k; p.queueAge = 0; p.queueSwing = p.state === 'swing' && opt['animation-priority']; } } // presses during the freeze are kept
    else {
      if (over) { over++; if (over > 330) { const keep = parts; reset(); parts = keep; return; } } else clock++;
      player(i); if (!freeze) beetleStep(); if (playing && clock % 10 === 0) hud('time', time(clock));
      for (const q of parts) { q.x += q.vx; q.y += q.vy; if (q.kind === 1) { q.vx *= 0.92; q.vy *= 0.92; } else if (q.kind === 0) { q.vy += 0.09; q.vx *= 0.96; if (q.y > -2) { q.y = -2; q.vy = 0; } } else if (q.kind === 3) { q.vy = Math.min(1.7, q.vy + 0.08); q.vx *= 0.97; q.life += 0.036; if (q.y > 0) q.life = 0; } q.life -= q.fade; }
      parts = parts.filter(q => q.life > 0); for (const q of trail) q.age++; trail = trail.filter(q => q.age < 14); for (const q of ghosts) q.life -= 0.07; ghosts = ghosts.filter(q => q.life > 0);
    }
    if (boxes) boxes--; shake *= 0.86; if (chip > b.hp && !freeze) chip = Math.max(b.hp, chip - 0.09);
  }

  // ---- the demo player: waits for the tell, answers it, then hits back
  function bot(i) {
    const d = b.x - p.x, ad = Math.abs(d), to = Math.sign(d) || 1, front = Math.sign(p.x - b.x) === b.face, s = b.state, reach = front ? (b.dizzy ? 190 : 196) : 168; if (brain) brain--;
    const press = k => { if (!brain) { i.pressed[k] = i.held[k] = true; brain = 6; } }; if (!p.ground && p.vy < 0) i.held.jump = true; if (over || p.state === 'out') return;
    for (const w of waves) { const r = (p.x - w.x) * w.d; if (r > 0 && r < w.v * 13 && p.ground && p.state === 'free') { i.pressed.jump = i.held.jump = true; return; } if (r > 0 && r < 190) { i.x = ad < 190 ? 0 : to * 0.5; return; } }
    if (s === 'chargeW') { i.x = ad < 250 && Math.abs(p.x) < 330 ? -to : 0; return; }
    if (s === 'charge' && front) { const g = ad - 145; if (g < 40 && !p.cd) { i.x = to; press('dash'); } else if (g < 120 && p.cd > 8 && p.ground) { i.x = to; press('jump'); } else i.x = p.ground ? 0 : to; return; }
    if (s === 'tossW' || s === 'toss') { if (front && ad < 285) { i.x = -to; if (s === 'tossW' && b.n > 14 && ad < 235 && !p.cd) press('dash'); if (p.x * -to > 340) { i.x = to; if (b.n > TIMES[b.phase].tossW - 9 && !p.cd) press('dash'); } } return; }
    if (s === 'slamW' && ad < 225 && Math.abs(p.x) < 350) { i.x = -to; return; }
    if (s === 'charge') { i.x = to; return; }
    if (ad > reach) i.x = to; else if (ad < reach - 42 && !b.dizzy && s !== 'rest') i.x = -to; else if (p.face !== to) i.x = to * 0.4;
    if (ad < reach + 8 && p.face === to && s !== 'roar' && p.state !== 'swing') press('hit'); else if (ad < reach + 8 && p.state === 'swing' && p.n > 18) press('hit');
  }

  // ---- drawing
  function hearts(g, w) {
    const x0 = Math.max(w * 0.05, 20) + 13, y = w < 760 ? 106 : 103; for (let i = 0; i < HEARTS; i++) { const full = i < p.hearts, s = full && p.hearts === 1 ? 1 + Math.sin(t * 0.2) * 0.12 : 1; g.save(); g.translate(x0 + i * (w < 760 ? 25 : 31), y); g.scale(s * (w < 760 ? 0.82 : 1), s * (w < 760 ? 0.82 : 1)); const path = () => { g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(-19, -2, -11, -15, 0, -6); g.bezierCurveTo(11, -15, 19, -2, 0, 11); }; path(); g.strokeStyle = N.ink; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); g.fillStyle = full ? N.hot : '#4a2c55'; g.fill(); if (full) { g.fillStyle = '#ffc2c4'; g.beginPath(); g.ellipse(-5, -5, 2.6, 1.8, -0.6, 0, 7); g.fill(); } g.restore(); }
  }
  function bar(g, w) {
    const tall = w < 760, bw = tall ? w - 40 : Math.min(600, w - 560), x = (w - bw) / 2, y = tall ? 146 : 90, h = tall ? 14 : 18, k = v => Math.max(0, v / HP) * (bw - 8); g.fillStyle = N.ink; g.beginPath(); g.roundRect(x, y, bw, h, h / 2); g.fill(); g.save(); g.beginPath(); g.roundRect(x + 4, y + 4, bw - 8, h - 8, (h - 8) / 2); g.clip(); g.fillStyle = '#4a2c55'; g.fillRect(x, y, bw, h); g.fillStyle = N.cream; g.fillRect(x + 4, y, k(chip), h); g.fillStyle = b.phase ? N.hot : N.yellow; g.fillRect(x + 4, y, k(b.hp), h); g.restore(); g.fillStyle = N.ink; g.fillRect(w / 2 - 1.5, y, 3, h);
    g.save(); g.translate(x + 2, y + h / 2); const s = tall ? 0.8 : 1; g.scale(s, s); g.fillStyle = N.ink; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = N.horn; g.beginPath(); g.moveTo(-9, 8); g.quadraticCurveTo(7, 8, 9, -10); g.quadraticCurveTo(1, -1, -10, -1); g.fill(); g.restore();
  }
  function ribbon(g) { // one filled crescent per swing: wide at the staff, thin where it began
    for (let s = 0; s < trail.length;) { let e = s + 1; while (e < trail.length && !trail[e].cut && !trail[e].horn === !trail[s].horn) e++; const n = e - s, now = trail[e - 1]; if (n > 1 && now.age < 9) { const horn = now.horn, fade = 1 - now.age / 9; for (const [skip, inner, color, a] of [[0, 0.1, horn ? N.hot : '#ffb13b', 0.75], [0.35, 0.5, horn ? N.horn : N.yellow, 0.95], [0.6, 0.78, '#fffbe8', 1]]) { const from = s + Math.floor(n * skip); g.globalAlpha = a * fade; g.fillStyle = color; g.beginPath(); for (let i = from; i < e; i++) g.lineTo(trail[i].bx, trail[i].by); for (let i = e - 1; i >= from; i--) { const q = trail[i], k = 1 - (1 - inner) * ((i - from) / Math.max(1, e - 1 - from)) * (0.35 + 0.65 * fade); g.lineTo(q.ax + (q.bx - q.ax) * k, q.ay + (q.by - q.ay) * k); } g.fill(); } } s = e; } g.globalAlpha = 1; }
  function tells(g) { // each attack has its own shape, colour and place, so one look is enough
    const T = TIMES[b.phase]; if (b.state === 'chargeW') { const k = b.n / T.chargeW, from = b.x + b.face * 150, to = b.face * (HALF - 20), n = Math.floor(Math.abs(to - from) / 44); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7; for (let i = 0; i < n && (to - from) * b.face > 0; i++) { const on = clamp(k * (n + 3) - i, 0, 1); g.globalAlpha = 0.16 + on * 0.84; g.strokeStyle = on > 0.5 ? N.hot : N.cream; const x = from + b.face * i * 44; g.beginPath(); g.moveTo(x, 15); g.lineTo(x + b.face * 11, 24); g.lineTo(x, 33); g.stroke(); } g.globalAlpha = 1; }
    if (b.state === 'tossW') { const k = b.n / T.tossW; g.save(); g.translate(b.x + b.face * 104, -34); g.scale(b.face, 1); g.strokeStyle = N.hot; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([3, 14]); g.lineDashOffset = b.n * 1.1; g.globalAlpha = 0.35 + k * 0.65; g.beginPath(); g.ellipse(-4, -28, 118, 112, 0, 0.9, -1.35, true); g.stroke(); g.setLineDash([]); g.restore(); glow(g, solid[8].x, solid[8].y, 34 + k * 34, N.hot, 0.5 + k * 0.4); }
    if (b.state === 'slamW') { const k = b.n / T.slamW, y = 24; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const on = clamp(k * 8 - i, 0, 1), x = b.x + s * (56 + i * 46); if (Math.abs(x) > HALF) continue; g.globalAlpha = 0.16 + on * 0.84; g.strokeStyle = on > 0.5 ? N.yellow : N.cream; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 15, y + 6); g.quadraticCurveTo(x, y - 12, x + 15, y + 6); g.stroke(); } g.globalAlpha = 1; }
  }
  function wave(g, w) { const a = Math.min(1, w.n / 5), h = (30 + Math.sin(w.n * 0.8) * 3) * a; g.save(); g.translate(w.x, 0); g.scale(w.d, 1); glow(g, 0, -12, 52, N.yellow, 0.7); g.fillStyle = N.hot; g.beginPath(); g.moveTo(-44, 2); g.quadraticCurveTo(-14, -4, 2, -h * 1.12); g.quadraticCurveTo(24, -h * 1.1, 27, -h * 0.55); g.quadraticCurveTo(12, -h * 0.75, 17, 2); g.fill(); g.fillStyle = N.yellow; g.beginPath(); g.moveTo(-34, 2); g.quadraticCurveTo(-8, -2, 4, -h * 0.9); g.quadraticCurveTo(18, -h * 0.95, 23, -h * 0.55); g.quadraticCurveTo(7, -h * 0.55, 11, 2); g.fill(); g.fillStyle = '#fffbe8'; g.beginPath(); g.moveTo(-18, 2); g.quadraticCurveTo(-1, -3, 6, -h * 0.55); g.quadraticCurveTo(4, -8, 5, 2); g.fill(); g.restore(); }
  function draw() {
    const now = performance.now(), gone = now - drawn; drawn = now; slow = gone > 24 && gone < 120 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 40 && cap > 1) { cap = 1; slow = 0; } // a slow machine gets fewer pixels, not fewer frames
    const on = document.getElementById('game').classList.contains('is-playing'); if (on !== live) { live = on; playing = on; if (!on) { hud('time', null); hud('best', null); } }
    const { g, w, h } = fit(canvas, cap), tall = w < 700, ground = Math.round(tall ? h * 0.605 : Math.min(h * 0.72, h - 205)), ad = Math.abs(p.x - b.x);
    const wantZ = tall ? clamp(w / (ad + 300), 0.6, 0.92) : Math.min(w / 900, (ground - 100) / 235), span = w / wantZ, lim = tall ? Math.max(0, HALF + 70 - span / 2) : 26;
    const wantX = clamp((p.x + b.x) / 2 * (tall ? 1 : 0.12) + p.face * (tall ? 12 : 4), -lim, lim), wantShift = playing || tall ? 0 : span * 0.15; const jump = shift === null || w !== draw.w; draw.w = w;
    if (jump) { camX = wantX; camZ = wantZ; shift = wantShift; } else if (!reduced() || tall) { camX += (wantX - camX) * 0.08; camZ += (wantZ - camZ) * 0.06; } else { camZ = wantZ; } shift = jump || reduced() ? wantShift : shift + (wantShift - shift) * 0.06;
    scenery(g, w, h, ground, camX, reduced() ? 0 : air, camZ);
    const jx = freeze ? 0 : Math.sin(t * 2.3) * shake * 0.5, jy = Math.cos(t * 3.1) * shake * 0.5;
    g.save(); g.translate(w / 2 + (shift - camX) * camZ + jx, ground + jy); g.scale(camZ, camZ);
    arena(g, HALF, t, b.phase, camX - shift + span * (tall ? 0.06 : 0.22)); tells(g);
    // shadows
    g.fillStyle = 'rgba(20,6,34,.5)'; g.beginPath(); g.ellipse(b.x + b.q.bx * b.fs * 0.5, 4, 92 * (1 + b.y / 300), 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(p.x, 4, 24 * (1 + p.y / 260), 5, 0, 0, 7); g.fill();
    const flash = b.white > 0 && !reduced(), held = freeze > 0 && p.state === 'swing'; b.x += b.jolt; if (held) b.x += freeze % 2 ? 2 : -2; duke(g, b, t, { flat: flash ? '#fff6dc' : null, eye: b.phase || /W$|charge$|toss$/.test(b.state) ? N.hot : N.yellow, crack: b.phase, legs: b.legs, kick: b.state === 'dead' }); if (held) b.x -= freeze % 2 ? 2 : -2; b.x -= b.jolt;
    if (b.state === 'stun') for (let i = 0; i < 4; i++) { const a = t * 0.07 + i * 1.57, x = b.x + b.face * 66 + Math.cos(a) * 44, y = -104 + Math.sin(a) * 11; star(g, x, y, 7 + Math.sin(a) * 2, N.yellow, a); }
    for (const x of waves) wave(g, x);
    ribbon(g);
    for (const q of ghosts) fighter(g, q, { ...POSE.dash, len: STAFF }, { flat: '#ffd98a', alpha: q.life * 0.3, t });
    // dash ring at the paws
    if (p.state !== 'out') { const ready = !cooling(), k = ready ? 1 : 1 - p.cd / COOL, y = 5; g.lineWidth = 4.5; g.lineCap = 'round'; g.strokeStyle = 'rgba(26,10,36,.75)'; g.beginPath(); g.ellipse(p.x, y, 27, 7.5, 0, 0, 7); g.stroke(); g.strokeStyle = p.readyPop < 0 ? N.hot : ready ? N.yellow : N.cream; if (p.readyPop > 0) g.lineWidth = 4.5 + p.readyPop * 0.5; g.beginPath(); g.ellipse(p.x, y, 27, 7.5, 0, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * k); g.stroke(); }
    const blinkOut = p.mercy > 0 && (reduced() ? 0.6 : Math.floor(p.mercy / 5) % 2 ? 0.45 : 1); fighter(g, p, p.q, { alpha: p.mercy > 0 ? blinkOut : 1, ready: cooling() ? 0 : 1, t, blink: t % 200 < 7 || p.state === 'hurt' || p.state === 'out', flat: p.state === 'hurt' && p.n < 4 && !reduced() ? '#fff6dc' : null });
    if (p.state === 'out') for (let i = 0; i < 3; i++) { const a = t * 0.1 + i * 2.1; star(g, p.x + Math.cos(a) * 24, p.y - 44 + Math.sin(a) * 6, 5, N.yellow, a); }
    for (const q of parts) { g.globalAlpha = clamp(q.life, 0, 1); g.fillStyle = g.strokeStyle = q.color; if (q.kind === 1) { g.lineWidth = q.r * 0.75 * q.life; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 2.4, q.y - q.vy * 2.4); g.stroke(); } else if (q.kind === 2) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); const r = q.r * (1.25 - q.life * 0.4); for (const [l, m] of [[r, 7], [7, r * 0.62]]) { g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, -m * q.life); g.lineTo(l, 0); g.lineTo(0, m * q.life); g.fill(); } g.restore(); } else if (q.kind === 3) star(g, q.x, q.y, q.r, q.color, q.x * 0.05 + t * 0.05); else { g.beginPath(); g.arc(q.x, q.y, q.r * q.life, 0, 7); g.fill(); } } g.globalAlpha = 1;
    if (boxes) { g.globalAlpha = Math.min(1, boxes / 14); g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeStyle = N.hot; g.fillStyle = 'rgba(255,93,115,.26)'; if (boxWhat === 1) { const q = pawBox(); g.beginPath(); g.rect(q.x, q.y, BOX, BOX); g.fill(); g.stroke(); if (p.touched) { g.setLineDash([]); g.lineWidth = 4; g.strokeStyle = N.cream; g.beginPath(); g.arc(p.touched.x, p.touched.y, 13, 0, 7); g.stroke(); } } else { const l = b.x + (b.fs < 0 ? -FRAME[2] : FRAME[0]); g.beginPath(); g.rect(l, FRAME[1], FRAME[2] - FRAME[0], -FRAME[1]); g.fill(); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; }
    g.restore();
    if (playing || document.documentElement.dataset.bars) { hearts(g, w); bar(g, w); }
    if (over > 50 && playing) { const k = clamp((over - 50) / 16, 0, 1), s = 1 + (1 - k) ** 2 * 0.5; g.save(); g.globalAlpha = k * clamp((330 - over) / 14, 0, 1); g.translate(w / 2, tall ? ground - 175 : Math.max(240, ground * 0.56)); g.scale(s, s); g.font = `400 ${tall ? 32 : 52}px 'Dela Gothic One','Arial Black',sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = N.ink; const m = `Flipped in ${time(clock)}`; g.strokeText(m, 0, 0); g.fillStyle = N.yellow; g.fillText(m, 0, 0); g.restore(); }
  }
  function star(g, x, y, r, color, a) { g.save(); g.translate(x, y); g.rotate(a * 0.4); g.fillStyle = color; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, s = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(q) * s, Math.sin(q) * s); } g.fill(); g.restore(); }

  reset();
  return { step, draw, reset() { playing = document.getElementById('game').classList.contains('is-playing'); reset(); }, bot, resize() { shift = null; },
    state: () => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, face: p.face, hearts: p.hearts, falls: p.falls, swing: p.state === 'swing' ? p.n : 0, dash: p.state === 'dash' ? p.n : 0, cd: p.cd, mercy: p.mercy, freeze, bx: b.x, bface: b.face, bhp: b.hp, phase: b.phase, bstate: ['walk', 'turn', 'chargeW', 'charge', 'stun', 'tossW', 'toss', 'rest', 'slamW', 'slam', 'roar', 'dead'].indexOf(b.state), bn: b.n, waves: waves.length, gap: gap(), over, clock, t }) };
});
