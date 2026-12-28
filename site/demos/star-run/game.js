import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import { THREE, particles } from '../_kit/kit3d.js';
import { Many, basic, boltShape, boulder, geode, guard, hoop, painted, ramp, rocket, smallBeetle, starShape, wingShape } from './art.js';
import { makeScene } from './scene.js';
import { STRETCHES, LENGTH } from './course.js';

// Every number that decides how it flies. Frames are 1/60 s, distances are world units (the rocket is 2.3 wide, 3.6 long).
const FLY = { x: 0.17, y: 0.14, ease: 0.2, maxX: 5.5, maxY: 3.2, world: 0.48 }, ROLL = { frames: 26, push: 0.3, wait: 14 };
const GUN = { cooldown: 8, most: 10, speed: 2.2, life: 44, width: 0.35, aim: 1.7 };
const CORE = 0.45, SOLID = 0.8, BOX = { x: 1.15, y: 1.0, up: 0.3 }; // the small circle used with hitbox on, and the drawn rocket used with it off
const HP = 5, MERCY = 90, FLASH = 5, FLASH_GAP = 20, HEAL = 10, HOOP = { mid: 4.2, tube: 1.6 };
const GUARD = { hearts: 3, hits: 8, closed: 125, open: 185, z: -31 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hearts = n => '♥\uFE0E'.repeat(Math.max(0, n)) + '♡\uFE0E'.repeat(Math.max(0, HP - Math.max(0, n)));

runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  document.querySelector('#game').style.minHeight = 'min(560px, 100svh)'; // keep the touch buttons on screen on a phone held sideways
  const heading = document.querySelector('.d-title h1'); // one line on a phone held sideways, so it clears the bar
  const S = makeScene(canvas), { scene, camera } = S, puffs = particles(scene, 150), ship = rocket(), boss = guard(); scene.add(ship.root, boss.root);
  const sets = { rock: [1, 2, 3].map(i => new Many(scene, boulder(i), 14)), geode: [1, 2].map(i => new Many(scene, geode(i), 14)), beetle: [new Many(scene, smallBeetle('#ff6f7d', '#ffd0a8'), 9), new Many(scene, smallBeetle('#28b8a4', '#c8ffe0'), 9)] };
  const wings = new Many(scene, wingShape(), 40, new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide })), stars = new Many(scene, starShape(), 60), bolts = new Many(scene, boltShape(), GUN.most, basic('#ffffff', { vertexColors: true, fog: false }));
  const chipGeo = new THREE.DodecahedronGeometry(1, 0), chipSet = new Many(scene, chipGeo, 150, new THREE.MeshToonMaterial({ gradientMap: ramp })), hoops = [0, 1, 2].map(() => { const m = new THREE.Mesh(hoop(), painted); m.visible = false; scene.add(m); return m; });
  const flat = (color, o) => basic(color, { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
  const sight = [[-15, 0.62, 0.8], [-30, 0.95, 0.5]].map(([z, r, opacity]) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.84, r, 4, 1, Math.PI / 4), flat('#d8fff2', { opacity })); m.position.z = z; scene.add(m); return m; }), shield = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.69, 44), flat('#fff3dc', { opacity: 0.85 })); scene.add(shield);
  const popShape = new THREE.Shape(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = i % 2 ? 0.5 : i % 4 ? 0.85 : 1.1; popShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const popGeo = new THREE.ShapeGeometry(popShape), pops = Array.from({ length: 7 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(popGeo, flat('#ff9a2e')), b = new THREE.Mesh(popGeo, flat('#fff6cf')); a.renderOrder = 5; b.renderOrder = 6; b.scale.setScalar(0.62); b.position.z = 0.05; g.add(a, b); g.visible = false; scene.add(g); return { g, f: 99, k: 1 }; });

  let t = 0, clock = 0, phase = 'fly', phaseT = 0, leg = 0, d = 0, next = 0, roll = 0, speed = FLY.world, near = 0, pass = 0, falls = [], playing = false, W = 1280, H = 720, shake = { px: 0, f: 0, n: 1 }, sayAt = -999, turn = 0, wantX = 0, wantY = 0;
  let obs = [], loot = [], shots = [], chips = []; const got = { stars: 0, broken: 0, beetles: 0, hurts: 0, fired: 0, chips: 0, grazes: 0 };
  const P = {}, B = {}, cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), sx: 0, sy: 0, set: false };
  const placeShip = () => Object.assign(P, { x: 0, y: 0, vx: 0, vy: 0, hp: HP, inv: 0, flash: 0, cool: 0, want: 0, guns: [99, 99], side: 0, rollF: 99, rollX: 1, rollY: 0, rollWait: 0, bank: 0, pitch: 0, spin: 0, wobble: 0, burst: 0, burstT: -99, first: 0, salvo: 0, salvoT: 0, dryAt: -1, kick: 0, spared: false });

  /** One message at a time, so they can be read. */
  function tell(id, text, on = opt[id], urgent = false) { if (phase === 'dive' || phase === 'won' || t - sayAt < (urgent ? 60 : 140)) return false; sayAt = t; say(id, text, on); return true; }
  function kick(px, frames) { if (!opt['screen-shake'] || reduced()) return; if (px >= shake.px * shake.f / shake.n) shake = { px, f: frames, n: frames }; }
  function sayHit(o, broke, n) {
    const ids = ['hit-flash', 'hit-particles', 'cooldown'], off = ids.slice(0, 2).filter(i => !opt[i]), from = off.length ? off : ids.filter(i => opt[i]); if (!from.length) return; const id = from[turn % from.length], what = o.k === 'beetle' ? 'beetle' : o.k === 'guard' ? 'heart' : 'rock';
    const text = id === 'hit-flash' ? (broke ? null : opt[id] ? `White for ${FLASH} frames: ${what === 'heart' ? 'the' : 'that'} ${what} took a hit.` : `${what === 'heart' ? 'The' : 'That'} ${what} took a hit and looks the same.`) : id === 'hit-particles' ? (opt[id] ? `${n} chips flew from the point of contact.` : broke ? `That ${what} broke and nothing flew off.` : `You hit the ${what} and nothing flew off.`) : `One bolt every ${GUN.cooldown} frames while you hold fire.`;
    if (text && tell(id, text)) turn++;
  }

  // ---- hits ----
  const chipCol = { rock: ['#ffb06a', '#e8744a', '#c04a40'], geode: ['#ffe2c4', '#fff29a', '#efb795'], beetle: ['#ff9aa4', '#5fd8c2', '#ffe98a'], ship: ['#fff0d6', '#ff6a55', '#ffd139'], guard: ['#1fae98', '#ffd139', '#ff9a76'] }, tint = new THREE.Color();
  function burst(x, y, z, kind, n, power, size, pop) {
    if (!opt['hit-particles']) return 0; got.chips += n;
    for (let i = 0; i < n; i++) { if (chips.length >= 150) chips.shift(); const a = Math.random() * Math.PI * 2, k = power * (0.35 + Math.random() * 0.75), l = 15 + Math.random() * 13; chips.push({ x, y, z, vx: Math.cos(a) * k, vy: Math.sin(a) * k, vz: 0.12 + Math.random() * 0.22, s: size * (0.5 + Math.random() * 0.9), l, n: l, r: Math.random() * 6, w: (Math.random() - 0.5) * 0.5, c: chipCol[kind][i % 3] }); }
    const p = pops.reduce((a, b) => a.f > b.f ? a : b); p.f = 0; p.k = pop; p.g.position.set(x, y, z + 0.3); p.g.rotation.z = t * 1.7; return n;
  }
  const flash = o => { if (opt['hit-flash'] && t - (o.lit ?? -99) >= FLASH_GAP) o.lit = t; };
  const giveStars = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.6, k = n > 1 ? 0.13 : 0; loot.push({ x, y, z, vx: Math.cos(a) * k, vy: Math.sin(a) * k, free: true, age: 9 }); } };
  function hitObject(o, x, y, z) {
    if (o.k === 'rock' || o.k === 'hoop') { sfx.play('tap'); puffs.burst(x, y, z, { n: 1, color: '#ffd9a8', power: 0.03, up: 0.03, size: 0.12, life: 10, gravity: 0 }); return; }
    o.hp--; o.jolt = 1; const broke = o.hp <= 0, big = o.r > 2, n = broke ? (big ? 15 : 12) : 5;
    if (!broke) { flash(o); burst(x, y, z, o.k, n, 0.13, 0.13, 0.55); sfx.play('tap'); } else {
      o.dead = true; burst(o.x, o.y, o.z + o.r * 0.5, o.k, n, 0.12 + o.r * 0.08, 0.13 + o.r * 0.12, 0.7 + o.r * 0.75); sfx.play('hit'); if (o.k === 'beetle') got.beetles++; else got.broken++; giveStars(o.x, o.y, o.z, o.k === 'beetle' ? 1 : o.r > 2 ? 5 : o.r > 1.3 ? 3 : 1);
      if (big) { kick(5, 14); sfx.play('land'); if (opt['screen-shake'] ? !reduced() && tell('screen-shake', 'A big rock broke: the picture jumped 5 pixels.') : tell('screen-shake', 'The biggest rock here broke and the picture sat still.')) return; }
    }
    sayHit(o, broke, n);
  }
  function hurt(o, x, y) {
    if (phase === 'lost' || phase === 'won' || phase === 'dive') return;
    if (opt['mercy-invincibility'] && P.inv > 0) { if (!P.spared && o !== P.by) { P.spared = true; tell('mercy-invincibility', `Hit again, no heart lost. ${P.inv} frames left.`, true, true); } return; }
    if (t - P.burstT > 30) { P.burst = 0; P.first = t; P.lowly = false; } P.burst++; P.burstT = t; P.hp--; P.by = o; P.spared = false; got.hurts++; if (opt['mercy-invincibility']) P.inv = MERCY;
    if (P.burst === 1) {
      sfx.play('hurt'); sfx.play('hit'); const a = Math.atan2(P.y - y, P.x - x); P.vx += Math.cos(a) * 0.12; P.vy += Math.sin(a) * 0.1; P.wobble = 1; if (opt['hit-flash']) P.flash = FLASH; burst(P.x - Math.cos(a) * 0.6, P.y - Math.sin(a) * 0.6, -0.4, 'ship', 12, 0.16, 0.16, 1.3); kick(8, 16);
      if (!opt.hitbox && !touches(o, true)) { P.lowly = true; tell('hitbox', 'Only the edge of the drawing touched, and it still counted.', false, true); }
      else if (!opt['screen-shake']) tell('screen-shake', 'You crashed and the picture sat still.', false, true); else if (opt['mercy-invincibility'] && turn++ % 2 === 0) tell('mercy-invincibility', `One heart lost, then safe for ${MERCY} frames.`, true, true); else if (!reduced()) tell('screen-shake', 'You were hit: the picture jumped 8 pixels.', true, true);
    }
    if (P.hp <= 0) { phase = 'lost'; phaseT = 0; falls[leg] = (falls[leg] ?? 0) + 1; sfx.play('fall'); }
  }
  /** Does this object touch the rocket right now? small: the forgiving shape, otherwise the drawn shapes. */
  function touches(o, small) {
    const dx = o.x - P.x, dy = o.y - P.y;
    if (o.k === 'hoop') { const l = Math.hypot(dx, dy) || 1; if (small) return Math.abs(l - HOOP.mid) < HOOP.tube * SOLID + CORE; const e = BOX.x * Math.abs(dx / l) + BOX.y * Math.abs(dy / l); return Math.abs(l - HOOP.mid) < HOOP.tube + e; }
    if (small) return Math.hypot(dx, dy) < o.r * SOLID + CORE; return Math.hypot(Math.max(0, Math.abs(dx) - BOX.x), Math.max(0, Math.abs(dy - BOX.up) - BOX.y)) < o.r;
  }

  // ---- the course ----
  const thin = i => { const f = falls[leg] ?? 0; return (f >= 3 && i.k === 'rock' && i.n % 3 === 0) || (f >= 5 && (i.dive || (i.k !== 'star' && i.m % 2 === 0))); }; // three falls in one stretch: every third boulder stays away; five: half of everything
  function spawn(i, z) { if (i.k === 'star') { loot.push({ x: i.x, y: i.y, z, vx: 0, vy: 0, age: 0 }); return; } if (thin(i)) return; obs.push({ ...i, z, x0: i.aim ? clamp(P.x + i.x, -5, 5) : i.x, y0: i.aim ? clamp(P.y + i.y, -3, 3) : i.y, x: 0, y: 0, age: 0, a: i.s * 1.7, jolt: 0, v: 0 }); const o = obs[obs.length - 1]; o.x = o.dive ? o.x0 * 1.7 : o.x0; o.y = o.dive ? o.y0 * 1.7 : o.y0; }
  function startLeg(n, from = 0) { leg = n; d = from; next = from ? STRETCHES[n].items.findIndex(i => i.s > from + 55) : 0; obs = []; loot = []; shots = []; phaseT = 0; if (n >= STRETCHES.length) { phase = 'boss'; startGuard(); } else phase = 'fly'; }
  function startGuard() { Object.assign(B, { on: true, st: 'enter', f: 0, x: 0, y: 14, z: GUARD.z, vx: 0, open: 0, hits: GUARD.hits, hearts: GUARD.hearts, wave: 0, jolt: 0, lit: -99, throwing: 0, spin: 0, k: 'guard' }); }
  function reset() { t = 0; clock = 0; roll = 0; near = 0; pass = 0; speed = FLY.world; falls = []; for (const k in got) got[k] = 0; chips = []; puffs.clear(); pops.forEach(p => { p.f = 99; }); B.on = false; sayAt = -999; turn = 0; shake = { px: 0, f: 0, n: 1 }; placeShip(); startLeg(0); cam.set = false; stepCam(); }

  function stepObjects(v) {
    if (phase === 'fly') { d += v; const L = STRETCHES[leg]; while (next < L.items.length && L.items[next].s - d < 130) { spawn(L.items[next], -(L.items[next].s - d)); next++; } if (d > L.len) startNext(); }
    for (const o of obs) {
      o.z += v + (o.vz ?? 0); o.age++; o.jolt *= 0.8;
      if (o.thrown) { o.x += o.vx; o.y += o.vy; } else if (o.dive) { if (o.z < -12) { o.x += clamp((P.x - o.x) * 0.02, -0.09, 0.09); o.y += clamp((P.y - o.y) * 0.02, -0.08, 0.08); } } else { const u = Math.min(1, Math.max(0, -o.z) / 14); o.x = o.x0 + (o.drift ? o.drift * o.z * 0.06 : 0) + (o.sway ? Math.sin(o.z * 0.07) * o.sway * u : 0); o.y = o.y0 + (o.sway ? Math.cos(o.z * 0.05) * 0.4 * u : 0); }
      const deep = o.k === 'hoop' ? 0.9 : 0.3 + o.r * 0.45;
      if (Math.abs(o.z) < deep) { const small = touches(o, true), full = small || touches(o, false); if (full && !small && opt.hitbox) o.graze = true; if (opt.hitbox ? small : full) { o.hit = true; hurt(o, o.x, o.y); } }
      else if (o.z > deep && !o.past) { o.past = true; if (o.graze && !o.hit && phase !== 'lost') { got.grazes++; sfx.play('swing'); tell('hitbox', o.k === 'hoop' ? 'The hoop scraped the paint. It did not count.' : `That ${o.k === 'beetle' ? 'beetle' : 'rock'} only touched the edge of the drawing. No hit.`, true, true); } }
    }
    obs = obs.filter(o => !o.dead && o.z < (o.k === 'hoop' ? 9 : 5));
    for (const s of loot) {
      s.z += s.free ? v * 0.55 : v; s.age++; s.x += s.vx; s.y += s.vy; s.vx *= 0.93; s.vy *= 0.93; const dx = P.x - s.x, dy = P.y - s.y, q = Math.hypot(dx, dy), reach = s.free ? 7 : 2.4;
      if (s.z > (s.free ? -30 : -9) && q < reach && phase !== 'lost') { const k = s.free ? 0.09 : 0.14; s.x += dx * k; s.y += dy * k; } if (s.free && s.age > 26) s.z += 0.5;
      if (s.z > -0.9 && q < 1.15 && phase !== 'lost') { s.dead = true; got.stars++; sfx.play('coin'); puffs.burst(s.x, s.y, 0, { n: 4, color: ['#ffd139', '#fff3dc'], power: 0.08, up: 0.07, size: 0.09, life: 14, gravity: 0 }); if (got.stars % HEAL === 0 && P.hp < HP) { P.hp++; sfx.play('grab'); puffs.burst(P.x, P.y + 0.6, 0, { n: 9, color: ['#ff5d6c', '#ffb0a8'], power: 0.07, up: 0.12, size: 0.13, life: 28, gravity: 0 }); } }
    }
    loot = loot.filter(s => !s.dead && s.z < 5);
  }
  function startNext() { const keep = obs, keepLoot = loot; startLeg(leg + 1); obs = keep.filter(o => o.z > -40); loot = keepLoot; if (P.hp < HP) P.hp++; }

  // ---- the gun ----
  function fire() {
    let tx = 0, ty = 0, bd = GUN.aim, tz = -60; const seen = (x, y, z, r) => { if (z > -7 || z < -92) return; const q = Math.max(0, Math.hypot(x - P.x, y - P.y) - r * 0.4) - z * 0.01; if (q < bd) { bd = q; tx = x - P.x; ty = y - P.y; tz = z; } };
    for (const o of obs) if (o.k === 'geode' || o.k === 'beetle') { const f = -o.z / (GUN.speed + speed); seen(o.thrown ? o.x + o.vx * f : o.x, o.thrown ? o.y + o.vy * f : o.y, o.z, o.r); } if (phase === 'boss' && B.st === 'open' && B.open > 0.8) seen(B.x, B.y, B.z + 2, 2.4);
    const s = P.side ? 1 : -1; P.side ^= 1; P.guns[s > 0 ? 1 : 0] = 0; const n = Math.max(6, -tz / (GUN.speed + speed)), far = bd < GUN.aim; shots.push({ x: P.x + s * 0.45, y: P.y - 0.1, z: -1.4, vx: ((far ? tx : 0) - s * 0.45) / n, vy: ((far ? ty : 0) + 0.1) / n, life: GUN.life }); got.fired++; P.kick = 1; sfx.play(got.fired % 2 ? 'step' : 'tap');
  }
  function stepGun(i) {
    if (P.cool > 0) P.cool--; if (P.want > 0) P.want--; if (i.pressed.fire) P.want = GUN.cooldown; P.guns[0]++; P.guns[1]++; const wants = i.held.fire || P.want > 0;
    if (wants && phase !== 'lost' && phase !== 'won') {
      const ready = opt.cooldown ? P.cool === 0 : true;
      if (ready && shots.length < GUN.most) { if (!opt.cooldown && P.salvo && P.salvo >= 6 && t - P.salvoT > 14) tell('cooldown', `${P.salvo} bolts in ${P.salvo} frames, then nothing for ${t - P.salvoT} frames.`, false); if (t - P.salvoT > 1) P.salvo = 0; P.salvo++; P.salvoT = t; fire(); P.cool = GUN.cooldown; P.want = 0; }
    } else P.salvo = 0;
    for (const b of shots) {
      const was = b.z; b.z -= GUN.speed; b.x += b.vx; b.y += b.vy; b.life--;
      let best = null; for (const o of obs) { if (o.dead || o.z > was + 1 || o.z + (o.r > 3 ? 1 : o.r * 0.7) < b.z - 0.3) continue; const l = Math.hypot(o.x - b.x, o.y - b.y); if (o.k === 'hoop' ? Math.abs(l - HOOP.mid) < HOOP.tube : l < o.r + GUN.width) if (!best || o.z > best.z) best = o; }
      if (best) { b.life = 0; hitObject(best, b.x, b.y, best.z + (best.r > 3 ? 1.2 : best.r * 0.8)); continue; }
      if (phase === 'boss' && B.st !== 'enter' && B.st !== 'out' && b.z < B.z + 3 && was > B.z - 3) { const l = Math.hypot(b.x - B.x, b.y - B.y); if (l > 4.3) continue; b.life = 0; if (B.st === 'open' && B.open > 0.8 && l < 2.3) hitHeart(b); else { sfx.play('tap'); puffs.burst(b.x, b.y, B.z + 3.6, { n: 2, color: '#fff3dc', power: 0.05, up: 0.05, size: 0.14, life: 12, gravity: 0 }); } }
    }
    shots = shots.filter(b => b.life > 0);
  }

  // ---- the guard ----
  function hitHeart(b) {
    B.hits--; B.jolt = 1; flash(B); const broke = B.hits <= 0; if (!broke) { const n = 5; burst(b.x, b.y, B.z + 3.4, 'guard', n, 0.16, 0.2, 0.9); sfx.play('hit'); sayHit(B, false, n); return; }
    B.hearts--; B.hits = GUARD.hits; got.broken++; burst(B.x, B.y, B.z + 3.6, 'guard', 15, 0.34, 0.42, 3); giveStars(B.x, B.y, B.z + 3, B.hearts ? 5 : 12); sfx.play('hit'); sfx.play('land'); kick(B.hearts ? 6 : 8, 16);
    if (opt['screen-shake'] ? !reduced() : true) tell('screen-shake', opt['screen-shake'] ? `The guard felt that one: ${B.hearts ? 6 : 8} pixels of shake.` : 'The guard reeled and the picture sat still.', opt['screen-shake'], true);
    B.st = B.hearts ? 'reel' : 'out'; B.f = 0; if (!B.hearts) { sfx.play('win'); obs = obs.filter(o => { if (o.z < -6) puffs.burst(o.x, o.y, o.z, { n: 3, color: '#ffe2c4', power: 0.08, up: 0.08, size: 0.25, life: 18, gravity: 0 }); return o.z >= -6; }); }
  }
  function toss(x, y, r, frames) { const v = FLY.world - 0.02; obs.push({ k: 'geode', r, hp: r > 1.3 ? 3 : 2, x: B.x, y: B.y + 3, z: B.z + 2, vx: (x - B.x) / frames, vy: (y - B.y - 3) / frames, vz: -B.z / frames - v, thrown: true, age: 9, a: t, jolt: 0 }); }
  function stepGuard() {
    if (!B.on) return; B.f++; B.jolt *= 0.82; B.throwing *= 0.93; const h = GUARD.hearts - B.hearts;
    if (B.st === 'enter') { const q = Math.min(1, B.f / 80), e = 1 - (1 - q) ** 3; B.y = 16 * (1 - e) + 0.6; if (q === 1) { B.st = 'shut'; B.f = 0; sfx.play('land'); kick(6, 14); } }
    else if (B.st === 'out') { B.spin += 0.09; B.z -= 0.55 + B.f * 0.012; B.x += 0.14; B.y += 0.1 + B.f * 0.003; B.open = 0.5; if (B.f % 9 === 0 && B.f < 70) puffs.burst(B.x, B.y, B.z + 2, { n: 4, color: ['#ffd9a8', '#ff9a76'], power: 0.12, up: 0.12, size: 0.4, life: 26, gravity: 0 }); if (B.f === 95) { phase = 'dive'; phaseT = 0; S.rubble.position.z = 0; for (let i = 0; i < 16; i++) loot.push({ x: Math.cos(i * 0.55) * 1.7, y: Math.sin(i * 0.55) * 1.4, z: -70 - i * 11, vx: 0, vy: 0, age: 0 }); } if (B.f > 150) B.on = false; }
    else {
      const gx = Math.sin(B.wave * 1.9 + B.f * 0.012) * (B.st === 'open' ? 2.4 : 3.6), gy = 0.4 + Math.sin(B.f * 0.03) * 0.7; B.x += (gx - B.x) * 0.035; B.y += (gy - B.y) * 0.05;
      if (B.st === 'shut') {
        B.open += (0 - B.open) * 0.16; const kind = B.wave % 3;
        if (kind === 0 && [30, 58, 86].includes(B.f)) { toss(P.x, P.y, 1 + h * 0.2, 74); B.throwing = 1; sfx.play('swing'); }
        if (kind === 1 && [30, 74].includes(B.f)) { const n = 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + B.f; toss(clamp(P.x, -2.6, 2.6) + Math.cos(a) * 3, clamp(P.y, -1, 1) + Math.sin(a) * 2.6, 1, 92); } B.throwing = 1; sfx.play('swing'); }
        if (kind === 2 && B.f === 30) { for (const s of [-1, 0, 1]) obs.push({ k: 'beetle', r: 0.85, hp: 2, dive: true, x: B.x + s * 3.4, y: B.y + 1.5 - Math.abs(s) * 2, x0: 0, y0: 0, z: B.z + 3, vz: -0.18, age: 0, a: s * 9 + 20, jolt: 0 }); B.throwing = 1; sfx.play('swing'); }
        if (B.f >= GUARD.closed) { B.st = 'open'; B.f = 0; sfx.play('no'); }
      } else if (B.st === 'open') { B.open += (1 - B.open) * 0.14; if (B.f === 95) { toss(P.x, P.y, 1, 76); B.throwing = 1; } if (B.f >= GUARD.open) { B.st = 'shut'; B.f = 0; B.wave++; } }
      else if (B.st === 'reel') { B.z = GUARD.z - Math.sin(Math.min(1, B.f / 50) * Math.PI) * 9; if (B.f > 20) B.open *= 0.85; if (B.f >= 50) { B.st = 'shut'; B.f = 0; B.wave++; } }
    }
  }

  // ---- the rocket ----
  function stepShip(i) {
    const free = phase !== 'won' && phase !== 'lost'; let ax = free ? i.x : 0, ay = free ? i.y : 0; if (phase === 'dive' && phaseT > 210) { ax = clamp(-P.x * 0.5, -1, 1); ay = clamp(-P.y * 0.5, -1, 1); }
    if (P.rollWait > 0) P.rollWait--; if (i.pressed.roll && free && P.rollF >= ROLL.frames && !P.rollWait) { P.rollF = 0; const l = Math.hypot(ax, ay); P.rollX = l > 0.2 ? ax / l : (P.vx < 0 ? -1 : 1); P.rollY = l > 0.2 ? ay / l : 0; P.rollDir = P.rollX < 0 ? 1 : -1; sfx.play('jump'); puffs.burst(P.x, P.y, 1.2, { n: 7, color: ['#fff3dc', '#ffd9a8'], power: 0.09, up: 0.07, size: 0.16, life: 18, gravity: 0 }); }
    P.vx += (ax * FLY.x - P.vx) * FLY.ease; P.vy += (ay * FLY.y - P.vy) * FLY.ease; let vx = P.vx, vy = P.vy;
    if (P.rollF < ROLL.frames) { const q = P.rollF / ROLL.frames, k = ROLL.push * (1 - q) ** 1.5; vx += P.rollX * k; vy += P.rollY * k * 0.75; P.spin = P.rollDir * (1 - (1 - q) ** 2.4) * Math.PI * 2; if (++P.rollF >= ROLL.frames) { P.spin = 0; P.rollWait = ROLL.wait; } }
    P.x += vx; P.y += vy; if (Math.abs(P.x) > FLY.maxX) { P.x = Math.sign(P.x) * FLY.maxX; P.vx *= 0.5; } if (Math.abs(P.y) > FLY.maxY) { P.y = Math.sign(P.y) * FLY.maxY; P.vy *= 0.5; } if (phase === 'won') { P.x *= 0.97; P.y *= 0.97; }
    P.bank += (clamp(-P.vx * 3.6, -0.7, 0.7) - P.bank) * 0.16; P.pitch += (clamp(P.vy * 3, -0.4, 0.4) - P.pitch) * 0.16; P.wobble *= 0.95; P.kick *= 0.7; if (P.inv > 0) P.inv--; if (P.flash > 0) P.flash--;
    if (phase === 'lost') { P.y -= 0.02 + phaseT * 0.0018; P.spin += 0.17; if (phaseT % 4 === 0) puffs.burst(P.x, P.y, 0.6, { n: 2, color: ['#8b5a80', '#c98a8f'], power: 0.04, up: 0.09, size: 0.3, life: 26, gravity: -0.001 }); }
  }
  function step(input) {
    t++; phaseT++; if (input.playing !== playing) { playing = input.playing; cam.set = false; } if (phase === 'fly' || phase === 'boss') clock++;
    const go = phase === 'dive' ? 0.55 + Math.min(1, phaseT / 70) * 0.85 : phase === 'won' ? Math.max(0.35, 1.4 - phaseT * 0.02) : phase === 'lost' ? 0.3 : FLY.world; speed += (go - speed) * 0.12; roll += speed;
    if (shake.f > 0) shake.f--; stepShip(input); stepGun(input); stepObjects(speed); stepGuard(); for (const c of chips) { c.x += c.vx; c.y += c.vy; c.z += c.vz; c.vx *= 0.94; c.vy *= 0.94; c.r += c.w; c.l--; } chips = chips.filter(c => c.l > 0 && c.z < 3); puffs.step(); for (const p of pops) p.f++;
    if (t % 5 === 0 && phase !== 'lost') puffs.burst(P.x, P.y, 2.6, { n: 1, color: ['#fff3dc', '#ffc9a0'][t / 5 % 2], power: 0.012, up: 0.006, size: 0.075 + (speed > 0.8 ? 0.04 : 0), life: 15, gravity: 0, spread: 0.1, dz: 0.14 });
    if (P.burst > 1 && t - P.burstT === 3 && !opt['mercy-invincibility']) tell('mercy-invincibility', `One ${P.by?.k === 'beetle' ? 'beetle' : 'rock'} took ${P.burst} hearts in ${P.burstT - P.first + 1} frames.`, false, true);
    if (phase === 'lost' && phaseT > 48) { const n = leg; placeShip(); if (n >= STRETCHES.length) { const { hearts: h } = B; startLeg(n); B.hearts = h; } else startLeg(n, d > STRETCHES[n].len * 0.55 ? STRETCHES[n].len * 0.5 : 0); }
    if (phase === 'dive') { S.rubble.position.z += speed; if (phaseT % 24 === 1) sfx.play('swing'); if (phaseT > 268) { phase = 'won'; phaseT = 0; sfx.play('win'); P.rollF = 0; P.rollX = 0; P.rollY = 0; P.rollDir = 1; } }
    if (phase === 'won') { if (phaseT % 30 === 1 && phaseT < 200) for (const s of [-1, 1]) puffs.burst(P.x + s * 2.2, P.y + 1.2, -0.6, { n: 12, color: ['#ffd139', '#ff5d7a', '#3cc0b4', '#fff3dc'], power: 0.09, up: 0.12, size: 0.1, life: 50, gravity: 0.003 }); if (phaseT > 600 || (phaseT > 110 && input.pressed.fire)) { reset(); return; } }
    const along = leg < STRETCHES.length ? (STRETCHES.slice(0, leg).reduce((a, b) => a + b.len, 0) + d) / LENGTH : 1; near += (along * 0.8 + (phase === 'dive' || phase === 'won' ? 0.2 : 0) - near) * 0.02; pass += ((phase === 'won' ? 1 : 0) - pass) * 0.018;
    if (playing) { hud('hp', hearts(P.hp)); hud('go', phase === 'won' ? `Through the ring in ${Math.round(clock / 60)} s, ${got.stars} stars` : phase === 'boss' ? `Guard ${'●'.repeat(B.hearts)}${'○'.repeat(GUARD.hearts - B.hearts)}` : phase === 'dive' ? `${got.stars} stars` : `${got.stars} stars, ring in ${Math.max(0, Math.round((1 - along) * LENGTH / 10) * 10)} m`); } else { hud('hp', null); hud('go', null); }
    S.rubble.visible = phase === 'dive' || (phase === 'won' && phaseT < 60); stepCam();
  }

  // ---- camera ----
  function stepCam() {
    const tall = H > W * 1.05, title = !playing, flat = W / H; let px, py, pz, lx, ly, lz, sx = 0, sy = 0;
    if (phase === 'won' && !reduced()) { const a = 2.45 + Math.min(1, phaseT / 300) * 0.35, k = tall ? 9.5 : 6.6; px = P.x + Math.sin(a) * k; py = P.y + 1.3; pz = Math.cos(a) * k; lx = P.x; ly = P.y + 0.45; lz = 0; sy = tall ? 30 : 0; }
    else if (title) { const k = tall ? 1.75 : 1; px = P.x * 0.8 + 5.1 * k; py = P.y * 0.8 + 1.9 * k; pz = 4.9 * k; lx = P.x * 0.8 - 1.4; ly = P.y * 0.8 + 0.45; lz = -3.2; sx = -W * (tall ? 0.17 : 0.2); sy = H * (tall ? 0.1 : 0.03); }
    else { const D = tall ? Math.min(14, 6.1 / flat) : clamp(16 / flat, 9.3, 11), f = tall ? 0.84 : 0.64, low = H < 480, fy = low ? 0.88 : 0.74; px = P.x * f; py = P.y * fy + 3; pz = D; lx = P.x * (f + 0.06) + P.vx * 4; ly = P.y * (fy + 0.08) + 0.35 + P.vy * 3; lz = -14; sy = tall ? 55 : low ? -30 : 34; }
    const e = cam.set ? (phase === 'won' ? 0.045 : 0.14) : 1; cam.p.lerp(V.set(px, py, pz), e); cam.l.lerp(V.set(lx, ly, lz), e); cam.sx += (sx - cam.sx) * e; cam.sy += (sy - cam.sy) * e; cam.set = true;
  }
  const V = new THREE.Vector3();

  function draw() {
    const still = reduced(), white = o => t - (o.lit ?? -99) < FLASH ? (still ? 1.8 : 40) : 1; for (const k in sets) sets[k].forEach(m => m.begin()); wings.begin(); stars.begin(); bolts.begin(); chipSet.begin(); let h = 0; hoops.forEach(m => { m.visible = false; });
    for (const o of obs) {
      const grow = Math.min(1, o.age / 22), away = o.z > 0.8 ? Math.max(0.02, 1 - (o.z - 0.8) / 4.2) : 1, s = o.r * grow * away, c = white(o);
      if (o.k === 'hoop') { const m = hoops[h++]; if (m) { m.visible = true; const w = grow * (o.z > 0.5 ? 1 + (o.z - 0.5) * 0.32 : 1); m.scale.set(w, w, Math.min(1, w)); m.position.set(o.x, o.y, o.z); } continue; }
      if (o.k === 'beetle') { const f = Math.sin(t * 0.09 + o.a), j = o.jolt, id = Math.floor(o.a) % 2; sets.beetle[id].put(o.x, o.y + f * 0.1, o.z, s * (1 + j * 0.25), s * (1 - j * 0.25), s, 0.42 + f * 0.08, P.x > o.x ? 0.12 : -0.12, f * 0.16, c); for (const q of [-1, 1]) wings.put(o.x + q * s * 0.5, o.y + s * 0.62 + f * 0.1, o.z - s * 0.3, q * s * 0.85, s * 0.8, s, 0, 0, q * (0.35 + Math.sin(t * 1.5 + o.a) * 0.4), c); }
      else { const list = sets[o.k], m = list[Math.floor(o.a) % list.length], j = o.jolt * 0.12, w = o.k === 'geode' ? 0.016 : 0.008; m.put(o.x + (j && Math.sin(t * 2.4) * j), o.y, o.z, s * (1 + j), s * (1 + j), s, o.a + o.age * w, o.a * 2, o.a + o.age * w * 0.6, c); }
    }
    for (const s of loot) { const g = Math.min(1, s.age / 14) * (s.z > 1 ? Math.max(0.02, 1 - (s.z - 1) / 3) : 1) * (s.free ? 0.85 : 1); stars.put(s.x, s.y + Math.sin(t * 0.08 + s.z * 0.2) * 0.08, s.z, g, g, g, 0, t * 0.06 + s.z * 0.12, 0, 1.12); }
    for (const b of shots) bolts.put(b.x, b.y, b.z, 1, 1, 1, Math.atan2(b.vy, GUN.speed), -Math.atan2(b.vx, GUN.speed), 0);
    for (const c of chips) { const s = c.s * Math.min(1, c.l / c.n * 1.7); tint.set(c.c); chipSet.put(c.x, c.y, c.z, s, s * 0.8, s, c.r, c.r * 1.3, 0, tint); }
    for (const k in sets) sets[k].forEach(m => m.end()); wings.end(); stars.end(); bolts.end(); chipSet.end();
    for (const p of pops) { p.g.visible = p.f < 7; if (p.g.visible) { p.g.scale.setScalar(p.k * (0.6 + Math.min(1, p.f / 3) * 0.55) * (p.f > 4 ? 1 - (p.f - 4) * 0.28 : 1)); p.g.position.z += 0.1; } }
    const wob = still ? 0 : P.wobble * Math.sin(t * 0.5) * 0.35, safe = P.inv > 0 && opt['mercy-invincibility'], won = phase === 'won';
    ship.root.position.set(P.x, P.y + Math.sin(t * 0.05) * 0.06, P.kick * 0.09); ship.pose({ t, bank: P.bank + wob + Math.sin(t * 0.031) * 0.03, pitch: P.pitch, yaw: -P.vx * 1.1, spin: P.spin, vx: P.vx, vy: P.vy, thrust: clamp((speed - 0.3) * 1.3, 0.2, 1.4), guns: P.guns, cheer: won ? Math.min(1, phaseT / 40) : 0, look: won ? -0.5 : playing ? P.vx * -2 : -0.5, calm: still, eye: cam.p });
    ship.flash(P.flash > 0, still ? '#ffd9b8' : '#ffffff'); ship.root.visible = !(safe && !still && !P.flash && P.inv % 14 < 5); shield.visible = safe; if (safe) { shield.position.set(P.x, P.y + 0.3, 0.2); shield.scale.setScalar(0.85 + P.inv / MERCY * 0.25); shield.material.opacity = 0.25 + P.inv / MERCY * 0.5; }
    for (const m of sight) { m.visible = playing && (phase === 'fly' || phase === 'boss'); m.position.x = P.x; m.position.y = P.y; }
    boss.root.visible = !!B.on; if (B.on) { const k = B.st === 'out' ? Math.max(0.02, 1 - B.f / 170) : 1; boss.root.position.set(B.x, B.y, B.z); boss.root.scale.setScalar(k); boss.root.rotation.set(0.06, clamp((P.x - B.x) * 0.015, -0.2, 0.2) + B.spin, B.spin * 0.8 + Math.sin(t * 0.04) * 0.05); boss.pose({ t, open: B.open, throwing: B.throwing, dx: P.x - B.x, dy: P.y - B.y, hurt: B.jolt }); boss.flash(t - B.lit < FLASH, still ? '#ffd9b8' : '#ffffff'); }
    camera.position.copy(cam.p); camera.lookAt(cam.l); const a = shake.f / shake.n * shake.px, n = shake.n - shake.f; camera.setViewOffset(W, H, cam.sx + (n % 2 ? -0.8 : 0.8) * a, cam.sy + (n % 4 < 2 ? 0.6 : -0.6) * a, W, H);
    S.ambient({ t, roll, speed, near, pass: still ? 0 : pass, still, title: playing ? 0 : H > W * 1.05 ? 2 : 1 }); S.render();
  }

  /** Flies by itself: looks a second ahead, picks the emptiest spot, prefers stars and targets. */
  function bot(i) {
    if (phase === 'lost' || phase === 'won') return; if (t % 4 === 0 || t < 2) {
      let best = 1e9, bx = 0, by = 0; const small = opt.hitbox, pad = small ? 0.35 : 0.5, open = phase === 'boss' && B.st === 'open';
      for (let gx = -5; gx <= 5; gx++) for (let gy = -3; gy <= 3; gy++) {
        const x = gx, y = gy; let c = Math.hypot(x - P.x, y - P.y) * 0.3 + Math.hypot(x, y) * 0.16;
        for (const o of obs) {
          if (o.z > 1.5 || o.z < -52) continue; const v = FLY.world + (o.vz ?? 0), f = -o.z / v, ox = o.thrown ? o.x + o.vx * f : o.drift ? o.x0 : o.x, oy = o.thrown ? o.y + o.vy * f : o.y, dx = ox - x, dy = oy - y, w = 1 / (1 + Math.max(0, f - 25) * 0.05);
          let gap; if (o.k === 'hoop') { const l = Math.hypot(dx, dy) || 1, e = small ? CORE : BOX.x * Math.abs(dx / l) + BOX.y * Math.abs(dy / l); gap = Math.abs(l - HOOP.mid) - HOOP.tube - e; } else gap = small ? Math.hypot(dx, dy) - o.r - CORE : Math.hypot(Math.max(0, Math.abs(dx) - BOX.x), Math.max(0, Math.abs(dy - BOX.up) - BOX.y)) - o.r;
          if (gap < pad) c += (60 + (pad - gap) * 40) * w; else if (gap < pad + 0.5) c += 3 * w; if ((o.k === 'geode' || o.k === 'beetle') && o.z < -16) c -= Math.max(0, 1.6 - Math.hypot(dx, dy)) * 1.6;
        }
        for (const s of loot) if (s.z < -2 && s.z > -34) c -= Math.max(0, 1.5 - Math.hypot(s.x - x, s.y - y)) * 0.7; if (open) c += Math.hypot(B.x - x, B.y - y) * 0.9;
        if (c < best) { best = c; bx = x; by = y; }
      } wantX = bx; wantY = by;
    }
    const near = obs.some(o => (o.k === 'geode' || o.k === 'beetle') && o.z < -8 && Math.hypot(o.x - P.x, o.y - P.y) < o.r + 1.6) || (phase === 'boss' && B.open > 0.7); i.held.fire = near || t % 160 < 50; i.x = clamp((wantX - P.x) * 1.1, -1, 1); i.y = clamp((wantY - P.y) * 1.1, -1, 1); if (t % 420 === 400) i.pressed.roll = !obs.some(o => o.z > -26);
  }
  /** For tests: an empty course with the given objects in front of the rocket, a jump to a stretch, a set position. */
  window.__star = { lab(items = [], keep = false) { if (!keep) { reset(); next = 1e9; } for (const i of items) { spawn({ s: 0, hp: 2, ...i }, i.z); if (i.k !== 'star') obs[obs.length - 1].age = 30; } }, jump(n) { startLeg(n); }, place(x, y) { P.x = x; P.y = y; P.vx = P.vy = 0; } };
  return { step, draw, reset, bot, resize(w, h) { W = w; H = h; heading.style.maxWidth = h < 480 ? 'none' : ''; S.resize(w, h); cam.set = false; stepCam(); },
    state: () => ({ x: P.x, y: P.y, vx: P.vx, vy: P.vy, hp: P.hp, inv: P.inv, flash: P.flash, bolts: shots.length, phase, phaseT, leg, d, clock, t, speed, shake: +(shake.f / shake.n * shake.px).toFixed(2), viewX: camera.view?.offsetX ?? 0, chipsNow: chips.length, falls: falls.reduce((a, b) => a + (b ?? 0), 0), fallsAt: falls.map(f => f ?? 0).join(), guard: B.on ? B.hearts : -1, guardHits: B.on ? B.hits : -1, guardSt: B.on ? B.st : '', ...got, calls: S.renderer.info.render.calls, tris: S.renderer.info.render.triangles, obs: obs.map(o => ({ k: o.k, x: o.x, y: o.y, z: o.z, r: o.r, hp: o.hp, lit: t - (o.lit ?? -99) < FLASH })) }) };
});
