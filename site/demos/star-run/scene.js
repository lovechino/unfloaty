// The sky, the planets and the belt around the flight path: everything you cannot touch.
import { THREE, C, world, rnd } from '../_kit/kit3d.js';
import { Many, basic, boulder, planetoid, painted, ramp } from './art.js';
const FOG = '#6d3473', toon = o => new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: ramp, fog: false, ...o });
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

function skyMap() { return paint(1024, 512, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); [[0, '#17133f'], [0.3, '#2b1c5e'], [0.45, '#532a73'], [0.53, '#87407a'], [0.6, '#5a2a6c'], [0.78, '#2f1c58'], [1, '#17133f']].forEach(s => l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0, 0, w, h);
  const q = rnd(12); g.filter = 'blur(14px)'; for (let i = 0; i < 70; i++) { const x = i / 70 * w, y = h * (0.42 + Math.sin(i * 0.36) * 0.1) + (q() - 0.5) * 70; g.fillStyle = ['rgba(214,92,128,.2)', 'rgba(255,150,120,.14)', 'rgba(92,60,160,.3)', 'rgba(50,120,150,.14)'][i % 4]; for (const o of [-w, 0, w]) { g.beginPath(); g.ellipse(x + o, y, 40 + q() * 60, 14 + q() * 24, 0.2, 0, 7); g.fill(); } } g.filter = 'none';
}); }
function gasMap() { return paint(1024, 512, (g, w, h) => {
  const bands = ['#ff9d78', '#ffc58f', '#ff8268', '#ffe2b0', '#ff9d78', '#e8607a', '#ffb98a', '#ffe2b0', '#ff8f70', '#ffcf9a', '#e8607a', '#ff9d78'], q = rnd(4); g.fillStyle = bands[0]; g.fillRect(0, 0, w, h); let y = 0;
  bands.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * (2 + i % 3) + i) * 6 + Math.sin(x / w * Math.PI * 2 * 7 + i * 2) * 2.5); g.lineTo(w, h); g.lineTo(0, h); g.fill(); y += h / bands.length * (0.6 + q() * 0.8); });
  for (const [x, yy, r] of [[620, 300, 46], [250, 190, 24], [860, 205, 18], [90, 330, 20]]) { g.fillStyle = '#fff0cf'; g.beginPath(); g.ellipse(x, yy, r * 1.7, r, 0, 0, 7); g.fill(); g.fillStyle = '#e8607a'; g.beginPath(); g.ellipse(x, yy, r * 1.15, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = '#ffc58f'; g.beginPath(); g.ellipse(x, yy, r * 0.5, r * 0.22, 0, 0, 7); g.fill(); }
}); }
const spotted = (base, spots, seed) => paint(512, 256, (g, w, h) => { const q = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = q() * w, y = 30 + q() * (h - 60), r = 6 + q() * 22; g.fillStyle = spots[i % spots.length]; for (const o of [-w, 0, w]) { g.beginPath(); g.ellipse(x + o, y, r * 1.2, r, 0, 0, 7); g.fill(); } } });

export function makeScene(canvas) {
  const w = world(canvas, { fov: 50, sky: '#17133f', low: FOG, fog: [55, 150], sun: [-9, 11, 12], sunColor: '#ffe7c4', sunPower: 2.7, hemi: ['#a99bff', '#ff7d78', 1.45] }), { scene, camera } = w;
  w.renderer.shadowMap.enabled = false; w.sun.castShadow = false; scene.background = null;
  const back = new THREE.Group(); scene.add(back); const far = (geo, m, order = -10) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; back.add(o); return o; };
  far(new THREE.SphereGeometry(380, 32, 20), basic('#ffffff', { map: skyMap(), side: THREE.BackSide, fog: false, depthWrite: false }), -20);
  // stars in three sizes, soft and round
  const dot = paint(32, 32, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); }), q = rnd(77);
  const stars = [[520, 2.2, 0.7], [170, 3.6, 0.95], [40, 6, 1]].map(([n, size, opacity], k) => { const v = [], c = [], col = new THREE.Color(); for (let i = 0; i < n; i++) { const y = q() * 2 - 1, a = q() * Math.PI * 2, r = Math.sqrt(1 - y * y); v.push(Math.cos(a) * r * 350, y * 350, Math.sin(a) * r * 350); col.set(['#fff3dc', '#fff3dc', '#ffd9a8', '#bff0ea'][i % 4]); c.push(col.r, col.g, col.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, map: dot, transparent: true, opacity, vertexColors: true, depthWrite: false, fog: false })); p.renderOrder = -15; p.frustumCulled = false; back.add(p); return p; });
  // the ringed planet, and three neighbours
  const giant = new THREE.Group(); back.add(giant); const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), toon({ map: gasMap() })); ball.renderOrder = -9; giant.add(ball);
  const ringTex = paint(256, 4, (g, W) => { const b = [[0, 0.07, 'rgba(255,214,150,.35)'], [0.07, 0.3, 'rgba(255,226,170,.95)'], [0.3, 0.34, 'rgba(232,120,110,.8)'], [0.34, 0.56, 'rgba(255,243,220,1)'], [0.56, 0.66, 'rgba(0,0,0,0)'], [0.66, 0.84, 'rgba(255,196,128,.95)'], [0.84, 0.88, 'rgba(0,0,0,0)'], [0.88, 1, 'rgba(255,226,170,.6)']]; for (const [a, z, c] of b) { g.fillStyle = c; g.fillRect(a * W, 0, (z - a) * W + 0.5, 4); } }); const rg = new THREE.RingGeometry(1.34, 2.35, 110, 1), rp = rg.attributes.position, ru = rg.attributes.uv; for (let i = 0; i < rp.count; i++) ru.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 1.34) / 1.01, 0.5);
  const ring = new THREE.Mesh(rg, basic('#ffffff', { map: ringTex, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false })); ring.renderOrder = -8; ring.rotation.x = -Math.PI / 2; giant.add(ring); giant.rotation.set(0.36, 0, -0.3, 'ZXY');
  const teal = far(new THREE.SphereGeometry(1, 30, 20), toon({ map: spotted('#2fb3a6', ['#53d1bd', '#1f8f92'], 3) }), -11), moon = far(new THREE.SphereGeometry(1, 26, 18), toon({ map: spotted('#ffe6b8', ['#f3cb95', '#ffdca8'], 9) }), -11), gold = far(new THREE.SphereGeometry(1, 22, 16), toon({ map: spotted('#ffbf3f', ['#ffd76a', '#f29a33'], 5) }), -11);
  teal.position.set(-150, 62, -210); teal.scale.setScalar(25); moon.position.set(105, 92, -240); moon.scale.setScalar(9); gold.position.set(-62, 16, -270); gold.scale.setScalar(6.5);
  // the belt: rocks out of reach on every side, wrapped around
  const R = rnd(31), LEN = 190, belt = [0, 1].map(k => new Many(scene, boulder(60 + k, [['#8d63b8', '#6f479c', '#7f55ab'], ['#7a5bb4', '#94609f', '#5f4193']][k], '#4f3182'), 44)), rocks = Array.from({ length: 80 }, (_, i) => { const a = R() * Math.PI * 2, d = 15 + Math.pow(R(), 1.4) * 42; return { x: Math.cos(a) * d * 1.25, y: Math.sin(a) * d * 0.72 - 1, z: R() * LEN, s: 0.5 + Math.pow(R(), 2.2) * (d > 24 ? 6 : 2.6), a: R() * 6, v: (R() - 0.5) * 0.012, k: i % 2 }; });
  const worlds = [0, 1, 2].map(k => { const m = new THREE.Mesh(planetoid(k), painted); m.userData = { z: k * 130 + 60, x: [-21, 23, -26][k], y: [-8, -6, 7][k] }; scene.add(m); return m; });
  const dust = new Many(scene, new THREE.BoxGeometry(1, 1, 1).deleteAttribute('uv'), 46, basic('#ffe9d0', { transparent: true, opacity: 0.55 })), motes = Array.from({ length: 46 }, () => { const a = R() * 6.3, d = 4.5 + R() * 13; return [Math.cos(a) * d, Math.sin(a) * d * 0.8, R() * 120]; });
  // the ring up close: two decks of rubble with a clear gap between them
  const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshToonMaterial({ gradientMap: ramp, fog: false }), 620), o = new THREE.Object3D(), col = new THREE.Color(); for (let i = 0; i < 620; i++) { const up = i % 2 ? 1 : -1, x = (R() - 0.5) * 78, z = -40 - R() * 300, near = Math.max(0, 1 - Math.abs(x) / 20); o.position.set(x, up * (6.6 + near * 1.4 + R() * R() * 7), z); o.scale.setScalar(0.22 + Math.pow(R(), 3) * 1.5); o.rotation.set(R() * 6, R() * 6, 0); o.updateMatrix(); rubble.setMatrixAt(i, o.matrix); rubble.setColorAt(i, col.set(['#fff0cf', '#ffd59a', '#ffb98a', '#ff8f7a'][Math.floor(R() * 4)])); } rubble.frustumCulled = false; rubble.visible = false; scene.add(rubble);
  const mod = (a, n) => ((a % n) + n) % n;
  return { ...w, rubble,
    /** near 0..1: how close the ringed planet is. pass 0..1: flying past it. roll: metres flown. */
    ambient({ t, roll, speed, near, pass, still, title }) {
      back.position.copy(camera.position); ball.rotation.y = t * 0.0006; stars[2].material.opacity = still ? 1 : 0.8 + Math.sin(t * 0.05) * 0.2;
      const s = 21 + near * near * 42 + pass * 30, a = pass * 2.25; const x = title ? (title > 1 ? -196 : -96) : 62 * (1 - near) + near * 6, y = title ? (title > 1 ? 64 : 36) : 38 - near * 18 - pass * 24; teal.position.set(title ? -330 : -150, title ? 20 : 62, title ? -130 : -210); giant.scale.setScalar(s); giant.position.set(x * Math.cos(a) - 250 * Math.sin(a) * 1, y, -250 * Math.cos(a) - x * Math.sin(a));
      belt.forEach(b => b.begin()); for (const r of rocks) { const z = -LEN + 22 + mod(r.z + roll, LEN), big = Math.min(1, (z + LEN - 22) / 25) * (z > 0 ? Math.max(0, 1 - z / 22) : 1); belt[r.k].put(r.x, r.y, z, r.s * big, r.s * big, r.s * big, r.a + t * r.v, r.a * 2 + t * r.v * 0.7, 0); } belt.forEach(b => b.end());
      for (const m of worlds) { const u = m.userData, z = -240 + mod(u.z + roll * 0.8, 390); m.visible = z < 6 && pass < 0.01; m.position.set(u.x, u.y, z); m.rotation.y = Math.sin(t * 0.004 + u.x) * 0.5; m.scale.setScalar(Math.max(0.01, Math.min(1, (z + 240) / 60))); }
      dust.begin(); if (!still) for (const [mx, my, mz] of motes) { const z = -114 + mod(mz + roll * 1.25, 120); if (z < 2) dust.put(mx, my, z, 0.03, 0.03, 0.35 + speed * 2.6); } dust.end();
    } };
}
