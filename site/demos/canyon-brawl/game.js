import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import { THREE, C, coyote3d, beetle3d, particles } from '../_kit/kit3d.js';
import { makeScene, R } from './scene.js';

// Every number that decides how a punch feels. Frames are 1/60 s, distances are world units (the coyote is 1.5 tall).
const PUNCH = [
  { wind: 3, cancel: 10, end: 16, reach: 1.35, dmg: 1, push: 0.11, lift: 0, stop: 4, shake: 2, shakeFor: 6, chips: 7 },
  { wind: 3, cancel: 10, end: 16, reach: 1.35, dmg: 1, push: 0.11, lift: 0, stop: 4, shake: 2, shakeFor: 6, chips: 7 },
  { wind: 7, cancel: 20, end: 26, reach: 1.7, dmg: 2, push: 0.23, lift: 0.15, stop: 7, shake: 7, shakeFor: 14, chips: 15 },
];
const SPEED = 0.115, HP = 5, MERCY = 75, FLASH = 5, BUFFER = 12, GRAV = 0.0115, DASH = { frames: 11, speed: 0.33, cool: 28 };
const KINDS = { small: { r: 0.52, hp: 8, speed: 0.048, wind: 36, lunge: 13, dash: 0.2, rest: 42, push: 1 }, big: { r: 1.05, hp: 26, speed: 0.036, wind: 50, lunge: 17, dash: 0.23, rest: 62, push: 0.62 } };
const WAVES = [{ who: ['small', 'small', 'small'], at: 1 }, { who: ['small', 'small', 'small', 'small', 'small'], at: 2 }, { who: ['small', 'small', 'big', 'small', 'small'], at: 2 }];
const ON = { hitstop: s => `Both held still for ${s.stop} frames.`, 'hit-flash': () => 'White for 5 frames, so you know who took it.', 'screen-shake': s => `The picture jumped ${s.shake} pixels.`, 'hit-particles': s => `${s.chips} chips flew from the contact point.` };
const OFF = { hitstop: () => 'The fist went through without a pause.', 'hit-flash': () => 'That one took the hit and looks the same.', 'screen-shake': s => s.shake > 4 ? 'Your strongest punch, and the picture sat still.' : 'The picture sat still on impact.', 'hit-particles': () => 'Nothing flew off that punch.' };

runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  document.querySelector('#game').style.minHeight = 'min(560px, 100svh)'; // keep the touch buttons on screen on a phone held sideways
  const S = makeScene(canvas), { scene, camera } = S, chips = particles(scene, 170);
  const hero = coyote3d({ scarf: '#27c3d6' }); scene.add(hero.root);
  const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // swing trail and contact stars
  const arc = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.45, 24, 1, -0.95, 1.9), flat('#fff3dc', 0.7)); arc.rotation.order = 'YXZ'; scene.add(arc);
  const starShape = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.42 : i % 4 ? 0.8 : 1.1; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ShapeGeometry(starShape), stars = Array.from({ length: 6 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(starGeo, flat('#ff9a2e', 1)), b = new THREE.Mesh(starGeo, flat('#fff6cf', 1)); a.material.depthTest = b.material.depthTest = false; a.renderOrder = 5; b.renderOrder = 6; b.scale.setScalar(0.62); g.add(a, b); g.visible = false; scene.add(g); return { g, f: 99, k: 1 }; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 32), flat('#fff3dc', 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);
  // beetles are made once and reused in every wave
  const laneGeo = new THREE.PlaneGeometry(1, 1); laneGeo.rotateX(-Math.PI / 2); laneGeo.translate(0, 0, 0.5);
  const make = (kind, color, light) => { const k = KINDS[kind], b = beetle3d({ r: k.r, color, light }), lane = new THREE.Mesh(laneGeo, flat('#fff3dc', 0.4)), fill = new THREE.Mesh(laneGeo, flat('#b3103f', 0.82)); lane.renderOrder = 1; fill.renderOrder = 2; lane.position.y = 0.024; fill.position.y = 0.03; scene.add(b.root, lane, fill); return { kind, k, b, lane, fill, st: 'gone' }; };
  const pool = [...Array.from({ length: 5 }, (_, i) => make('small', ['#1f7a68', '#2b6f9e', '#1f7a68', '#2b6f9e', '#1f7a68'][i], ['#5fd0b2', '#7cc4ea'][i % 2])), make('big', '#6a2f8f', '#c48bea')];
  let foes = [];

  let t = 0, wave = 0, phase = 'fight', phaseT = 0, clock = 0, score = { rim: 0, worn: 0, falls: 0, sparks: 0 }, shake = { px: 0, f: 0, n: 1 }, sayAt = -999, turnSay = 0, playing = false, W = 1280, H = 720, still = 0;
  const P = { hp: HP }, cam = { x: 0, z: 0, d: 14, pitch: 0.3, sx: 0, sy: 0, set: false };
  const alive = e => e.st !== 'gone' && e.st !== 'dead' && e.st !== 'fall';
  const left = () => foes.filter(alive).length;
  const angle = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  /** One message at a time, so they can be read. urgent ones may interrupt. */
  function tell(id, text, on = opt[id], urgent = false) { if (t - sayAt < (urgent === 2 ? 0 : urgent ? 50 : 135)) return false; sayAt = t; say(id, text, on); return true; }
  function kick(px, frames) { if (!opt['screen-shake'] || reduced()) return; const now = shake.px * shake.f / shake.n; if (px >= now) shake = { px, f: frames, n: frames }; }
  function sayPunch(s) { const ids = Object.keys(ON), off = ids.filter(i => !opt[i]), from = off.length ? off : ids.filter(i => i !== 'screen-shake' || !reduced()), id = from[turnSay % from.length]; if (tell(id, (off.length ? OFF : ON)[id](s))) turnSay++; }

  function placeHero() { Object.assign(P, { x: 0, z: 1.2, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, face: 0.5, st: 'run', f: 0, combo: 0, comboT: 0, bufHit: 0, bufDash: 0, stop: 0, inv: 0, flash: 0, hp: HP, cool: 0, side: 1, hitThis: false, step: 0, anim: 0, speed: 0, burst: 0, burstT: 0, first: 0, aimX: 0, aimZ: 0, squash: 0, blocked: false }); }
  function startWave(n) {
    wave = n; phase = 'fight'; phaseT = 0; placeHero(); pool.forEach(e => { e.st = 'gone'; e.b.flash(false); }); foes = [];
    WAVES[n].who.forEach((kind, i) => {
      const e = pool.find(p => p.kind === kind && !foes.includes(p)), a = -Math.PI / 2 + (i - (WAVES[n].who.length - 1) / 2) * (n ? 1.15 : 0.95) + (n === 1 ? 0.5 : 0.15);
      Object.assign(e, { st: 'enter', f: -i * 11 - 4, a, x: Math.cos(a) * (R + 5), z: Math.sin(a) * (R + 5), y: -7, vx: 0, vz: 0, vy: 0, face: -a - Math.PI / 2, hp: e.k.hp, stop: 0, free: true, flash: 0, cool: 34 + i * 38, slot: i * 2.4, dead: false, bitAt: -1, spin: 0, squash: 0, fromX: 0, fromZ: 0, strong: false, bowled: false, anim: i * 9, jolt: 0 }); foes.push(e);
    });
  }
  function reset() { chips.clear(); stars.forEach(s => { s.f = 99; }); shake = { px: 0, f: 0, n: 1 }; score = { rim: 0, worn: 0, falls: 0, sparks: 0 }; clock = 0; sayAt = -999; t = 0; startWave(0); cam.set = false; stepCam(); }

  // ---- hits ----
  function sparks(x, y, z, s, dx, dz) {
    if (!opt['hit-particles']) return; score.sparks += s.chips; const big = s.chips > 10;
    chips.burst(x, y, z, { n: s.chips, color: ['#fff3dc', '#ffd139', '#ff8a2b'], power: big ? 0.12 : 0.08, up: big ? 0.13 : 0.08, size: big ? 0.13 : 0.1, life: big ? 22 : 18, gravity: 0.008, spread: 0.1, dx: dx * (big ? 0.16 : 0.1), dz: dz * (big ? 0.16 : 0.1) });
    const st = stars.reduce((a, b) => a.f > b.f ? a : b); st.f = 0; st.k = big ? 0.7 : 0.34; st.g.position.set(x, y, z); st.g.rotation.z = t * 1.7;
  }
  function hitFoe(e, s, dx, dz) {
    e.hp -= s.dmg; if (opt['hit-flash']) e.flash = FLASH; e.dead = e.hp <= 0; e.squash = 1;
    const stands = e.kind === 'big' && !s.lift && !e.dead; // the big one shrugs off jabs
    if (opt.knockback) {
      const k = e.k.push * (stands ? 0.5 : 1); e.vx = dx * s.push * k; e.vz = dz * s.push * k; e.vy = s.lift * (e.kind === 'big' ? 0.75 : 1); e.fromX = e.x; e.fromZ = e.z; e.strong = !!s.lift; e.bowled = false;
      if (!stands) { e.st = 'fly'; e.f = 0; } else { e.x += e.vx * 3; e.z += e.vz * 3; }
    } else if (e.dead) { e.st = 'dead'; e.f = 0; score.worn++; }
    else if (s.lift && e.st === 'wind') { e.st = 'rest'; e.f = 0; e.wait = 24; } // the big punch breaks a wind-up either way
  }
  function swing(s) {
    const fx = Math.sin(P.face), fz = Math.cos(P.face); let n = 0;
    for (const e of foes) {
      if (!alive(e) || e.st === 'enter' || e.y > 1.4) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1e-6;
      if (d > s.reach + e.k.r || (dx * fx + dz * fz) / d < (s.lift ? 0.25 : 0.45)) continue;
      const ux = dx / d * 0.55 + fx * 0.45, uz = dz / d * 0.55 + fz * 0.45, l = Math.hypot(ux, uz);
      hitFoe(e, s, ux / l, uz / l); n++; const at = Math.max(0.4, 1 - e.k.r * 0.6 / d); sparks(P.x + dx * at, 0.62, P.z + dz * at, s, ux / l, uz / l);
      if (opt.hitstop) e.stop = Math.max(e.stop, s.stop); e.jolt = s.stop;
    }
    if (!n) return false;
    if (opt.hitstop) P.stop = Math.max(P.stop, s.stop); kick(s.shake, s.shakeFor); sfx.play('hit'); if (s.lift) sfx.play('land');
    if (s.lift && !opt.knockback) { if (!tell('knockback', 'Your strongest punch did not move it.', false, true)) sayPunch(s); } else sayPunch(s);
    return true;
  }
  function bite(e) {
    if (P.st === 'down' || phase !== 'fight') return;
    if (opt['mercy-invincibility'] && P.inv > 0) { if (e.bitAt !== P.burstT && !P.blocked) { P.blocked = true; tell('mercy-invincibility', `Another bite ignored, ${P.inv} frames left.`, true, true); } return; }
    if (t - P.burstT > 40) { P.burst = 0; P.first = t; } P.burst++; P.burstT = e.bitAt = t; P.hp--; P.blocked = false; if (opt['mercy-invincibility']) P.inv = MERCY;
    sfx.play('hurt'); if (opt['hit-flash']) P.flash = FLASH; kick(5, 10); if (opt.hitstop) { P.stop = Math.max(P.stop, 4); e.stop = Math.max(e.stop, 4); }
    sparks(P.x, 0.8, P.z, PUNCH[0], Math.sin(e.face), Math.cos(e.face));
    if (opt.knockback) { P.kx = Math.sin(e.face) * 0.19; P.kz = Math.cos(e.face) * 0.19; P.st = 'hurt'; P.f = 0; }
    if (P.burst === 1 && opt['mercy-invincibility'] && P.hp > 0) tell('mercy-invincibility', `Bitten once. Safe for the next ${MERCY} frames.`, true, true);
    if (P.hp <= 0) { P.st = 'down'; P.f = 0; P.kx = Math.sin(e.face) * 0.12; P.kz = Math.cos(e.face) * 0.12; phase = 'lost'; phaseT = 0; score.falls++; sfx.play('fall'); }
  }

  // ---- the coyote ----
  function target() { // nearest beetle roughly in front
    let best = null, bd = 3.3; const want = P.aimX || P.aimZ ? Math.atan2(P.aimX, P.aimZ) : P.face;
    for (const e of foes) { if (!alive(e) || e.st === 'enter' || e.y > 1) continue; const d = Math.hypot(e.x - P.x, e.z - P.z) - e.k.r, off = Math.abs(angle(want, Math.atan2(e.x - P.x, e.z - P.z))); if (off < 1.45 && d + off * 0.7 < bd) { bd = d + off * 0.7; best = e; } }
    return best;
  }
  function punch() {
    P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0; P.st = 'punch'; P.f = 0; P.bufHit = 0; P.hitThis = false; P.side = P.combo === 1 ? -1 : 1; sfx.play('swing');
    const e = target(), s = PUNCH[P.combo]; let go = 0.45;
    if (e) { P.face = Math.atan2(e.x - P.x, e.z - P.z); go = Math.max(0, Math.min(1.5, Math.hypot(e.x - P.x, e.z - P.z) - e.k.r - 0.62)); } else if (P.aimX || P.aimZ) P.face = Math.atan2(P.aimX, P.aimZ);
    P.go = go / s.wind; P.vx = P.vz = 0;
  }
  function dash() { P.st = 'dash'; P.f = 0; P.bufDash = 0; P.cool = DASH.cool; if (P.aimX || P.aimZ) P.face = Math.atan2(P.aimX, P.aimZ); P.comboT = 0; sfx.play('jump'); dust(P.x, P.z, 5); }
  const dust = (x, z, n, power = 0.05) => chips.burst(x, 0.1, z, { n, color: ['#ffd9a8', '#f3b57a'], power, up: 0.025, size: 0.13, life: 20, gravity: 0.0006, spread: 0.25 });
  function stepHero(i) {
    P.anim++; if (P.comboT > 0) P.comboT--; if (P.cool > 0) P.cool--; if (P.inv > 0) P.inv--; const free = P.st === 'run' || (P.st === 'punch' && P.f >= PUNCH[P.combo].cancel);
    if (P.bufDash > 0 && !P.cool && (free || (P.st === 'punch' && P.hitThis))) dash(); else if (P.bufHit > 0 && free) punch();
    if (P.bufHit > 0) P.bufHit--; if (P.bufDash > 0) P.bufDash--;
    P.f++; const l = Math.hypot(P.aimX, P.aimZ);
    if (P.st === 'punch') {
      const s = PUNCH[P.combo]; if (P.f <= s.wind) { P.x += Math.sin(P.face) * P.go; P.z += Math.cos(P.face) * P.go; }
      if (P.f >= s.wind && P.f <= s.wind + 2 && !P.hitThis) P.hitThis = swing(s);
      P.comboT = 20; if (P.f >= s.end || (l > 0.3 && P.f >= s.cancel + 2)) { P.st = 'run'; P.f = 0; if (P.combo === 2) P.comboT = 0; } P.speed = 0;
    } else if (P.st === 'dash') { const k = DASH.speed * (P.f > 7 ? 0.6 : 1); P.x += Math.sin(P.face) * k; P.z += Math.cos(P.face) * k; if (P.f % 3 === 0) dust(P.x, P.z, 1, 0.02); if (P.f >= DASH.frames) { P.st = 'run'; P.vx = Math.sin(P.face) * SPEED * l; P.vz = Math.cos(P.face) * SPEED * l; } P.speed = 1; }
    else if (P.st === 'hurt' || P.st === 'down') { P.x += P.kx; P.z += P.kz; P.kx *= 0.87; P.kz *= 0.87; P.speed = 0; P.vx = P.vz = 0; if (P.st === 'hurt' && P.f > 13) P.st = 'run'; }
    else {
      const a = l > 0.05 ? 0.24 : 0.3; P.vx += (P.aimX * SPEED - P.vx) * a; P.vz += (P.aimZ * SPEED - P.vz) * a; P.x += P.vx; P.z += P.vz; P.speed = Math.hypot(P.vx, P.vz) / SPEED;
      if (l > 0.05) P.face += angle(P.face, Math.atan2(P.aimX, P.aimZ)) * 0.28; if (P.speed > 0.5 && ++P.step % 17 === 0) { sfx.play('step'); dust(P.x, P.z, 1, 0.01); }
    }
    if (P.st !== 'dash' && P.st !== 'down') for (const e of foes) { if (!alive(e) || e.st === 'enter' || e.st === 'lunge' || e.y > 0.6) continue; const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1e-6, m = e.k.r + 0.34; if (d < m) { P.x += dx / d * (m - d) * 0.6; P.z += dz / d * (m - d) * 0.6; } }
    const r = Math.hypot(P.x, P.z), max = R - 0.4; if (r > max) { P.x *= max / r; P.z *= max / r; }
  }

  // ---- beetles ----
  function stepFoe(e) {
    const k = e.k, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1e-6; e.f++; e.anim++; e.speed = 0;
    if (e.st === 'enter') { // hop up over the rim
      if (e.f < 0) return; const q = Math.min(1, e.f / 44), r = R + 4 - q * 6.6; e.x = Math.cos(e.a) * r; e.z = Math.sin(e.a) * r; e.y = q < 1 ? -7 * (1 - q) + Math.sin(q * Math.PI) * 5.6 : 0; e.speed = 1.4;
      if (q === 1) { e.st = 'walk'; e.f = 0; e.squash = 1; dust(e.x, e.z, e.kind === 'big' ? 12 : 4); if (e.kind === 'big') { kick(8, 15); sfx.play('hit'); if (opt['screen-shake'] && !reduced()) tell('screen-shake', 'It landed, and the picture jumped 8 pixels.', true, true); } sfx.play('land'); }
    } else if (e.st === 'walk') {
      if (e.cool > 0) e.cool--; const busy = foes.filter(o => o.st === 'wind' || o.st === 'lunge').length, near = k.r + 1.55;
      if (e.cool <= 0 && d < near + 0.45 && busy < WAVES[wave].at && phase === 'fight') { e.st = 'wind'; e.f = 0; sfx.play('tap'); }
      else { // circle the coyote, spread out
        const go = e.cool <= 0 ? near : near + 0.5, a = Math.atan2(-dx, -dz) + Math.sin(t * 0.008 + e.slot) * 0.5, gx = P.x + Math.sin(a) * go - e.x, gz = P.z + Math.cos(a) * go - e.z, g = Math.hypot(gx, gz), v = Math.min(k.speed, g * 0.1); if (g > 0.02) { e.x += gx / g * v; e.z += gz / g * v; } e.speed = v / k.speed;
      }
      e.face += angle(e.face, Math.atan2(dx, dz)) * 0.12;
    } else if (e.st === 'wind') { if (e.f < k.wind * 0.6) e.face += angle(e.face, Math.atan2(dx, dz)) * 0.14; if (e.f >= k.wind) { e.st = 'lunge'; e.f = 0; sfx.play('swing'); } }
    else if (e.st === 'lunge') { const v = k.dash * (e.f > k.lunge - 4 ? 0.55 : 1); e.x += Math.sin(e.face) * v; e.z += Math.cos(e.face) * v; e.speed = 1.6; if (Math.hypot(P.x - e.x, P.z - e.z) < k.r + 0.36) bite(e); if (e.f >= k.lunge) { e.st = 'rest'; e.f = 0; e.wait = k.rest; } }
    else if (e.st === 'rest') { if (e.f >= e.wait) { e.st = 'walk'; e.f = 0; e.cool = 45 + (e.slot * 29) % 40; } }
    else if (e.st === 'fly') { // knockback owns the speed: nothing else moves it until it has slowed down
      e.x += e.vx; e.z += e.vz; const r = Math.hypot(e.x, e.z), floor = r < R + 0.12;
      if (e.y > 0 || e.vy > 0 || !floor) { e.y += e.vy; e.vy -= GRAV; e.vx *= 0.992; e.vz *= 0.992; e.spin += e.strong ? 0.21 : 0; if (e.y <= 0 && floor) { if (e.vy < -0.05) { dust(e.x, e.z, 5); sfx.play('land'); e.squash = 1; } e.y = 0; e.vy = 0; } } else { e.vx *= 0.86; e.vz *= 0.86; e.spin = 0; }
      if (e.strong) for (const o of foes) if (o !== e && alive(o) && o.st !== 'fly' && o.st !== 'enter' && Math.hypot(o.x - e.x, o.z - e.z) < k.r + o.k.r && e.y < 1 && Math.hypot(e.vx, e.vz) > 0.09) { const l = Math.hypot(e.vx, e.vz); hitFoe(o, { dmg: 1, push: 0.16, lift: 0.07, stop: 0 }, e.vx / l, e.vz / l); o.strong = false; o.bowled = true; e.vx *= 0.8; e.vz *= 0.8; sfx.play('hit'); }
      if (!floor && e.y < 0.05) { e.st = 'fall'; e.f = 0; score.rim++; const l = Math.hypot(e.x, e.z); e.vx += e.x / l * 0.03; e.vz += e.z / l * 0.03; sfx.play('fall'); tell('knockback', e.bowled ? 'Hit by another beetle and pushed over the rim.' : `Flew ${Math.hypot(e.x - e.fromX, e.z - e.fromZ).toFixed(1)} metres, over the rim.`, true, 2); }
      else if (e.y === 0 && Math.hypot(e.vx, e.vz) < 0.02) { e.spin = 0; if (e.dead) { e.st = 'dead'; score.worn++; } else { e.st = 'rest'; e.wait = e.strong ? 26 : 12; } e.f = 0; }
    } else if (e.st === 'fall') { e.x += e.vx; e.z += e.vz; e.y += e.vy; e.vy -= GRAV; e.vx *= 0.98; e.vz *= 0.98; e.spin += 0.16; if (e.y < -26) e.st = 'gone'; }
    else if (e.st === 'dead' && e.f > 34) e.st = 'gone';
    if (['walk', 'wind', 'lunge', 'rest'].includes(e.st)) {
      for (const o of foes) if (o !== e && alive(o) && o.st !== 'enter' && o.st !== 'fly') { const ax = e.x - o.x, az = e.z - o.z, q = Math.hypot(ax, az) || 1e-6, m = k.r + o.k.r + 0.15; if (q < m) { const w = (m - q) * 0.25 * (o.kind === 'big' ? 1.6 : 1); e.x += ax / q * w; e.z += az / q * w; } }
      const r = Math.hypot(e.x, e.z), max = R - k.r * 0.8; if (r > max) { e.x *= max / r; e.z *= max / r; }
    }
  }

  function step(input) {
    t++; if (input.playing !== playing) { playing = input.playing; cam.set = cam.set && !playing; } if (phase === 'fight') clock++; P.aimX = input.x; P.aimZ = -input.y;
    if (input.pressed.hit) P.bufHit = BUFFER; if (input.pressed.dash) P.bufDash = BUFFER; // read even while frozen; the buffer only counts down when the coyote can move
    still = P.stop; const go = P.stop === 0; if (!go) P.stop--; for (const e of foes) { e.free = e.stop === 0; if (!e.free) e.stop--; if (e.flash > 0) e.flash--; if (e.squash > 0.01) e.squash *= 0.84; if (e.jolt > 0) e.jolt--; }
    if (shake.f > 0) shake.f--; if (P.flash > 0) P.flash--; if (go) stepHero(input); for (const e of foes) if (e.free && e.stop === 0 && e.st !== 'gone') stepFoe(e);
    if (still === 0 || t % 3 === 0) chips.step(); for (const s of stars) s.f++; // sparks drift on at a third of the speed during a freeze
    if (P.burst > 1 && t - P.burstT === 8 && !opt['mercy-invincibility']) tell('mercy-invincibility', `Lost ${P.burst} hearts in ${P.burstT - P.first + 1} frames.`, false, 2); // counted once the biting stops
    phaseT++;
    if (phase === 'fight' && !left()) { phase = wave < 2 ? 'next' : 'won'; phaseT = 0; if (phase === 'won') sfx.play('win'); else sfx.play('coin'); }
    else if (phase === 'lost' && phaseT > 46) { startWave(wave); }
    else if (phase === 'next' && phaseT > 75) { const { x, z, face } = P; startWave(wave + 1); Object.assign(P, { x, z, face }); }
    else if (phase === 'won') { if (phaseT % 26 === 1 && phaseT < 170) for (const s of [-1, 1]) chips.burst(P.x + s * 1.8, 0.4, P.z - 0.5, { n: 14, color: ['#ffd139', '#ff5d7a', '#3cc0b4', '#fff3dc'], power: 0.07, up: 0.24, size: 0.09, life: 60, gravity: 0.007 }); if (phaseT > 300 || (phaseT > 70 && input.pressed.hit)) { clock = 0; startWave(0); } }
    if (playing) { hud('wave', phase === 'won' ? `Mesa cleared in ${Math.round(clock / 60)} s` : phase === 'next' ? 'Wave cleared' : phase === 'lost' ? 'Back on your feet' : `Wave ${wave + 1} of 3, ${left()} left`); hud('hp', '♥\uFE0E'.repeat(Math.max(0, P.hp)) + '♡\uFE0E'.repeat(HP - Math.max(0, P.hp))); } else { hud('wave', null); hud('hp', null); }
    S.ambient(t, phase === 'won' ? Math.max(0, 1 - phaseT / 200) : 0); stepCam();
  }

  const near = [];
  function stepCam() {
    const tall = H > W, title = !playing; near.length = 0; for (const e of foes) if (alive(e) && (e.st !== 'enter' || e.f > 20)) near.push(e); near.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    let w = tall ? 4 : 2, x = P.x * w, z = P.z * w, wide = 0, deep = 0; for (let i = 0; i < Math.min(3, near.length); i++) { const k = 0.7 - i * 0.18; x += near[i].x * k; z += near[i].z * k; w += k; wide = Math.max(wide, Math.abs(near[i].x - P.x)); deep = Math.max(deep, Math.abs(near[i].z - P.z)); }
    x = x / w * 0.9 + P.vx * 7; z = z / w * 0.96 - 0.2 + P.vz * 7; const half = Math.tan(camera.fov * Math.PI / 360) * W / H, hw = Math.min(5.5, wide * 0.72) + (tall ? 2.2 : 3.4);
    let d = Math.max(hw / half, 10.5 + deep * 0.85); d = Math.max(tall ? 17 : 11.5, Math.min(tall ? 25 : 17.5, d)); let pitch = 0.53; if (title) { pitch = tall ? 0.34 : 0.25; d = tall ? 18 : 11.6; }
    if (phase === 'won' && !reduced()) { d *= 0.8; pitch = 0.36; x = P.x; z = P.z; }
    const sx = title && !tall && W > 700 ? -W * (W > 900 ? 0.2 : 0.25) : 0, sy = tall ? (title ? H * 0.1 : 40) : 0, k = cam.set ? 1 : 0, e = (a, b, r) => k ? a + (b - a) * r : b, slow = reduced() ? 0.5 : 1;
    cam.x = e(cam.x, x, 0.06 * slow); cam.z = e(cam.z, z, 0.06 * slow); cam.d = e(cam.d, d, 0.035 * slow); cam.pitch = e(cam.pitch, pitch, 0.05); cam.sx = e(cam.sx, sx, 0.08); cam.sy = e(cam.sy, sy, 0.08); cam.set = true;
  }

  function draw() {
    const wob = P.st === 'down' ? Math.min(1, P.f / 12) : 0, s = PUNCH[P.combo] ?? PUNCH[0]; let p = 0, crouch = 0, hop = 0, sx = 1, sy = 1;
    if (P.st === 'punch') { if (P.f < s.wind) { crouch = 0.8 * P.f / s.wind; sy = 0.94; sx = 1.04; } else { const q = (P.f - s.wind) / (s.end - s.wind); p = Math.max(0, 1 - q * q * 1.5); hop = P.combo === 2 ? Math.sin(Math.min(1, q * 1.6) * Math.PI) * 0.3 : 0; if (P.combo === 2) { sy = 1 + 0.16 * p; sx = 1 - 0.07 * p; } } }
    if (P.st === 'dash') { sy = 0.86; sx = 1.06; crouch = 0.9; }
    if (phase === 'won') { const a = Math.abs(Math.sin(phaseT * 0.13)); hop = a * 0.7; sy = 0.92 + a * 0.14; }
    hero.root.position.set(P.x, P.y + hop + wob * 0.18, P.z); hero.root.rotation.set(-wob * 1.45, phase === 'won' ? P.face + phaseT * 0.09 : P.face, 0, 'YXZ');
    hero.pose({ t: P.anim, speed: P.st === 'run' ? Math.min(1, P.speed) : P.st === 'dash' ? 1 : 0, air: phase === 'won' && hop > 0.12, vy: 0, punch: p, side: P.side, crouch, sx, sy, hurt: P.st === 'hurt' });
    hero.flash(P.flash > 0 && !reduced(), '#ff5b57'); const safe = P.inv > 0 && opt['mercy-invincibility'] && P.st !== 'down'; hero.root.visible = !(safe && !reduced() && P.flash === 0 && P.inv % 12 < 5); ring.visible = safe; ring.position.set(P.x, 0.03, P.z); ring.scale.setScalar(0.8 + P.inv / MERCY * 0.7);
    const sw = P.st === 'punch' ? P.f - s.wind : -1; arc.visible = sw >= 0 && sw < 7; if (arc.visible) { arc.position.set(P.x, 0.72, P.z); arc.rotation.set(-Math.PI / 2, P.face - Math.PI / 2, 0); arc.scale.setScalar((P.combo === 2 ? 1.15 : 0.86) + sw * 0.02); arc.material.opacity = 0.6 * (1 - sw / 7); }
    for (const e of pool) {
      const on = e.st !== 'gone' && !(e.st === 'enter' && e.f < 0); e.b.root.visible = on; e.lane.visible = e.fill.visible = on && e.st === 'wind'; if (!on) continue; const q = e.st === 'dead' ? Math.max(0.01, 1 - Math.max(0, e.f - 12) / 22) : 1, j = e.jolt > 0 && !reduced() ? (e.jolt % 2 ? 0.05 : -0.05) : 0, k = e.k;
      e.b.root.position.set(e.x + j, e.y + (e.st === 'dead' ? k.r * 1.1 * q : e.spin ? k.r * 0.5 : 0), e.z); e.b.root.rotation.set(e.st === 'dead' ? Math.PI : -e.spin, e.face, 0, 'YXZ'); e.b.root.scale.setScalar(q);
      const wind = e.st === 'wind' ? Math.min(1, e.f / k.wind * 1.5) : 0, shiver = e.st === 'wind' && e.f > k.wind * 0.6 ? Math.sin(t * 1.9) * 0.03 : 0;
      e.b.pose({ t: e.anim * (e.st === 'fly' || e.st === 'fall' ? 2 : 1), speed: e.st === 'fly' || e.st === 'fall' || e.st === 'dead' ? 1.5 : e.speed ?? 0, wind, sx: 1 + e.squash * 0.24 + shiver + (e.st === 'lunge' ? -0.08 : 0), sy: 1 - e.squash * 0.28 - shiver + (e.st === 'lunge' ? -0.08 : 0) + (e.st === 'rest' ? Math.sin(t * 0.18) * 0.05 : 0) });
      e.b.flash(e.flash > 0, reduced() ? '#ffe2b8' : '#ffffff');
      if (e.st === 'wind') { const len = k.dash * k.lunge + k.r, wd = k.r * 1.7; for (const m of [e.lane, e.fill]) { m.position.x = e.x; m.position.z = e.z; m.rotation.y = e.face; m.scale.set(wd, 1, len); } e.fill.scale.z = len * Math.min(1, e.f / k.wind); }
    }
    for (const s of stars) { s.g.visible = s.f < 8; if (s.g.visible) { const k = s.k * (0.55 + Math.min(1, s.f / 3) * 0.5); s.g.scale.setScalar(k * (s.f > 4 ? 1 - (s.f - 4) * 0.22 : 1)); s.g.quaternion.copy(camera.quaternion); s.g.rotateZ(s.k * 9 + s.f * 0.05); } }
    const c = Math.cos(cam.pitch) * cam.d, y = Math.sin(cam.pitch) * cam.d; camera.position.set(cam.x, y + 0.8, cam.z + c); camera.lookAt(cam.x, 0.8, cam.z);
    const a = shake.f / shake.n * shake.px, n = shake.n - shake.f; camera.setViewOffset(W, H, cam.sx + (n % 2 ? -0.8 : 0.8) * a, cam.sy + (n % 4 < 2 ? 0.6 : -0.6) * a, W, H); S.render();
  }

  /** Plays by itself: keep the beetle between you and the rim, step aside when one is about to lunge. */
  function bot(i) {
    let e = null, bd = 99, threat = null; for (const o of foes) { if (!alive(o) || o.st === 'enter' && o.f < 34) continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (o.st === 'wind' && o.f > o.k.wind * 0.55 && d < 3.6 && Math.abs(angle(o.face, Math.atan2(P.x - o.x, P.z - o.z))) < 0.5) threat = o; const s = d + (o.st === 'fly' ? 4 : 0) - Math.hypot(o.x, o.z) * 0.15; if (s < bd) { bd = s; e = o; } }
    if (!e) return; let dx = e.x - P.x, dz = e.z - P.z; const d = Math.hypot(dx, dz) || 1;
    if (threat && (!opt.knockback || threat !== e || threat.kind === 'big' || d > 2.3)) { const s = Math.sin(t * 0.004) > 0 ? 1 : -1; dx = Math.cos(threat.face) * s - P.x * 0.12; dz = -Math.sin(threat.face) * s - P.z * 0.12; if (threat.f > threat.k.wind * 0.7 && !P.cool) i.pressed.dash = true; }
    else if (d < e.k.r + 1.5) { if (P.st !== 'punch' || P.f > 7) i.pressed.hit = t % 4 === 0; } else if (Math.hypot(P.x, P.z) > Math.hypot(e.x, e.z) + 0.3) { dx -= P.x * 0.7; dz -= P.z * 0.7; }
    const l = Math.hypot(dx, dz) || 1; i.x = dx / l; i.y = -dz / l;
  }
  return { step, draw, reset, bot, resize(w, h) { W = w; H = h; S.resize(w, h); cam.set = false; stepCam(); },
    state: () => ({ x: P.x, z: P.z, face: P.face, hp: P.hp, st: P.st, combo: P.combo, pf: P.f, stop: P.stop, inv: P.inv, buffer: P.bufHit, wave: wave + 1, phase, clock, shake: +(shake.f / shake.n * shake.px).toFixed(2), chips: chips.count, d: cam.d, calls: S.renderer.info.render.calls, tris: S.renderer.info.render.triangles, ...score, left: left(), foes: foes.map(e => ({ x: e.x, y: e.y, z: e.z, r: e.k.r, st: e.st, hp: e.hp, stop: e.stop, flash: e.flash, f: e.f })) }) };
});
