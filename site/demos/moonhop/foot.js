// On foot: run, jump, hang from ledges, and burn the jetpack.
import { BENCH, CRACKS, PAD, WALL, clamp, cut, edge, lipAt, pathX, rille, smooth } from './moon.js';
import { BUFFER, COYOTE, FINDS, G, ease, frames, wrap } from './rules.js';

const HIGH = 2.1, V0 = Math.sqrt(2 * G * HIGH), FAST_FALL = 1.8, CUT = 0.42, MIN_HOLD = 4;
const RUN = 5.2 / 60, GO = 0.0052, STOP = 0.0062, AIR = 0.00115, TALL = 1.5, HANG = 1.36, GRAB = [1.0, 1.75];
/** The pack lifts at most this fast, for this many frames, and is full again after 45 frames on the ground. */
export const PACK = { up: 0.028, burn: 54, fill: 45 };

export function foot(g) {
  const { opt, sfx } = g; let p = null, cam = null, at = { x: 0, s: 0, y: 0 }, spots = {}, told = {}, lastSay = -999, turn = 0, was = '', sink = 0;
  const moon = () => g.moon, title = () => g.mode === 'title';
  const speak = (id, text, on = opt[id]) => { lastSay = g.t; g.speak(id, text, on); };
  const dust = (n, power, up, big, dx = 0, ds = 0) => { if (opt['landing-dust']) g.W.dust.burst(p.x, p.y, p.s, n, power, up, big, dx, ds); };
  const roofed = (x, s) => Math.abs(x) < 5.6 && s > 75 && s < 83;
  /** Something here swallows a coyote: a crack or the rille. */
  const pit = (x, s) => s < 90 ? cut(x, s) : s > 240 && s < 330 && rille(x, s) < -0.4 ? 9 : 0;
  /** Highest thing under foot. The slab counts only for someone already above it. */
  function floor(x, s, y) {
    let h = moon().solid(x, s); if (roofed(x, s) && y > moon().roofY + WALL.thick * 0.6) h = Math.max(h, moon().roofY + WALL.thick);
    if ((x - PAD.x) ** 2 + (s - PAD.s) ** 2 < 2.9 && g.landed) h = Math.max(h, g.padY + 2.4); const r = g.parked(); if (r && (x - r.x) ** 2 + (s - r.s) ** 2 < 1.7) h = Math.max(h, r.y + 0.55); return h;
  }

  function enter({ x, s, y, yaw = 0, vs = 0, vx = 0, air = false }) {
    p = { x, s, y: y ?? moon().solid(x, s), vx, vs, vy: 0, on: !air, air: air ? 99 : 0, jumped: air, cut: true, hold: 0, let: 0, buf: 99, missed: false, yaw, sq: 0, sqV: 0, phase: 0, foot: 0, crouch: 0, stun: 0, hang: null, noGrab: false, bonk: 0, turn: 0, dark: 0, lamp: 0, peak: 0, high: 0, cheer: 0, fuel: 1, burn: false, jet: 0, deep: 0, under: -9 };
    at = { x, s, y: p.y }; sink = 0; turn = 0; cam = { x, y: p.y, s, yaw, up: 0, ground: air ? moon().solid(x, s) : p.y, low: 0, hop: 0, away: 0, look: 0 }; bot.late = 0;
  }
  function jump() { p.vy = V0; p.on = false; p.jumped = true; p.cut = false; p.hold = 0; p.let = 0; p.buf = 99; p.air = COYOTE + 1; p.high = p.y; p.peak = p.y; if (opt['squash-and-stretch']) { p.sq = 0.08; p.sqV = 0; } dust(4, 0.011, 0.008, 0.05); sfx.play('jump'); g.H.done('jump'); }
  function land(speed) {
    const jumped = p.jumped, far = p.jet; p.on = true; p.vy = 0; p.air = 0; p.jumped = false; p.noGrab = false; p.burn = false; const hard = clamp((speed - 0.012) / 0.045, 0, 1); if (speed > 0.012) sfx.play('land'); p.crouch = Math.max(p.crouch, 0.25 + hard * 0.75); let n = 0;
    if (hard > 0.05) { if (opt['squash-and-stretch']) { p.sq = -(0.04 + 0.06 * hard); p.sqV = 0; } n = Math.round(4 + 6 * hard); dust(n, 0.018 + 0.012 * hard, 0.0085 + 0.0035 * hard, 0.075 + 0.045 * hard, p.vx * 0.25, p.vs * 0.25); g.W.steps.add(p.x - 0.13, p.s, p.yaw); g.W.steps.add(p.x + 0.13, p.s + 0.1, p.yaw); }
    if (far > 20 && hard > 0.9) g.shake(0.05, 'A long drop, and the picture felt it.');
    if (hard > 0.55 && jumped && g.t - lastSay > 190) for (const id of ['landing-dust', 'squash-and-stretch']) if (!(g.t - told[id] < 1300)) { told[id] = g.t; const on = opt[id]; speak(id, id === 'landing-dust' ? (on ? `${n} clumps of grains, each on a clean arc.` : 'A hard landing and the ground did not move.') : on ? `The suit gave ${Math.round(4 + 6 * hard)}% on that landing.` : 'A hard landing in the same stiff shape.', on); break; }
    if (p.buf <= BUFFER) { if (opt['jump-buffer']) { const k = p.buf; jump(); speak('jump-buffer', `Pressed ${frames(k)} before landing, jumped on contact.`); } else if (!p.missed) { speak('jump-buffer', `Pressed ${frames(p.buf)} before landing, so no jump.`, false); p.buf = 99; } } p.jet = 0;
  }
  /** Into a crack: put back on the last safe rim, or on the far one after three falls at the same place. */
  function putBack() {
    const c = CRACKS.find(k => Math.abs(p.s - k.s) < k.w + 2.5), n = spots[c?.i ?? 9] = (spots[c?.i ?? 9] ?? 0) + 1; g.falls++; sfx.play('fall'); let q = at;
    if (n % 3 === 0 && c) { const d = at.s < c.s ? 1 : -1, x = clamp(at.x, -2, 2); q = { x, s: lipAt(c, x, d) + d * (c.half < 10 ? 0.9 : 1.9) }; }
    Object.assign(p, { x: q.x, s: q.s, y: moon().solid(q.x, q.s) + 0.5, vx: 0, vs: 0, vy: 0, on: false, jumped: true, cut: true, air: 99, buf: 99, stun: 8, yaw: cam.yaw, hang: null, burn: false, fuel: 1 }); at = { ...q, y: p.y - 0.5 }; sink = 0; bot.late = 0;
  }

  function step(i) {
    const playing = !title(), ix = p.stun ? 0 : i.x, iy = p.stun ? 0 : i.y; if (p.stun) p.stun--; if (p.bonk) p.bonk--; const now = Object.values(opt).join(); if (now !== was) { was = now; told = {}; }
    p.sqV += -p.sq * 0.12 - p.sqV * 0.46; p.sq += p.sqV; if (!opt['squash-and-stretch']) p.sq = p.sqV = 0; p.crouch *= 0.86;
    // up on the stick is where the camera looks
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); let wx = ix * cy + iy * sy, ws = iy * cy - ix * sy; if (p.x > 47 && wx > 0 || p.x < -70 && wx < 0) wx = 0; if (p.s > 350 && ws > 0 || p.s < -30 && ws < 0) ws = 0; const push = Math.hypot(wx, ws);
    if (p.hang) hang(wx, ws, i); else move(wx, ws, push, i);
    if (p.on && !p.hang) {
      const v = Math.hypot(p.vx, p.vs); let ok = pit(p.x, p.s) < 0.05 && !roofed(p.x, p.s); for (let a = 0; a < 8 && ok; a++) ok = pit(p.x + Math.cos(a * 0.785) * 1.05, p.s + Math.sin(a * 0.785) * 1.05) < 0.5; if (ok) { at.x = p.x; at.s = p.s; at.y = p.y; }
      p.fuel = Math.min(1, p.fuel + 1 / PACK.fill);
      if (v > 0.01) { p.phase += v * 2.15; p.foot += v; if (p.foot > 1.42) { p.foot = 0; p.side = !p.side; const k = p.side ? 0.12 : -0.12; g.W.steps.add(p.x + Math.cos(p.yaw) * k, p.s - Math.sin(p.yaw) * k, p.yaw); sfx.play('step'); if (v > 0.07 && opt['landing-dust'] && p.side) g.W.dust.burst(p.x, p.y, p.s, 1, 0.01, 0.007, 0.05, p.vx * 0.5, p.vs * 0.5); } }
    }
    if (!p.hang && pit(p.x, p.s) > (p.on ? 0.6 : 1.4) && (p.on || p.y < at.y - 2.5)) { if (++sink > 14) putBack(); } else sink = 0; // deep down, or standing on a shoulder inside
    // facing, lamp
    if (push > 0.1 && !p.hang) { const to = Math.atan2(p.vx * 6 + wx * 0.1, p.vs * 6 + ws * 0.1), d = wrap(to - p.yaw); p.yaw += d * (p.on ? 0.2 : 0.09); p.turn += (clamp(d, -1, 1) - p.turn) * 0.1; } else p.turn *= 0.9;
    p.under = moon().shadow(p.x, p.s) - p.y; p.dark = p.under > 0.9 ? Math.min(30, p.dark + 1) : Math.max(0, p.dark - 1); p.lamp += ((p.dark > 9 ? 1 : 0) - p.lamp) * (p.dark > 9 ? 0.16 : 0.08); if (p.dark === 10 && p.lamp < 0.1 && playing) sfx.play('ui');
    pose(); follow(i, ix, iy);
  }
  function pose() {
    const q = p.hang; g.W.hero.pose({ phase: p.phase, speed: clamp(Math.hypot(p.vx, p.vs) / RUN, 0, 1), air: !p.on, rise: p.vy / V0, crouch: p.crouch, hang: !!q, climb: q?.climb ? clamp(q.climb / 38, 0, 1) : 0, push: p.jetting ? 1 : 0, t: g.t, turn: p.turn, sy: 1 + p.sq, cheer: p.cheer,
      grip: q ? { y: q.hold - p.y + 0.1, z: Math.max(0.1, 0.42 - ((p.x - q.x) * q.gx + (p.s - q.s) * q.gs) + (q.climb ? 0 : q.d)) } : null });
  }

  /** Frames until the boots touch, if nothing changes. */
  function soon() { const h = p.y - floor(p.x + p.vx * 4, p.s + p.vs * 4, p.y), a = opt['variable-jump-height'] ? G * FAST_FALL : G; return p.vy > 0 ? 99 : (p.vy + Math.sqrt(p.vy * p.vy + 2 * a * Math.max(0, h))) / a; }
  function press() {
    p.buf = 0; p.missed = false; const late = p.air; if (p.on) return jump();
    if (!p.jumped && late <= COYOTE) { if (opt['coyote-time']) { jump(); speak('coyote-time', `Jumped ${frames(late)} after the rim.`); } else { p.missed = true; speak('coyote-time', `Pressed ${frames(late)} after the rim, so no jump.`, false); } return; }
    if (soon() <= BUFFER + 1 || title()) return; // this press is meant for the ground
    if (p.fuel > 0.04) { p.burn = true; p.buf = 99; p.cut = true; p.jumped = true; g.H.done('jet'); } else sfx.play('no');
  }
  function move(wx, ws, push, i) {
    const a = p.on ? (push > 0.05 ? GO * (wx * p.vx + ws * p.vs < 0 ? 1.7 : 1) : STOP) : push > 0.05 ? AIR : AIR * 0.15, dx = wx * RUN - p.vx, ds = ws * RUN - p.vs, d = Math.hypot(dx, ds);
    if (p.on || push > 0.05) { if (d <= a) { p.vx = wx * RUN; p.vs = ws * RUN; } else { p.vx += dx / d * a; p.vs += ds / d * a; } }
    if (!p.on) p.air++; p.buf++; if (i.pressed.jump && !p.stun) press();
    if (p.jumped && p.vy > 0 && !p.cut) { if (i.held.jump && !p.let) p.hold++; else if (!p.let) p.let = Math.max(1, p.hold); if (p.let && opt['variable-jump-height'] && V0 - p.vy >= G * MIN_HOLD - 1e-9) { p.cut = true; p.vy *= CUT; if (p.s > 72 && p.s < 88 && Math.abs(p.x) < 5 && p.let < 30) speak('variable-jump-height', `Let go after ${frames(p.let)}, so a small hop under the slab.`); } }
    // the pack: pushes toward one climbing speed, so an early press wastes no fuel
    if (!i.held.jump || p.on || p.fuel <= 0) p.burn = false; p.jetting = p.burn && p.vy < PACK.up;
    if (p.jetting) { p.vy += G + (opt.easing ? (PACK.up - p.vy) * 0.09 : Math.min(PACK.up - p.vy, 0.0035)); p.fuel = Math.max(0, p.fuel - 1 / PACK.burn); p.jet++; if (p.jet % 9 === 1) g.rumble(0.5); if (p.jet % 7 === 0 && p.y - floor(p.x, p.s, p.y) < 1.8) dust(2, 0.03, 0.004, 0.05); if (p.fuel === 0) sfx.play('no'); if (p.jet === 24) speak('easing', opt.easing ? 'The pack builds up over about 20 frames.' : 'The pack kicks in all at once.'); }
    if (!p.on) { p.vy -= p.vy > 0 || !opt['variable-jump-height'] ? G : G * FAST_FALL; p.y += p.vy; p.peak = Math.max(p.peak, p.y); }
    // walk or fly, stopped by anything steep
    const ox = p.x, os = p.s, v = Math.hypot(p.vx, p.vs) || 1e-9, ux = p.vx / v, us = p.vs / v, lim = p.on ? 0.52 : 0.3, wall = (x, s) => floor(x, s, p.y) - p.y, blocked = v > 1e-5 && (wall(p.x + ux * 0.32, p.s + us * 0.32) > lim || wall(p.x + p.vx, p.s + p.vs) > (p.on ? 0.24 : 0.3));
    if (!blocked) { p.x += p.vx; p.s += p.vs; } else { const kx = Math.sign(p.vx) * 0.32, ks = Math.sign(p.vs) * 0.32; if (Math.abs(p.vx) > 1e-5 && wall(p.x + kx, p.s) < lim && wall(p.x + p.vx, p.s) < 0.24) { p.x += p.vx; p.vs *= 0.5; } else if (Math.abs(p.vs) > 1e-5 && wall(p.x, p.s + ks) < lim && wall(p.x, p.s + p.vs) < 0.24) { p.s += p.vs; p.vx *= 0.5; } else { p.vx *= 0.6; p.vs *= 0.6; } }
    const slab = !p.on && roofed(p.x, p.s) && p.y < moon().roofY && p.y + TALL > moon().roofY; if (slab && floor(p.x, p.s, moon().roofY - TALL) > moon().roofY - TALL + 0.1) { p.x = ox; p.s = os; p.vx = p.vs = 0; } // beside the gap there is rock under the slab, so nothing fits in between
    else if (slab) { const late = p.let; p.y = moon().roofY - TALL; if (p.vy > 0.004) { p.bonk = 24; p.vx *= 0.3; p.vs *= 0.3; p.burn = false; sfx.play('hurt'); if (!opt['variable-jump-height']) speak('variable-jump-height', late && late < 40 ? `Let go after ${frames(late)}, still rose into the slab.` : 'A full jump rises into the slab.', false); } p.vy = Math.min(p.vy, -0.008); }
    const h = floor(p.x, p.s, p.y); if (p.on || p.y >= h) p.deep = 0; // deep: frames inside rock; after six it is lifted out
    if (p.on) { if (h < p.y - 0.17) { p.on = false; p.vy = 0; p.air = 0; p.high = p.peak = p.y; p.jet = 0; } else p.y = h; } else if (p.y < h && h - p.y > 0.12 + Math.max(0, -p.vy)) { p.x = ox; p.s = os; p.vx *= 0.5; p.vs *= 0.5; if (++p.deep > 6) { p.deep = 0; p.y = h; p.vy = 0; } } else if (p.y <= h && p.vy <= 0) { // on a face too steep to stand on, slide off instead of landing
      const e = floor(p.x + 0.2, p.s, p.y) - floor(p.x - 0.2, p.s, p.y), f = floor(p.x, p.s + 0.2, p.y) - floor(p.x, p.s - 0.2, p.y), k = Math.hypot(e, f); if (k > 0.95 && pit(p.x, p.s) < 1) { p.x -= e / k * 0.06; p.s -= f / k * 0.06; p.vx = p.vs = 0; } else { const s = -p.vy; p.y = h; land(s); } } else if (p.y < h) p.y = h;
    if (!p.on && !p.noGrab && p.vy <= 0 && push > 0.3) reach(wx / push, ws / push);
  }
  /** Ledge: only while falling, only when pushing at a wall whose top is just out of reach. */
  function reach(gx, gs) {
    if (floor(p.x + gx * 0.5, p.s + gs * 0.5, p.y) - p.y <= 0.3) return; let top = -99, k = 0; for (const d of [0.65, 0.85, 1.05, 1.25]) { const q = floor(p.x + gx * d, p.s + gs * d, p.y); if (q > top + 0.05) { top = q; k = d; } }
    const up = top - p.y; if (up <= GRAB[0] || up >= GRAB[1] || Math.abs(floor(p.x + gx * (k + 0.35), p.s + gs * (k + 0.35), p.y) - top) >= 0.4) return;
    if (opt['ledge-grab']) { p.hang = lip(gx, gs, top); p.vx = p.vs = p.vy = 0; p.burn = p.jetting = false; sfx.play('grab'); speak('ledge-grab', `Caught the edge ${up.toFixed(1)} m above the boots.`); } else { p.noGrab = true; speak('ledge-grab', `The edge was ${(up - HANG < 0.05 ? 0.1 : up - HANG + 0.1).toFixed(1)} m out of reach.`, false); }
  }
  /** Which way the wall faces, where its edge is, and where the body hangs from it. */
  function lip(gx, gs, top) {
    let nx = gx * 0.4, ns = gs * 0.4; for (let a = 0; a < 16; a++) { const c = Math.cos(a * 0.3927), q = Math.sin(a * 0.3927); for (const r of [0.6, 0.95]) { const h = clamp(floor(p.x + c * r, p.s + q * r, p.y) - p.y, 0, 1.2); nx += c * h; ns += q * h; } } const n = Math.hypot(nx, ns) || 1; nx /= n; ns /= n;
    let d = 0; while (d < 1.6 && floor(p.x + nx * d, p.s + ns * d, p.y) < top - 0.4) d += 0.04; const hold = Math.min(top, floor(p.x + nx * (d + 0.1), p.s + ns * (d + 0.1), p.y)); return { x: p.x, s: p.s, d: d - 0.37, y: hold - HANG, hold, top, gx: nx, gs: ns, n: 0, climb: 0 };
  }
  function hang(wx, ws, i) {
    const q = p.hang; q.n++; p.buf = 99; p.fuel = Math.min(1, p.fuel + 0.5 / PACK.fill);
    if (!q.climb) {
      p.y += (q.y - p.y) * 0.25; if (q.n <= 8) { const f = ease(q.n / 8) * q.d; p.x = q.x + q.gx * f; p.s = q.s + q.gs * f; } p.yaw += wrap(Math.atan2(q.gx, q.gs) - p.yaw) * 0.3;
      if (wx * q.gx + ws * q.gs < -0.4) { p.hang = null; p.jumped = true; p.cut = true; p.noGrab = true; p.air = 99; return; } if (q.n > 12 && (wx * q.gx + ws * q.gs > 0.3 || i.pressed.jump)) { q.climb = 1; q.y = p.y; q.x = p.x; q.s = p.s; sfx.play('step'); } return;
    }
    const k = ++q.climb / 38, a = ease(clamp(k * 1.3, 0, 1)), b = ease(clamp(k * 1.7 - 0.7, 0, 1)) * 0.95; p.x = q.x + q.gx * b; p.s = q.s + q.gs * b; p.y = Math.max(q.y + (q.top - q.y) * a, b > 0.3 ? floor(p.x, p.s, p.y + 0.3) : -99);
    if (k >= 1) { p.hang = null; p.on = true; p.jumped = false; p.air = 0; p.y = floor(p.x, p.s, p.y + 0.3); p.crouch = 0.6; p.vx = q.gx * 0.03; p.vs = q.gs * 0.03; }
  }

  // ---- camera ----
  function follow(i, ix, iy) {
    const v = Math.hypot(p.vx, p.vs), track = g.follow; let to = cam.yaw, rate = 1;
    if (title()) to = clamp(Math.atan2(pathX(p.s + 13) - p.x, 13) * 0.85, -0.36, 0.75); else if (p.hang) to = cam.yaw; else if (cam.look > 0) { cam.look--; to = cam.want; rate = 2; if (v > 0.03) cam.look = 0; }
    else if (v > 0.03) { const h = Math.atan2(p.vx, p.vs), back = Math.cos(h - cam.yaw) < -0.35; cam.away = back ? cam.away + 1 : 0; if (!back || cam.away > 32) to = h; rate = back ? 2.4 : 0.35 + 0.65 * Math.abs(iy); }
    cam.yaw += (opt.easing || title() ? clamp(wrap(to - cam.yaw) * 0.024, -0.018, 0.018) : clamp(wrap(to - cam.yaw), -0.014, 0.014)) * rate; if (Math.abs(turn) > 0 && !g.drag.id) turn *= 0.97; turn = clamp(turn + g.drag.take(), -2.4, 2.4);
    const inGap = smooth(70.5, 74, p.s) * smooth(90, 86, p.s) * smooth(7, 5, Math.abs(p.x)); cam.low += (inGap - cam.low) * 0.06;
    if (p.on || p.hang) cam.ground = track(cam.ground, p.hang ? p.hang.top - 0.9 : p.y, 0.07, 0.06); else if (p.y < cam.ground - 0.6 && pit(p.x, p.s) < 0.5) cam.ground = track(cam.ground, p.y, 0.06, 0.06); else if (p.jet && p.y > cam.ground + 1.6) cam.ground = track(cam.ground, p.y - 1.6, 0.06, 0.05);
    const f = Math.abs(p.s - cam.s) > 5 ? 0.16 : 0.11; cam.x = track(cam.x, p.x + p.vx * 6, f, 0.12); cam.s = track(cam.s, p.s + p.vs * 9, f, 0.12); const rise = pit(p.x, p.s) > 1 && p.y < cam.ground - 1 ? cam.ground - 0.6 : p.y; cam.y = track(cam.y, cam.ground + (rise - cam.ground) * 0.55, 0.1, 0.07); aim();
  }
  function aim() {
    const { eye, look } = g.view, tall = g.tall, m = (a, b) => a + (b - a) * tall, yaw = cam.yaw + turn, sy = Math.sin(yaw), cy = Math.cos(yaw), low = cam.low, H = moon(); let dist = m(6.4, 8.4) - low * 1.7, high = m(2.2, 3.5) - low * m(1.15, 2.1), fov = m(50, 64), ahead = m(5, 4.2), sx = 0, dy = m(-38, 62);
    eye.set(cam.x - sy * dist, cam.y + high, -(cam.s - cy * dist)); look.set(cam.x + sy * ahead, cam.y + m(1.35, 1.1) - low * 0.1, -(cam.s + cy * ahead));
    if (title()) { // low on the sunny side, mountain left, Earth right, the coyote in the black sky between them
      const short = g.H.size.h < 480, up = g.banner ? (cam.hop += (Math.max(0, p.y - cam.ground) * (short ? 0.55 : 0.36) - cam.hop) * 0.22) : 0; // on the home page the camera rises with the jump, so the ears stay under the headline
      dist = m(g.banner ? short ? 7.2 : 6.6 : 6.2, 9.2); eye.set(cam.x + m(1.7, -1.2), cam.ground + up + m(1.15, 1.6), -(cam.s - dist)); look.set(cam.x + m(-1.8, 0.15), cam.ground + up + m(1.95, 1.6), -(cam.s + 6)); fov = m(44, 60); dy = g.banner ? m(-190, -120) : 0;
    } else { const aside = 1 - low, step = m(0, -0.95) * aside; eye.x += cy * step; eye.z += sy * step; look.x += cy * step; look.z += sy * step; sx = m(0, 235) * aside; }
    // never inside the ground, and always with a clear line to the coyote
    let need = H.solid(eye.x, -eye.z) + 0.55; for (let k = 1; k < 8; k++) { const q = k / 9, x = eye.x + (p.x - eye.x) * q, s = -eye.z + (p.s + eye.z) * q; need = Math.max(need, (H.solid(x, s) + 0.35 - (p.y + 0.6) * q) / (1 - q)); }
    cam.up += (Math.max(0, Math.min(6, need - eye.y)) - cam.up) * (cam.fresh ? 0.17 : 1); cam.fresh = true; eye.y += cam.up; if (!title()) look.y -= cam.up * 0.4; const under = H.solid(eye.x, -eye.z) + 0.4; if (eye.y < under) eye.y = under; if (low > 0.5 && roofed(eye.x, -eye.z)) eye.y = Math.min(eye.y, H.roofY - 0.45);
    Object.assign(g.view, { fov, sx, dy });
  }

  // ---- plays by itself ----
  /** Runs along s in direction d to (x, s) and hops every crack on the way. */
  function hopTo(i, x, s) {
    const d = s > p.s ? 1 : -1, hand = window.__moonHand, ahead = hand ? 9 * Math.abs(p.vs) : 0, press = short => { i.pressed.jump = i.held.jump = true; bot.short = short; }, c = CRACKS.find(k => (lipAt(k, p.x, d) - p.s) * d > 0 && (k.s - p.s) * d < k.w + 7 && (s - k.s) * d > 0 && Math.abs(p.x) < k.half);
    let dx = x - p.x, ds = s - p.s;
    if (p.on) {
      if (c) { const rim = (lipAt(c, p.x, -d) - p.s) * d - ahead, small = c.w < 2; dx = clamp((small ? -p.x : x - p.x) * (small ? 1 : 0.2), -1, 1); ds = 4 * d; if (small ? rim < 0.75 : rim < 0.35) { if (small || bot.late === 0 && !(c.i % 2 && !hand && !title() && !spots[c.i])) press(small); else if (!bot.late) bot.late = 3; } }
    } else {
      if (!p.jumped && bot.late && p.air + 1 >= bot.late) { press(false); bot.late = 0; } if (p.jumped && p.vy > 0) i.held.jump = !(bot.short && p.hold >= 3);
      const q = CRACKS.find(k => (p.s - k.s) * d > -k.w - 2 && (p.s - k.s) * d < k.w + 3 && k.w > 2); if (q && p.jumped) { const to = lipAt(q, 0, d) + d * 2.2, y = moon().height(p.x, to), a = opt['variable-jump-height'] ? G * FAST_FALL : G, fall = p.vy > 0 ? p.vy / G + Math.sqrt(2 * Math.max(0, p.y + p.vy * p.vy / (2 * G) - y) / a) : (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * a * (p.y - y)))) / a; ds = clamp((to - (p.s + p.vs * fall)) * 1.2, -1, 1); dx = clamp((x - p.x) * 0.15, -0.4, 0.4); }
    }
    return [dx, ds];
  }
  /** Up the terraces. With ledge grab straight up the middle, without it by the rubble fans. The last step needs the pack. */
  function climbTo(i) {
    const k = [0, 1, 2].find(n => edge(n, p.x) > p.s - 0.1), grabs = opt['ledge-grab'], hand = window.__moonHand ? 9 * p.vs : 0; if (k === undefined) return null; const face = edge(k, p.x), mid = grabs ? -18 : BENCH.fans[k];
    if (p.on) { const near = face - p.s - hand < (grabs ? 2.3 : 1.7); if (Math.abs(p.x - mid) > 0.9) { const foot = edge(k, mid) - 4.4; return [mid - p.x, clamp(foot - p.s, -3, 3)]; } if (near && (p.vs > 0.03 || face - p.s < 0.9)) { i.pressed.jump = i.held.jump = true; bot.short = false; } return [mid - p.x, 4]; }
    i.held.jump = p.vy > 0 || p.burn; if (k === 2 && p.high > 6.2 && p.jumped && !p.burn && p.vy < 0.006 && p.fuel > 0.6) i.pressed.jump = i.held.jump = true; return [clamp(mid - p.x, -0.4, 0.4), 4];
  }
  function bot(i) {
    let goal = [0, 0]; const far = (x, s) => Math.hypot(x - p.x, s - p.s);
    if (title()) goal = hopTo(i, 0, 90); else if (p.hang) return drive(i, p.hang.gx, p.hang.gs);
    else {
      const n = FINDS.findIndex((f, k) => !g.got[k] && g.found[k]); if (!g.found.some(Boolean) && !g.pinging()) { if (g.t % 30 === 0) i.pressed.act = true; return; }
      const home = n < 0 && g.got.every(Boolean), south = p.s < 86 && Math.abs(p.x) < 60 && !(p.x > 12 && p.s > 84), high = p.y > g.padY + 2.2 && p.x < 6;
      if (n < 0 && !home) return;
      if (n === 0) { // through the arch, over the cracks, down into the dark
        goal = p.s > 87 ? (Math.abs(p.x) > 1 ? [-p.x, 90 - p.s] : [-p.x, -4]) : p.s > 26 ? hopTo(i, 0, 14) : [FINDS[0].x - p.x, FINDS[0].s - p.s]; if (p.s > 87 && p.x > 8) goal = [-4, (95 - p.s) * 0.4];
      } else if (south) goal = p.s > 84 && Math.abs(p.x) < 2 ? [0, 4] : hopTo(i, 0, 92);
      else if (n === 1 && (bot.lost = p.s > 130 && p.y < 9.5 && (bot.lost || edge(2, p.x) < p.s - 0.1))) goal = p.x < 5 ? [4, 0] : [0, -4]; // walked round the back: start over from the front
      else if (n === 1) goal = p.s < 130 ? (p.x > -14 ? [-4, (126 - p.s) * 0.5] : [-18 - p.x, 3]) : climbTo(i) ?? [FINDS[1].x - p.x, FINDS[1].s - p.s];
      else { const to = n === 2 ? g.W.rover.at : { x: PAD.x + 2.4, s: PAD.s - 2.4 }; goal = high ? [4, 0.3] : [to.x - p.x, to.s - p.s]; if (p.s < 96 && p.x < 10) goal = [4, 3]; if (far(to.x, to.s) < (n === 2 ? 2.9 : 1.2)) { goal = [0, 0]; if (g.t % 20 === 0) i.pressed.act = true; } }
    }
    bot.still = p.on && Math.hypot(...goal) > 0.5 && Math.hypot(p.vx, p.vs) < 0.008 ? (bot.still ?? 0) + 1 : 0; if (bot.still > 40) i.pressed.jump = i.held.jump = true; // against a boulder: over it
    drive(i, ...goal);
  }
  function drive(i, dx, ds) { const l = Math.hypot(dx, ds), k = l < 0.25 ? 0 : 1 / Math.max(1, l), x = dx * k, s = ds * k, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); i.x = clamp(x * cy - s * sy, -1, 1); i.y = clamp(s * cy + x * sy, -1, 1); }

  return { enter, step, bot, aim, floor, get p() { return p; }, get cam() { return cam; }, newGame() { spots = {}; told = {}; lastSay = -999; },
    /** Turns the camera toward a place, if the coyote stands still. */
    glance(x, s) { cam.want = Math.atan2(x - p.x, s - p.s); cam.look = 100; },
    draw() { const h = g.W.hero; h.root.position.set(p.x, p.y, -p.s); h.root.rotation.set(0, Math.PI - p.yaw, 0); } };
}
