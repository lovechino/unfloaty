// Moonhop: a coyote in a pressure suit hops across a real crater. x is right, s is forward, toward the Earth. One step is 1/60 s, one unit is a metre.
import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import * as THREE from 'three';
import { BENCH, BOWL, CRACKS, LANDER, SUN, WALL, build, clamp, cut, edge, load, pathX, smooth } from './moon.js';
import { U, grains, localLight, cliffs, pebbles, prints, rocks, terrain } from './ground.js';
import { smoothEdges } from './edges.js';
import { mirror, sky } from './sky.js';
import { coyoteSuit } from './suit.js';
import { crystal, halo, lander, roof } from './props.js';

// The Moon pulls 1.62 m/s2. That number is used as it is for rising, in both modes.
const G = 1.62 / 3600, HIGH = 2.1, V0 = Math.sqrt(2 * G * HIGH), FAST_FALL = 1.8, CUT = 0.42, MIN_HOLD = 4, COYOTE = 6, BUFFER = 7;
const RUN = 5.2 / 60, GO = 0.0052, STOP = 0.0062, AIR = 0.00115, TALL = 1.5, HANG = 1.36, GRAB = [1.0, 1.75];
const SAMPLES = [{ x: 0.8, s: 67.5 }, { x: BOWL.x, s: BOWL.s + 0.5 }, { x: -17.5, s: 161 }], END = 470;
const frames = n => `${n} frame${n === 1 ? '' : 's'}`, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = k => k * k * (3 - 2 * k), clock = f => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, '0')}`;

function plain(text) { const p = document.createElement('p'); p.textContent = text; p.style.cssText = 'position:absolute;left:50%;top:112px;translate:-50% 0;width:min(420px,80vw);padding:20px 24px;border-radius:16px;background:var(--cream);color:var(--ink);text-align:center;line-height:1.5'; document.getElementById('stage').append(p); }

const box = document.getElementById('game'); box.style.minHeight = 'min(560px, 100svh)';
{ const s = document.createElement('style'); s.textContent = '@media(min-width:900px){#game .d-say{left:max(24px,5vw);right:auto;translate:0 0;margin-inline:0}}'; document.head.append(s); } // texts on the side of the mountain, so the Earth stays in view
runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  const coarse = matchMedia('(pointer: coarse)').matches; let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: coarse, powerPreference: 'high-performance' }); } catch { plain('This browser could not start 3D graphics, so the Moon cannot be drawn here. Try another browser, or turn on hardware acceleration.'); return { step() {}, draw() {}, reset() {}, state: () => ({ ready: 0, failed: 1 }) }; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.12, 2600); scene.background = new THREE.Color(0);
  const L = new THREE.Vector3(...SUN), sun = new THREE.DirectionalLight('#fff4e6', 4.6), fill = new THREE.HemisphereLight('#1a2740', '#9a938a', 0.55), rim = new THREE.DirectionalLight('#7fa8ff', 0.16), back = new THREE.DirectionalLight('#c3cde0', 0); rim.position.set(0, 2, -9); back.position.set(2, 3, 8); scene.add(sun, sun.target, fill, rim, back);
  sun.castShadow = true; sun.shadow.autoUpdate = false; sun.shadow.mapSize.set(coarse ? 1024 : 1536, coarse ? 512 : 768); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 8, bottom: -8, near: 1, far: 170 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 0.6;
  const right = new THREE.Vector3(0, 1, 0).cross(L).normalize(), above = new THREE.Vector3().crossVectors(L, right), v = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3();
  let moon = null, W = null, p = null, cam, t = 0, time, falls, got, won, intro = 0, mode = 'title', at, spots, lastSay, told, was = '', fade = 0, lastTech = '', aspect = 1.78, turn = 0;
  const post = coarse ? null : smoothEdges(renderer), heavens = sky(scene), size = { w: 1, h: 1, cap: coarse ? 1.5 : 1.75, slow: 0, last: 0 };
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, size.cap, Math.max(0.8, Math.sqrt(0.9589e6 / (size.w * size.h))))); renderer.setSize(size.w, size.h, false); camera.aspect = aspect; };
  const tint = new THREE.TextureLoader().load('./ground.webp'); tint.colorSpace = THREE.SRGBColorSpace; tint.anisotropy = 4; U.uMap.value = tint;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!document.querySelector('.m-lost')) { plain('The browser stopped the 3D graphics. Reload the page to carry on.'); document.querySelector('#stage p:last-child').className = 'm-lost'; } });

  load('./height.bin').then(raw => {
    moon = build(raw); const env = mirror(renderer), hero = coyoteSuit(env), ship = lander(env); scene.add(terrain(moon), hero.root, ship); const walls = cliffs(scene, moon);
    const shipY = moon.height(LANDER.x, LANDER.s) - 0.05; ship.position.set(LANDER.x, shipY, -LANDER.s); ship.rotation.y = 0.5;
    const ices = SAMPLES.map((q, i) => { const c = crystal(i + 1); c.y = moon.height(q.x, q.s); scene.add(c.root); return c; }), slab = roof(moon, 75.2, 82.8, WALL.thick); scene.add(slab);
    const beam = halo('#fff0d0', 0.5); scene.add(beam);
    for (const on of [true, false]) { localLight(on); renderer.compile(scene, camera); } // both versions ready now, so nothing stalls later
    W = { walls, brow: edge(2, -18.75), hero, ship, shipY, ices, beam, stones: rocks(scene, moon), bits: pebbles(scene, moon), steps: prints(scene, moon), dust: grains(scene, moon) };
    reset(); if (mode === 'play') intro = 1; draw();
  }).catch(e => { console.warn(e); plain('The map of the crater did not load. Reload the page to try again.'); });

  // ---- one try ----
  function reset() {
    mode = box.classList.contains('is-playing') ? 'play' : 'title'; if (!moon) return; const title = mode === 'title', s = title ? 26.4 : 0;
    p = { x: 0, s, y: moon.solid(0, s), vx: 0, vs: title ? RUN : 0, vy: 0, on: true, air: 0, jumped: false, cut: false, hold: 0, let: 0, buf: 99, missed: false, yaw: 0, sq: 0, sqV: 0, phase: 0, foot: 0, crouch: 0, stun: 0, hang: null, noGrab: false, bonk: 0, sink: 0, turn: 0, dark: 0, lamp: 0, peak: 0, high: 0, late: 0, cheer: 0 };
    at = { x: 0, s }; spots = {}; time = falls = got = won = 0; told = {}; lastSay = -999; SAMPLES.forEach(q => { q.got = 0; }); W.dust.clear(); W.steps.clear(); cam = null; intro = title || reduced() ? 0 : 1; fade = title ? 1 : 0; turn = 0; bot.late = 0;
    // boot prints from before: round the lander, then out to where the coyote stands
    for (let i = 0; i < 74; i++) { const a = i * 0.235, r = 3.9 + Math.sin(i * 0.4) * 0.5, k = i < 50 ? 0 : (i - 50) / 24, x = i < 50 ? LANDER.x + Math.sin(a + 1.2) * r : -4 + 4 * k, q = i < 50 ? LANDER.s + Math.cos(a + 1.2) * r : 4.6 - 4.6 * k, yaw = i < 50 ? a + 1.2 + Math.PI / 2 : 2.4, side = i % 2 ? 0.13 : -0.13; W.steps.add(x + Math.cos(yaw) * side, q - Math.sin(yaw) * side, yaw); }
    if (title) { for (let i = 0; i < 24; i++) W.steps.add((i % 2 ? 0.12 : -0.12) + Math.sin(i * 0.3) * 0.1, 3 + i * 0.62, 0); for (let i = 0; i < 7; i++) W.steps.add(i % 2 ? 0.12 : -0.12, 24.4 + i * 0.4, 0); const blank = () => ({ x: 0, y: 0, held: {}, pressed: {}, playing: false }); for (let i = 0; i < 88; i++) { const q = blank(); bot(q); step(q); } fade = 0; cam = null; step(blank()); }
    tellHud();
  }
  const left = () => SAMPLES.filter(q => !q.got), next = () => left().reduce((a, b) => !a || Math.hypot(b.x - p.x, b.s - p.s) < Math.hypot(a.x - p.x, a.s - p.s) ? b : a, null);
  function tellHud() { if (won) return; const n = next(); hud('ice', `Ice samples ${got} of 3`); hud('far', n ? `Next one ${Math.round(Math.hypot(n.x - p.x, n.s - p.s))} m away` : null); }
  const speak = (id, text, on = opt[id]) => { lastSay = t; lastTech = id + (on ? ':on' : ':off'); say(id, text, on); };
  const dust = (n, power, up, big, dx = 0, ds = 0) => { if (opt['landing-dust']) W.dust.burst(p.x, p.y, p.s, n, power, up, big, dx, ds); };

  function jump() { p.vy = V0; p.on = false; p.jumped = true; p.cut = false; p.hold = 0; p.let = 0; p.buf = 99; p.air = COYOTE + 1; p.high = p.y; p.peak = p.y; if (opt['squash-and-stretch']) { p.sq = 0.08; p.sqV = 0; } dust(4, 0.011, 0.008, 0.05); sfx.play('jump'); }
  function land(speed) {
    const jumped = p.jumped; p.on = true; p.vy = 0; p.air = 0; p.jumped = false; p.noGrab = false; const hard = clamp((speed - 0.012) / 0.045, 0, 1); if (speed > 0.012) sfx.play('land'); p.crouch = Math.max(p.crouch, 0.25 + hard * 0.75); let n = 0;
    if (hard > 0.05) { if (opt['squash-and-stretch']) { p.sq = -(0.04 + 0.06 * hard); p.sqV = 0; } n = Math.round(4 + 6 * hard); dust(n, 0.018 + 0.012 * hard, 0.0085 + 0.0035 * hard, 0.075 + 0.045 * hard, p.vx * 0.25, p.vs * 0.25); W.steps.add(p.x - 0.13, p.s, p.yaw); W.steps.add(p.x + 0.13, p.s + 0.1, p.yaw); }
    if (hard > 0.55 && jumped && t - lastSay > 190) for (const id of ['landing-dust', 'squash-and-stretch']) if (!(t - told[id] < 1300)) { told[id] = t; const on = opt[id]; speak(id, id === 'landing-dust' ? (on ? `${n} clumps of grains, each on a clean arc.` : 'A hard landing and the ground did not move.') : on ? `The suit gave ${Math.round(4 + 6 * hard)}% on that landing.` : 'A hard landing in the same stiff shape.', on); break; }
    if (p.buf <= BUFFER) { if (opt['jump-buffer']) { const k = p.buf; jump(); speak('jump-buffer', `Pressed ${frames(k)} before landing, jumped on contact.`); } else if (!p.missed) { speak('jump-buffer', `Pressed ${frames(p.buf)} before landing, so no jump.`, false); p.buf = 99; } }
  }
  function putBack() { // into a crack: put back on the last safe rim, or on the far one after three falls at the same place
    const c = CRACKS.find(k => Math.abs(p.s - k.s) < k.w + 2.5) ?? { i: 9 }, n = spots[c.i] = (spots[c.i] ?? 0) + 1; falls++; sfx.play('fall'); let q = at; if (n % 3 === 0 && c.i < 9) q = { x: clamp(at.x, -2, 2), s: c.s + c.w + (c.half < 10 ? 0.9 : 1.9) };
    Object.assign(p, { x: q.x, s: q.s, y: moon.solid(q.x, q.s) + 0.5, vx: 0, vs: 0, vy: 0, on: false, jumped: true, cut: true, air: 99, buf: 99, stun: 8, sink: 0, yaw: cam.yaw, hang: null }); at = { ...q }; bot.late = 0;
  }
  const roofed = (x, s) => Math.abs(x) < 5.6 && s > 75 && s < 83;
  /** Highest thing under foot. The slab counts only for someone already above it. */
  const floor = (x, s, y) => { const h = moon.solid(x, s), d = (x - LANDER.x) ** 2 + (s - LANDER.s) ** 2; return Math.max(h, roofed(x, s) && y > moon.roofY + WALL.thick * 0.6 ? moon.roofY + WALL.thick : h, d < 2.9 ? W.shipY + 2.4 : h); };

  function step(i) {
    if (!moon || !p) return; t++; heavens.step(); if (fade) fade = Math.max(0, fade - 0.04); const playing = i.playing; if (intro) { if ((intro > 18 && (i.x || i.y || i.pressed.jump)) || intro >= 146) { intro = 0; } else { intro++; i.x = i.y = 0; i.pressed = {}; i.held = {}; } }
    if (won && won < END) { if (won > 60 && playing && i.pressed.jump) won = END - 1; end(); } let ix = i.x, iy = i.y; if (won && won < END) { ix = end.x; iy = end.s; i.pressed = {}; i.held = {}; }
    if (!won && !intro) time++; const now = Object.values(opt).join(); if (now !== was) { was = now; told = {}; }
    p.sqV += -p.sq * 0.12 - p.sqV * 0.46; p.sq += p.sqV; if (!opt['squash-and-stretch']) p.sq = p.sqV = 0; p.crouch *= 0.86; if (p.stun) { p.stun--; ix = iy = 0; } if (p.bonk) p.bonk--;
    if (!cam) cam = { x: p.x, y: p.y, s: p.s, yaw: 0, aim: 0, up: 0, ground: p.y, back: 0, low: 0, title: mode === 'title' ? 1 : 0, dx: 0 };
    // up on the stick is where the camera looks
    const free = won && won < END, sy = free ? 0 : Math.sin(cam.yaw), cy = free ? 1 : Math.cos(cam.yaw); let wx = ix * cy + iy * sy, ws = iy * cy - ix * sy; if (p.x > 47 && wx > 0 || p.x < -70 && wx < 0) wx = 0; if (p.s > 194 && ws > 0 || p.s < -34 && ws < 0) ws = 0; const push = Math.hypot(wx, ws);
    if (p.hang) hang(wx, ws, i); else move(wx, ws, push, i);
    if (p.on && !p.hang) { const v = Math.hypot(p.vx, p.vs); let ok = true; for (let a = 0; a < 8 && ok; a++) ok = cut(p.x + Math.cos(a * 0.785) * 1.05, p.s + Math.sin(a * 0.785) * 1.05) < 0.5; if (ok && cut(p.x, p.s) < 0.05 && !roofed(p.x, p.s)) { at.x = p.x; at.s = p.s; }
      if (v > 0.01) { const a = v * 2.15; p.phase += a; p.foot += v; if (p.foot > 1.42) { p.foot = 0; p.side = !p.side; const k = p.side ? 0.12 : -0.12; W.steps.add(p.x + Math.cos(p.yaw) * k, p.s - Math.sin(p.yaw) * k, p.yaw); sfx.play('step'); if (v > 0.07 && opt['landing-dust'] && p.side) W.dust.burst(p.x, p.y, p.s, 1, 0.01, 0.007, 0.05, p.vx * 0.5, p.vs * 0.5); } } }
    if (!p.hang && (cut(p.x, p.s) > 1.4 && p.y < moon.level(p.s) - 2.5 || p.on && cut(p.x, p.s) > 0.6)) { if (++p.sink > 14) putBack(); } else p.sink = 0; // deep down, or standing on a shoulder inside
    // facing, lamp
    if (push > 0.1 && !p.hang) { const to = Math.atan2(p.vx * 6 + wx * 0.1, p.vs * 6 + ws * 0.1), d = wrap(to - p.yaw); p.yaw += d * (p.on ? 0.2 : 0.09); p.turn += (clamp(d, -1, 1) - p.turn) * 0.1; } else p.turn *= 0.9;
    const under = moon.shadow(p.x, p.s) - p.y; p.under = under; p.dark = under > 0.9 ? Math.min(30, p.dark + 1) : Math.max(0, p.dark - 1); p.lamp += ((p.dark > 9 ? 1 : 0) - p.lamp) * (p.dark > 9 ? 0.16 : 0.08); if (p.dark === 10 && under > 0.9 && p.lamp < 0.1) sfx.play('ui');
    pick(); W.dust.step(G); W.hero.pose({ phase: p.phase, speed: clamp(Math.hypot(p.vx, p.vs) / RUN, 0, 1), air: !p.on, rise: p.vy / V0, crouch: p.crouch, hang: !!p.hang, climb: p.hang?.climb ? clamp(p.hang.climb / 38, 0, 1) : 0, grip: p.hang ? { y: p.hang.hold - p.y + 0.1, z: Math.max(0.1, 0.42 - ((p.x - p.hang.x) * p.hang.gx + (p.s - p.hang.s) * p.hang.gs) + (p.hang.climb ? 0 : p.hang.d * (1))) } : null, t, turn: p.turn, sy: 1 + p.sq, cheer: p.cheer }); follow(i, wx, ws);
    if (t % 12 === 0) tellHud(); if (mode === 'title' && p.s > 69) { reset(); fade = 1; }
  }

  function move(wx, ws, push, i) {
    const a = p.on ? (push > 0.05 ? GO * (wx * p.vx + ws * p.vs < 0 ? 1.7 : 1) : STOP) : push > 0.05 ? AIR : AIR * 0.15, dx = wx * RUN - p.vx, ds = ws * RUN - p.vs, d = Math.hypot(dx, ds); if (p.on || push > 0.05) { if (d <= a) { p.vx = wx * RUN; p.vs = ws * RUN; } else { p.vx += dx / d * a; p.vs += ds / d * a; } }
    if (!p.on) p.air++; p.buf++;
    if (i.pressed.jump && !p.stun) { p.buf = 0; p.missed = false; const late = p.air; if (p.on) { const near = p.s; jump(); p.from = near; } else if (!p.jumped && late <= COYOTE) { if (opt['coyote-time']) { jump(); p.late = late; speak('coyote-time', `Jumped ${frames(late)} after the rim.`); } else { p.missed = true; speak('coyote-time', `Pressed ${frames(late)} after the rim, so no jump.`, false); } } }
    if (p.jumped && p.vy > 0 && !p.cut) { if (i.held.jump && !p.let) p.hold++; else if (!p.let) p.let = Math.max(1, p.hold); if (p.let && opt['variable-jump-height'] && V0 - p.vy >= G * MIN_HOLD - 1e-9) { p.cut = true; p.vy *= CUT; if (p.s > 72 && p.s < 84 && Math.abs(p.x) < 5 && p.let < 30) speak('variable-jump-height', `Let go after ${frames(p.let)}, so a small hop under the slab.`); } }
    if (!p.on) { p.vy -= p.vy > 0 || !opt['variable-jump-height'] ? G : G * FAST_FALL; p.y += p.vy; p.peak = Math.max(p.peak, p.y); }
    // walk or fly, stopped by anything steep
    const ox = p.x, os = p.s, v = Math.hypot(p.vx, p.vs) || 1e-9, ux = p.vx / v, us = p.vs / v, lim = p.on ? 0.52 : 0.3, wall = (x, s) => floor(x, s, p.y) - p.y, blocked = v > 1e-5 && (wall(p.x + ux * 0.32, p.s + us * 0.32) > lim || wall(p.x + p.vx, p.s + p.vs) > (p.on ? 0.24 : 0.3)); let hit = false;
    if (!blocked) { p.x += p.vx; p.s += p.vs; } else { hit = true; const kx = Math.sign(p.vx) * 0.32, ks = Math.sign(p.vs) * 0.32; if (Math.abs(p.vx) > 1e-5 && wall(p.x + kx, p.s) < lim && wall(p.x + p.vx, p.s) < 0.24) { p.x += p.vx; p.vs *= 0.5; } else if (Math.abs(p.vs) > 1e-5 && wall(p.x, p.s + ks) < lim && wall(p.x, p.s + p.vs) < 0.24) { p.s += p.vs; p.vx *= 0.5; } else { p.vx *= 0.6; p.vs *= 0.6; } }
    if (!p.on && roofed(p.x, p.s) && p.y < moon.roofY && p.y + TALL > moon.roofY) { const late = p.let; p.y = moon.roofY - TALL; if (p.vy > 0.004) { p.bonk = 24; p.vx *= 0.3; p.vs *= 0.3; sfx.play('hurt'); if (!opt['variable-jump-height']) speak('variable-jump-height', late && late < 40 ? `Let go after ${frames(late)}, still rose into the slab.` : 'A full jump rises into the slab.', false); } p.vy = Math.min(p.vy, -0.008); }
    const h = floor(p.x, p.s, p.y);
    if (p.on) { if (h < p.y - 0.17) { p.on = false; p.vy = 0; p.air = 0; p.high = p.peak = p.y; } else p.y = h; } else if (p.y < h && h - p.y > 0.12 + Math.max(0, -p.vy)) { p.x = ox; p.s = os; p.vx *= 0.5; p.vs *= 0.5; } else if (p.y <= h && p.vy <= 0) { // on a face too steep to stand on, slide off instead of landing
      const e = floor(p.x + 0.2, p.s, p.y) - floor(p.x - 0.2, p.s, p.y), f = floor(p.x, p.s + 0.2, p.y) - floor(p.x, p.s - 0.2, p.y), k = Math.hypot(e, f); if (k > 0.95 && cut(p.x, p.s) < 1) { p.x -= e / k * 0.06; p.s -= f / k * 0.06; p.vx = p.vs = 0; } else { const s = -p.vy; p.y = h; land(s); } } else if (p.y < h) p.y = h;
    // ledge: only while falling, only when pushing at a wall whose top is just out of reach
    if (!p.on && !p.noGrab && p.vy <= 0 && push > 0.3 && (hit || p.sink || true)) { const gx = wx / push, gs = ws / push, front = floor(p.x + gx * 0.5, p.s + gs * 0.5, p.y) - p.y; if (front > 0.3) { let top = -99, k = 0; for (const d of [0.65, 0.85, 1.05, 1.25]) { const q = floor(p.x + gx * d, p.s + gs * d, p.y); if (q > top + 0.05) { top = q; k = d; } } const up = top - p.y, level = Math.abs(floor(p.x + gx * (k + 0.35), p.s + gs * (k + 0.35), p.y) - top) < 0.4;
      if (up > GRAB[0] && up < GRAB[1] && level) { if (opt['ledge-grab']) { p.hang = lip(gx, gs, top); p.vx = p.vs = p.vy = 0; sfx.play('grab'); speak('ledge-grab', `Caught the edge ${up.toFixed(1)} m above the boots.`); } else { p.noGrab = true; speak('ledge-grab', `The edge was ${(up - HANG < 0.05 ? 0.1 : up - HANG + 0.1).toFixed(1)} m out of reach.`, false); } } } }
  }
  /** Which way the wall faces, where its edge is, and where the body hangs from it. */
  function lip(gx, gs, top) {
    let nx = gx * 0.4, ns = gs * 0.4; for (let a = 0; a < 16; a++) { const c = Math.cos(a * 0.3927), q = Math.sin(a * 0.3927); for (const r of [0.6, 0.95]) { const h = clamp(floor(p.x + c * r, p.s + q * r, p.y) - p.y, 0, 1.2); nx += c * h; ns += q * h; } } const n = Math.hypot(nx, ns) || 1; nx /= n; ns /= n;
    let d = 0; while (d < 1.6 && floor(p.x + nx * d, p.s + ns * d, p.y) < top - 0.4) d += 0.04; const hold = Math.min(top, floor(p.x + nx * (d + 0.1), p.s + ns * (d + 0.1), p.y)); return { x: p.x, s: p.s, d: d - 0.37, y: hold - HANG, hold, top, gx: nx, gs: ns, n: 0, climb: 0 };
  }
  function hang(wx, ws, i) {
    const q = p.hang; q.n++; p.buf = 99; if (!q.climb) { p.y += (q.y - p.y) * 0.25; if (q.n <= 8) { const f = ease(q.n / 8) * q.d; p.x = q.x + q.gx * f; p.s = q.s + q.gs * f; } p.yaw += wrap(Math.atan2(q.gx, q.gs) - p.yaw) * 0.3; if (wx * q.gx + ws * q.gs < -0.4) { p.hang = null; p.jumped = true; p.cut = true; p.noGrab = true; p.air = 99; return; } if (q.n > 12 && (wx * q.gx + ws * q.gs > 0.3 || i.pressed.jump)) { q.climb = 1; q.y = p.y; q.x = p.x; q.s = p.s; sfx.play('step'); } return; }
    const k = ++q.climb / 38, a = ease(clamp(k * 1.3, 0, 1)), b = ease(clamp(k * 1.7 - 0.7, 0, 1)) * 0.95; p.x = q.x + q.gx * b; p.s = q.s + q.gs * b; p.y = Math.max(q.y + (q.top - q.y) * a, b > 0.3 ? floor(p.x, p.s, p.y + 0.3) : -99);
    if (k >= 1) { p.hang = null; p.on = true; p.jumped = false; p.air = 0; p.y = floor(p.x, p.s, p.y + 0.3); p.crouch = 0.6; p.vx = q.gx * 0.03; p.vs = q.gs * 0.03; }
  }
  function pick() {
    SAMPLES.forEach((q, k) => { if (q.got) { q.got++; return; } if (mode === 'title' || intro || Math.hypot(p.x - q.x, p.s - q.s) > 1.35 || Math.abs(p.y - W.ices[k].y) > 1.3) return; q.got = 1; got++; sfx.play('coin'); W.hero.ice(got - 1, true); if (got === 3) { won = 1; hud('far', null); hud('ice', 'Ice samples 3 of 3'); } tellHud(); });
  }
  /** The last scene: the coyote walks to the brow while the camera drops back to the foot of the terraces, then climbs over them and brings the Earth up with it. */
  function end() { won++; const x = -18.6 - p.x, s = 164.8 - p.s, l = Math.hypot(x, s), k = won < 40 || l < 0.15 ? 0 : Math.min(0.5, l * 0.5); end.x = l ? x / l * k : 0; end.s = l ? s / l * k : 0; if (l < 0.6 && won > 80) p.yaw += wrap(0.04 - p.yaw) * 0.05; p.cheer += ((won > 330 && won < 450 ? 1 : 0) - p.cheer) * 0.06;
    if (won === END - 60 || won === END) { sfx.play(won === END ? 'ui' : 'win'); hud('ice', `Earthrise in ${clock(time)} with ${falls} fall${falls === 1 ? '' : 's'}`); hud('far', null); } }

  // ---- camera ----
  function follow(i, wx, ws) {
    const calm = reduced(), v = Math.hypot(p.vx, p.vs), tall = clamp((1.25 - aspect) / 0.75, 0, 1); cam.title = calm ? +!i.playing : Math.max(0, cam.title - (i.playing ? 1 : 0)); if (mode === 'title') cam.title = 1;
    cam.away = p.vs * Math.cos(cam.yaw) + p.vx * Math.sin(cam.yaw) < -0.03 ? (cam.away ?? 0) + 1 : Math.max(0, (cam.away ?? 0) - 2); if (cam.away > 45) cam.free = 150; if (cam.free > 0) cam.free--;
    let to = Math.atan2(pathX(p.s + 13) - p.x, 13) * 0.85; to = clamp(to, -0.36, 0.75); if (won >= END || cam.free > 0 || p.s > 164) to = v > 0.03 ? Math.atan2(p.vx, p.vs) : cam.yaw; if (p.hang) to = cam.yaw; cam.yaw += clamp(wrap(to - cam.yaw) * 0.022, -0.016, 0.016); turn *= turn && !drag.id ? 0.97 : 1;
    const inGap = smooth(70.5, 74, p.s) * smooth(90, 86, p.s) * smooth(7, 5, Math.abs(p.x)); cam.low += (inGap - cam.low) * 0.06;
    if (p.on || p.hang) cam.ground += ((p.hang ? p.hang.top - 0.9 : p.y) - cam.ground) * 0.07; else if (p.y < cam.ground - 0.6 && cut(p.x, p.s) < 0.5) cam.ground += (p.y - cam.ground) * 0.06;
    const f = Math.abs(p.s - cam.s) > 5 ? 0.16 : 0.11; cam.x += (p.x + p.vx * 6 - cam.x) * f; cam.s += (p.s + p.vs * 9 - cam.s) * f; const rise = cut(p.x, p.s) > 1 && p.y < cam.ground - 1 ? cam.ground - 0.6 : p.y; cam.y += (cam.ground + (rise - cam.ground) * 0.55 - cam.y) * 0.1;
    cam.tall = tall; aimCamera();
  }
  const drag = { id: 0, x: 0 }, stage = document.getElementById('stage'); // dragging on the free part of the picture looks around; it eases back by itself
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { drag.id = e.pointerId; drag.x = e.clientX; } }); stage.addEventListener('pointermove', e => { if (drag.id && e.pointerId === drag.id) { turn = clamp(turn + (e.clientX - drag.x) * 0.006, -2.4, 2.4); drag.x = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) stage.addEventListener(k, () => { drag.id = 0; });

  function aimCamera() {
    const tall = cam.tall ?? 0, m = (a, b) => a + (b - a) * tall, yaw = cam.yaw + turn, sy = Math.sin(yaw), cy = Math.cos(yaw), low = cam.low; let dist = m(6.4, 8.4) - low * 1.7, high = m(2.2, 3.5) - low * m(1.15, 2.1), fov = m(50, 64), ahead = m(5, 4.2);
    eye.set(cam.x - sy * dist, cam.y + high, -(cam.s - cy * dist)); look.set(cam.x + sy * ahead, cam.y + m(1.35, 1.1) - low * 0.1, -(cam.s + cy * ahead)); let sx = 0, dy = m(-38, -12); const aside = (cam.title ? 0 : 1) * (1 - low), step = m(0, -0.95) * aside; eye.x += cy * step; eye.z += sy * step; look.x += cy * step; look.z += sy * step; sx = m(0, 235) * aside;
    if (cam.title) { // low on the sunny side, mountain left, Earth right, the coyote in the black sky between them
      dist = m(6.2, 9.2); eye.set(cam.x + m(1.7, -1.2), cam.ground + m(1.15, 1.6), -(cam.s - dist)); look.set(cam.x + m(-1.8, 0.15), cam.ground + m(1.95, 1.6), -(cam.s + 6)); fov = m(44, 60); sx = dy = 0; }
    // never inside the ground, and always with a clear line to the coyote
    const clear = (x, s) => { const h = moon.solid(x, s); return roofed(x, s) && eye.y > moon.roofY - 0.2 && eye.y < moon.roofY + 3 ? h : h; }; let need = clear(eye.x, -eye.z) + 0.55; for (let k = 1; k < 8; k++) { const q = k / 9, x = eye.x + (p.x - eye.x) * q, s = -eye.z + (p.s + eye.z) * q, h = clear(x, s) + 0.35 - (p.y + 0.6) * q; need = Math.max(need, h / (1 - q)); } cam.up += (Math.max(0, Math.min(6, need - eye.y)) - cam.up) * (cam.fresh ? 0.17 : 1); cam.fresh = true; eye.y += cam.up; if (!cam.title) look.y -= cam.up * 0.4; if (eye.y < moon.solid(eye.x, -eye.z) + 0.4) eye.y = moon.solid(eye.x, -eye.z) + 0.4; if (low > 0.5 && roofed(eye.x, -eye.z)) eye.y = Math.min(eye.y, moon.roofY - 0.45);
    if (intro) { // from 600 m up, the whole ring in view, down to the lander. The distance shrinks by the same factor each frame.
      const k = ease(clamp((intro - 1) / 140, 0, 1)), far = m(760, 1250), d0 = eye.distanceTo(look), d = far * Math.pow(d0 / far, k), up = 1.32 + (Math.asin(clamp((eye.y - look.y) / d0, -1, 1)) - 1.32) * ease(clamp(k * 1.25 - 0.25, 0, 1)), q = Math.pow(1 - k, 2.2), lx = look.x + (-69 - look.x) * q, lz = look.z + (-87 - look.z) * q, a = yaw - 0.5 * (1 - k); look.set(lx, look.y, lz); eye.set(lx - Math.sin(a) * Math.cos(up) * d, look.y + Math.sin(up) * d, lz + Math.cos(a) * Math.cos(up) * d); const g = moon.height(eye.x, -eye.z) + 0.6; if (eye.y < g) eye.y = g; }
    if (won && won < END + 70) { const k = reduced() ? (won < END ? 1 : 0) : ease(clamp((won - 30) / 75, 0, 1)) * (1 - ease(clamp((won - END) / 70, 0, 1))), r = reduced() ? 1 : ease(clamp((won - 100) / 300, 0, 1)), lip = moon.top(3), e = W.brow; v.set(-20.5 + r * 1.75, 2.4 + r * (lip - 2.4 + m(0.35, 0.4)), -(e - 25 + r * 22.7)); eye.lerp(v, k); v.set(-18.6, lip + 1.65 + r * m(0, 0.15), -(e + 15)); look.lerp(v, k); fov += (m(32, 42) - fov) * k; dy *= 1 - k; if (won >= END) won++; }
    Object.assign(cam, { fov, sx, dy });
  }
  function lens() { const w = window.__moonView; if (w) { eye.set(...w.eye); look.set(...w.look); Object.assign(cam, { fov: w.fov, sx: 0, dy: 0 }); } // for close looks while testing
    camera.position.copy(eye); camera.fov = cam.fov; camera.lookAt(look); camera.setViewOffset(1000 * aspect, 1000, cam.sx * aspect, cam.dy, 1000 * aspect, 1000); }

  function draw() {
    if (!moon || !p || !cam) { renderer.render(scene, camera); return; } const h = W.hero; h.root.position.set(p.x, p.y, -p.s); h.root.rotation.y = Math.PI - p.yaw; const hx = p.x, hz = -p.s;
    h.edge.value.set(p.under + p.y, hx, hz, 0); const bright = clamp(1 - p.under / 1.2, 0, 1); h.dim(bright); h.lamp(p.lamp); for (let k = 0; k < 3; k++) h.ice(k, k < got); fill.intensity = 0.28 + 0.62 * bright + 0.5 * p.lamp; rim.intensity = 0.16 + 0.5 * (1 - bright); back.intensity = 0.75 * (1 - bright); // in the dark the suit still has to read
    lens(); U.uEye.value.copy(camera.position); U.uFine.value = 1; heavens.at(camera);
    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); U.uC.value.set(intro > 0 && intro < 90 ? p.x : p.x + Math.sin(cam.yaw) * 4, intro > 0 && intro < 90 ? -p.s : -p.s - Math.cos(cam.yaw) * 4); U.uLamp.value.set(p.x + sy * 0.25, p.y + 1.22, -p.s - cy * 0.25, p.lamp); U.uLampD.value.set(sy * 0.95, -0.27, -cy * 0.95).normalize(); W.beam.visible = p.lamp > 0.05; W.beam.position.set(p.x + sy * 0.32 + cy * 0.2, p.y + 1.2 - p.crouch * 0.2, -p.s - cy * 0.32 + sy * 0.2); W.beam.scale.setScalar(0.5 * p.lamp);
    const near = U.uGlow.value; near.w = 0; SAMPLES.forEach((q, k) => { const c = W.ices[k], d = Math.hypot(q.x - camera.position.x, q.s + camera.position.z), a = q.got ? clamp(1 - q.got / 26, 0, 1) : 1; c.root.visible = a > 0; if (q.got) { const e = ease(1 - a); c.root.position.set(q.x + (p.x - q.x) * e, c.y + (p.y + 1 - c.y) * e + Math.sin(e * 3.14) * 0.6, -(q.s + (p.s - q.s) * e)); } else c.root.position.set(q.x, c.y - d * d / 17374, -q.s); c.root.scale.setScalar(q.got ? Math.max(0.05, a * 0.8) : 1); c.glow.scale.setScalar((2.0 + Math.sin(t * 0.045 + k) * 0.25) * Math.max(1, d / 17)); const w = a * (0.85 + Math.sin(t * 0.045 + k) * 0.12) * smooth(62, 48, d); if (w > near.w) near.set(c.root.position.x, c.root.position.y + 0.5, c.root.position.z, w); }); localLight(p.lamp > 0.01 || near.w > 0); // they stand far apart, so only one ever lights the ground in view
    const fl = floor(p.x, p.s, p.y); U.uFoot.value.set(p.x, cut(p.x, p.s) > 1 ? -99 : fl, -p.s, 0.42 + clamp((p.y - fl) * 0.06, 0, 0.2)); U.uPool.value = 1; const ds = Math.hypot(LANDER.x - camera.position.x, LANDER.s + camera.position.z); W.ship.position.y = W.shipY - ds * ds / 17374;
    W.walls.update(p.s); W.stones.update(p.x, p.s); W.bits.update(p.x, p.s); W.dust.draw(); if ((size.odd = !size.odd) || t < 3) { shade(); sun.shadow.needsUpdate = true; } // the shadow map every second frame: one frame late is not visible, and it is dear
    renderer.toneMappingExposure = 1 - fade; if (post) post.draw(scene, camera); else renderer.render(scene, camera); if (sun.shadow.map) { U.uShadow.value = sun.shadow.map.depthTexture; }
    if (size.first) { const n = performance.now(), dt = n - size.last; size.last = n; if (dt < 200) { size.sum = (size.sum ?? 0) + dt; if (++size.n >= 45) { if (size.sum / size.n > 24.5 && size.cap > 0.75) { size.cap = Math.max(0.7, renderer.getPixelRatio() * 0.94); fit(); } size.n = size.sum = 0; } } else size.n = size.sum = 0; } else { size.first = 1; size.n = 0; size.last = performance.now(); }
  }
  function shade() { // the sun's camera moves in whole texels, so shadow edges do not crawl
    const cx = p.x, cs = p.s + (cam.title ? 4 : 5), y = cam.ground + 1.5, sh = sun.shadow, a = 34 / sh.mapSize.x, b = 16 / sh.mapSize.y; v.set(cx, y, -cs); const r = v.dot(right), q = v.dot(above); v.addScaledVector(right, Math.round(r / a) * a - r).addScaledVector(above, Math.round(q / b) * b - q); sun.target.position.copy(v); sun.position.copy(v).addScaledVector(L, 85); U.uShadowM.value = sh.matrix; }

  // ---- plays by itself ----
  // A test can put a clumsy hand between this and the game (__moonHand): it is told 9 frames early and presses when it likes.
  // Uses the same two controls as a player. bot.late makes it press a few frames past a rim, now and then.
  function bot(i) {
    if (!moon || !p || !cam || intro || won) return; const hand = window.__moonHand, ahead = hand ? 9 * p.vs : 0; const goal = next(), press = () => { i.pressed.jump = i.held.jump = true; }; let tx = clamp(pathX(p.s + 5), -40, 40), ts = p.s + 5; const grabs = opt['ledge-grab'], side = p.s > 112 ? [0, 1, 2].map(k => edge(k, p.x)).findIndex(f => f > p.s - 0.1) : -1, face = side < 0 ? 0 : edge(side, p.x), gapAhead = CRACKS.find(c => c.s + c.w > p.s);
    if (goal && Math.abs(goal.s - p.s) < 9 && p.on) { tx = goal.x; ts = goal.s; } if (goal && p.on && p.s > goal.s + 1) { tx = goal.x; ts = goal.s; } if (p.s > 66 && p.s < 88) tx = goal && goal.s < 70 && p.s < 69 ? goal.x : 0;
    if (!grabs && face && p.s > 122) { const mid = BENCH.fans[side], foot = edge(side, mid) - 4.4; tx = mid; ts = Math.abs(p.x - mid) > 0.8 && p.on ? foot : p.s + 4; }
    let dx = tx - p.x, ds = ts - p.s, l = Math.hypot(dx, ds) || 1, go = 1; if (goal && Math.abs(goal.s - p.s) < 9 && l < 1) go = 0.6; if (l < 0.25) go = 0;
    if (p.hang) { dx = p.hang.gx; ds = p.hang.gs; l = 1; }
    else if (p.on) { const v = Math.hypot(p.vx, p.vs), small = gapAhead && gapAhead.w < 2;
      if (gapAhead && gapAhead.s - p.s < gapAhead.w + 3 && p.s < gapAhead.s) { dx = clamp(-p.x * (small ? 1 : 0.2), -1, 1); ds = 4; l = Math.hypot(dx, ds); const rim = cut(p.x, p.s + 0.5 + ahead) > 0.3; if (small) { if (cut(p.x, p.s + 0.75 + ahead) > 0.3 && v > 0.05) { press(); bot.short = true; } } else if (!bot.late && rim && v > 0.04) { if (!hand && gapAhead.i % 2 && mode === 'play' && !(spots[gapAhead.i] > 0)) bot.late = 3; else { press(); bot.short = false; } } }
      else if (face && p.s > 124 && face - p.s - ahead < (grabs ? 2.3 : 1.7) && face - p.s > 0) { const mid = BENCH.fans[side]; if (grabs) { if (v > 0.03 || face - p.s < 0.9) { press(); bot.short = false; } } else if (Math.abs(p.x - mid) < 0.9) { press(); bot.short = false; } } }
    else { if (!p.jumped && bot.late && p.air + 1 >= bot.late) { press(); bot.short = false; bot.late = 0; } if (p.jumped && p.vy > 0) i.held.jump = !(bot.short && p.hold >= 3);
      const c = CRACKS.find(k => p.s > k.s - k.w - 2 && p.s < k.s + k.w + 3 && k.w > 2); if (c && p.jumped) { const n = CRACKS[c.i + 1], land = c.s + c.w + (n && n.w > 2 ? 2.0 : 2.4), y = moon.level(land), g = opt['variable-jump-height'] ? G * FAST_FALL : G, fall = p.vy > 0 ? p.vy / G + Math.sqrt(2 * Math.max(0, p.y + p.vy * p.vy / (2 * G) - y) / g) : (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * g * (p.y - y)))) / g, miss = land - (p.s + p.vs * fall); ds = clamp(miss * 1.2, -1, 1); dx = clamp((0 - p.x) * 0.15, -0.4, 0.4); l = 1; } }
    const k = go / Math.max(1e-6, l > 1 || go === 0 ? l : 1), x = dx * k, s = ds * k, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); i.x = clamp(x * cy - s * sy, -1, 1); i.y = clamp(s * cy + x * sy, -1, 1); hand?.(i);
  }
  return { step, draw, reset, bot, resize(a, b) { aspect = a / b; size.w = a; size.h = b; fit(); }, state: () => p ? { ready: 1, t, x: p.x, y: p.y, s: p.s, vx: p.vx, vy: p.vy, vs: p.vs, on: +p.on, air: p.air, jumped: +p.jumped, cut: +p.cut, hang: p.hang ? 1 + +(p.hang.climb > 0) : 0, high: p.peak - p.high, sq: +p.sq.toFixed(3), samples: got, falls, time, won, intro, lamp: +p.lamp.toFixed(2), bonk: p.bonk, dust: W.dust.count, last: lastTech, yaw: cam?.yaw ?? 0, earth: +!heavens.late, ratio: renderer.getPixelRatio(), calls: (post ?? renderer.info.render).calls, tris: (post ?? renderer.info.render).triangles } : { ready: 0, calls: 0, tris: 0 } };
});
