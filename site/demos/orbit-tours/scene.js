// The live solar system behind the page. k is a place along the route: 0 = the first view, 1..5 = the planets, 6 = Crumb.
import { THREE, world, particles, rnd } from '../_kit/kit3d.js';
import { V, UP, clamp, lerp, sunAt, lampAt, tumble, posy, shiver, grumble, lasso, crumb } from './planets.js';
const ease = k => k * k * (3 - 2 * k), RAD = Math.PI / 180;

/** Where each body sits: distance from the sun, angle, height. They drift a few degrees back and forth. */
export const TILT = 0.27, ORBITS = { tumble: [19, 16, 0.4], posy: [27, 83.5, -6], shiver: [36, 288, 1.5], grumble: [46, 180, 8], lasso: [57, 217, 6], crumb: [49, 74, -1.2] };
/**
 * One stop per screenful. az: degrees round the planet from its sunny side, el: degrees up, dist, and where the planet lands on
 * screen from the centre (wide and tall screens). tall screens may stand further back (far).
 */
export const STOPS = [
  { p: 'crumb', eye: [0, 2.7, 13], look: [-12.6, 5, -23.4], wide: [0, 0], tall: [0, 0], far: 1, sky: ['#140f38', '#33215f', '#7a3a6b'] },
  { p: 'tumble', az: 48, el: 14, dist: 13.6, wide: [0.2, 0.33], tall: [0.12, -0.05], far: 1.45, sky: ['#1b1140', '#5a2a5c', '#c8605c'] },
  { p: 'posy', az: -40, el: 16, dist: 17.4, wide: [-0.24, 0.05], tall: [0, -0.16], far: 1.35, sky: ['#0f1a3f', '#1f4a63', '#3f8a80'] },
  { p: 'shiver', az: 42, el: 16, dist: 16, wide: [0.2, 0.05], tall: [0.02, -0.16], far: 1.4, sky: ['#121646', '#2c3f8a', '#6d8fc4'] },
  { p: 'grumble', az: -24, el: 8, dist: 20.5, wide: [-0.26, 0.05], tall: [0, -0.17], far: 1.5, sky: ['#120d2c', '#33265e', '#5a4a8c'] },
  { p: 'lasso', az: 38, el: 20, dist: 22, wide: [0.16, 0], tall: [0, -0.18], far: 1.75, sky: ['#1a1040', '#4a2352', '#a34a62'] },
  { p: 'crumb', az: -34, el: 9, dist: 13, wide: [0.18, 0.19], tall: [0, -0.06], far: 1.4, sky: ['#17123f', '#3f2a6e', '#d07a72'] },
];

const canvasTex = (n, paint) => { const c = document.createElement('canvas'); c.width = c.height = n; paint(c.getContext('2d'), n); return new THREE.CanvasTexture(c); };
/** The sun is a marigold: three layers of petals that turn against each other. */
function marigold(r) {
  const g = new THREE.Group(), layers = [[1.62, 1.16, 20, '#e8563f'], [1.4, 1.02, 18, '#ff8a3d'], [1.17, 0.9, 16, '#ffb73d']].map(([a, b, n, c], i) => { const s = new THREE.Shape(); for (let j = 0; j < n; j++) { const q = j / n * Math.PI * 2, w = Math.PI / n, p = (d, t) => [Math.cos(q + t) * r * d, Math.sin(q + t) * r * d]; if (!j) s.moveTo(...p(b, -w)); s.bezierCurveTo(...p(a * 1.03, -w * 0.95), ...p(a * 1.03, w * 0.95), ...p(b, w)); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 14), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.z = i * 0.05; g.add(m); return m; });
  for (const [k, c, z] of [[0.86, '#ffd139', 0.2], [0.62, '#ffe68a', 0.25], [0.36, '#fff6cf', 0.3]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * k, 48), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.z = z; g.add(m); }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(r * 9, r * 9), new THREE.MeshBasicMaterial({ map: canvasTex(128, (c, n) => { const l = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(0.35, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, n, n); }), color: '#ff8f5a', transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.position.z = -0.4; halo.renderOrder = -4; g.add(halo);
  return { g, tick(t) { layers.forEach((m, i) => { m.rotation.z = t * [0.0006, -0.0009, 0.0013][i]; }); } };
}

export function createScene(canvas, { reduced }) {
  const w = world(canvas, { fov: 38, fog: [70, 190], hemi: ['#b5acf0', '#7a4a80', 1.25], sunPower: 2.75, sunColor: '#fff0d2' }), { scene, camera, renderer, sun: key } = w, sheen = scene.children.find(o => o.isHemisphereLight); scene.background = null; renderer.shadowMap.autoUpdate = false; camera.far = 500;
  const uni = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } }, sky = STOPS.map(s => s.sky.map(c => new THREE.Color(c)));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 18), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni, vertexShader: 'varying float h;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);h=p.y/p.w;gl_Position=p;}', fragmentShader: 'uniform vec3 top,mid,low;varying float h;void main(){vec3 c=mix(low,mid,smoothstep(-1.5,-.25,h));c=mix(c,top,smoothstep(-.35,.95,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  const far = new THREE.Group(); scene.add(far); const R = rnd(11), px = Math.min(2, devicePixelRatio || 1), round = canvasTex(32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 14, 0, 7); c.fill(); }), spark = canvasTex(64, c => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * 31, 32 + Math.sin(a) * 31); c.quadraticCurveTo(32, 32, 32 + Math.cos(a + Math.PI / 2) * 31, 32 + Math.sin(a + Math.PI / 2) * 31); } c.fill(); });
  const stars = [[1500, 1.8, '#fff3dc', round, 0.75], [520, 2.8, '#ffc9a8', round, 0.8], [300, 2.6, '#a5e0dc', round, 0.7], [70, 13, '#fff3dc', spark, 1]].map(([n, size, color, map, opacity], i) => { const p = []; for (let j = 0; j < n; j++) { const a = R() * Math.PI * 2, band = i < 3 && j % 5 < 3, y = band ? (R() + R() - 1) * 0.3 : R() * 2 - 1, q = Math.sqrt(1 - y * y), v = V(Math.cos(a) * q, y, Math.sin(a) * q); if (band) v.applyAxisAngle(V(0, 0, 1), 0.42); p.push(...v.multiplyScalar(220).toArray()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map, color, size: size * px, sizeAttenuation: false, transparent: true, opacity, depthWrite: false, fog: false })); m.renderOrder = -8; far.add(m); return m; });
  const sun = marigold(4.6); scene.add(sun.g);
  // the orbits are dotted paths
  { const p = []; for (const id of ['tumble', 'posy', 'shiver', 'grumble', 'lasso']) { const [d, , y] = ORBITS[id], n = Math.round(d * 7); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push(Math.cos(a) * d, y * Math.cos(a - ORBITS[id][1] * RAD) - Math.sin(a) * d * TILT, Math.sin(a) * d); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ map: round, color: '#ffd9b8', size: 2.4 * px, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false }))); }

  const list = [tumble(), posy(), shiver(), grumble(), lasso(), crumb()], bodies = Object.fromEntries(list.map(b => [b.id, b])); list.forEach(b => scene.add(b.root));
  const puffs = particles(scene, 60);
  let t = 0, k = 0, W = 1, H = 1, focus = null, tick0 = 0, flight = null, launched = -1, done = null, held = null;
  const where = (b, out) => { const [d, a, y] = ORBITS[b.id], q = a * RAD + (b.id === 'crumb' || reduced() ? 0 : Math.sin(t * 0.0008 + d) * 0.05); return out.set(Math.cos(q) * d, y - Math.sin(q) * d * TILT, Math.sin(q) * d); };
  const settle = () => list.forEach(b => where(b, b.root.position)); settle();
  // Crumb is lit from over the visitor's left shoulder, or it would be a black shape in front of the sun
  lampAt.value.copy(bodies.crumb.root.position).add(V(-26, 24, 30));

  const dir = V(), look = V(), side = V(); const lampSide = b => (b.id === 'crumb' ? side.copy(lampAt.value).sub(b.root.position) : side.copy(b.root.position).negate()).setY(0).normalize();
  const make = () => ({ pos: V(), look: V(), off: [0, 0] });
  function pose(i, out) {
    const s = STOPS[i], b = bodies[s.p], tall = clamp((1.15 - W / H) / 0.6), c = b.root.position; out.off[0] = lerp(s.wide[0], s.tall[0], tall); out.off[1] = lerp(s.wide[1], s.tall[1], tall);
    if (s.eye) { out.pos.set(...(tall ? s.eye.map((v, j) => lerp(v, [1.5, -1, 24][j], tall)) : s.eye)).add(c); out.look.set(...s.look.map((v, j) => lerp(v, [-2, -1.56, -15.8][j], tall))).add(c); return out; }
    lampSide(b); dir.copy(side).applyAxisAngle(UP, s.az * RAD).multiplyScalar(Math.cos(s.el * RAD)); dir.y = Math.sin(s.el * RAD); out.pos.copy(c).addScaledVector(dir, s.dist * lerp(1, s.far, tall)); out.look.copy(c); return out;
  }
  /** From one view to another by going round the sun, not through it. */
  function blend(a, b, f, out) {
    const ra = Math.hypot(a.pos.x, a.pos.z), rb = Math.hypot(b.pos.x, b.pos.z), qa = Math.atan2(a.pos.z, a.pos.x); let d = Math.atan2(b.pos.z, b.pos.x) - qa; d = Math.atan2(Math.sin(d), Math.cos(d)); const q = qa + d * f, r = lerp(ra, rb, f), way = a.pos.distanceTo(b.pos);
    out.pos.set(Math.cos(q) * r, lerp(a.pos.y, b.pos.y, f) + Math.sin(Math.PI * f) * Math.min(9, way * 0.2), Math.sin(q) * r); out.look.lerpVectors(a.look, b.look, f); out.off[0] = lerp(a.off[0], b.off[0], f); out.off[1] = lerp(a.off[1], b.off[1], f); return out;
  }
  const A = make(), B = make(), P = make(), from = make(), Q = make();
  // every planet turns its good side to the visitor at the start
  function face(b, stop) { const s = STOPS[stop]; lampSide(b); dir.copy(side).applyAxisAngle(UP, s.az * RAD); b.spin.quaternion.setFromAxisAngle(UP, Math.atan2(dir.x, dir.z)); if (b.id === 'lasso') b.spin.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(dir.clone(), 0.36)); if (b.id === 'tumble') b.spin.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(dir.clone(), -0.12)); b.home = b.spin.quaternion.clone(); }
  const homes = [new THREE.Quaternion().setFromAxisAngle(UP, 0.12), null]; // Crumb shows the same side in the first view and the last
  list.forEach((b, i) => face(b, i + 1)); homes[1] = bodies.crumb.home; bodies.crumb.home = homes[0]; bodies.crumb.spin.quaternion.copy(homes[0]);

  function place() {
    const q = reduced() ? Math.round(k) : clamp(k, 0, STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(q)), f = ease(q - i); blend(pose(i, A), pose(i + 1, B), f, P);
    let near = Math.round(q); if (flight) { const e = ease(clamp(flight.t)); blend(from, P, e, Q); P.pos.copy(Q.pos); P.look.copy(Q.look); P.off = [...Q.off]; if (e < 0.5) near = flight.near; }
    for (const b of list) { side.copy(P.pos).sub(b.root.position); const d = side.length(), room = b.r * 1.9 + 1; if (d < room) P.pos.addScaledVector(side, (room - d) / d); } // never through a planet
    { const d = P.pos.length(); if (d < 21) P.pos.multiplyScalar(21 / d); } // nor so close to the sun that it fills the screen
    const rise = launched >= 0 && !reduced() ? Math.min(3.4, bodies.crumb.ship.position.y * 0.5) * (near === 6 ? 1 : 0) : 0; look.copy(P.look); look.y += rise; camera.position.copy(P.pos); camera.lookAt(look); camera.setViewOffset(W, H, -P.off[0] * W, -P.off[1] * H, W, H);
    const c = flight && flight.t < 1 ? ease(clamp(flight.t)) : 1; ['top', 'mid', 'low'].forEach((n, j) => { uni[n].value.lerpColors(sky[i][j], sky[i + 1][j], f); if (c < 1) uni[n].value.lerpColors(flight.sky[j], uni[n].value.clone(), c); }); scene.fog.color.copy(uni.mid.value); sheen.intensity = lerp(1.25, 2.3, clamp(1 - camera.position.distanceTo(bodies.crumb.root.position) / 40) * (q < 3 ? 1 : 0)); bodies.crumb.home = homes[q < 3 ? 0 : 1];
    dome.position.copy(P.pos); far.position.copy(P.pos); sun.g.quaternion.copy(camera.quaternion);
    const b = bodies[STOPS[near].p]; if (b !== focus) { focus = b; list.forEach(o => o.near(o === b)); const s = b.r * (b.wide ?? 1.75), cam = key.shadow.camera; Object.assign(cam, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 60 }); cam.updateProjectionMatrix(); key.shadow.normalBias = b.r * 0.014; }
    key.target.position.copy(b.root.position); side.copy(b.id === 'crumb' ? lampAt.value : sunAt.value).sub(b.root.position).normalize(); key.position.copy(b.root.position).addScaledVector(side, 30);
    list.forEach(o => { side.copy(o.root.position).sub(P.pos); o.root.visible = o === b || side.dot(dir.copy(look).sub(P.pos).normalize()) > -o.r * 2.3; });
  }
  function draw() { place(); renderer.shadowMap.needsUpdate = true; w.render(); }

  const turnQ = new THREE.Quaternion(), right = V(), up = V();
  function roll(b, dx, dy) { right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); if (b.id === 'crumb') { turnQ.setFromAxisAngle(UP, dx); b.spin.quaternion.premultiply(turnQ); } else { b.spin.quaternion.premultiply(turnQ.setFromAxisAngle(up, dx)).premultiply(turnQ.setFromAxisAngle(right, dy)); } b.yaw += dx / RAD; }

  // small pictures for the tickets, taken with the same renderer
  const mini = new THREE.Scene(), mk = new THREE.DirectionalLight('#fff0d2', 2.75), mcam = new THREE.PerspectiveCamera(30, 1, 0.1, 100), mstars = stars.map(s => { const c = s.clone(); c.material = s.material.clone(); c.material.size = s.material.size / px * 1.1; c.scale.setScalar(0.2); mini.add(c); return c; }); mini.add(mk, new THREE.HemisphereLight('#a9a0ea', '#6a3f74', 1.35));
  function picture(trip, color, out, ratio = 1) {
    const b = bodies[trip.planet], spin = b.spin.clone(), keep = sunAt.value.clone(), size = b.id === 'lasso' ? 1.75 : 1.32; mini.background = new THREE.Color(color); spin.traverse(o => { o.visible = true; }); spin.children[1].visible = false; spin.quaternion.setFromAxisAngle(UP, trip.turn); if (b.id === 'lasso') spin.quaternion.premultiply(turnQ.setFromAxisAngle(V(0, 0, 1), -0.42)).premultiply(turnQ.setFromAxisAngle(V(1, 0, 0), 0.34)); else spin.quaternion.premultiply(turnQ.setFromAxisAngle(V(1, 0, 0), 0.3)); spin.scale.setScalar(1 / b.r); mini.add(spin); sunAt.value.set(-6, 6, 9);
    mcam.aspect = ratio; mcam.position.set(0, 0.12, size / Math.tan(15 * RAD) / Math.min(1, ratio)); mcam.lookAt(b.id === 'lasso' ? 0 : -0.1, 0.12, 0); mcam.updateProjectionMatrix();
    const el = renderer.domElement, pr = renderer.getPixelRatio(), pw = Math.min(300, el.width, Math.floor(el.height * ratio)), ph = Math.round(pw / ratio); renderer.setViewport(0, 0, pw / pr, ph / pr); renderer.setScissor(0, 0, pw / pr, ph / pr); renderer.setScissorTest(true); renderer.render(mini, mcam); out.width = pw; out.height = ph; out.getContext('2d').drawImage(el, 0, el.height - ph, pw, ph, 0, 0, pw, ph); renderer.setScissorTest(false); renderer.setViewport(0, 0, el.width / pr, el.height / pr); sunAt.value.copy(keep); mini.remove(spin);
  }

  // the launch: 30 frames of shaking, up and away, a look around, and back down onto the pad
  function flyRocket(n) {
    const c = bodies.crumb, s = c.ship; if (launched < 0) { s.position.set(0, 0, 0); return; } launched += n; const f = launched; let y = 0, shake = 0;
    if (f < 34) shake = 0.03; else if (f < 170) y = ((f - 34) / 136) ** 2.2 * 30; else if (f < 250) y = 30; else if (f < 400) y = 30 * (1 - ease((f - 250) / 150)) ** 1.6; const over = f >= 430; s.position.set(Math.sin(f * 2.1) * shake, y, 0); c.seat.visible = over;
    if ((f < 150 || (f > 310 && f < 400)) && (f | 0) % 2 === 0) { const p = s.getWorldPosition(V()), u = V(0, 1, 0).transformDirection(c.pad.matrixWorld); p.addScaledVector(u, 0.2); puffs.burst(p.x, p.y, p.z, { n: 3, color: ['#ffd139', '#ff9a50', '#fff3dc'], power: 0.05, up: -0.05, size: 0.17, life: 34, gravity: 0, spread: 0.12 }); }
    if (over) { launched = -1; s.position.set(0, 0, 0); const d = done; done = null; d?.(); }
  }
  return { gl: true, bodies, STOPS, ORBITS, resize(a, b) { W = a; H = b; w.resize(a, b); }, set(v) { k = v; }, draw, picture,
    /** Fly straight from where the camera is now to wherever the page is after a jump. */
    fly() { if (reduced()) return; place(); from.pos.copy(P.pos); from.look.copy(P.look); from.off = [...P.off]; flight = { t: 0, near: STOPS.findIndex(s => bodies[s.p] === focus), sky: ['top', 'mid', 'low'].map(n => uni[n].value.clone()) }; },
    get flying() { return !!flight; },
    turn(id, dx, dy = 0, keep = true) { const b = bodies[id]; roll(b, dx, dy); if (keep) { b.vx = dx; b.vy = dy; } }, hold(id) { held = id; if (id) bodies[id].vx = bodies[id].vy = 0; },
    launch(cb) { if (launched >= 0) return false; done = cb; launched = 0; bodies.crumb.seat.visible = false; return true; },
    tick(n = 1) {
      const calm = reduced(); if (!calm) t += n; sun.tick(t); settle(); if (flight && (flight.t += n / 84) >= 1) flight = null;
      for (const b of list) { if (!calm) { if (b.id !== held) { roll(b, b.vx * n, b.vy * n); const f = 0.94 ** n; b.vx *= f; b.vy *= f; const a = b.auto || (b.sway ?? 0) * Math.sin(t * 0.004); if (a) b.spin.quaternion.multiply(turnQ.setFromAxisAngle(UP, a * n)); if (b.home && (b.faces || b.only) && Math.hypot(b.vx, b.vy) < 0.002) b.spin.quaternion.slerp(b.home, (b.only ? 0.045 : 0.006) * n); } b.tick(n, false); } else { if (b.only && b.id !== held && !b.yaw) b.spin.quaternion.copy(b.home); b.tick(0, true); } }
      if (!calm) { flyRocket(n); if ((tick0 += n) >= 1) { tick0 = 0; puffs.step(); } stars[3].material.opacity = 0.8 + Math.sin(t * 0.03) * 0.2; }
      const cy = bodies.crumb.cy; cy.pose({ t: calm ? 0 : t }); const wave = calm ? 0.6 : Math.max(0, Math.sin(t * 0.011)); if (wave > 0) { cy.arms[0].rotation.set(-0.15, 0, -2.4 * Math.min(1, wave * 3) - Math.sin(t * 0.22) * 0.25 * wave); } cy.head.rotation.y = calm ? 0 : Math.sin(t * 0.009) * 0.3;
    },
    /** For tests: the smallest gap between the camera and the ground of any planet along the whole route. */
    clearance() { const old = k; let best = 1e9, at = 0; for (let i = 0; i <= 600; i++) { k = i / 100; place(); for (const b of list) { const d = camera.position.distanceTo(b.root.position) - b.r; if (d < best) { best = d; at = k; } } } k = old; place(); return { gap: +best.toFixed(2), at }; },
    state: () => ({ k, focus: focus?.id, flying: !!flight, launched: Math.round(launched), camera: camera.position.toArray().map(v => +v.toFixed(3)), yaw: Object.fromEntries(list.map(b => [b.id, +b.yaw.toFixed(1)])), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }) };
}
