// Shared look for the 3D demos: flat warm colours, one soft shadow, a coyote, beetles and desert rocks. All shapes are made in code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from '../../src/draw.js';
export { THREE, C };
export const rnd = seed => { let s = seed * 9301 + 49297; return () => { s = (s * 16807 + 11) % 2147483647; return (s & 0xffffff) / 0x1000000; }; };
const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const cache = new Map();
/** Toon material, shared per colour. Pass own = true for one you will change. */
export function mat(color, own = false) { if (!own && cache.has(color)) return cache.get(color); const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp }); if (!own) cache.set(color, m); return m; }
export const mesh = (geo, color, parent, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, cast = true, receive = false } = {}) => { const m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = cast; m.receiveShadow = receive; parent?.add(m); return m; };

const painted = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: ramp });
/** A copy that always has an index, so joined meshes share corners instead of storing each one three times. */
export const indexed = geo => { const g = geo.clone(); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; };
/** Joins the still parts inside each group into one mesh, colours kept as vertex colours. Groups you animate stay separate. Far fewer draw calls. */
export function bake(root) {
  const nodes = []; root.traverse(o => { if (!o.isMesh) nodes.push(o); });
  for (const n of nodes) {
    const parts = n.children.filter(o => o.isMesh && !o.children.length && o.material.isMeshToonMaterial && !o.material.transparent && !o.material.vertexColors); if (parts.length < 2) continue;
    const geos = parts.map(o => { o.updateMatrix(); let g = indexed(o.geometry); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(o.matrix); const c = o.material.color, a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
    const m = new THREE.Mesh(mergeGeometries(geos), painted); m.castShadow = parts.some(p => p.castShadow); m.receiveShadow = parts.some(p => p.receiveShadow); parts.forEach(p => n.remove(p)); geos.forEach(g => g.dispose()); n.add(m);
  }
  return root;
}

/** Renderer, scene, camera, sun and sky. render() draws; resize(w, h) fits; follow(x, y, z) keeps the shadow near the action. */
export function world(canvas, { fov = 42, sky = C.sky, low = C.skyLow, fog = [38, 120], sun = [9, 16, 7], sunColor = '#fff1d0', sunPower = 2.6, shadow = 16, hemi = ['#dff6ff', '#e08a62', 1.7] } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);
  const grad = document.createElement('canvas'); grad.width = 4; grad.height = 256; const g = grad.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, sky); l.addColorStop(0.72, low); l.addColorStop(1, low); g.fillStyle = l; g.fillRect(0, 0, 4, 256);
  scene.background = new THREE.CanvasTexture(grad); scene.background.colorSpace = THREE.SRGBColorSpace; scene.fog = new THREE.Fog(low, ...fog);
  const key = new THREE.DirectionalLight(sunColor, sunPower); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.09; Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 70 });
  scene.add(key, key.target, new THREE.HemisphereLight(...hemi));
  let cap = 2, slow = 0, last = 0, W = 1, H = 1;
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); };
  const w = { renderer, scene, camera, sun: key,
    resize(a, b) { W = a; H = b; fit(); },
    follow(x, y, z) { key.target.position.set(x, y, z); key.position.set(x + sun[0], y + sun[1], z + sun[2]); },
    render() { const n = performance.now(), dt = n - last; last = n; slow = dt > 25 && dt < 120 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 40 && cap > 0.7) { cap = Math.min(cap, devicePixelRatio || 1) * 0.75; slow = 0; fit(); } renderer.render(scene, camera); } }; // a slow machine gets fewer pixels, not fewer frames
  w.follow(0, 0, 0); return w;
}

/**
 * The coyote, about 1.5 units tall, feet at y = 0, facing +z. Put it with .root.position and .root.rotation.y = Math.atan2(vx, vz).
 * pose({ t (frames), speed 0..1, air, vy, sx, sy (squash), punch 0..1, side (1 | -1), hurt, crouch 0..1, hang }) once per draw.
 */
export function coyote3d({ scarf = C.yellow } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sph = new THREE.SphereGeometry(1, 18, 13), cap = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 10);
  const hips = new THREE.Group(); hips.position.y = 0.42; body.add(hips);
  mesh(sph, C.fur, hips, { y: 0.2, sx: 0.29, sy: 0.35, sz: 0.25 }); mesh(sph, C.cream, hips, { y: 0.18, z: 0.075, sx: 0.21, sy: 0.27, sz: 0.2 });
  const head = new THREE.Group(); head.position.y = 0.66; hips.add(head);
  mesh(sph, C.fur, head, { y: 0.12, sx: 0.31, sy: 0.27, sz: 0.28 });
  mesh(sph, C.fur, head, { y: 0.05, z: 0.27, sx: 0.13, sy: 0.1, sz: 0.24 }); mesh(sph, C.cream, head, { y: 0.0, z: 0.25, sx: 0.125, sy: 0.075, sz: 0.235 }); mesh(sph, C.ink, head, { y: 0.09, z: 0.49, sx: 0.055, sy: 0.045, sz: 0.045 });
  for (const s of [-1, 1]) { mesh(sph, C.cream, head, { x: s * 0.2, y: 0.02, z: 0.13, sx: 0.12, sy: 0.12, sz: 0.11 }); mesh(sph, C.ink, head, { x: s * 0.125, y: 0.17, z: 0.236, sx: 0.038, sy: 0.058, sz: 0.03 }); mesh(sph, '#ffffff', head, { x: s * 0.115, y: 0.19, z: 0.262, sx: 0.013, sy: 0.016, sz: 0.01, cast: false }); }
  const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 0.17, 0.3, -0.02); e.rotation.z = -s * 0.22; head.add(e); mesh(new THREE.ConeGeometry(0.115, 0.36, 4, 1), s > 0 ? C.fur : C.furDark, e, { y: 0.15, ry: 0.78, sz: 0.62 }); mesh(new THREE.ConeGeometry(0.06, 0.24, 4, 1), '#f7c9a0', e, { y: 0.12, z: 0.036, ry: 0.78, sz: 0.5, cast: false }); return e; });
  mesh(new THREE.TorusGeometry(0.19, 0.075, 10, 22), scarf, hips, { y: 0.5, rx: Math.PI / 2, sz: 1.15 });
  const flap = new THREE.Group(); flap.position.set(-0.08, 0.5, -0.19); hips.add(flap); const flaps = []; { let p = flap; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.position.z = i ? -0.13 : 0; p.add(s); mesh(new RoundedBoxGeometry(0.15 - i * 0.012, 0.03, 0.15, 2, 0.014), scarf, s, { z: -0.065 }); flaps.push(s); p = s; } }
  const tail = []; { let p = hips; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.position.set(0, i ? 0 : 0.03, i ? -0.13 : -0.2); p.add(s); const r = [0.075, 0.1, 0.105, 0.075][i]; mesh(sph, i === 3 ? C.cream : C.furDark, s, { z: -0.07, sx: r, sy: r, sz: 0.13 }); tail.push(s); p = s; } }
  const limb = (x, y, r, len, end, endR) => { const l = new THREE.Group(); l.position.set(x, y, 0); hips.add(l); mesh(cap(r, len), C.furDark, l, { y: -len / 2 }); mesh(sph, end, l, { y: -len - r * 0.4, z: endR.z, sx: endR.x, sy: endR.y, sz: endR.l }); return l; };
  const legs = [-1, 1].map(s => limb(s * 0.13, 0.02, 0.068, 0.27, C.furDark, { x: 0.085, y: 0.065, l: 0.13, z: 0.045 })), arms = [-1, 1].map(s => limb(s * 0.27, 0.38, 0.055, 0.2, C.cream, { x: 0.092, y: 0.092, l: 0.092, z: 0.01 }));
  bake(root); const all = []; root.traverse(o => { if (o.isMesh) all.push([o, o.material]); }); const white = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); let flashed = false;
  return { root, head, arms, legs,
    /** Whole body one solid colour: hit flash. */
    flash(on, color = '#ffffff') { if (on === flashed) return; flashed = on; white.color.set(color); for (const [o, m] of all) o.material = on ? white : m; },
    pose({ t = 0, speed = 0, air = false, vy = 0, sx = 1, sy = 1, punch = 0, side = 1, hurt = false, crouch = 0, hang = false } = {}) {
      const a = t * 0.36, run = air ? 0 : Math.min(1, speed), s = Math.sin(a) * run, breathe = Math.sin(t * 0.06) * 0.012 * (1 - run);
      body.scale.set(sx, sy, sx); hips.position.y = 0.42 - crouch * 0.12 + Math.abs(Math.cos(a)) * 0.07 * run + breathe; hips.rotation.set(run * 0.26 + crouch * 0.35 - (hurt ? 0.5 : 0) + punch * 0.22, -side * punch * 0.7, Math.sin(a) * 0.05 * run); head.rotation.set(-run * 0.2 - crouch * 0.3 + (air ? Math.max(-0.3, Math.min(0.3, -vy * 0.03)) : 0), side * punch * 0.5, 0);
      legs[0].rotation.x = air ? 0.75 : s * 1.05; legs[1].rotation.x = air ? -0.45 : -s * 1.05;
      arms.forEach((m, i) => { const k = i ? 1 : -1; m.rotation.set(air ? -0.4 : (i ? s : -s) * 0.95, 0, k * (air ? 1.5 + Math.max(-0.5, Math.min(0.7, -vy * 0.05)) : 0.28 + run * 0.12)); if (hang) m.rotation.set(-2.9, 0, k * 0.12); });
      if (punch) { const m = arms[side > 0 ? 1 : 0]; m.rotation.set(-1.55 * punch, 0, 0); m.scale.setScalar(1 + punch * 0.45); } else arms.forEach(m => m.scale.setScalar(1));
      ears.forEach((e, i) => { e.rotation.x = -run * 0.35 + (air ? Math.max(-0.5, Math.min(0.5, vy * 0.05)) : 0) + Math.sin(t * 0.05 + i * 2) * 0.04; });
      tail.forEach((p, i) => { p.rotation.set((i ? 0.16 : 0.5) - run * 0.28 + (air ? vy * 0.02 : 0), Math.sin(t * 0.12 - i * 0.7) * (0.16 + run * 0.12), 0); });
      flaps.forEach((p, i) => { p.rotation.set((i ? 0.1 : -0.55) + run * (i ? 0.02 : 0.5) + Math.sin(t * 0.3 - i) * (0.05 + run * 0.16) + (air ? vy * 0.025 : 0), Math.sin(t * 0.17 - i) * 0.1, 0); });
    } };
}

/** A beetle about 2r wide, feet at y = 0, facing +z. pose({ t, speed, sx, sy, wind 0..1 (rearing up before an attack) }). */
export function beetle3d({ r = 0.5, color = C.cactus, light = '#4fb39a' } = {}) {
  const root = new THREE.Group(), b = new THREE.Group(); root.add(b); const sph = new THREE.SphereGeometry(1, 14, 10);
  mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), color, b, { y: r * 0.3, sx: r, sy: r * 1.02, sz: r * 1.14 }); mesh(sph, C.ink, b, { y: r * 0.32, sx: r * 0.94, sy: r * 0.2, sz: r * 1.06 });
  mesh(new THREE.TorusGeometry(1, 0.035, 6, 24, Math.PI), C.ink, b, { y: r * 0.3, sx: r * 1.01, sy: r * 1.03, sz: r * 1.15, ry: Math.PI / 2, cast: false }); for (const s of [-1, 1]) mesh(sph, light, b, { x: s * r * 0.5, y: r * 0.97, z: -r * 0.12, sx: r * 0.24, sy: r * 0.12, sz: r * 0.34, rz: -s * 0.62, cast: false });
  const head = new THREE.Group(); head.position.set(0, r * 0.45, r * 1.02); b.add(head); mesh(sph, C.ink, head, { sx: r * 0.46, sy: r * 0.38, sz: r * 0.36 });
  for (const s of [-1, 1]) { mesh(sph, C.cream, head, { x: s * r * 0.23, y: r * 0.12, z: r * 0.25, sx: r * 0.15, sy: r * 0.18, sz: r * 0.12, cast: false }); mesh(sph, C.ink, head, { x: s * r * 0.21, y: r * 0.12, z: r * 0.36, sx: r * 0.06, sy: r * 0.09, sz: r * 0.04, cast: false }); mesh(new THREE.ConeGeometry(r * 0.08, r * 0.5, 6), C.ink, head, { x: s * r * 0.24, y: -r * 0.08, z: r * 0.45, rx: 1.4, rz: s * 0.5 }); }
  const legs = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.position.set(s * r * 0.8, r * 0.3, (i - 1) * r * 0.62); b.add(l); mesh(new THREE.CapsuleGeometry(r * 0.075, r * 0.42, 4, 8), C.ink, l, { x: s * r * 0.16, y: -r * 0.1, rz: s * 0.9 }); legs.push(l); }
  bake(root); const all = []; root.traverse(o => { if (o.isMesh) all.push([o, o.material]); }); const white = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); let flashed = false;
  return { root, head, flash(on, c = '#ffffff') { if (on === flashed) return; flashed = on; white.color.set(c); for (const [o, m] of all) o.material = on ? white : m; },
    pose({ t = 0, speed = 1, sx = 1, sy = 1, wind = 0 } = {}) { b.scale.set(sx, sy, sx); b.rotation.x = -wind * 0.55; b.position.y = Math.abs(Math.sin(t * 0.3)) * r * 0.07 * speed + wind * r * 0.3; head.rotation.x = Math.sin(t * 0.1) * 0.08 + wind * 0.4; legs.forEach((l, i) => { l.rotation.y = Math.sin(t * 0.42 + (i % 2 ? Math.PI : 0) + (i > 2 ? Math.PI : 0)) * 0.42 * speed; l.rotation.z = Math.max(0, Math.cos(t * 0.42 + i * 2)) * 0.2 * speed; }); } };
}

/** Desert rock with a lit cap. Its top face is at y = 0 and matches a w by d box, so box collision fits. */
export function rockBlock(w, d, h, seed = 1) {
  const R = rnd(seed), grp = new THREE.Group(), c = Math.min(w, d) * 0.2, pts = [], n = 5;
  const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * c, cz + Math.sin(a) * c]); } }; corner(w / 2 - c, d / 2 - c, 0); corner(-w / 2 + c, d / 2 - c, Math.PI / 2); corner(-w / 2 + c, -d / 2 + c, Math.PI); corner(w / 2 - c, -d / 2 + c, Math.PI * 1.5);
  const slab = (y0, y1, k0, k1, color, cast = true) => { const m = pts.length, v = [], idx = [], j = pts.map(() => (R() - 0.5) * 0.05); const ring = (y, k) => pts.forEach(([x, z], i) => v.push(x * (k + (k < 1 ? j[i] : 0)), y, z * (k + (k < 1 ? j[i] : 0)))); ring(y0, k0); ring(y1, k1); v.push(0, y0, 0); for (let i = 0; i < m; i++) { const q = (i + 1) % m; idx.push(i, q, m + i, q, m + q, m + i, 2 * m, q, i); } const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gm.setIndex(idx); const f = gm.toNonIndexed(); f.computeVertexNormals(); return mesh(f, color, grp, { cast, receive: true }); };
  slab(0, -0.16, 1, 1, '#ffc27a'); slab(-0.16, -0.34, 1, 0.985, '#f08e4f');
  let y = -0.34, k = 0.96, i = 0; while (y > -h) { const s = Math.min(h + y, 0.5 + R() * 0.9), k1 = Math.max(0.55, k - 0.02 - R() * 0.03); slab(y, y - s, k, k1, [C.rock, '#b84436', C.rock, '#92293a'][i++ % 4]); y -= s; k = k1 - 0.015 + R() * 0.02; if (s < 0.05) break; }
  return grp;
}
export function cactus3d(k = 1, seed = 1) { const g = new THREE.Group(), R = rnd(seed), cap = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 12); mesh(cap(0.2, 1.1), C.cactus, g, { y: 0.7 }); for (const s of [-1, 1]) { const y = 0.55 + R() * 0.35; mesh(cap(0.12, 0.28), C.cactus, g, { x: s * 0.3, y, rz: Math.PI / 2 }); mesh(cap(0.12, 0.34), C.cactus, g, { x: s * 0.48, y: y + 0.24 }); } mesh(new THREE.SphereGeometry(0.1, 10, 8), '#ff6f7d', g, { y: 1.5 }); g.scale.setScalar(k); g.rotation.y = R() * 3; return g; }
/** Far mesas and a sun disc around the origin. Add once; move with the camera for an endless horizon. */
export function horizon({ seed = 3, y = -14, near = 60, sunAt = [-0.5, 0.42, -1], colors = [C.far, C.mid, C.near] } = {}) {
  const g = new THREE.Group(), R = rnd(seed); const flat = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const mats = colors.map(flat); [2, 1, 0].forEach(l => { const dist = near + (2 - l) * 38, m = mats[2 - l]; for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + R() * 0.35, w = 12 + R() * 16, h = (9 + R() * 11) * (1 + (2 - l) * 0.55), o = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * (0.62 + 40 / h * 0.2), h + 40, 7, 1), m); o.position.set(Math.cos(a) * dist, y + h / 2 - 20, Math.sin(a) * dist); o.rotation.y = R() * 3; g.add(o); } });
  const s = new THREE.Mesh(new THREE.CircleGeometry(13, 48), new THREE.MeshBasicMaterial({ color: C.sun, fog: false, depthWrite: false })); s.position.set(...sunAt).normalize().multiplyScalar(190); s.lookAt(0, 0, 0); s.renderOrder = -1; g.add(s); return g;
}
/** Pooled round puffs and chips. burst(x, y, z, { n, color, power, up, size, life, gravity, spread }); step(); */
export function particles(scene, max = 160) {
  const geo = new THREE.IcosahedronGeometry(1, 1), im = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ gradientMap: ramp }), max); im.frustumCulled = false; im.count = 0; scene.add(im); let list = []; const m = new THREE.Matrix4(), col = new THREE.Color();
  const put = () => { list.forEach((p, i) => { const s = p.size * Math.min(1, p.life / p.max * 1.6); m.makeScale(s, s, s).setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m); im.setColorAt(i, col.set(p.color)); }); im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  return { burst(x, y, z, { n = 8, color = '#ffd9a8', power = 0.06, up = 0.05, size = 0.12, life = 26, gravity = 0.003, spread = 0.1, dx = 0, dz = 0 } = {}) { const cs = [].concat(color); for (let i = 0; i < n && list.length < max; i++) { const a = Math.random() * Math.PI * 2, k = power * (0.4 + Math.random() * 0.6); const l = life * (0.6 + Math.random() * 0.6); list.push({ x: x + Math.cos(a) * spread, y, z: z + Math.sin(a) * spread, vx: Math.cos(a) * k + dx, vy: up * (0.3 + Math.random()), vz: Math.sin(a) * k + dz, size: size * (0.6 + Math.random() * 0.7), life: l, max: l, color: cs[i % cs.length], g: gravity }); } }, step() { for (const p of list) { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vy -= p.g; p.vx *= 0.94; p.vz *= 0.94; p.life--; } list = list.filter(p => p.life > 0); put(); }, clear() { list = []; put(); }, get count() { return list.length; } };
}
