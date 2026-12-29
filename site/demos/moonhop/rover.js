// The rover: four springs under a frame, full Moon gravity, wheels that lose their grip on loose dust.
import { PAD, RILLE, clamp, laneX, noise, rille, smooth } from './moon.js';
import { BUFFER, COYOTE, EASE, FINDS, G, frames, mix, wrap } from './rules.js';
import { WHEEL } from './craft.js';

export const DRIVE = { top: 0.185, go: 0.0011, brake: 0.0026, hop: 0.034 }; // 11 m/s, and a hop of 1.3 m
const { r: R, x: X, z: Z } = WHEEL, DROOP = 0.1, SOFT = 0.0011, STIFF = 0.039, DAMP = 0.013, MAX = 0.42, HOME = { x: 31, s: 111.5, yaw: -0.25 };
const CORNER = [[-1, 1], [1, 1], [-1, -1], [1, -1]]; // right, forward: front left, front right, back left, back right

export function rover(g) {
  const { opt, sfx } = g, r = {}, cam = {}; let parked = true, good = null, spins = 0, told = 0, lost = 0, leaving = false; const speak = (id, text, on = opt[id]) => { told = g.t; g.speak(id, text, on); };
  const solid = (x, s) => g.moon.solid(x, s);
  function place(x, s, yaw, v = 0) {
    Object.assign(r, { x, s, yaw, y: solid(x, s) + R + 0.02, vx: Math.sin(yaw) * v, vs: Math.cos(yaw) * v, vy: 0, steer: 0, gas: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, c: [0.05, 0.05, 0.05, 0.05], lift: [0, 0, 0, 0], spin: [0, 0, 0, 0], on: 4, air: 0, flew: 0, hopped: false, buf: 99, stuck: 0, foot: 0, drift: 0, give: 0, giveV: 0, best: 0 });
  }
  function newGame() { place(HOME.x, HOME.s, HOME.yaw); for (let i = 0; i < 150; i++) springs(); good = { ...HOME }; parked = true; lost = 0; leaving = false; }
  function enter() { parked = false; leaving = false; Object.assign(cam, { x: r.x, y: r.y, s: r.s, yaw: g.foot.cam.yaw, up: 0, v: 0, fresh: false, look: 0 }); cam.yaw = r.yaw + wrap(cam.yaw - r.yaw); }

  /** Four wheels on springs: lifts, tips and rolls the frame, and says how many wheels touch. */
  function springs() {
    const fx = Math.sin(r.yaw), fs = Math.cos(r.yaw); let sum = 0, tp = 0, tr = 0, n = 0, deep = 0; r.slope = 0; r.bank = 0;
    CORNER.forEach(([a, b], i) => {
      const h = solid(r.x + fs * a * X + fx * b * Z, r.s - fx * a * X + fs * b * Z) + R, own = r.y + b * Z * r.pitch + a * X * r.roll, c = h - own + DROOP; let F = 0;
      if (c > 0) { F = Math.max(0, SOFT * c + STIFF * c * c * c + DAMP * clamp(c - Math.max(0, r.c[i]), -0.06, 0.06)); n++; deep = Math.max(deep, c - MAX); }
      r.c[i] = Math.max(c, 0); r.lift[i] = Math.max(-DROOP, Math.min(h - own, MAX - DROOP)); sum += F; tp += F * b * Z; tr += F * a * X; r.slope += h * b / (4 * Z); r.bank += h * a / (4 * X);
    });
    r.vy += sum - G; r.pitchV = (r.pitchV + tp / 0.9) * 0.975; r.rollV = (r.rollV + tr / 0.62) * 0.965; if (!n) { const to = clamp(r.vy / Math.max(0.05, Math.hypot(r.vx, r.vs)) * 0.7, -0.4, 0.3); r.pitchV += (to - r.pitch) * 0.0009; r.rollV -= r.roll * 0.0014; r.pitchV *= 0.985; }
    r.y += r.vy; r.pitch = clamp(r.pitch + r.pitchV, -0.75, 0.75); r.roll = clamp(r.roll + r.rollV, -0.6, 0.6); if (deep > 0) { r.y += deep; r.vy = Math.max(r.vy, 0); } return n;
  }
  function hop() { r.vy = Math.max(r.vy, 0) + DRIVE.hop; r.hopped = true; r.buf = 99; r.air = COYOTE + 1; sfx.play('jump'); g.H.done('hop'); }

  function step(i) {
    const fx = Math.sin(r.yaw), fs = Math.cos(r.yaw), was = r.on, fell = r.vy; let v = r.vx * fx + r.vs * fs, side = r.vx * fs - r.vs * fx; const steer = opt.easing ? 0 : 1;
    if (i.pressed.act && !leaving) { leaving = true; g.H.done('out'); } const ix = leaving ? 0 : i.x, iy = leaving ? 0 : i.y, back = iy < -0.25, gas = leaving ? 0 : Math.max(iy, Math.abs(ix) > 0.3 && !back ? 0.4 : 0);
    // engine and steering: eased, or straight to the number
    r.gas = steer ? Math.max(0, gas) : r.gas + (Math.max(0, gas) - r.gas) * EASE.engine; const lock = 0.62 / (1 + (Math.abs(v) / 0.1) ** 2.4 * 1.6), want = ix * lock; r.steer = steer ? r.steer + clamp(want - r.steer, -0.03, 0.03) : r.steer + (want - r.steer) * EASE.steer;
    const grip = r.on / 4, loose = smooth(0.0, 0.45, noise(r.x * 0.075 + 3, r.s * 0.075)); r.loose = loose;
    if (r.on) {
      if (back || leaving) v = v > 0.004 ? Math.max(0, v - DRIVE.brake * grip) : leaving ? v * 0.8 : Math.max(-0.05, v - DRIVE.go * 0.7 * grip); else v += DRIVE.go * r.gas * grip * clamp((DRIVE.top - v) / 0.03, 0, 1);
      v *= 1 - 0.0035 * grip * (gas > 0.1 ? 0.25 : 1); side *= 1 - mix(0.13, 0.03, loose * 0.8 + 0.2 * clamp(Math.abs(r.steer) * v * 12, 0, 1)) * grip; r.yaw += v * Math.tan(r.steer) / (2 * Z) * grip * 1.15; r.drift = side;
    } else r.yaw += r.steer * 0.012;
    const nx = Math.sin(r.yaw), ns = Math.cos(r.yaw); r.vx = nx * v + ns * side; r.vs = ns * v - nx * side; if (r.on) { r.vx -= G * (nx * r.slope + ns * r.bank) * grip; r.vs -= G * (ns * r.slope - nx * r.bank) * grip; }
    // rocks and cliffs stop it, everything lower is rolled over
    const sp = Math.hypot(r.vx, r.vs), ux = r.vx / (sp || 1), us = r.vs / (sp || 1), low = r.y - R; if (sp > 0.004 && Math.max(solid(r.x + ux * 1.75, r.s + us * 1.75), solid(r.x + ux * 1.6 + us * 0.8, r.s + us * 1.6 - ux * 0.8), solid(r.x + ux * 1.6 - us * 0.8, r.s + us * 1.6 + ux * 0.8)) - low > (r.on ? 1.25 : 0.7)) { if (sp > 0.05) { sfx.play('hit'); g.shake(sp, 'Drove into rock.'); if (opt.hitstop) g.freeze(4); speak('hitstop', opt.hitstop ? 'The picture held for 4 frames on that knock.' : 'Hit rock at speed and nothing held.'); } r.vx *= -0.3; r.vs *= -0.3; }
    if (r.x > 48 && r.vx > 0 || r.x < -34 && r.vx < 0) r.vx *= -0.2; if (r.s > 346 && r.vs > 0 || r.s < 91 && r.vs < 0) r.vs *= -0.2; r.x += r.vx; r.s += r.vs;
    // hop, with the same two kinds of help as on foot
    r.buf++; if (i.pressed.jump && !leaving) { r.buf = 0; if (r.on >= 2) hop(); else if (!r.hopped && r.air <= COYOTE) { if (opt['coyote-time']) { const k = r.air; hop(); speak('coyote-time', `Hopped ${frames(k)} after the wheels left the ground.`); } else speak('coyote-time', `Pressed ${frames(r.air)} after the wheels left the ground, so no hop.`, false); } }
    r.on = springs(); const speed = Math.hypot(r.vx, r.vs); r.flew = r.on ? 0 : r.flew + 1; r.air = r.on ? 0 : r.air + 1; if (r.flew > r.best) r.best = r.flew;
    if (r.on && !was) touch(-fell); if (r.on >= 2) { r.hopped = r.vy > 0.01 && r.hopped; if (r.buf <= BUFFER && r.buf > 0) { if (opt['jump-buffer']) { const k = r.buf; hop(); speak('jump-buffer', `Pressed ${frames(k)} before landing, hopped on contact.`); } else { speak('jump-buffer', `Pressed ${frames(r.buf)} before landing, so no hop.`, false); r.buf = 99; } } }
    // springs you can see: the frame gives and comes back
    r.giveV += -r.give * 0.05 - r.giveV * 0.2; r.give += r.giveV; if (!opt['squash-and-stretch']) r.give = r.giveV = 0;
    r.spin.forEach((_, k) => { const ground = v / R; r.spin[k] += r.c[k] > 0 ? ground * (1 + (1 - Math.min(1, v / 0.1)) * r.gas * 0.5) : Math.max(ground, r.gas * 0.3); }); trail(v, speed, gas); keep(speed, gas); pose(); follow(speed); if (leaving && speed < 0.012 && r.on) out();
    g.H.num(r.flew > 24 ? `In the air ${(r.flew / 60).toFixed(1)} s` : `${Math.round(speed * 216)} km/h`);
  }
  function touch(speed) {
    const hard = clamp((speed - 0.015) / 0.045, 0, 1); if (speed > 0.012) sfx.play('land'); if (hard <= 0.05) return; if (opt['squash-and-stretch']) r.giveV += 0.02 + 0.035 * hard; g.shake(0.03 + 0.07 * hard, 'Four wheels came down hard.'); let n = 0;
    if (opt['landing-dust']) for (const [a, b] of CORNER) for (let k = 0; k < 2 + Math.round(2 * hard); k++) { n++; const w = Math.random() * 6.28, q = 0.012 + Math.random() * 0.02; g.W.dust.fling(r.x + Math.cos(r.yaw) * a * X + Math.sin(r.yaw) * b * Z, r.y - R + 0.05, r.s - Math.sin(r.yaw) * a * X + Math.cos(r.yaw) * b * Z, Math.cos(w) * q + r.vx * 0.55, 0.008 + Math.random() * 0.014, Math.sin(w) * q + r.vs * 0.55, 0.07 + Math.random() * 0.09); }
    if (hard > 0.4 && g.t - told > 200) { const id = ['squash-and-stretch', 'landing-dust'][spins++ % 2], on = opt[id]; speak(id, id === 'landing-dust' ? (on ? `${n} clumps thrown from four wheels.` : 'Landed from that high and no dust.') : on ? 'Springs and frame gave, then came back.' : 'Landed like a block of wood.', on); }
  }
  function trail(v, speed, gas) {
    if (!r.on) return; r.foot += speed; const fx = Math.sin(r.yaw), fs = Math.cos(r.yaw); if (r.foot > 0.66) { r.foot = 0; for (const a of [-1, 1]) if (r.c[a < 0 ? 2 : 3] > 0) g.W.tracks.add(r.x + fs * a * X - fx * Z, r.s - fx * a * X - fs * Z, r.yaw); }
    const slip = Math.abs(r.drift) * 3 + (gas > 0.3 ? 0.05 : 0) + speed * 0.5; if (opt['landing-dust'] && speed > 0.035 && g.t % 3 === 0 && Math.random() < slip * 7 + 0.15) { const a = g.t % 2 ? 1 : -1, k = 0.5 + Math.random() * 0.6; g.W.dust.fling(r.x + fs * a * X - fx * (Z + 0.3), r.y - R + 0.12, r.s - fx * a * X - fs * (Z + 0.3), r.vx * 0.35 - fx * 0.03 * k + fs * (r.drift * 1.4 + (Math.random() - 0.5) * 0.012), (0.012 + speed * 0.13) * k, r.vs * 0.35 - fs * 0.03 * k - fx * (r.drift * 1.4 + (Math.random() - 0.5) * 0.012), 0.05 + Math.random() * 0.08, 120); }
    if (g.t % 8 === 0 && speed > 0.02) g.rumble(0.12 + speed * 1.4);
  }
  /** Never stuck: in the rille, or pushing without moving, it goes back to the last good place. */
  function keep(speed, gas) {
    const inside = rille(r.x, r.s) < -1.2, deep = inside && r.y < good.y - 3.2; if (r.on === 4 && !inside && rille(r.x, r.s) > 2 && Math.abs(r.slope) < 0.3 && Math.abs(r.bank) < 0.3 && g.t % 30 === 0) good = { x: r.x, s: r.s, yaw: r.yaw, y: r.y };
    r.stuck = gas > 0.3 && speed < 0.012 && !leaving ? r.stuck + 1 : 0; if (!deep && r.stuck < 90) return;
    if (deep) { g.falls++; lost++; sfx.play('fall'); const d = good.s < RILLE.s ? 1 : -1, s = RILLE.s - d * 45; g.say('The gap swallowed it. Full speed off the lip.'); place(laneX(s), s, d > 0 ? Math.atan2(laneX(s + 12) - laneX(s), 12) : Math.PI + Math.atan2(laneX(s) - laneX(s - 12), 12), 0.13); r.best = 0; cam.yaw = r.yaw; } else { place(good.x, good.s, good.yaw + Math.PI * 0.15); }
    Object.assign(cam, { x: r.x, y: r.y, s: r.s, fresh: false }); g.blink();
  }
  /** Quiet help after two misses: a little more lift at the lip. */
  function help() { if (lost >= 2 && r.on <= 2 && !r.helped && Math.abs(rille(r.x, r.s)) < 1.2 && Math.hypot(r.vx, r.vs) > 0.1) { r.vy += 0.006 * Math.min(3, lost - 1); r.helped = 1; } if (r.on === 4) r.helped = 0; }
  function out() { parked = true; leaving = false; const a = -1.75; let x = r.x + Math.cos(r.yaw) * a, s = r.s - Math.sin(r.yaw) * a; if (Math.abs(solid(x, s) - r.y + R) > 0.6) { x = r.x + Math.cos(r.yaw) * -a; s = r.s + Math.sin(r.yaw) * a; } g.to('foot', { x, s, yaw: r.yaw }); }

  function pose() {
    const q = opt['squash-and-stretch']; g.W.rover.pose({ lift: q ? r.lift : [0, 0, 0, 0], spin: r.spin, steer: -r.steer, give: r.give });
    if (!parked) g.W.hero.pose({ sit: true, crouch: clamp(r.give * 4, 0, 1), t: g.t, turn: clamp(r.steer * 2, -0.6, 0.6), sy: 1 - r.give * 0.4 });
  }
  function follow(speed) {
    const drift = Math.atan2(r.vx, r.vs), head = speed > 0.03 && Math.abs(wrap(drift - r.yaw)) < 1.2 ? r.yaw + wrap(drift - r.yaw) * 0.35 : r.yaw; cam.yaw += opt.easing ? clamp(wrap(head - cam.yaw) * 0.055, -0.035, 0.035) : clamp(wrap(head - cam.yaw), -0.022, 0.022); cam.look = clamp(cam.look * 0.96 + g.drag.take(), -2.4, 2.4);
    cam.x = g.follow(cam.x, r.x + r.vx * 5, 0.2, 0.26); cam.s = g.follow(cam.s, r.s + r.vs * 5, 0.2, 0.26); cam.y = g.follow(cam.y, r.y, r.on ? 0.1 : 0.13, 0.07); cam.v += (speed - cam.v) * 0.04; aim();
  }
  function aim() {
    const { eye, look } = g.view, m = (a, b) => a + (b - a) * g.tall, yaw = cam.yaw + cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), fast = cam.v / DRIVE.top, dist = m(6.6, 9.4) + fast * 1.6, high = m(2.15, 3.6) + fast * 0.25;
    eye.set(cam.x - sy * dist, cam.y + high, -(cam.s - cy * dist)); look.set(cam.x + sy * 6, cam.y + m(1.15, 0.9), -(cam.s + cy * 6)); let need = solid(eye.x, -eye.z) + 0.6; for (let k = 1; k < 7; k++) { const q = k / 8, x = eye.x + (r.x - eye.x) * q, s = -eye.z + (r.s + eye.z) * q; need = Math.max(need, (solid(x, s) + 0.4 - (r.y + 0.7) * q) / (1 - q)); }
    cam.up += (clamp(need - eye.y, 0, 7) - cam.up) * (cam.fresh ? 0.15 : 1); cam.fresh = true; eye.y = Math.max(eye.y + cam.up, solid(eye.x, -eye.z) + 0.45); look.y -= cam.up * 0.4; Object.assign(g.view, { fov: m(52, 64) + fast * 9, sx: m(0, 90), dy: m(-30, -20) });
  }
  function draw() {
    const o = g.W.rover.root; o.position.set(r.x, r.y, -r.s); o.rotation.set(-r.pitch, Math.PI - r.yaw, -r.roll, 'YXZ'); g.W.rover.edge.value.set(g.moon.shadow(r.x, r.s), r.x, -r.s, 0); if (parked) return;
    const h = g.W.hero.root, [a, b, c] = g.W.rover.SEAT; h.rotation.set(-r.pitch, Math.PI - r.yaw, -r.roll, 'YXZ'); h.position.set(a, b - 0.52 - r.give, c).applyEuler(h.rotation).add(o.position);
  }
  function bot(i) {
    if (leaving) return; const n = g.got[2] ? 1 : 0, d = n ? -1 : 1, v = Math.hypot(r.vx, r.vs); let x, s; if (n && r.s < 135) { x = PAD.x + 6; s = PAD.s - 2; if (Math.hypot(x - r.x, s - r.s) < 6) { i.pressed.act = true; return; } } else if (!n && r.s > 303) { x = FINDS[2].x; s = FINDS[2].s; } else { s = r.s + d * (r.s > 240 && r.s < 300 ? 20 : 13); x = laneX(s); }
    const off = wrap(Math.atan2(x - r.x, s - r.s) - r.yaw); i.x = clamp(off * 2.2, -1, 1); i.y = 1; const near = !n && r.s > 303 ? Math.hypot(x - r.x, s - r.s) : 99; if (v > 0.025 + near * 0.006 || Math.abs(off) > 1 && v > 0.07 || n && r.s < 138 && v > 0.07) i.y = -1;
  }
  return { r, enter, newGame, step(i) { help(); step(i); }, bot, draw, pose, aim, cam, get at() { return r; }, get parked() { return parked; }, get canLeave() { return !leaving; } };
}
