// Everything you see but cannot touch the rules with: rocks, plants, clouds, the camp and the shards.
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, C, mat, mesh, rnd, rockBlock, cactus3d, indexed } from '../_kit/kit3d.js';
const painted = mat('#ffffff', true); painted.vertexColors = true;
/** Turn a group of coloured parts into one mesh, so a decorated mesa costs one draw call. */
export function bake(group, { cast = true } = {}) {
  group.updateMatrixWorld(true); const parts = [];
  group.traverse(o => { if (!o.isMesh) return; const g = indexed(o.geometry); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const n = g.attributes.position.count, c = o.material.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); });
  const m = new THREE.Mesh(mergeGeometries(parts), painted); m.castShadow = cast; m.receiveShadow = true; return m;
}
const ball = new THREE.SphereGeometry(1, 14, 10), cone = new THREE.ConeGeometry(1, 1, 5), log = new THREE.CapsuleGeometry(0.13, 1, 4, 8);
const disc = new THREE.CylinderGeometry(1, 1, 0.004, 18), bar = new THREE.BoxGeometry(1, 0.012, 0.07);
const tuft = (g, x, z, k, R) => { for (let i = 0; i < 5; i++) mesh(cone, i % 2 ? '#d98a35' : '#f3b04c', g, { x: x + (R() - 0.5) * 0.3 * k, y: 0.17 * k, z: z + (R() - 0.5) * 0.3 * k, sx: 0.05 * k, sy: (0.3 + R() * 0.25) * k, sz: 0.05 * k, rz: (R() - 0.5) * 0.9, rx: (R() - 0.5) * 0.9 }); };
const pebble = (g, x, z, k, R) => mesh(ball, R() > 0.5 ? C.near : C.rock, g, { x, y: k * 0.25, z, sx: k, sy: k * 0.6, sz: k * 0.8, ry: R() * 3 });

export function mesa(p, i) {
  const g = new THREE.Group(), R = rnd(i + 11); g.add(rockBlock(p.w, p.l, p.h, i + 2));
  if (p.kind === 'ferry') { // a slab with rope posts, so it reads as something to ride
    for (const a of [-1, 1]) for (const b of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.8, 8), C.furDark, g, { x: a * (p.w / 2 - 0.3), y: 0.4, z: b * (p.l / 2 - 0.3) }); mesh(ball, C.yellow, g, { x: a * (p.w / 2 - 0.3), y: 0.85, z: b * (p.l / 2 - 0.3), sx: 0.15, sy: 0.15, sz: 0.15 }); }
    for (const a of [-1, 1]) mesh(new THREE.TorusGeometry(p.l / 2 - 0.3, 0.035, 5, 14, Math.PI), C.cream, g, { x: a * (p.w / 2 - 0.3), y: 0.7, ry: Math.PI / 2, rx: Math.PI, sy: 0.16 });
  } else if (p.kind === 'stone') { // cracked, because it gives way
    for (const [x, z, l, a] of [[-0.55, 0.2, 1.1, 0.5], [0.15, -0.1, 0.8, -0.6], [0.75, 0.25, 0.9, 0.35], [0.2, 0.5, 0.6, 1.2], [-0.35, -0.45, 0.6, -1.1]]) mesh(bar, '#c96a35', g, { x, y: 0.006, z, sx: l, ry: a });
  } else {
    // wind-swept patches, so the sand is not one flat colour
    for (let k = 0; k < p.l * 0.6; k++) { const a = 0.35 + R() * 0.8, x = (R() - 0.5) * (p.w - 2 * a - 0.7), z = (R() - 0.5) * (p.l - a - 0.7); mesh(disc, k % 3 ? '#f6b767' : '#ffd596', g, { x, y: 0.012 + k * 0.0006, z, sx: a, sy: 1, sz: a * 0.34 }); }
    // plants stay near the sides, out of the running line
    const n = Math.round(p.l * 0.55) + 1; for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, x = s * (p.w / 2 - 0.35 - R() * 0.55), z = (R() - 0.5) * (p.l - 1.2); if (R() > 0.45) tuft(g, x, z, 0.9 + R() * 0.7, R); else pebble(g, x, z, 0.14 + R() * 0.16, R); }
    if (p.w > 6) for (const s of [-1, 1]) if (R() > 0.2) { const c = cactus3d(0.75 + R() * 0.5, i * 3 + s); c.position.set(s * (p.w / 2 - 0.85), 0, (R() - 0.3) * p.l * 0.45); c.rotation.y = R() * 0.5; g.add(c); }
    // roots under the rock and a pale stripe of stones at the jump-off side
    for (let k = 0; k < 3; k++) mesh(cone, '#7c2230', g, { x: (R() - 0.5) * p.w * 0.4, y: -p.h - 0.5, z: (R() - 0.5) * p.l * 0.4, sx: p.w * 0.13, sy: 2 + R() * 2, sz: p.l * 0.12, rx: Math.PI });
  }
  const m = bake(g); m.position.set(p.x, p.y, -p.d); return m;
}

export function backdropRocks(scene) {
  const R = rnd(5); let g = new THREE.Group();
  for (let d = -10, k = 1; d < 310; d += 9, k++) { for (const s of [-1, 1]) { const mid = d > 104 ? 10 : 0, w = 5 + R() * 6, top = -8 + R() * 6, b = rockBlock(w, w * (0.8 + R() * 0.4), 9, d + s * 3 + 50); b.position.set(mid + s * (17 + w / 2 + R() * 17), top, -d - R() * 7); b.scale.y = 1.6; g.add(b); if (R() > 0.5) { const c = cactus3d(1.5, d); c.position.copy(b.position); g.add(c); } } if (k % 5 === 0 || d + 9 >= 310) { scene.add(bake(g, { cast: false })); g = new THREE.Group(); } } // a few chunks, so the ones behind the camera are skipped
  // a sea of clouds: each one is a few round puffs
  const puff = new THREE.IcosahedronGeometry(1, 2); puff.deleteAttribute('uv'); const n = 400, im = new THREE.InstancedMesh(mergeVertices(puff), mat('#ffeedd'), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), k = new THREE.Vector3(); let cx = 0, cz = 0, cy = 0, big = 1;
  for (let i = 0; i < n; i++) { const j = i % 4; if (!j) { cx = (R() - 0.5) * 110 + 5; cz = 20 - R() * 330; cy = -14 - R() * 2.5; big = 2.2 + R() * 2.2; } const a = big * [1, 0.72, 0.66, 0.45][j]; m.compose(v.set(cx + [0, -1.15, 1.05, 1.9][j] * big, cy + [0.25, 0, 0, -0.1][j] * big, cz + (R() - 0.3) * big * 0.7), q, k.set(a * 1.25, a * 0.72, a)); im.setMatrixAt(i, m); }
  im.frustumCulled = false; scene.add(im); return im;
}

function glowTexture() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,170,1)'); r.addColorStop(0.35, 'rgba(255,215,80,.55)'); r.addColorStop(1, 'rgba(255,209,57,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowMat = new THREE.SpriteMaterial({ map: glowTexture(), depthWrite: false, fog: false });
const gem = new THREE.OctahedronGeometry(1, 0), gold = mat('#ffd139', true); gold.emissive.set('#c87800'); gold.emissiveIntensity = 0.55;
export function shard() { const g = new THREE.Group(), s = new THREE.Group(); g.add(s); mesh(gem, gold, s, { sx: 0.27, sy: 0.46, sz: 0.27 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mesh(gem, gold, s, { x: Math.cos(a) * 0.42, z: Math.sin(a) * 0.42, sx: 0.08, sy: 0.17, sz: 0.08, cast: false }); } const h = new THREE.Sprite(glowMat); h.scale.setScalar(2.3); g.add(h); return { root: g, spin: s, halo: h }; }

export function wings(b, r) { const w = new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }); return [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * r * 0.2, r * 1.25, 0); b.root.add(p); const m = new THREE.Mesh(new THREE.CircleGeometry(1, 16), w); m.scale.set(r * 0.95, r * 0.42, 1); m.position.x = s * r * 0.95; m.rotation.x = -Math.PI / 2; p.add(m); return p; }); }

export function camp(at) {
  const root = new THREE.Group(), still = new THREE.Group(); root.position.set(at.x, at.y, -at.d);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(ball, i % 2 ? C.near : C.rockDark, still, { x: Math.cos(a) * 0.95, y: 0.12, z: Math.sin(a) * 0.95, sx: 0.27, sy: 0.22, sz: 0.24 }); }
  for (let i = 0; i < 3; i++) mesh(log, C.furDark, still, { y: 0.24, rx: Math.PI / 2 - 0.25, ry: 0, rz: i * 1.05 });
  for (const s of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.26, 1.7, 5, 10), '#8a4a2a', still, { x: s * 3.3, y: 0.24, z: 0, rx: Math.PI / 2, rz: s * 0.35 });
  const tent = new THREE.Group(); tent.position.set(-3.3, 0, -3); tent.rotation.y = 0.5; still.add(tent);
  mesh(new THREE.ConeGeometry(1.9, 2.9, 4), C.cream, tent, { y: 1.45, ry: Math.PI / 4 }); mesh(new THREE.ConeGeometry(1.0, 0.82, 4), '#ef5a4c', tent, { y: 2.53, ry: Math.PI / 4, sx: 0.58, sz: 0.58 }); const door = new THREE.Shape(); door.moveTo(-0.5, 0); door.lineTo(0.5, 0); door.lineTo(0, 1.5); mesh(new THREE.ShapeGeometry(door), C.ink, tent, { y: 0.03, z: 1.36, rx: -0.43, cast: false });
  mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 8), C.cream, still, { x: 2.6, y: 2.3, z: -2.2 }); mesh(ball, C.yellow, still, { x: 2.6, y: 4.7, z: -2.2, sx: 0.17, sy: 0.17, sz: 0.17 });
  root.add(bake(still));
  const cloth = new THREE.PlaneGeometry(2.3, 1.25, 12, 1); cloth.translate(1.15, 0, 0); { const a = cloth.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (1 - a.getX(i) / 2.3 * 0.75)); }
  const flag = new THREE.Mesh(cloth, new THREE.MeshBasicMaterial({ color: '#ffd139', side: THREE.DoubleSide })); flag.position.set(2.66, 3.95, -2.2); root.add(flag);
  const flames = [['#f2542d', 0.52, 1.35], ['#ff9f2e', 0.37, 1.0], ['#fff0a6', 0.2, 0.62]].map(([c, r, h], i) => { const geo = new THREE.SphereGeometry(1, 12, 10), a = geo.attributes.position; for (let k = 0; k < a.count; k++) { const y = a.getY(k); if (y > 0) { const n = (1 - y) ** 0.5 * 1.1; a.setX(k, a.getX(k) * Math.min(1, n)); a.setZ(k, a.getZ(k) * Math.min(1, n)); a.setY(k, y * 2); } } const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, fog: false })); m.userData = { r, h }; m.position.set(0, 0.3, 0); root.add(m); return m; });
  const halo = new THREE.Sprite(glowMat); halo.position.set(0, 0.9, 0); root.add(halo);
  return { root, pose(t, k) { flames.forEach((m, i) => { const w = 1 + Math.sin(t * 0.31 + i * 2) * 0.1, { r, h } = m.userData; m.scale.set(r * k * (2 - w), h * 0.5 * k * w, r * 0.3 * k); m.position.y = 0.2 + h * 0.45 * k; m.position.z = i * 0.18 * k; m.position.x = Math.sin(t * 0.2 + i) * 0.03; }); halo.scale.setScalar(3.6 * k + Math.sin(t * 0.2) * 0.15); const a = cloth.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 2.4 - t * 0.13) * 0.17 * a.getX(i)); a.needsUpdate = true; } };
}
