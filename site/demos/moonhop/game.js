// Moonhop: land in a real crater, explore it on foot and by rover, photograph three finds, fly home. This file is the director: it loads the
// place, hands the controls to one part at a time (land, foot, drive, lift, dock), and draws. Each part writes where the camera should be into g.view.
import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import * as THREE from 'three';
import { BOWL, PAD, SUN, WALL, clamp, load, revive, smooth } from './moon.js';
import { U, wide, cliffs, grains, localLight, pebbles, prints, rocks, terrain, tracks } from './ground.js';
import { smoothEdges } from './edges.js';
import { mirror, sky } from './sky.js';
import { coyoteSuit } from './suit.js';
import { crystal, halo, lander, metals, roof } from './props.js';
import { flame, orangeGlass, orbiter, padLights, paleRock, rover as roverShape, sheet } from './craft.js';
import { FINDS, G, ease } from './rules.js';
import { makeHud } from './hud.js';
import { foot } from './foot.js';
import { land } from './land.js';
import { rover } from './rover.js';
import { orbit } from './orbit.js';
import { finds } from './finds.js';

const box = document.getElementById('game'), stage = document.getElementById('stage'), AT = box.dataset.files ?? './'; box.style.minHeight = 'min(560px, 100svh)';
function plain(text) { const p = document.createElement('p'); p.className = 'm-sorry'; p.textContent = text; stage.append(p); box.dispatchEvent(new CustomEvent('moon', { detail: 'failed' })); }
/** The worker does the arithmetic. Where workers are blocked the page does it itself. */
const numbers = (raw, later) => new Promise((ok, no) => {
  const here = () => import('./worker.js').then(m => { ok(m.all(raw)); setTimeout(() => later(m.wide(raw)), 1500); }, no); let w; try { w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { here(); return; }
  w.onmessage = e => { if (e.data.wide) { later(e.data.wide); w.terminate(); } else ok(e.data); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage(raw);
});
const AIMS = { land: 'Land between the lights', lift: 'Climb to the orbiter', dock: 'Line up and dock' }, KEYS = { land: ['Thrust', ''], lift: ['Thrust', ''], dock: ['Brake', ''] };
const door = {}; // the way in for tests

runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  const coarse = matchMedia('(pointer: coarse)').matches; let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: coarse, powerPreference: 'high-performance' }); } catch { plain('This browser could not start 3D graphics, so the Moon cannot be drawn here. Try another browser, or turn on hardware acceleration.'); return { step() {}, draw() {}, reset() {}, state: () => ({ ready: 0, failed: 1 }) }; }
  renderer.debug.checkShaderErrors = !!import.meta.env.DEV; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.12, 2600); scene.background = new THREE.Color(0);
  const L = new THREE.Vector3(...SUN), sun = new THREE.DirectionalLight('#fff4e6', 4.6), fill = new THREE.HemisphereLight('#1a2740', '#9a938a', 0.55), rim = new THREE.DirectionalLight('#7fa8ff', 0.16), back = new THREE.DirectionalLight('#c3cde0', 0); rim.position.set(0, 2, -9); back.position.set(2, 3, 8); scene.add(sun, sun.target, fill, rim, back);
  sun.castShadow = true; sun.shadow.autoUpdate = false; sun.shadow.mapSize.set(coarse ? 1024 : 1536, coarse ? 512 : 768); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 8, bottom: -8, near: 1, far: 170 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 0.6;
  const right = new THREE.Vector3(0, 1, 0).cross(L).normalize(), above = new THREE.Vector3().crossVectors(L, right), v = new THREE.Vector3();
  const post = coarse ? null : smoothEdges(renderer), heavens = sky(scene, AT), size = { w: 1, h: 1, cap: coarse ? 1.5 : 1.75 };
  const H = makeHud({ box, stage, hud, again: () => { reset(); stage.focus({ preventScroll: true }); } });
  let fade = 0, notice = 0, blend = null, shake = 0, frozen = 0, kept = {}, shakes = 0, parts = null, late = 0;

  /** Shared by every part. */
  const g = {
    opt, sfx, reduced, scene, H, t: 0, mode: 'title', phase: 'foot', banner: box.classList.contains('home-hero'), moon: null, W: null, tall: 0, padY: 0, base: { x: PAD.x, s: PAD.s }, landed: true, landedOnce: false, got: [], found: [], falls: 0, retries: 0, time: 0, won: 0,
    view: { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, sx: 0, dy: 0 },
    /** Camera and sticks: an even share of what is left, or a fixed step that stops dead. */
    follow: (a, to, k, most) => opt.easing || g.mode === 'title' ? a + (to - a) * k : a + clamp(to - a, -most, most),
    speak(id, text, on = opt[id]) { g.last = id + (on ? ':on' : ':off'); say(id, text, on); }, say(text, n = 130) { notice = n; H.aim(text); },
    shake(k, without) { if (reduced()) return; if (opt['screen-shake']) shake = Math.max(shake, k); else if (without && g.t - shakes > 400) { shakes = g.t; g.speak('screen-shake', without, false); } },
    freeze(n) { if (!reduced()) frozen = Math.max(frozen, n); }, rumble: k => sfx.rumble?.(k), blink() { fade = 0.8; }, pinging: () => parts.finds.pinging(), parked: () => g.landed && g.rover.parked ? g.rover.r : null, win() { g.won = 1; },
    drag: { id: 0, x: 0, sum: 0, take() { const d = this.sum; this.sum = 0; return d; } },
    to(name, o = {}) { const n = o.view ?? 70; blend = n && !reduced() ? { n: 0, of: n, eye: g.view.eye.clone(), look: g.view.look.clone(), fov: g.view.fov, sx: g.view.sx, dy: g.view.dy } : null; if (o.view === 0) blend = { n: 0, of: 50, eye: g.view.eye.clone(), look: g.view.look.clone(), fov: g.view.fov, sx: g.view.sx, dy: g.view.dy }; if (reduced()) blend = null; g.phase = name; H.quiet(); H.album(name === 'foot' || name === 'drive'); H.num(null); if (name === 'foot') g.foot.enter(o); if (name === 'land') { blend = null; g.land.enter(o); } if (name === 'drive') g.rover.enter(); if (name === 'lift') { g.orbit.lift(); } if (name === 'dock') g.orbit.dock(o.quick); tell(); },
  };
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { g.drag.id = e.pointerId; g.drag.x = e.clientX; } }); stage.addEventListener('pointermove', e => { if (g.drag.id && e.pointerId === g.drag.id) { g.drag.sum += (e.clientX - g.drag.x) * 0.006; g.drag.x = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) stage.addEventListener(k, () => { g.drag.id = 0; }); // dragging looks around; it eases back by itself
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, size.cap, Math.max(0.8, Math.sqrt(0.9589e6 / (size.w * size.h))))); renderer.setSize(size.w, size.h, false); };
  const tint = new THREE.TextureLoader().load(`${AT}ground.webp`); tint.colorSpace = THREE.SRGBColorSpace; tint.anisotropy = 4; tint.wrapS = tint.wrapT = THREE.MirroredRepeatWrapping; U.uMap.value = tint;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!document.querySelector('.m-sorry')) plain('The browser stopped the 3D graphics. Reload the page to carry on.'); });

  load(`${AT}height.bin`).then(raw => numbers(raw, wide)).then(async data => {
    const moon = g.moon = revive(data.ground); g.padY = moon.height(PAD.x, PAD.s); const env = mirror(renderer), metal = metals(env), rest = () => new Promise(r => setTimeout(r)); await rest();
    const hero = coyoteSuit(env), ship = lander(env, metal), car = roverShape(metal), orb = orbiter(metal), pad = padLights(moon, PAD, metal), dusty = sheet(), jet = flame(0.42, 2.6), jet2 = flame(0.3, 1.9), packs = [-1, 1].map(s => { const f = flame(0.045, 0.5); f.position.set(s * 0.1, 0.55, -0.27); hero.root.add(f); return f; }); await rest();
    scene.add(terrain(moon, data), hero.root, ship.root, car.root, orb.root, pad.root, dusty.mesh, roof(moon, 75.2, 82.8, WALL.thick)); dusty.u.tile.value = U.uTile.value; jet.position.y = 0.45; ship.body.add(jet); jet2.position.y = 2.02 - 3.1; ship.cabin.add(jet2); await rest();
    const walls = cliffs(scene, moon), things = [{ ...crystal(1) }, paleRock(), orangeGlass(moon, FINDS[2].x, FINDS[2].s)]; things.forEach((o, i) => { o.y = moon.height(FINDS[i].x, FINDS[i].s); o.root.position.set(FINDS[i].x, o.y, -FINDS[i].s); scene.add(o.root); }); const beam = halo('#fff0d0', 0.5); scene.add(beam); await rest();
    g.W = { walls, hero, ship, rover: car, orb, pad, fire: jet, fire2: jet2, packs, finds: things, beam, stones: rocks(scene, moon), bits: pebbles(scene, moon), steps: prints(scene, moon), tracks: tracks(scene, moon), dust: grains(scene, moon),
      sheet: { set(k, x, y, s) { dusty.mesh.visible = k > 0.01; dusty.u.power.value = k; dusty.u.time.value = g.t; if (x !== undefined) dusty.mesh.position.set(x, y, -s); } } }; await rest();
    Object.assign(g, { foot: foot(g), land: land(g), rover: rover(g), orbit: orbit(g) }); Object.defineProperty(car, 'at', { get: () => g.rover.r }); const seek = finds(g); await warm(rest);
    parts = { finds: seek }; reset(); draw(); box.dispatchEvent(new CustomEvent('moon', { detail: 'ready' }));
  }).catch(e => { console.warn(e); plain('The map of the crater did not load. Reload the page to try again.'); });
  /** Draws everything once, very small, in both kinds of light, so nothing stalls when a part first shows up. */
  async function warm(rest) {
    const seen = [], w = size.w, h = size.h; scene.traverse(o => { seen.push([o, o.visible, o.frustumCulled]); o.visible = true; if (o.isMesh || o.isSprite) o.frustumCulled = false; }); lens();
    for (const on of [true, false]) { localLight(on); if (post) renderer.setRenderTarget(post.target); const built = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await built; } renderer.setPixelRatio(1); renderer.setSize(48, 27, false); // the driver builds the shaders off to the side, so the page stays smooth
    for (const on of [true, false]) { localLight(on); sun.shadow.needsUpdate = true; if (post) post.draw(scene, camera); else renderer.render(scene, camera); if (sun.shadow.map) U.uShadow.value = sun.shadow.map.depthTexture; await rest(); }
    for (const [o, a, b] of seen) { o.visible = a; o.frustumCulled = b; } fit(); g.W.stones.update(1e6, 1e6);
  }

  // ---- one flight ----
  function reset() {
    g.mode = box.classList.contains('is-playing') ? 'play' : 'title'; if (!g.moon || !parts) return; const title = g.mode === 'title'; g.got = [false, false, false]; g.found = [false, false, false]; g.falls = g.retries = g.time = g.won = 0; frozen = notice = 0; kept = {}; shake = 0; blend = null; late = 0;
    g.W.dust.clear(); g.W.steps.clear(); g.W.tracks.clear(); H.reset(title); H.show(!title); H.slots(title ? 0 : 3); g.foot.newGame(); g.orbit.reset(); g.rover.newGame(); parts.finds.reset(); g.W.sheet.set(0); g.W.fire.visible = false; g.land.enter(); g.land.settle(PAD.x, PAD.s);
    if (title) {
      g.phase = 'foot'; g.foot.enter({ x: 0, s: 26.4, vs: 5.2 / 60 }); for (let i = 0; i < 24; i++) g.W.steps.add((i % 2 ? 0.12 : -0.12) + Math.sin(i * 0.3) * 0.1, 26 - i * 0.62, 0);
      const blank = () => ({ x: 0, y: 0, held: {}, pressed: {}, playing: false }); for (let i = 0; i < 88; i++) { const q = blank(); g.foot.bot(q); g.foot.step(q); } g.foot.cam.fresh = false; step(blank()); fade = 0;
    } else { g.landed = false; g.to('land'); fade = 0; }
  }
  /** Escape or scrolling away ends the flight: back to the title scene. */
  function stopped() { if (g.mode === 'play' && !box.classList.contains('is-playing')) reset(); }
  H.onSkip = () => { if (g.phase === 'land' && !g.land.l.gone) { g.land.settle(PAD.x, PAD.s); g.to('foot', { x: PAD.x + 0.9, s: PAD.s - 2.4, yaw: 0.2 }); } };
  const near = o => { const p = g.foot.p; return Math.hypot(p.x - o.x, p.s - o.s) < (o === g.base ? 5.2 : 3.1) && Math.abs(p.y - (o.y !== undefined ? o.y - 0.4 : g.padY)) < 2; };
  /** What the action button does right now, on foot. */
  const act = () => g.won ? '' : near(g.rover.r) && !done() ? 'Drive' : done() && near(g.base) ? 'Lift off' : done() ? '' : 'Scan', done = () => g.got.every(Boolean);

  /** The one aim, the button names, and the hint for a control that has not been used yet. */
  function tell() {
    if (g.mode === 'title' || !H.on) return; const n = g.got.filter(Boolean).length, p = g.phase, any = g.found.some((f, i) => f && !g.got[i]);
    if (!notice) H.aim(g.won ? null : g.orbit.latched && p === 'dock' ? null : AIMS[p] ?? (done() ? (p === 'drive' ? 'Drive back to the lander' : near(g.base) ? 'Lift off' : 'Back to the lander') : any ? `Photograph the finds, ${n} of 3` : n === 2 ? 'Scan for the last find' : `Scan for ${3 - n} finds`));
    if (p === 'foot') { const a = act(); H.keys(g.foot.p.on || g.foot.p.hang ? 'Jump' : 'Jetpack', a); if (a === 'Drive') H.hint('drive', 'act', 'E', 'Drive the rover'); else if (a === 'Lift off') H.hint('home', 'act', 'E', 'Climb in and lift off'); else if (!any && !done()) H.hint('scan', 'act', 'E', 'Scan the ground'); else { if (H.hinting === 'drive' || H.hinting === 'home') H.quiet(); if (H.seen('scan')) { if (!H.seen('jump')) H.hint('jump', 'jump', 'Space', 'Jump'); else if (g.foot.p.jumped && g.foot.p.vy < 0.02) H.hint('jet', 'jump', 'Space', H.coarse ? 'Hold again in the air: jetpack' : 'Hold again in the air: jetpack'); } } }
    else if (p === 'drive') { H.keys('Hop', 'Get out'); if (Math.hypot(g.rover.r.vx, g.rover.r.vs) > 0.12) H.hint('hop', 'jump', 'Space', 'Hop'); if (g.got[2] || done()) H.hint('out', 'act', 'E', 'Stop and get out'); }
    else H.keys(...(p === 'land' && g.landedOnce ? ['Thrust', ''] : KEYS[p])); H.skip(p === 'land' && g.landedOnce && !g.land.busy ? 'Skip the landing' : null);
  }
  const list = []; function point() { // where to go: every find that answered, then the lander
    list.length = 0; if (g.mode === 'title' || g.won) return list; const who = g.phase === 'drive' ? g.rover.r : g.foot.p, put = (x, y, s, tint, name = '') => { const d = Math.hypot(x - who.x, s - who.s); if (d > 4) list.push({ x, y, z: -s, tint, text: `${name}${Math.round(d)} m` }); };
    if (g.phase === 'land' && !g.land.intro) { const l = g.land.l, d = Math.hypot(PAD.x - l.x, PAD.s - l.s); if (d > PAD.r) list.push({ x: PAD.x, y: g.padY + 1.4, z: -PAD.s, text: `${Math.round(d)} m` }); }
    if (g.phase === 'foot' || g.phase === 'drive') { FINDS.forEach((f, i) => { if (g.found[i] && !g.got[i]) put(f.x, g.W.finds[i].y + 1.2, f.s, f.tint); }); if (done()) put(g.base.x, g.padY + 5.4, g.base.s, null); else if (g.phase === 'foot' && !g.got[2] && g.found[2]) put(g.rover.r.x, g.rover.r.y + 2, g.rover.r.s, '#e9e6de', 'Rover '); } return list;
  }

  function step(i) {
    if (!g.moon || !parts || !g.foot.p) return; stopped(); g.t++; heavens.step(); if (fade) fade = Math.max(0, fade - 0.04); if (notice && !--notice) tell();
    if (frozen) { frozen--; Object.assign(kept, i.pressed); shake *= 0.86; return; } for (const k in kept) i.pressed[k] = true; kept = {}; const p = g.phase; if (g.mode === 'play' && !g.won && !(p === 'land' && g.land.intro)) g.time++;
    if (p === 'foot') { if (i.pressed.act && g.mode === 'play') { const a = act(); if (a === 'Drive') { H.done('drive'); sfx.play('step'); g.to('drive'); } else if (a === 'Lift off') { sfx.play('step'); g.to('lift'); } else if (a) parts.finds.scan(g.foot.p.x, g.foot.p.s); i.pressed.act = false; } if (g.phase === 'foot') g.foot.step(i); }
    else if (p === 'land') g.land.step(i); else if (p === 'drive') g.rover.step(i); else if (p === 'lift') g.orbit.climb(i); else if (g.won) { if (i.pressed.jump && ++late > 1) return reset(); g.orbit.step({ x: 0, y: 0, held: {}, pressed: {} }); } else g.orbit.step(i);
    if (g.mode === 'title') { if (g.foot.p.s > 69) { reset(); fade = 1; } } parts.finds.step(); g.W.dust.step(G); H.step(); shake = shake > 0.004 ? shake * 0.88 : 0; if (blend && ++blend.n >= blend.of) blend = null; if (g.t % 6 === 0) tell();
  }

  // ---- picture ----
  function lens() {
    const { eye, look } = g.view; let { fov, sx, dy } = g.view; camera.position.copy(eye); v.copy(look);
    if (blend) { const k = 1 - ease(clamp(blend.n / blend.of, 0, 1)); camera.position.lerp(blend.eye, k); v.lerp(blend.look, k); fov += (blend.fov - fov) * k; sx += (blend.sx - sx) * k; dy += (blend.dy - dy) * k; const h = g.moon.solid(camera.position.x, -camera.position.z) + 0.4; if (camera.position.y < h) camera.position.y = h; }
    if (shake) { camera.position.x += Math.sin(g.t * 2.3) * shake; camera.position.y += Math.sin(g.t * 2.9 + 1) * shake; } const w = window.__moonView; if (w) { camera.position.set(...w.eye); v.set(...w.look); fov = w.fov; sx = dy = 0; } // for close looks while testing
    const a = size.w / size.h, high = camera.position.y > 60; camera.far = high ? 7000 : 2600; camera.near = high ? 0.4 : 0.12; camera.aspect = a; camera.fov = fov; camera.lookAt(v); camera.setViewOffset(1000 * a, 1000, sx * a, dy, 1000 * a, 1000);
  }
  function dress() { // who is where, and how the light falls on the suit
    const p = g.phase, W = g.W, h = W.hero, seated = p === 'drive', who = seated ? g.rover.r : g.foot.p; h.root.visible = p === 'foot' || seated; W.ship.root.visible = true; W.finds.forEach(f => { f.root.visible = true; }); W.rover.root.visible = !(p === 'land' && g.land.intro) && p !== 'dock'; g.rover.draw(); if (p === 'foot') g.foot.draw();
    const under = seated ? g.moon.shadow(who.x, who.s) - who.y : who.under; if (h.root.visible) { h.edge.value.set(under + who.y, h.root.position.x, h.root.position.z, 0); } const lamp = seated ? 0 : who.lamp, bright = p === 'foot' || seated ? clamp(1 - under / 1.2, 0, 1) : 1; h.dim(bright); h.lamp(lamp); for (let k = 0; k < 3; k++) h.ice(k, g.got[k]); fill.intensity = 0.28 + 0.62 * bright + 0.5 * lamp; rim.intensity = 0.16 + 0.5 * (1 - bright); back.intensity = 0.75 * (1 - bright); if (p === 'lift' || p === 'dock') { fill.intensity = 1.1; rim.intensity = 0.5; back.intensity = 0.5 * clamp((g.orbit.at.y - 40) / 150, 0, 1); } // in the dark the suit still has to read
    const f = g.foot.p, sy = Math.sin(f.yaw), cy = Math.cos(f.yaw), dark = p === 'foot' ? f.lamp : 0; U.uLamp.value.set(f.x + sy * 0.25, f.y + 1.22, -f.s - cy * 0.25, dark); U.uLampD.value.set(sy * 0.95, -0.27, -cy * 0.95).normalize(); W.beam.visible = dark > 0.05; W.beam.position.set(f.x + sy * 0.32 + cy * 0.2, f.y + 1.2 - f.crouch * 0.2, -f.s - cy * 0.32 + sy * 0.2); W.beam.scale.setScalar(0.5 * dark);
    const jet = p === 'foot' && f.jetting; W.packs.forEach((q, i) => { q.visible = jet; q.scale.y = 0.85 + 0.15 * Math.sin(g.t * 2 + i * 2); }); return dark;
  }
  /** Where the fine ground, the shadow and the stones gather. */
  const focus = { x: 0, y: 0, s: 0, lead: 4, foot: -99 }; function centre() {
    const p = g.phase, c = focus; c.lead = 4; if (p === 'foot') { const q = g.foot.p; c.x = q.x; c.s = q.s; c.y = g.foot.cam.ground; } else if (p === 'drive') { const q = g.rover.r; c.x = q.x; c.s = q.s; c.y = g.rover.cam.y - 0.4; c.lead = 8; } else if (p === 'land') { const q = g.land.l; c.x = q.x; c.s = q.s; c.y = q.y; } else { const q = g.orbit.at; c.x = q.x; c.s = -q.z; c.y = q.y - 1.5; } return c;
  }
  function draw() {
    if (!g.moon || !parts || !g.foot.p) return; stopped(); const W = g.W, c = centre(), dark = dress(), i = parts.finds.take(); lens(); if (i >= 0) { parts.finds.frame(i, camera); U.uLamp.value.w = 0; W.hero.root.visible = W.rover.root.visible = false; }
    const place = () => { U.uEye.value.copy(camera.position); U.uHigh.value = U.uWide.value && (g.phase === 'lift' || g.phase === 'dock') ? clamp((camera.position.y - 30) / 220, 0, 1) : U.uWide.value && g.land.intro ? clamp((camera.position.y - 130) / 300, 0, 1) : 0; heavens.at(camera); const glow = parts.finds.draw(camera), ring = g.land.draw(); localLight(dark > 0.01 || glow || ring); }; place(); const high = c.y > 60, dx = camera.position.x, far = Math.hypot(g.base.x - dx, g.base.s + camera.position.z);
    const yaw = Math.atan2(g.view.look.x - g.view.eye.x, -(g.view.look.z - g.view.eye.z)); U.uC.value.set(c.x + Math.sin(yaw) * c.lead, -c.s - Math.cos(yaw) * c.lead); const q = g.foot.p, fl = g.phase === 'foot' ? g.foot.floor(q.x, q.s, q.y) : 0; U.uFoot.value.set(c.x, g.phase === 'foot' && fl > c.y - 4 ? fl : -99, -c.s, 0.42 + clamp((q.y - fl) * 0.06, 0, 0.2)); U.uPool.value = g.phase === 'foot' ? 1 : 0;
    if (g.landed) W.ship.root.position.y = g.padY - far * far / 17374; W.pad.root.visible = !high && far < 260; if (W.pad.root.visible) W.pad.blink(g.t, camera.position); W.walls.update(c.s); W.stones.update(c.x, c.s); W.bits.update(c.x, c.s); W.dust.draw(); shade(c);
    if (i >= 0) { sun.shadow.needsUpdate = true; renderer.toneMappingExposure = 1.05; if (post) post.draw(scene, camera); else renderer.render(scene, camera); H.photo(canvas, i, FINDS[i].name, FINDS[i].text); lens(); U.uLamp.value.w = dark; W.hero.root.visible = true; W.rover.root.visible = true; place(); }
    if ((size.odd = !size.odd) || g.t < 3) sun.shadow.needsUpdate = true; // the shadow map every second frame: one frame late is not visible, and it is dear
    renderer.toneMappingExposure = 1 - fade; if (post) post.draw(scene, camera); else renderer.render(scene, camera); if (sun.shadow.map) U.uShadow.value = sun.shadow.map.depthTexture; over(); pace();
  }
  function over() { if (!H.on) return; H.marks(frozen && g.phase === 'lift' ? [] : point(), camera); const p = g.foot.p; H.fuel(g.phase === 'foot' && (p.fuel < 0.995 || p.burn) ? p.fuel : null, p.x, p.y + 0.9, -p.s, camera); g.orbit.draw(camera); }
  /** Too slow for this machine: fewer pixels, the same for both modes. */
  function pace() { if (!size.first) { size.first = 1; size.n = 0; size.last = performance.now(); return; } const n = performance.now(), dt = n - size.last; size.last = n; if (dt >= 200) { size.sum = size.n = 0; return; } size.sum = (size.sum ?? 0) + dt; if (++size.n < 45) return; if (size.sum / size.n > 24.5 && size.cap > 0.75) { size.cap = Math.max(0.7, renderer.getPixelRatio() * 0.94); fit(); } size.n = size.sum = 0; }
  function shade(c) { // the sun's camera moves in whole texels, so shadow edges do not crawl
    const sh = sun.shadow, a = 34 / sh.mapSize.x, b = 16 / sh.mapSize.y, yaw = Math.atan2(g.view.look.x - g.view.eye.x, -(g.view.look.z - g.view.eye.z)), d = c.y > 60 ? 0 : 5; v.set(c.x + Math.sin(yaw) * d * 0.6, c.y + 1.5, -c.s - Math.cos(yaw) * d); const r = v.dot(right), q = v.dot(above); v.addScaledVector(right, Math.round(r / a) * a - r).addScaledVector(above, Math.round(q / b) * b - q); sun.target.position.copy(v); sun.position.copy(v).addScaledVector(L, 85); U.uShadowM.value = sh.matrix; }

  // A test can put a clumsy hand between the plan and the game: __moonHand(input).
  function bot(i) { if (!g.moon || !parts || !g.foot.p) return; const p = g.phase; if (p === 'foot') g.foot.bot(i); else if (p === 'land') g.land.bot(i); else if (p === 'drive') g.rover.bot(i); else if (!g.won) g.orbit.bot(i); if (g.mode === 'play') window.__moonHand?.(i); }
  function state() {
    if (!parts || !g.foot?.p) return { ready: 0 }; const q = { foot: g.foot.p, land: g.land.l, drive: g.rover.r }[g.phase], c = !q ? g.orbit.at : null; if (!q && !c) return { ready: 0 }; const f = g.foot.p, inf = post ?? renderer.info.render;
    return { ready: 1, phase: g.won ? 'end' : g.phase, t: g.t, x: q ? q.x : c.x, y: q ? q.y : c.y, s: q ? q.s : -c.z, vx: q?.vx ?? g.orbit.o.vx, vy: q?.vy ?? g.orbit.o.vy, vs: q?.vs ?? g.orbit.o.v, on: g.phase === 'foot' ? +f.on : g.phase === 'drive' ? g.rover.r.on : +g.landed, air: g.phase === 'drive' ? g.rover.r.air : f.air, fuel: +f.fuel.toFixed(2), hang: f.hang ? 1 : 0, high: f.peak - f.high, sq: +f.sq.toFixed(3), lamp: +f.lamp.toFixed(2), bonk: f.bonk, finds: g.got.filter(Boolean).length, found: g.found.filter(Boolean).length, falls: g.falls, retries: g.retries, time: g.time, won: g.won, d: g.orbit.o.d ?? 0, rx: g.orbit.o.rx ?? 0, ry: g.orbit.o.ry ?? 0, dg: g.orbit.o.give ?? 0, legs: g.land.l.c, thr: g.land.l.thr, give: g.rover.r.give, flew: g.rover.r.best, shake, frozen, eye: [g.view.eye.x, g.view.eye.y, g.view.eye.z], ring: parts.finds.ring(), dust: g.W.dust.count, last: g.last ?? '', yaw: g.foot.cam.yaw, intro: g.land.intro, earth: +!heavens.late, ratio: renderer.getPixelRatio(), calls: inf.calls, tris: inf.triangles };
  }
  /** For tests: straight to one part of the flight. */
  function go(name, o = {}) { if (!parts) return; reset(); g.landed = true; g.land.settle(PAD.x, PAD.s); if (name === 'lift' || name === 'dock') { g.got = [true, true, true]; g.found = [true, true, true]; } if (o.got) { g.got = o.got.map(Boolean); g.found = [true, true, true]; } if (name === 'land') { g.landed = false; g.to('land', { quick: true }); } else if (name === 'dock') { g.to('lift'); g.to('dock', { quick: true, view: 1 }); } else g.to(name, name === 'foot' ? { x: PAD.x + 0.9, s: PAD.s - 2.4, view: 1, ...o } : { view: 1 }); if (o.at) Object.assign(g.rover.r, o.at); step({ x: 0, y: 0, held: {}, pressed: {}, playing: true }); blend = null; }
  /** For the tests: where things are on the page, in pixels: [left, top, right, bottom] of everything drawn of each. */
  door.seen = () => {
    if (!parts) return {}; const c = renderer.domElement.getBoundingClientRect(), out = {}, W = g.W, p = g.phase, box = o => { const r = [1e9, 1e9, -1e9, -1e9]; o.updateWorldMatrix(true, true); o.traverseVisible(m => { const a = m.geometry?.attributes.position; if (!a || !m.isMesh || m.material.transparent) return; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(camera); if (v.z > 1) continue; const x = c.left + (v.x + 1) / 2 * c.width, y = c.top + (1 - v.y) / 2 * c.height; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } }); return r; };
    if (W.hero.root.visible) out.coyote = box(W.hero.root); if (p === 'drive') out.rover = box(W.rover.root); if (p === 'land') out.lander = box(W.ship.root); if (p === 'lift' || p === 'dock') out.cabin = box(W.ship.cabin); if (p === 'dock') out.orbiter = box(W.orb.root); return out;
  };
  door.go = go; return { step, draw, reset, bot, state, resize(a, b) { size.w = H.size.w = a; size.h = H.size.h = b; g.tall = clamp((1.25 - a / b) / 0.75, 0, 1); fit(); } };
});
if (window.__demo) { window.__demo.go = (name, o) => door.go?.(name, o); window.__demo.seen = () => door.seen?.() ?? {}; }
