// The rocket, the rocks, the beetles and everything else that flies. All of it is made here in code.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, C, mat, mesh, rnd, indexed, coyote3d, beetle3d, cactus3d } from '../_kit/kit3d.js';
export const ramp = mat('#ffffff').gradientMap;
export const painted = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: ramp });
const twoSided = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
export const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const sph = new THREE.SphereGeometry(1, 16, 12), col = new THREE.Color();

/** Joins every mesh under a group into one geometry with vertex colours. swap: { '#old': '#new' }. */
export function fuse(root, swap = {}) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), out = [], sw = Object.entries(swap).map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)]);
  const re = (r, g, b) => sw.find(([a]) => Math.abs(a.r - r) + Math.abs(a.g - g) + Math.abs(a.b - b) < 0.004)?.[1];
  root.traverse(o => {
    if (!o.isMesh) return; const g = indexed(o.geometry), n = g.attributes.position.count, was = g.attributes.color, a = new Float32Array(n * 3), m = o.material.color;
    for (let i = 0; i < n; i++) { let r = was ? was.getX(i) : m.r, q = was ? was.getY(i) : m.g, b = was ? was.getZ(i) : m.b; const c = re(r, q, b); if (c) { r = c.r; q = c.g; b = c.b; } a.set([r, q, b], i * 3); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); out.push(g);
  });
  const g = mergeGeometries(out); out.forEach(x => x.dispose()); return g;
}

/** Many copies of one shape in one draw call. begin(), put(...) for each, end(). */
export class Many {
  constructor(scene, geo, max, material = painted) { this.im = new THREE.InstancedMesh(geo, material, max); this.im.frustumCulled = false; this.max = max; this.n = 0; col.set('#ffffff'); for (let i = 0; i < max; i++) this.im.setColorAt(i, col); this.im.count = 0; scene.add(this.im); }
  begin() { this.n = 0; }
  put(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, c = 1) { if (this.n >= this.max) return; O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(sx, sy, sz); O.updateMatrix(); this.im.setMatrixAt(this.n, O.matrix); if (typeof c === 'number') col.setRGB(c, c, c); else col.copy(c); this.im.setColorAt(this.n++, col); }
  end() { this.im.count = this.n; this.im.visible = this.n > 0; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true; }
}
const O = new THREE.Object3D();

// ---- rocks ----
const paintFaces = (g, pick) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(O.position.fromBufferAttribute(p, i + k)); v.divideScalar(3); col.set(pick(v)); for (let k = 0; k < 3; k++) a.set([col.r, col.g, col.b], (i + k) * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const lump = (R, k) => { const w = Array.from({ length: 5 }, () => [R() * 4 - 2, R() * 4 - 2, R() * 4 - 2, R() * 6]); return v => { let s = 0; for (const [a, b, c, d] of w) s += Math.sin(v.x * a + v.y * b + v.z * c + d); return 1 - k * 0.4 + s / 5 * k; }; };
const strata = ['#ffb06a', '#e8744a', '#c04a40', '#e8744a', '#97324a', '#c04a40'];
/** Solid boulder, radius about 1. Bolts bounce off it. */
export function boulder(seed, bands = strata, pit = '#7c2a48') {
  const R = rnd(seed), g = new THREE.IcosahedronGeometry(1, 3), f = lump(R, 0.2), p = g.attributes.position, v = new THREE.Vector3(), tilt = R() - 0.5;
  const pits = Array.from({ length: 5 }, () => [new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.24 + R() * 0.2]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = f(v); for (const [c, r] of pits) { const d = v.distanceTo(c); if (d < r) k -= 0.13 * (1 - d / r); } p.setXYZ(i, v.x * k, v.y * k * 0.94, v.z * k); }
  return paintFaces(g, c => { const u = c.clone().normalize(); for (const [q, r] of pits) if (u.distanceTo(q) < r * 0.8) return pit; return bands[Math.floor((c.y + c.x * tilt * 0.6 + 1.2) * 2.9) % bands.length]; });
}
/** A pale rock with bright seams: this one breaks. */
export function geode(seed) {
  const R = rnd(seed), g = new THREE.IcosahedronGeometry(1, 6), f = lump(R, 0.1), p = g.attributes.position, v = new THREE.Vector3(), cells = Array.from({ length: 9 }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize());
  const edge = u => { let a = 9, b = 9, who = 0; cells.forEach((c, i) => { const d = u.distanceTo(c); if (d < a) { b = a; a = d; who = i; } else if (d < b) b = d; }); return [b - a, who]; };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = f(v) - (edge(v)[0] < 0.1 ? 0.05 : 0); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  return paintFaces(g, c => { const [e, w] = edge(c.clone().normalize()); return e < 0.1 ? '#fff29a' : ['#f7cfae', '#efb795', '#ffdcbc'][w % 3]; });
}
/** A stone hoop to fly through: hole radius 2.6, outside 5.8, a cactus on top. */
export function hoop() {
  const g = new THREE.TorusGeometry(4.2, 1.6, 9, 26).toNonIndexed(), f = lump(rnd(8), 0.14), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x), cx = Math.cos(a) * 4.2, cy = Math.sin(a) * 4.2, r = Math.hypot(v.x, v.y); let k = f(v.clone().multiplyScalar(0.7)); if (r < 4.2) k = Math.min(1, k * 1.03); p.setXYZ(i, cx + (v.x - cx) * k, cy + (v.y - cy) * k, v.z * k); }
  paintFaces(g, c => strata[Math.floor((c.y + 7) * 0.9) % strata.length]); const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, painted));
  const c = cactus3d(1.15, 3); c.position.set(-0.4, 5.4, 0); grp.add(c); const c2 = cactus3d(0.7, 5); c2.position.set(1.2, 5.2, 0.2); c2.rotation.z = -0.25; grp.add(c2);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mesh(sph, i % 2 ? '#ffe98a' : '#ff8f7a', grp, { x: Math.cos(a) * 3.05, y: Math.sin(a) * 3.05, z: 1.05, sx: 0.17, sy: 0.17, sz: 0.17 }); }
  return fuse(grp);
}
/** Small worlds that drift past, far from the flight path. */
export function planetoid(kind) {
  const g = new THREE.Group(), R = rnd(40 + kind), base = ['#2fa79b', '#f2a03d', '#d95a6c'][kind], dark = ['#1f7f7d', '#d3742c', '#a83c5c'][kind]; mesh(new THREE.SphereGeometry(1, 26, 18), base, g, { sx: 3, sy: 2.9, sz: 3 });
  const on = (o, a, b, lift = 0) => { const n = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); o.position.copy(n).multiplyScalar(2.9 + lift); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.add(o); };
  for (let i = 0; i < 9; i++) { const d = new THREE.Group(), s = 0.3 + R() * 0.5; mesh(sph, dark, d, { sx: s, sy: 0.12, sz: s }); on(d, R() * 6.3, R() * 2 - 1.1, 0.02); }
  if (kind === 0) { on(cactus3d(1.3, 4), 0.3, 1.2); on(cactus3d(0.8, 6), 1.1, 0.95); }
  if (kind === 1) { const t = new THREE.Group(); mesh(new THREE.ConeGeometry(0.9, 1.3, 7), '#ff7a6b', t, { y: 0.55 }); mesh(new THREE.ConeGeometry(0.42, 0.85, 3), '#ffe98a', t, { y: 0.36, z: 0.5, ry: 0.5 }); on(t, 0.2, 1.15); on(cactus3d(0.9, 2), -0.8, 0.95); }
  if (kind === 2) { const t = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 7), C.cream, t, { y: 1 }); mesh(new THREE.BoxGeometry(0.95, 0.5, 0.06), C.yellow, t, { x: 0.5, y: 1.75 }); on(t, 0, 1.25); }
  return fuse(g);
}

// ---- pick-ups and shots ----
export function starShape() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.25 : 0.46; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -0.05); g.deleteAttribute('uv'); const a = new Float32Array(g.attributes.position.count * 3); col.set('#ffd139'); for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export function boltShape() { const g = new THREE.Group(), c = new THREE.CapsuleGeometry(1, 1, 4, 10); mesh(c, '#35e0c8', g, { rx: Math.PI / 2, sx: 0.17, sy: 0.62, sz: 0.17 }); mesh(c, '#f4fff0', g, { rx: Math.PI / 2, sx: 0.1, sy: 0.5, sz: 0.1, y: 0.08, z: 0.12 }); return fuse(g); }

// ---- beetles ----
export function smallBeetle(color, light) { const b = beetle3d({ r: 1, color, light }); b.root.position.set(0, 0, 0); const g = new THREE.Group(); b.root.position.y = -0.6; g.add(b.root); for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 5), '#ffe98a', b.head, { x: s * 0.24, y: 0.55, z: 0.1, rz: -s * 0.4 }); mesh(sph, '#ffe98a', b.head, { x: s * 0.38, y: 0.92, z: 0.1, sx: 0.12, sy: 0.12, sz: 0.12 }); } return fuse(g, { [C.ink]: '#5e2a63' }); }
export function wingShape() { const g = new THREE.Group(); mesh(sph, '#ffe9d0', g, { x: 1, sx: 1, sy: 0.42, sz: 0.05 }); mesh(sph, '#ffc9b0', g, { x: 1.05, z: 0.03, sx: 0.7, sy: 0.24, sz: 0.045 }); return fuse(g); }

/** The guard of the ring, seen from behind: its shell faces you and opens like two doors. About 9 wide. */
export function guard() {
  const root = new THREE.Group(), R = 3.7, body = new THREE.Group(); root.add(body);
  const under = new THREE.Group(); mesh(sph, '#5e2a63', under, { sx: R * 0.93, sy: R * 0.98, sz: R * 0.42 }); for (let i = 0; i < 5; i++) mesh(new THREE.TorusGeometry(1, 0.07, 6, 24, Math.PI), '#8b3f7d', under, { y: R * (0.05 - i * 0.17), z: R * 0.12, sx: R * (0.86 - i * 0.06), sy: R * 0.16, sz: R * 0.7, rz: Math.PI, rx: 0.2 }); body.add(new THREE.Mesh(fuse(under), painted));
  const heartG = new THREE.Group(); heartG.position.set(0, -0.1, R * 0.42); body.add(heartG); const bellyMesh = body.children[0], heartMat = basic('#ff5a5f', { fog: false }); const hs = new THREE.Shape(); hs.moveTo(0, -1.15); hs.bezierCurveTo(-2.1, 0.25, -1.1, 1.5, 0, 0.62); hs.bezierCurveTo(1.1, 1.5, 2.1, 0.25, 0, -1.15); const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.35, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 3, curveSegments: 10 }); heartG.add(new THREE.Mesh(hg, heartMat)); const glint = mesh(sph, basic('#ffe2d6', { fog: false }), heartG, { x: -0.55, y: 0.55, z: 0.52, sx: 0.24, sy: 0.17, sz: 0.1, rz: 0.6 });
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.98, 40), basic('#ffe98a', { fog: false, transparent: true, opacity: 0.9 })); halo.position.set(0, -0.05, R * 0.44); body.add(halo);
  const doors = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(0, R * 0.86, 0); body.add(p); const d = new THREE.Group(); d.position.y = -R * 0.86; p.add(d); const b = new THREE.Group();
    mesh(new THREE.SphereGeometry(1, 22, 24, s < 0 ? 0 : Math.PI / 2, Math.PI / 2), '#1fae98', b, { sx: R, sy: R * 1.06, sz: R * 0.92 }); mesh(new THREE.SphereGeometry(0.985, 14, 16, s < 0 ? 0 : Math.PI / 2, Math.PI / 2), '#ff9a76', b, { sx: R, sy: R * 1.06, sz: R * 0.92 });
    const spot = (a, h, k) => { const n = new THREE.Vector3(s * Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)), m = mesh(sph, '#ffd139', b, { x: n.x * R * 0.985, y: n.y * R * 1.045, z: n.z * R * 0.905, sx: k, sy: k, sz: 0.12 }); m.lookAt(n.clone().multiplyScalar(20)); }; spot(0.52, 0.45, 0.62); spot(0.98, -0.05, 0.5); spot(0.45, -0.42, 0.72); spot(0.9, 0.72, 0.3); spot(0.25, 0.02, 0.24);
    d.add(new THREE.Mesh(fuse(b), twoSided)); return p;
  });
  const seam = mesh(new THREE.TorusGeometry(1, 0.03, 6, 30, Math.PI), '#0f6f6a', body, { rz: -Math.PI / 2, ry: 0, rx: 0, sx: R * 1.06, sy: R * 0.925, sz: R }); seam.rotation.set(0, -Math.PI / 2, -Math.PI / 2);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.5, R * 0.5, 0.2); body.add(w); mesh(sph, '#ffe9d0', w, { x: s * R * 0.85, sx: R * 0.95, sy: R * 0.34, sz: 0.06 }); return w; });
  const head = new THREE.Group(); head.position.set(0, R * 1.02, R * 0.1); body.add(head); const hb = new THREE.Group(); mesh(sph, '#5e2a63', hb, { y: 0.35, sx: 1.75, sy: 1.25, sz: 1.2 }); for (const s of [-1, 1]) { mesh(sph, C.cream, hb, { x: s * 0.78, y: 0.72, z: 0.85, sx: 0.62, sy: 0.7, sz: 0.4 }); mesh(new THREE.CapsuleGeometry(0.12, 0.8, 4, 8), '#1fae98', hb, { x: s * 0.8, y: 1.42, z: 1.0, rz: s * 1.95 }); mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.7, 6), '#5e2a63', hb, { x: s * 1.1, y: 2, rz: -s * 0.5 }); mesh(sph, '#ffd139', hb, { x: s * 1.52, y: 2.8, sx: 0.3, sy: 0.3, sz: 0.3 }); } head.add(new THREE.Mesh(fuse(hb), painted));
  const pupils = [-1, 1].map(s => mesh(sph, C.ink, head, { x: s * 0.78, y: 0.72, z: 1.2, sx: 0.24, sy: 0.32, sz: 0.1 }));
  const legG = new THREE.Group(); mesh(new THREE.CapsuleGeometry(0.22, 1.3, 4, 8), '#5e2a63', legG, { x: 0.8, rz: Math.PI / 2 - 0.3 }); mesh(new THREE.CapsuleGeometry(0.17, 1.1, 4, 8), '#7d3a78', legG, { x: 1.85, y: -0.4, rz: 0.5 }); const lg = fuse(legG);
  const legs = [-1, 1].flatMap(s => [0, 1, 2].map(i => { const l = new THREE.Group(); l.position.set(s * R * 0.82, R * (0.35 - i * 0.42), -0.2); l.scale.x = s; l.add(new THREE.Mesh(lg, twoSided)); body.add(l); return l; }));
  const all = []; root.traverse(o => { if (o.isMesh && (o === bellyMesh || o.parent === heartG)) all.push([o, o.material]); }); const white = basic('#ffffff', { fog: false }); let lit = false;
  return { root, heart: heartG,
    flash(on, c = '#ffffff') { if (on === lit) return; lit = on; white.color.set(c); for (const [o, m] of all) o.material = on ? white : m; },
    pose({ t, open = 0, throwing = 0, dx = 0, dy = 0, hurt = 0, beat = 1 }) {
      doors.forEach((d, i) => { const s = i ? 1 : -1; d.rotation.set(-open * 0.25, s * open * 0.55, s * open * 0.98); }); halo.visible = open > 0.85; halo.scale.setScalar(1 + Math.sin(t * 0.16) * 0.07); seam.visible = open < 0.02;
      const h = 1 + Math.max(0, Math.sin(t * 0.16)) * 0.13 * beat - hurt * 0.18; heartG.scale.set(h * 0.88, h * 0.88, 1); heartMat.color.set(hurt > 0.5 ? '#ffd0c4' : '#ff5a5f'); glint.visible = true;
      wings.forEach((w, i) => { w.visible = open > 0.3; w.rotation.set(0, 0, (i ? 1 : -1) * (0.35 + Math.sin(t * 1.3) * 0.22)); });
      head.rotation.set(0.1 - throwing * 0.35, dx * 0.02, Math.sin(t * 0.05) * 0.06); head.position.y = R * 1.02 + throwing * 0.4; pupils.forEach((p, i) => p.position.set((i ? 0.78 : -0.78) + Math.max(-0.24, Math.min(0.24, dx * 0.06)), 0.68 + Math.max(-0.2, Math.min(0.2, dy * 0.06)), 1.2));
      legs.forEach((l, i) => { l.rotation.z = (l.scale.x) * (Math.sin(t * 0.11 + i * 1.3) * 0.22 + (i % 3 === 0 ? throwing * 0.9 : 0)); }); body.scale.set(1 + hurt * 0.05, 1 - hurt * 0.05, 1);
    } };
}

// ---- the rocket ----
/** Nose toward -z, middle of the hull at the origin. Drawn about 2.3 wide and 3.6 long, the coyote sits in the open top. */
export function rocket() {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt);
  const hull = new THREE.Group(), r = 0.6, staves = 14;
  { // a barrel made of planks
    const prof = [[-1.05, 0.66], [-0.75, 0.86], [-0.2, 1], [0.45, 1.02], [1.0, 0.86], [1.3, 0.66]];
    for (let i = 0; i < staves; i++) { const a0 = i / staves * Math.PI * 2, a1 = (i + 0.93) / staves * Math.PI * 2, v = [], ix = []; for (const [z, k] of prof) for (const a of [a0, (a0 + a1) / 2, a1]) v.push(Math.cos(a) * r * k, Math.sin(a) * r * k, z); for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < 2; k++) { const p = j * 3 + k; ix.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const mid = (a0 + a1) / 2; if (Math.sin(mid) > 0.86) continue; mesh(g, ['#fff0d6', '#ffe2bd', '#fff0d6', '#f9d3a6'][i % 4], hull); }
    const inner = new THREE.LatheGeometry(prof.map(([z, k]) => new THREE.Vector2(r * k * 0.95, z)), 18); mesh(inner, '#8a4a3a', hull, { rx: Math.PI / 2 });
    for (const [z, k] of [[-0.62, 0.9], [0.62, 0.99], [1.12, 0.8]]) mesh(new THREE.TorusGeometry(r * k, 0.045, 7, 26), '#c9553f', hull, { z });
    mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#ff6a55', hull, { z: -1.0, rx: -Math.PI / 2, sx: r * 0.69, sy: 0.85, sz: r * 0.69 }); mesh(new THREE.TorusGeometry(r * 0.68, 0.055, 7, 24), C.cream, hull, { z: -1.02 }); mesh(sph, C.yellow, hull, { z: -1.88, sx: 0.11, sy: 0.11, sz: 0.11 });
    mesh(new THREE.CylinderGeometry(0.36, 0.25, 0.36, 16, 1, true), '#6b3350', hull, { z: 1.46, rx: Math.PI / 2 }); mesh(new THREE.TorusGeometry(0.36, 0.05, 7, 20), '#e8a13d', hull, { z: 1.63 }); mesh(new THREE.CircleGeometry(0.3, 18), '#3a1630', hull, { z: 1.4 });
    const fin = new THREE.Shape(); fin.moveTo(0, 0.55); fin.quadraticCurveTo(0.5, 0.4, 0.62, -0.42); fin.quadraticCurveTo(0.42, -0.62, 0.2, -0.36); fin.lineTo(0, -0.4); const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.06, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 8 }); fg.translate(0, 0, -0.03);
    for (const a of [0.05, Math.PI - 0.05, -Math.PI / 2]) { const f = new THREE.Group(); f.rotation.z = a; hull.add(f); const g = new THREE.Group(); g.position.set(0.48, 0, 1.0); g.rotation.x = -Math.PI / 2; f.add(g); mesh(fg, '#1fb3a4', g); mesh(sph, C.yellow, f, { x: 1.06, z: 1.36, sx: 0.075, sy: 0.075, sz: 0.1 }); }
    for (const s of [-1, 1]) { mesh(new THREE.CapsuleGeometry(0.1, 0.7, 4, 9), '#ffb23e', hull, { x: s * 0.64, y: -0.12, z: -0.05, rx: Math.PI / 2 }); mesh(sph, '#6b3350', hull, { x: s * 0.64, y: -0.12, z: -0.52, sx: 0.07, sy: 0.07, sz: 0.07 }); }
    const patch = new THREE.Group(); patch.position.set(0.5, 0.33, 0.62); patch.rotation.z = -0.95; hull.add(patch); mesh(new THREE.BoxGeometry(0.34, 0.03, 0.4), '#ff9a76', patch, { y: 0.04 }); for (const x of [-0.13, 0.13]) for (const z of [-0.15, 0.15]) mesh(sph, '#6b3350', patch, { x, z, y: 0.06, sx: 0.022, sy: 0.02, sz: 0.022 });
    const rim = mesh(new THREE.TorusGeometry(0.4, 0.075, 8, 26), '#c9553f', hull, { y: 0.52, z: 0.0, rx: Math.PI / 2, sy: 1.5 }); rim.scale.set(0.95, 1.5, 1); mesh(new THREE.CapsuleGeometry(0.035, 0.62, 4, 8), '#6b3350', hull, { y: 0.78, z: -0.52, rz: Math.PI / 2 }); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 7), '#6b3350', hull, { y: 0.6, z: -0.5 });
  }
  const hullMesh = new THREE.Mesh(fuse(hull), twoSided); tilt.add(hullMesh);
  const pilot = coyote3d({ scarf: '#ff5d6c' }); pilot.root.scale.setScalar(0.92); pilot.root.rotation.y = Math.PI; pilot.root.position.set(0, -0.12, 0.04); tilt.add(pilot.root);
  const gog = new THREE.Group(); mesh(new THREE.TorusGeometry(0.285, 0.035, 6, 24), '#6b3350', gog, { y: 0.19, rx: Math.PI / 2, sx: 1.05 }); for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14), '#e8a13d', gog, { x: s * 0.125, y: 0.32, z: 0.2, rx: 1.15 }); mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 14), '#7fe6e0', gog, { x: s * 0.125, y: 0.323, z: 0.206, rx: 1.15 }); } pilot.head.add(new THREE.Mesh(fuse(gog), painted));
  // a long scarf: one ribbon, bent every frame
  const N = 13, sg = new THREE.BufferGeometry(), sp = new Float32Array((N + 1) * 6), si = []; sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); for (let i = 0; i < N; i++) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sg.setIndex(si); const ribbon = new THREE.Mesh(sg, basic('#ff5d6c', { side: THREE.DoubleSide })); ribbon.frustumCulled = false; root.add(ribbon);
  // fire
  const E = new THREE.Vector3();
  const cone = new THREE.SphereGeometry(1, 14, 12), cp = cone.attributes.position; for (let i = 0; i < cp.count; i++) { const z = cp.getZ(i); if (z > 0) { const k = 1 - z * 0.8; cp.setX(i, cp.getX(i) * k); cp.setY(i, cp.getY(i) * k); cp.setZ(i, z * 2.4); } }
  const fire = ['#ff7a3c', '#ffc23a', '#fff3c4'].map((c, i) => { const m = new THREE.Mesh(cone, basic(c, { fog: false })); m.position.z = 1.6; m.userData.k = [0.29, 0.21, 0.12][i]; tilt.add(m); return m; });
  const muzzle = [-1, 1].map(s => { const m = new THREE.Mesh(sph, basic('#d8fff2', { fog: false })); m.position.set(s * 0.64, -0.12, -0.72); tilt.add(m); return m; });
  const all = []; root.traverse(o => { if (o.isMesh && !fire.includes(o) && !muzzle.includes(o)) all.push([o, o.material]); }); const white = basic('#ffffff', { fog: false, side: THREE.DoubleSide }); let lit = false;
  return { root, tilt, pilot,
    flash(on, c = '#ffffff') { if (on === lit) return; lit = on; white.color.set(c); for (const [o, m] of all) o.material = on ? white : m; },
    /** bank, pitch and yaw in radians; gun: frames since each barrel fired; cheer 0..1 raises the arms. */
    pose({ t, bank = 0, pitch = 0, yaw = 0, spin = 0, vx = 0, vy = 0, thrust = 1, guns = [99, 99], cheer = 0, look = 0, calm = false, eye }) {
      tilt.rotation.set(pitch, yaw, bank + spin, 'YXZ'); pilot.pose({ t, speed: 0, crouch: 0 }); pilot.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-1.25 - cheer * 1.6, 0, s * (0.12 + cheer * (0.75 + Math.sin(t * 0.3 + i) * 0.2))); }); pilot.head.rotation.set(pitch * -0.5 - 0.05, look, bank * 0.35);
      E.copy(eye); tilt.updateWorldMatrix(true, false); tilt.worldToLocal(E); E.z -= 1.6; E.normalize(); // the inner flames sit a little nearer the eye, so all three rings show from any side
      fire.forEach((f, i) => { f.position.set(E.x * i * 0.32, E.y * i * 0.32, 1.6 + E.z * i * 0.32); const k = f.userData.k * (0.9 + thrust * 0.25), w = calm ? 1 : 1 + Math.sin(t * 0.9 + i * 1.7) * 0.1 + Math.sin(t * 0.53 + i) * 0.08; f.scale.set(k, k, k * w * (0.9 + thrust * 0.9)); });
      muzzle.forEach((m, i) => { const q = guns[i]; m.visible = q < 4; m.scale.setScalar(0.24 * (1 - q / 5)); });
      const b = bank + spin, ca = Math.cos(b), sa = Math.sin(b), ax = -0.72 * sa + 0.12 * ca, ay = 0.72 * ca + 0.12 * sa; for (let i = 0; i <= N; i++) { const q = i / N, w = 0.17 - q * 0.05, wave = Math.sin(t * 0.24 - i * 0.62) * 0.2 * q, x = ax + q * q * (0.9 - vx * 6) + wave * 0.8, y = ay + q * 0.34 - vy * 7 * q * q + Math.sin(t * 0.19 - i * 0.5) * 0.16 * q, z = 0.2 + q * 1.5, tw = Math.sin(t * 0.13 - i * 0.34) * 0.5 + 0.35; sp.set([x - Math.sin(tw) * w * 0.5, y + Math.cos(tw) * w, z, x + Math.sin(tw) * w * 0.5, y - Math.cos(tw) * w, z], i * 6); } sg.attributes.position.needsUpdate = true;
    } };
}
