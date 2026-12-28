// The sunset mesa: everything you see that does not fight.
import { THREE, C, world, mat, mesh, rnd, horizon, cactus3d, particles } from '../_kit/kit3d.js';
export const R = 8.5; // radius of the mesa top
const LOW = '#f2917a', basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

/** Stack of rock rings, top face at y = 0. bands: colours from the top down. */
function stack(r, h, bands, seed, sides = 48, rough = 0.05, taper = 0.03) {
  const g = new THREE.Group(), q = rnd(seed); let y = 0, k = 1;
  for (let b = 0; y > -h; b++) {
    const t = b === 0 ? 0.16 : b === 1 ? 0.34 : 0.7 + q() * 1.5, k1 = k - (b < 2 ? 0.008 : taper * (0.4 + q())), v = [], idx = [], n = sides;
    const j = Array.from({ length: n }, () => 1 + (q() - 0.5) * (b < 2 ? 0.006 : rough));
    for (const [yy, kk] of [[y, k], [y - t, k1]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push(Math.cos(a) * r * kk * j[i], yy, Math.sin(a) * r * kk * j[i]); }
    v.push(0, y, 0); for (let i = 0; i < n; i++) { const m = (i + 1) % n; idx.push(i, m, n + i, m, n + m, n + i, 2 * n, m, i); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); const f = geo.toNonIndexed(); f.computeVertexNormals();
    mesh(f, bands[b < 2 ? b : 2 + (b % (bands.length - 2))], g, { cast: false, receive: b < 2 }); y -= t; k = k1 - (b > 1 ? q() * 0.03 - 0.012 : 0);
  }
  return g;
}

function ground() {
  const c = document.createElement('canvas'), S = 1024; c.width = c.height = S; const g = c.getContext('2d'), q = rnd(5), m = S / 2;
  g.fillStyle = '#d3917c'; g.fillRect(0, 0, S, S);
  const wash = g.createRadialGradient(m, m, 0, m, m, m); wash.addColorStop(0, 'rgba(255,220,160,.95)'); wash.addColorStop(0.62, 'rgba(246,170,130,.3)'); wash.addColorStop(1, 'rgba(176,74,96,.5)'); g.fillStyle = wash; g.fillRect(0, 0, S, S);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 46; i++) { const a = q() * 7, r = (0.12 + q() * 0.84) * m; g.strokeStyle = `rgba(214,112,66,${0.16 + q() * 0.2})`; g.lineWidth = 3 + q() * 7; g.beginPath(); g.arc(m, m, r, a, a + 0.12 + q() * 0.3); g.stroke(); }
  g.strokeStyle = 'rgba(160,52,48,.5)'; g.lineWidth = 13; g.beginPath(); g.arc(m, m, m * 0.5, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(m, m, m * 0.455, 0, 7); g.stroke();
  // a painted sun in the middle of the ring
  g.fillStyle = 'rgba(160,52,48,.42)'; g.beginPath(); g.arc(m, m, m * 0.1, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { g.save(); g.translate(m, m); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(m * 0.13, -13); g.lineTo(m * (i % 2 ? 0.19 : 0.23), 0); g.lineTo(m * 0.13, 13); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(122,36,46,.5)'; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.283 + q() * 0.3, r = m * 0.99; g.lineWidth = 5; g.beginPath(); g.moveTo(m + Math.cos(a) * r, m + Math.sin(a) * r); for (let s = 0; s < 3; s++) { a += (q() - 0.5) * 0.12; r -= m * (0.03 + q() * 0.05); g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.stroke(); }
  g.strokeStyle = 'rgba(255,232,190,.95)'; g.lineWidth = 13; g.beginPath(); g.arc(m, m, m * 0.985, 0, 7); g.stroke();
  for (let i = 0; i < 90; i++) { const a = q() * 7, r = Math.sqrt(q()) * m * 0.97; g.fillStyle = q() > 0.5 ? 'rgba(255,226,170,.7)' : 'rgba(180,78,58,.45)'; g.beginPath(); g.ellipse(m + Math.cos(a) * r, m + Math.sin(a) * r, 2 + q() * 5, 2 + q() * 3, q() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowTexture() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.35, 'rgba(255,255,255,.38)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export function makeScene(canvas) {
  const w = world(canvas, { fov: 44, sky: '#4a3488', low: LOW, fog: [30, 135], sun: [-15, 9.5, -8], sunColor: '#ffbd7a', sunPower: 2.5, shadow: 13, hemi: ['#cbb2ff', '#e0566a', 1.55] }), { scene } = w;
  const far = horizon({ seed: 8, y: -13, near: 66, sunAt: [0.42, 0.035, -1], colors: ['#7a3a72', '#b25a80', '#ec9488'] }); scene.add(far);
  far.children.forEach(o => { if (o.geometry.type === 'CircleGeometry') { o.material.color.set('#fff0b8'); } });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(170, 40), basic('#5d2a60')); floor.rotation.x = -Math.PI / 2; floor.position.y = -30; scene.add(floor);
  // a river far below catches the sky
  const pts = [[-70, -95], [-34, -62], [-26, -38], [8, -30], [24, -14], [15, 6], [-10, 14], [-22, 34]].map(p => new THREE.Vector3(p[0], -29.5, p[1])), river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 2.6, 5), basic('#ffc58a')); river.scale.y = 0.02; river.position.y = -29.2; scene.add(river);
  const strata = ['#f6b592', '#e07f66', '#8e3055', '#a8445a', '#74274f', '#9a3a58'];
  scene.add(stack(R + 0.05, 30, strata, 4));
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 64), Object.assign(mat('#ffffff', true), { map: ground() })); top.rotation.x = -Math.PI / 2; top.position.y = 0.012; top.receiveShadow = true; scene.add(top);
  // neighbours: rock towers at many depths
  const q = rnd(21); for (const [a, d, y, r] of [[-2.5, 21, -2.4, 3.6], [-2.05, 31, 1.5, 4.6], [-1.72, 24, -4.5, 3], [-1.3, 38, 2.5, 5.4], [-0.95, 24, -1.6, 3.8], [-0.5, 30, -0.4, 4.5], [-0.12, 21, -5, 3], [0.35, 24, -8, 4], [2.8, 24, -7, 4], [3.3, 29, -1, 4.5], [1.1, 26, -14, 5], [2.0, 26, -15, 5]]) { const s = stack(r, 28, strata, Math.floor(q() * 99) + 1, 11, 0.12, 0.012); s.position.set(Math.cos(a) * d, y, Math.sin(a) * d); scene.add(s); if (r > 3.7 && y > -6) { const c = cactus3d(1.3 + q() * 0.5, a * 9 + 40); c.position.set(s.position.x + 0.8, y, s.position.z + 0.6); scene.add(c); } }
  // torches on ledges, with bunting between the back ones
  const flames = [], glow = glowTexture(), flameGeo = new THREE.SphereGeometry(1, 18, 16), pole = new THREE.CylinderGeometry(0.09, 0.13, 2.7, 8), tops = [];
  const fp = flameGeo.attributes.position; for (let i = 0; i < fp.count; i++) { const y = fp.getY(i); if (y > 0) { const k = 1 - y * 0.78; fp.setX(i, fp.getX(i) * k); fp.setZ(i, fp.getZ(i) * k); fp.setY(i, y * 1.7); } }
  const outer = basic('#ff8a2b'), inner = basic('#ffe98a');
  for (const a of [-2.78, -2.2, -1.57, -0.94, -0.36]) {
    const x = Math.cos(a) * (R + 1), z = Math.sin(a) * (R + 1), s = stack(0.85, 14, strata, a * 10 + 60, 9, 0.12, 0.03); s.position.set(x, -0.1, z); scene.add(s);
    mesh(pole, '#4f2338', scene, { x, y: 1.2, z }); mesh(new THREE.CylinderGeometry(0.27, 0.15, 0.3, 8), C.ink, scene, { x, y: 2.6, z });
    const f = new THREE.Group(); f.position.set(x, 2.86, z); f.add(new THREE.Mesh(flameGeo, outer), new THREE.Mesh(flameGeo, inner)); f.children[0].scale.setScalar(0.27); f.children[1].scale.setScalar(0.14); f.children[1].position.set(0, 0.02, 0.2);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff8f3a', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); h.scale.setScalar(3.2); h.position.y = 0.2; f.add(h); scene.add(f); flames.push(f); tops.push(new THREE.Vector3(x, 2.35, z));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: glow, color: '#ff7a2a', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(Math.cos(a) * (R - 1.7), 0.02, Math.sin(a) * (R - 1.7)); f.pool = pool; scene.add(pool);
  }
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.2, 0, 0, 0.2, 0, 0, 0, -0.44, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const flags = new THREE.InstancedMesh(tri, basic('#ffffff', { side: THREE.DoubleSide }), 28), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), flagAt = [];
  let n = 0; for (let i = 0; i < 4; i++) { const a = tops[i], b = tops[i + 1], sag = k => 0.75 * 4 * k * (1 - k), line = []; for (let k = 0; k <= 10; k++) { const p = a.clone().lerp(b, k / 10); p.y -= sag(k / 10); line.push(p); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: C.ink }))); for (let k = 1; k <= 7; k++) { const p = a.clone().lerp(b, k / 8); p.y -= sag(k / 8); flagAt.push([p, Math.atan2(-(b.z - a.z), b.x - a.x)]); flags.setColorAt(n++, col.set([C.yellow, '#ff5d7a', C.cream, '#3cc0b4'][n % 4])); } }
  flags.frustumCulled = false; scene.add(flags);
  const embers = particles(scene, 70);
  return { ...w,
    /** Fire, flags and embers. cheer 0..1 makes the fires flare. */
    ambient(t, cheer = 0) {
      flames.forEach((f, i) => { const k = 1 + Math.sin(t * 0.21 + i * 2.1) * 0.09 + Math.sin(t * 0.47 + i) * 0.07 + cheer * 0.45; f.scale.set(1 - (k - 1) * 0.3 + cheer * 0.2, k, 1); f.rotation.z = Math.sin(t * 0.13 + i * 1.7) * 0.1; f.pool.material.opacity = 0.34 + (k - 1) * 0.35; });
      if (t % 9 === 0) { const f = flames[(t / 9) % flames.length]; embers.burst(f.position.x, f.position.y + 0.4, f.position.z, { n: 1 + Math.round(cheer * 3), color: ['#ffcf5a', '#ff8a2b'], power: 0.012, up: 0.03, size: 0.05, life: 70, gravity: -0.0003 }); } embers.step();
      flagAt.forEach(([p, ry], i) => { e.set(Math.sin(t * 0.07 + i * 0.8) * 0.3, ry, 0); m4.compose(p, qt.setFromEuler(e), one); flags.setMatrixAt(i, m4); }); flags.instanceMatrix.needsUpdate = true;
    } };
}
