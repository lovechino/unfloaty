// Mesa Run: a short 3D platformer. d is distance along the course; the camera always looks that way, so up on the stick is always forward.
import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import { THREE, C, world, coyote3d, beetle3d, horizon, particles } from '../_kit/kit3d.js';
import { PLATS, FERRY, FIRE, SHARDS, WALKERS, FLYERS } from './course.js';
import { mesa, backdropRocks, shard, wings, camp } from './scenery.js';

const RUN = 0.125, JUMP = 0.28, UP = 0.0124, DOWN = 0.021, MAX_FALL = 0.42, CUT = 0.35, MIN_HOLD = 4; // units and 1/60 s frames
const COYOTE = 7, BUFFER = 8, FOOT = 0.25, TALL = 1.35;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), toward = (v, to, by) => v < to ? Math.min(to, v + by) : Math.max(to, v - by), ease = k => k * k * (3 - 2 * k);
const frames = n => `${n} frame${n === 1 ? '' : 's'}`;

document.getElementById('game').style.minHeight = 'min(560px, 100svh)'; // a phone on its side is shorter than the kit's minimum, which would push the buttons off the screen
runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  const w = world(canvas, { fov: 46, low: '#ffe3bf', fog: [34, 125], sun: [7, 17, 8], shadow: 17, hemi: ['#e9f7ff', '#ee9a66', 1.75] }), { scene, camera } = w;
  w.renderer.localClippingEnabled = true;
  const sky = horizon({ seed: 6, y: -17, near: 95, sunAt: [-0.34, 0.03, -1], colors: ['#f8c9a4', '#f0a67f', '#dd7a5b'] }); scene.add(sky);
  const clouds = backdropRocks(scene), fx = particles(scene, 200), hero = coyote3d({ scarf: '#12a594' }); scene.add(hero.root);
  hero.root.traverse(o => { o.castShadow = false; }); // only the shadow straight below, so there is one place to look when landing
 
  const plats = PLATS.map((p, i) => ({ ...p, i, mesh: mesa(p, i), dip: 0, dipV: 0, t: 0, solid: true, vx: 0 })); plats.forEach(p => scene.add(p.mesh));
  const shards = SHARDS.map(s => ({ ...s, ...shard(), got: 0, fly: -1 })); shards.forEach(s => scene.add(s.root));
  const walkers = WALKERS.map(b => ({ ...b, ...beetle3d({ r: 0.62 }), x: b.x0, dead: 0 })), flyers = FLYERS.map(b => { const k = beetle3d({ r: 0.5, color: '#c2335a', light: '#ff9aa0' }); return { ...b, ...k, wings: wings(k, 0.5), x: b.x0, y: b.y0, hit: 0 }; });
  for (const b of [...walkers, ...flyers]) scene.add(b.root);
  const fire = camp(FIRE); scene.add(fire.root);
  // the shadow straight below the feet, cut off at the edge of whatever it falls on
  const cuts = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(n => new THREE.Plane(new THREE.Vector3(...n), 0));
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, clippingPlanes: cuts })); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; scene.add(blob);

  let p, t, safe, got, time, won, fireK, falls, told, lastSay, was = '', cam, aspect = 1.78, wide = 1;
  const speak = (id, text, on) => { lastSay = t; say(id, text, on); };
  const dust = (n, power, size = 0.15) => fx.burst(p.x, p.y + 0.1, -p.d, { n, power, up: 0.035, size, life: 26, gravity: 0.0012, spread: 0.28, color: ['#fff3dc', '#ffe0b0', '#ffffff'] });

  function reset() {
    p = { x: 0, d: 0, y: 0, vx: 0, vd: 0, vy: 0, on: 0, last: 0, air: 0, jumped: false, cut: false, hold: 0, let: 0, buf: 99, missed: false, yaw: Math.PI, sq: 0, sqV: 0, run: 0, stun: 0, safeT: 0, step: 0, late: 0 };
    t = 0; safe = { x: 0, d: 0, i: 0 }; got = time = won = falls = 0; fireK = 0.62; told = {}; lastSay = -999; fx.clear();
    plats.forEach(q => Object.assign(q, { x: q.x0, y: q.y0, t: 0, solid: true, dip: 0, dipV: 0 })); shards.forEach(s => Object.assign(s, { got: 0, fly: -1 })); walkers.forEach(b => { b.dead = 0; }); flyers.forEach(b => { b.hit = 0; b.up = 0; });
    cam = { x: 0, y: 0, d: 0, lx: 0, ld: 0, title: cam?.title ?? 1, win: 0 }; bot.wait = 0; bot.tries = 0; bot.late = 0;
    hud('shards', `Sun shards 0 of ${shards.length}`); hud('time', '0:00');
  }

  function jump() {
    p.vy = JUMP; p.jumped = true; p.cut = false; p.hold = 0; p.let = 0; p.buf = 99; p.on = -1; p.air = COYOTE + 1;
    if (opt['squash-and-stretch']) { p.sq = 0.2; p.sqV = 0; } if (opt['landing-dust']) dust(4, 0.05, 0.12); sfx.play('jump');
  }
  function land(q, speed) {
    p.on = p.last = q.i; p.vy = 0; p.air = 0; p.jumped = false; q.dipV -= speed * 0.22;
    if (q.kind === 'stone' && !q.t) q.t = 1;
    if (speed > 0.06) sfx.play('land'); const hard = clamp((speed - 0.08) / 0.27, 0, 1);
    if (hard > 0) { if (opt['squash-and-stretch']) { p.sq = -(0.12 + 0.18 * hard); p.sqV = 0; } if (opt['landing-dust']) dust(Math.round(4 + 6 * hard), 0.07 + 0.05 * hard, 0.14 + 0.05 * hard); }
    // name the two visual techniques now and then, never on top of another message
    if (hard > 0.7 && t - lastSay > 170) for (const id of ['squash-and-stretch', 'landing-dust']) if (!(t - told[id] < 1100)) {
      told[id] = t; const on = opt[id];
      if (id === 'landing-dust') speak(id, on ? `${Math.round(4 + 6 * hard)} puffs for this landing.` : 'Hard landing, no dust.', on); else speak(id, on ? `Landed hard: ${Math.round(12 + 18 * hard)}% shorter for a moment.` : 'Hard landing, same stiff shape.', on); break;
    }
    if (p.buf <= BUFFER) { if (opt['jump-buffer']) { const n = p.buf; jump(); speak('jump-buffer', `Pressed ${frames(n)} before landing, jumped on contact.`); } else if (!p.missed) { speak('jump-buffer', `Pressed ${frames(p.buf)} before landing, so no jump.`, false); p.buf = 99; } }
  }
  function drop() { // back to the last solid mesa, close behind where it went wrong
    const q = plats[safe.i]; falls++; sfx.play('fall'); Object.assign(p, { x: clamp(safe.x, q.x - q.w / 2 + 1.1, q.x + q.w / 2 - 1.1), d: clamp(safe.d, q.d0 + 0.9, Math.max(q.d0 + 0.9, q.d1 - 3)), y: q.y + 2.6, vx: 0, vd: 0, vy: 0, on: -1, air: 99, jumped: true, cut: true, buf: 99, stun: 12, sq: 0.15, sqV: 0, yaw: Math.PI, last: safe.i });
    bot.tries++; bot.wait = 0; plats.forEach(s => { if (s.kind === 'stone' && s.t) { s.t = 0; s.solid = true; s.y = s.y0; } });
  }

  function movePlats() {
    for (const q of plats) {
      q.dipV += -q.dip * 0.09 - q.dipV * 0.2; q.dip += q.dipV; q.vx = 0;
      if (q.kind === 'ferry') { const c = t % (2 * (FERRY.rest + FERRY.travel)), half = FERRY.rest + FERRY.travel, k = ease(clamp(((c % half) - FERRY.rest) / FERRY.travel, 0, 1)), a = c < half ? k : 1 - k, x = FERRY.from + (FERRY.to - FERRY.from) * a; q.vx = x - q.x; q.x = x; if (p.on === q.i) p.x += q.vx; }
      if (q.kind === 'stone' && q.t) { q.t++; if (q.t > 44) { q.solid = false; q.y = q.y0 - (q.t - 44) ** 2 * 0.008; if (p.on === q.i) p.on = -1; } if (q.t > 170) { q.t = 0; q.y = q.y0; q.solid = true; q.dipV = 0.05; } }
    }
  }

  function step(i) {
    t++; if (!won) { time++; if (time % 6 === 0) hud('time', `${Math.floor(time / 3600)}:${String(Math.floor(time / 60) % 60).padStart(2, '0')}`); }
    const now = Object.values(opt).join(); if (now !== was) { was = now; told = {}; }
    // squash (negative) and stretch (positive) spring back to 0; only the picture changes
    p.sqV += -p.sq * 0.11 - p.sqV * 0.42; p.sq += p.sqV; if (!opt['squash-and-stretch']) p.sq = p.sqV = 0;
    movePlats(); if (p.stun) p.stun--; if (p.safeT) p.safeT--;
    let ix = i.x, iy = i.y; if (won || p.stun > 4) ix = iy = 0;
    // run: quick to start, quicker to stop, loose but generous in the air
    const ground = p.on >= 0, a = ground ? 0.014 : 0.0095, b = ground ? 0.02 : 0.006, tx = ix * RUN, td = iy * RUN;
    if (ground && opt['landing-dust'] && Math.hypot(p.vx, p.vd) > 0.09 && p.vx * tx + p.vd * td < -0.004) dust(4, 0.05, 0.12);
    p.vx = toward(p.vx, tx, Math.abs(tx) > 0.01 ? a * (p.vx * tx < 0 ? 1.8 : 1) : b); p.vd = toward(p.vd, td, Math.abs(td) > 0.01 ? a * (p.vd * td < 0 ? 1.8 : 1) : b);
    // jump: from the ground, just after the edge (coyote time), or remembered from just before landing (buffer, see land())
    if (p.on < 0) p.air++; p.buf++;
    if (i.pressed.jump && !won) {
      p.buf = 0; p.missed = false; const late = p.air;
      if (ground) jump(); else if (!p.jumped && late <= COYOTE) { if (opt['coyote-time']) { jump(); p.late = late; speak('coyote-time', `Jumped ${frames(late)} after the edge.`); } else { p.missed = true; speak('coyote-time', `Pressed ${frames(late)} after the edge, so no jump.`, false); } }
    }
    if (p.jumped && p.vy > 0 && !p.cut) {
      if (i.held.jump && !p.let) p.hold++; else if (!p.let) p.let = Math.max(1, p.hold);
      if (p.let && opt['variable-jump-height'] && JUMP - p.vy >= UP * MIN_HOLD - 1e-6) { p.cut = true; p.vy *= CUT; const near = flyers.some(f => f.d > p.d - 1 && f.d - p.d < 5 && Math.abs(f.x - p.x) < 4); if (near && t - lastSay > 100) speak('variable-jump-height', `Let go after ${frames(p.let)}, so a small hop.`); }
    }
    const before = p.y; if (p.on < 0) { p.vy = Math.max(-MAX_FALL, p.vy - (p.vy > 0 ? UP : DOWN)); p.y += p.vy; } p.x += p.vx; p.d += p.vd;
    // rocks: stand on top, get pushed out of the sides
    const stood = p.on; p.on = -1;
    for (const q of plats) {
      if (!q.solid || p.d < q.d0 - 1 || p.d > q.d1 + 1) continue; const ox = q.w / 2 + FOOT - Math.abs(p.x - q.x), od = q.l / 2 + FOOT - Math.abs(p.d - q.d); if (ox <= 0 || od <= 0) continue;
      if (stood === q.i) { p.y = q.y; p.on = q.i; p.air = 0; } else if (p.vy <= 0 && before >= q.y - 0.3 && p.y <= q.y) { const v = -p.vy; p.y = q.y; land(q, v); }
      else if (p.y < q.y - 0.3 && p.y + TALL > q.y - q.h) { if (ox < od) { p.x += Math.sign(p.x - q.x) * ox; p.vx = 0; } else { p.d += Math.sign(p.d - q.d) * od; p.vd = 0; } }
    }
    if (stood >= 0 && p.on < 0 && !p.jumped) p.air = 0;
    if (p.on >= 0) { p.jumped = false; const q = plats[p.on]; if (q.kind === 'mesa' && p.air === 0) { if (q.i > safe.i) bot.tries = 0; safe.x = p.x; safe.d = p.d; safe.i = q.i; } }

    creatures(); pickUps(); if (!won && p.y < plats[safe.i].y - 6.5) drop();
    if (!won && p.on === plats.length - 1 && Math.hypot(p.x - FIRE.x, p.d - FIRE.d) < 3) win(); if (won) party();
    looks(); follow(i.playing); fx.step();
  }

  function creatures() {
    for (const b of walkers) {
      const a = t * 0.013; b.x = b.x0 + Math.sin(a) * b.range; b.dir = Math.cos(a) > 0 ? 1 : -1; if (b.dead) { b.dead++; continue; }
      const h = p.y - b.y, near = Math.hypot(p.x - b.x, p.d - b.d); if (near > 1.05 || h > 0.85) continue;
      if (p.vy < 0 && h > 0.2) { b.dead = 1; p.vy = 0.23; p.jumped = true; p.cut = true; p.air = 99; p.sq = opt['squash-and-stretch'] ? 0.16 : 0; p.sqV = 0; sfx.play('hit'); fx.burst(b.x, b.y + 0.5, -b.d, { n: 14, color: ['#4fb39a', C.cactus, C.cream], power: 0.11, up: 0.12, size: 0.14, life: 34, gravity: 0.008 }); }
      else if (!p.safeT) { const k = 1 / (near || 1); p.vx = (p.x - b.x) * k * 0.13; p.vd = (p.d - b.d) * k * 0.13; p.vy = 0.12; p.on = -1; p.jumped = true; p.cut = true; p.air = 99; p.stun = 16; p.safeT = 50; sfx.play('hurt'); }
    }
    for (const f of flyers) {
      f.x = f.x0 + Math.sin(t * 0.03 + f.phase) * 0.35; f.up += ((bot.tries >= 3 ? 4 : 0) - f.up) * 0.05; f.y = f.y0 + f.up + Math.sin(t * 0.07 + f.phase + f.x0) * 0.06; // three falls in one place and they make room, so nobody stays stuck
      if (f.hit) f.hit--;
      if (p.vy > -0.2 && p.on < 0 && p.y + TALL > f.y && p.y < f.y + 0.6 && Math.hypot(p.x - f.x, p.d - f.d) < 0.86 && !p.safeT) {
        const let_ = p.let; p.vy = -0.09; p.vx *= 0.3; p.vd *= 0.3; p.cut = true; p.stun = 14; p.safeT = 30; f.hit = 24; p.sq = opt['squash-and-stretch'] ? -0.22 : 0; p.sqV = 0; sfx.play('hurt'); fx.burst(p.x, p.y + 1.5, -p.d, { n: 7, color: [C.yellow, C.cream], power: 0.1, up: 0.07, size: 0.1, life: 24 });
        if (!opt['variable-jump-height']) speak('variable-jump-height', let_ ? `Let go after ${frames(let_)}, still went up into the beetle.` : 'A tap jumps as high as a hold, right into the beetle.', false);
      }
    }
  }
  function pickUps() {
    for (const s of shards) { if (s.got) { s.got++; continue; } if (won || Math.abs(p.d - s.d) > 1.1 || Math.hypot(p.x - s.x, p.d - s.d) > 1.1 || Math.abs(p.y + 0.75 - s.y) > 1.3) continue;
      s.got = 1; got++; hud('shards', `Sun shards ${got} of ${shards.length}`); sfx.play('coin'); fx.burst(s.x, s.y, -s.d, { n: 16, color: [C.yellow, '#fff6cf', '#ffa726'], power: 0.13, up: 0.08, size: 0.13, life: 32, gravity: 0.004 }); }
  }
  function win() { won = 1; p.vx = p.vd = 0; let n = 0; for (const s of shards) s.fly = s.got ? 24 + n++ * 10 : -1; hud('time', `Camp in ${Math.floor(time / 3600)}:${String(Math.floor(time / 60) % 60).padStart(2, '0')}`); party.end = 40 + n * 10 + 24; }
  function party() { // the shards fly into the fire, then the sky fills up
    won++; if (won < 60) { const x = FIRE.x + 1.7 - p.x, d = FIRE.d - 1.5 - p.d, l = Math.hypot(x, d), k = Math.min(1, 0.09 / (l || 1)); p.vx = x * k; p.vd = d * k; if (l < 0.1) p.vx = p.vd = 0; } else p.vx = p.vd = 0; // trot to a seat beside the fire
    for (const s of shards) if (s.fly > 0 && won === s.fly + 26) { fireK += 0.1; sfx.play('coin'); fx.burst(FIRE.x, FIRE.y + 1, -FIRE.d, { n: 6, color: ['#ff9f2e', C.yellow], power: 0.05, up: 0.14, size: 0.12, life: 30, gravity: 0.002 }); }
    if (won === party.end) { sfx.play('win'); fireK += 0.25; }
    if (won >= party.end && won < party.end + 170 && won % 17 === 0) { const k = Math.floor(won / 17), a = k * 2.4; fx.burst(FIRE.x + Math.cos(a) * 3.4, FIRE.y + 3.2 + (k % 3) * 0.7, -FIRE.d - 1.5 + Math.sin(a), { n: 16, color: [[C.yellow, '#fff6cf'], ['#ff6f7d', '#ffd9a8'], ['#4fb39a', C.cream]][k % 3], power: 0.17, up: 0.07, size: 0.14, life: 46, gravity: 0.0035 }); }
    if (won > party.end + 300) reset();
  }

  function looks() {
    const v = Math.hypot(p.vx, p.vd), sp = v / RUN; p.run += p.on >= 0 ? 0.45 + sp * 0.6 : 1;
    if (won && v < 0.015) { const to = -0.25; p.yaw += Math.sin(to - p.yaw) * 0.12; } else if (v > 0.015) { const to = Math.atan2(p.vx, -p.vd); p.yaw += Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) * (p.on >= 0 ? 0.28 : 0.16); }
    if (p.on >= 0 && sp > 0.5) { p.step += sp; if (p.step > 8.7) { p.step = 0; sfx.play('step'); } }
  }
  function follow(playing) {
    const calm = reduced(), g = plats[p.on >= 0 ? p.on : p.last], up = Math.max(p.y, g.y - 1.2);
    cam.lx += ((calm ? 0 : p.vx * 13) - cam.lx) * 0.05; cam.ld += ((calm ? 0 : p.vd * 12) - cam.ld) * 0.045;
    const far = Math.abs(cam.d - p.d) > 6 ? 0.2 : 0.13; cam.x += ((won && !calm ? FIRE.x + 0.5 : p.x + cam.lx) - cam.x) * far * 0.8; cam.d += (p.d + cam.ld - cam.d) * far; cam.y += (g.y + (up - g.y) * 0.3 - cam.y) * 0.08;
    cam.title = calm ? +!playing : toward(cam.title, +!playing, 0.035); cam.win = calm ? 0 : toward(cam.win, +(won > 0), 0.014);
  }

  function draw() {
    if (!p) return; const sq = p.sq, flail = p.on < 0 && !p.jumped && (p.air <= COYOTE && opt['coyote-time']), q = plats[p.on], dip = q ? q.dip : 0, dance = won > party.end ? Math.abs(Math.sin(won * 0.13)) : 0;
    hero.root.position.set(p.x, p.y + dip + dance * 0.55, -p.d); hero.root.rotation.y = p.yaw;
    const stretch = opt['squash-and-stretch'] && p.on < 0 ? clamp(Math.abs(p.vy) - 0.12, 0, 0.25) * 0.45 : 0, sy = 1 + sq + stretch; hero.pose({ t: p.run, speed: Math.hypot(p.vx, p.vd) / RUN + (flail ? 1 : 0), air: (p.on < 0 && !flail) || dance > 0.15, vy: won ? 0 : p.vy * 22, sx: 1 / Math.sqrt(sy), sy, hurt: p.stun > 4 && p.safeT > 0 });
    let under = null; for (const r of plats) if (r.solid && Math.abs(p.x - r.x) < r.w / 2 + 0.35 && Math.abs(p.d - r.d) < r.l / 2 + 0.35 && r.y <= p.y + 0.31) under = r;
    blob.visible = !!under; if (under) { const h = p.y - under.y, s = 0.52 - Math.min(0.16, h * 0.045); blob.position.set(p.x, under.y + under.dip + 0.025, -p.d); blob.scale.set(s, s, 1); blob.material.opacity = 0.62 - Math.min(0.2, h * 0.05); cuts[0].constant = -(under.x - under.w / 2); cuts[1].constant = under.x + under.w / 2; cuts[2].constant = under.d1; cuts[3].constant = -under.d0; }
    for (const r of plats) { r.mesh.position.set(r.x, r.y + r.dip + (r.t > 14 && r.t <= 44 ? Math.sin(r.t * 1.9) * 0.025 : 0), -r.d); r.mesh.visible = r.y > r.y0 - 14; }
    shards.forEach((s, k) => { const r = s.root; r.visible = !s.got || s.got < 12 || (won && s.fly > 0 && won > s.fly && won < s.fly + 26); if (!r.visible) return; const f = won && s.fly > 0 ? clamp((won - s.fly) / 26, 0, 1) : 0;
      if (f) r.position.set(p.x + (FIRE.x - p.x) * f, p.y + 1.4 + Math.sin(f * Math.PI) * 2.4 - f * 0.7, -(p.d + (FIRE.d - p.d) * f)); else r.position.set(s.x, s.y + Math.sin(t * 0.05 + k) * 0.1 + s.got * 0.13, -s.d); s.spin.rotation.y = t * (s.got ? 0.4 : 0.045) + k; r.scale.setScalar(f ? 0.7 : s.got ? Math.max(0.01, 1.15 - s.got * 0.1) : 1); s.halo.scale.setScalar(2.3 + Math.sin(t * 0.08 + k) * 0.2); });
    for (const b of walkers) { const d = b.dead; b.root.visible = b.d - p.d > -11 && b.d - p.d < 45 && d < 20; b.root.position.set(b.x, b.y, -b.d); b.root.rotation.y = b.dir > 0 ? Math.PI / 2 : -Math.PI / 2; const k = d ? 0.18 + 0.12 * Math.min(1, d / 20) : 1; b.pose({ t, speed: d ? 0 : 1, sy: k, sx: d ? 1.35 * Math.min(1, (20 - d) / 8) : 1 }); if (d) b.root.position.x = b.held ?? b.x; else b.held = b.x; }
    for (const f of flyers) { f.root.visible = f.d - p.d > -4.5 && f.d - p.d < 42; f.root.position.set(f.x, f.y + (f.hit ? Math.sin(f.hit * 0.8) * 0.12 * f.hit / 24 : 0), -f.d); f.root.rotation.set(0, Math.sin(t * 0.02 + f.phase) * 0.3, f.hit ? Math.sin(f.hit) * 0.25 : 0); f.pose({ t, speed: 0.3 }); const a = Math.sin(t * 1.3 + f.phase) * 0.6; f.wings[0].rotation.z = -a - 0.25; f.wings[1].rotation.z = a + 0.25; }
    fire.pose(t, fireK); clouds.position.x = Math.sin(t * 0.0006) * 8;

    // camera: fixed direction, behind and above; a tall screen needs a wider, higher view to show what is ahead
    const tall = clamp((1.25 - aspect) / 0.75, 0, 1), k = ease(cam.win), m = (a, b) => a + (b - a) * tall, back = m(9.4, 12.6) - k * 1.2, high = m(4.9, 7.6) - k * 1.3;
    camera.fov = m(46, 58); camera.position.set(cam.x, cam.y + high, -cam.d + back); camera.lookAt(cam.x, cam.y + m(0.7, 0.2) + k * 0.9, -cam.d - m(4.6, 2.6)); const c = ease(cam.title);
    camera.setViewOffset(1000 * aspect, 1000, -170 * aspect * c * (1 - tall), m(26, 60) + c * m(-50, 50), 1000 * aspect, 1000);
    sky.position.set(cam.x, 0, -cam.d); w.follow(cam.x, cam.y, -cam.d - 5); w.render();
  }

  // Plays the course the way a person would, sometimes a little late at an edge and a little early on a landing.
  function bot(i) {
    if (won || !p) return; const cur = plats[p.on >= 0 ? p.on : p.last], next = plats[cur.i + 1]; if (!next) { i.x = clamp((FIRE.x - p.x) * 0.5, -0.5, 0.5); i.y = 1; return; }
    let aim = clamp(next.x, cur.x - cur.w / 2 + 1, cur.x + cur.w / 2 - 1), go = 1; const steer = () => { i.x = clamp((aim - p.x) * 1.1 - p.vx * 5, -1, 1); if (Math.abs(i.x) < 0.06) i.x = 0; };
    const press = () => { i.pressed.jump = i.held.jump = true; };
    if (p.on < 0) {
      if (p.jumped && p.vy > 0) i.held.jump = !(bot.short && p.hold >= 4);
      if (!p.jumped) { if (bot.late && p.air + 1 >= bot.late) { bot.short = false; bot.late = 0; press(); } }
      const to = bot.stomp ? cur : next, fall = p.vy > 0 ? p.vy / UP + 16 : Math.max(0, (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * DOWN * (p.y - to.y)))) / DOWN), lands = p.d + p.vd * fall;
      if (bot.stomp) { aim = bot.stomp.dead ? p.x : bot.stomp.x; go = p.d > bot.stomp.d ? 0.3 : 1; } else { aim = next.kind === 'ferry' || cur.kind === 'ferry' ? next.x : next.x; go = lands > next.d + (next.kind === 'stone' ? 0.2 : next.hop ? 0.9 : 1.5) ? -0.4 : 1; }
      if (next.kind === 'stone' && p.jumped && p.vy < 0 && fall < 4.5 && fall > 0 && !bot.tries && Math.abs(lands - next.d) < 1.2 && plats[next.i + 1] && p.buf > 20) { bot.short = false; press(); } else if (p.buf < 12) i.held.jump = true;
      i.y = go; steer(); return;
    }
    bot.stomp = null; const b = walkers.find(k => !k.dead && k.d > p.d && k.d < cur.d1 && k.d > cur.d0), edge = cur.d1 - p.d;
    if (b) { aim = b.x + b.dir * 0.3; if (b.d - p.d < 2.55 && p.vd > 0.1) { bot.stomp = b; bot.short = true; press(); } }
    else {
      const s = shards.find(k => !k.got && k.d > p.d + 0.3 && k.d < cur.d1); if (s) aim = s.x;
      if (next.kind === 'ferry') { const c = t % (2 * (FERRY.rest + FERRY.travel)); if (edge < 1.4 && !(c < FERRY.rest - 12 && Math.abs(next.x - p.x) < 2)) go = p.vd > 0.02 ? -0.5 : 0; else if (edge < 0.6) { bot.short = true; press(); } }
      else if (cur.kind === 'ferry') { const s = shards[5]; aim = cur.x; go = clamp((cur.d - p.d) * 2 - p.vd * 6, -1, 1); if (!s.got && Math.abs(cur.x - s.x) < 0.6 && cur.vx > 0) { bot.stomp = { d: cur.d, x: 0, dead: 0, get x() { return cur.x; } }; bot.short = false; press(); } if (cur.x > next.x - 0.8) { go = 1; if (edge < 0.5) { bot.short = true; press(); } } }
      else { const late = !bot.tries && [0, 2].includes(cur.i) ? 4 : 0; bot.late = late; if (!late && edge < (cur.kind === 'stone' ? 0.6 : 0.2)) { bot.short = !!next.hop || cur.i === 3; press(); } }
    }
    i.y = go; steer();
  }
  return { step, draw, reset, bot, resize(a, b) { aspect = a / b; w.resize(a, b); },
    state: () => ({ t, x: p.x, y: p.y, d: p.d, vx: p.vx, vy: p.vy, vd: p.vd, on: p.on, air: p.air, late: p.late, jumped: +p.jumped, sq: +p.sq.toFixed(3), got, falls, won, time, safe: safe.i, dust: fx.count, calls: w.renderer.info.render.calls, tris: w.renderer.info.render.triangles, stomped: walkers.filter(b => b.dead).length }) };
});
