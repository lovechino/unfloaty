// The live camp behind the page. k is a place along the route (0 = first section, 5 = last); the page works it out from the scroll position.
import { THREE, world, coyote3d, rockBlock, cactus3d, horizon, particles, mat, mesh, rnd, C } from '../_kit/kit3d.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k);
/** Sky and light at five hours, from dusk to dawn. */
export const HOURS = [
  { top: '#3f4f86', mid: '#e0806f', low: '#ffcf8f', far: '#d9807a', near2: '#a94f5f', near: '#74314f', key: '#ffb074', keyPower: 2.3, from: [-8, 9, 7], sky: '#c9b4e0', soil: '#c86a4e', hemi: 1.55, night: 0.35, stars: 0.1 },
  { top: '#251f52', mid: '#8a3f68', low: '#e8806a', far: '#8a4668', near2: '#643257', near: '#432145', key: '#e58a80', keyPower: 1.3, from: [-8, 9, 7], sky: '#8f7ac4', soil: '#8a4354', hemi: 1.25, night: 0.8, stars: 0.6 },
  { top: '#0f0a26', mid: '#2c1a4e', low: '#6b3363', far: '#452a5e', near2: '#33204d', near: '#22153a', key: '#a9b6ff', keyPower: 1.25, from: [5, 12, 5], sky: '#6f74c9', soil: '#4a2a55', hemi: 1.15, night: 1, stars: 1 },
  { top: '#1b1c4a', mid: '#5a3a74', low: '#c66f78', far: '#74456e', near2: '#54305c', near: '#38203f', key: '#c3b4f2', keyPower: 1.3, from: [6, 11, 5], sky: '#8b85d6', soil: '#6a3b58', hemi: 1.3, night: 0.85, stars: 0.7 },
  { top: '#5fb4d0', mid: '#f7bda4', low: '#ffe9b0', far: '#f0ab97', near2: '#d9786a', near: '#a94a4c', key: '#ffe0a8', keyPower: 2.7, from: [10, 8, 5], sky: '#dff0ff', soil: '#e08a62', hemi: 1.6, night: 0, stars: 0 },
];
const COLORS = ['top', 'mid', 'low', 'far', 'near2', 'near', 'key', 'sky', 'soil'], pal = HOURS.map(h => ({ ...h, ...Object.fromEntries(COLORS.map(c => [c, new THREE.Color(h[c])])) }));
const SKY = { dusk: 0, night: 2, dawn: 4 };
/** One stop per section: where the camera stands, what it looks at, the hour, and where on the screen that lands (wide, tall). */
export const STOPS = [
  { at: [5.5, 3.1, 16], look: [0.4, 2.2, -2], hour: 0, wide: [0.17, 0.08], tall: [0.17, 0.12], far: 1.5 },
  { at: [3.4, 1.7, 6.2], look: [-0.3, 1.05, 0], hour: 1, wide: [0.21, 0.02], tall: [0.1, -0.2], far: 1.42 },
  { at: [-10, 6.4, 13], look: [0, 1.2, -4], hour: 1.9, wide: [0, 0], tall: [0, 0], far: 1.3 },
  { at: [-1, 1.6, 15], look: [1.5, 6.6, -8], hour: 2, wide: [0.14, 0.2], tall: [0, 0.09], far: 1.15 },
  { at: [12.5, 6.6, 13], look: [1.2, 1.6, -3], hour: 2.8, wide: [0.02, 0.16], tall: [0.18, 0.2], far: 1.25 },
  { at: [12.2, 3.2, 14.5], look: [18.4, 3.9, 6.6], hour: 4, wide: [0.17, 0.05], tall: [0.04, -0.24], far: 1.9 },
];

const glows = new Map(), doorM = new THREE.MeshBasicMaterial({ color: '#ffd98a' }), bulbM = new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }), DOOR = [new THREE.Color('#7a3a34'), new THREE.Color('#ffc665')], BULB = [new THREE.Color('#e9c79a'), new THREE.Color('#fff0b8')];
const cloth = color => { if (!glows.has(color)) { const m = mat(color, true); m.side = THREE.DoubleSide; m.emissive.set('#ff7a2e'); glows.set(color, m); } return glows.get(color); };
function setNight(n) { for (const m of glows.values()) m.emissiveIntensity = n * 0.42; doorM.color.lerpColors(DOOR[0], DOOR[1], clamp(n * 1.3)); bulbM.color.lerpColors(BULB[0], BULB[1], n); }
const tris = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(2), 3)); g.computeVertexNormals(); return g; };
const flat = g => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
const rod = (parent, a, b, r, color) => { const d = V(...b).sub(V(...a)), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), color, parent, { cast: r > 0.03 }); m.position.copy(V(...a)).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };

function bellTent(color) {
  const g = new THREE.Group(), n = 12, turn = Math.PI / n, trim = color === '#fff3dc' ? '#f28f86' : '#fff3dc';
  mesh(flat(new THREE.CylinderGeometry(1.62, 1.7, 0.72, n, 1, true)), cloth(color), g, { y: 0.36, ry: turn });
  mesh(flat(new THREE.ConeGeometry(1.86, 1.75, n, 1, true)), cloth(color), g, { y: 1.56, ry: turn });
  mesh(flat(new THREE.CylinderGeometry(1.79, 1.88, 0.13, n, 1, true)), cloth(trim), g, { y: 0.68, ry: turn }); mesh(flat(new THREE.ConeGeometry(0.42, 0.42, n, 1, true)), cloth(trim), g, { y: 2.26, ry: turn });
  mesh(tris([[[-0.42, 0.01, 1.7], [0.42, 0.01, 1.7], [0.34, 0.7, 1.88]], [[-0.42, 0.01, 1.7], [0.34, 0.7, 1.88], [-0.34, 0.7, 1.88]], [[-0.34, 0.7, 1.88], [0.34, 0.7, 1.88], [0, 1.62, 0.95]]]), doorM, g, { cast: false });
  for (const s of [-1, 1]) mesh(tris([[[0, 1.64, 0.97], [s * 0.36, 0.72, 1.92], [s * 0.86, 0.5, 1.98]], [[s * 0.36, 0.72, 1.92], [s * 0.44, 0.02, 1.76], [s * 0.86, 0.5, 1.98]]]), cloth(trim), g);
  rod(g, [0, 2.3, 0], [0, 2.75, 0], 0.035, '#8a5a2b'); mesh(new THREE.SphereGeometry(0.08, 10, 8), C.yellow, g, { y: 2.78 });
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; rod(g, [Math.sin(a) * 1.84, 0.72, Math.cos(a) * 1.84], [Math.sin(a) * 2.7, 0, Math.cos(a) * 2.7], 0.014, C.cream); }
  return g;
}
function ridgeTent(color) {
  const g = new THREE.Group(), w = 1.35, h = 1.7, z = 1.5, b = -1.6, c = cloth(color), trim = cloth(color === '#fff3dc' ? '#6cc9dc' : '#fff3dc');
  mesh(tris([[[w, 0, z], [w, 0, b], [0, h, b]], [[w, 0, z], [0, h, b], [0, h, z]], [[-w, 0, b], [-w, 0, z], [0, h, z]], [[-w, 0, b], [0, h, z], [0, h, b]], [[w, 0, b], [-w, 0, b], [0, h, b]]]), c, g);
  mesh(tris([[[-0.62, 0.01, z - 0.05], [0.62, 0.01, z - 0.05], [0, h * 0.94, z - 0.05]]]), doorM, g, { cast: false });
  for (const s of [-1, 1]) { mesh(tris([[[s * w, 0, z], [0, h, z], [s * 0.42, 0, z + 0.28]]]), c, g); mesh(tris([[[s * w * 1.02, 0, z + 0.02], [0, h * 1.02, z + 0.02], [s * w * 0.8, 0, z + 0.09]]]), trim, g); rod(g, [s * w * 0.72, h * 0.28, z], [s * 2.05, 0, z + 0.5], 0.014, C.cream); rod(g, [s * w * 0.72, h * 0.28, b], [s * 2.05, 0, b - 0.4], 0.014, C.cream); }
  rod(g, [0, h - 0.01, b - 0.08], [0, h - 0.01, z + 0.12], 0.045, '#8a5a2b'); return g;
}
function van(color) {
  const g = new THREE.Group(), box = (x, y, z, w, h, d, c, r = 0.1, o = {}) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), c, g, { x, y, z, ...o });
  box(0, 0.86, 0, 3.7, 0.86, 1.7, color, 0.22); box(-0.18, 1.6, 0, 3.2, 1.05, 1.6, C.cream, 0.3); box(0, 1.22, 0.02, 3.72, 0.09, 1.72, '#fff3dc', 0.04);
  for (const x of [-1.15, 1.15]) for (const z of [-0.72, 0.72]) { mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18), C.ink, g, { x, y: 0.36, z, rx: Math.PI / 2 }); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.28, 14), C.cream, g, { x, y: 0.36, z, rx: Math.PI / 2 }); }
  for (const x of [-1.2, -0.42]) mesh(new RoundedBoxGeometry(0.62, 0.5, 0.05, 2, 0.02), doorM, g, { x, y: 1.66, z: 0.8, cast: false }); mesh(new RoundedBoxGeometry(0.6, 1.25, 0.05, 2, 0.02), doorM, g, { x: 0.48, y: 1.2, z: 0.855, cast: false }); mesh(new RoundedBoxGeometry(0.05, 0.5, 1.2, 2, 0.02), '#4a6d86', g, { x: 1.4, y: 1.66, rz: 0.14, cast: false }); box(1.86, 0.8, 0.5, 0.06, 0.2, 0.24, '#fff6cf', 0.03); box(1.86, 0.8, -0.5, 0.06, 0.2, 0.24, '#fff6cf', 0.03);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.36, 0.05, 1.35), cloth(i % 2 ? '#fff3dc' : '#f28f86'), g, { x: -1.35 + i * 0.36, y: 1.98, z: 1.42, rx: 0.16 }); for (const x of [-1.5, 0.6]) rod(g, [x, 0, 2.05], [x, 1.88, 2.05], 0.03, '#8a5a2b');
  box(-0.5, 2.24, 0, 1.6, 0.24, 1, '#8a5a2b', 0.08); return g;
}
const shelter = look => (look.tent === 'bell' ? bellTent : look.tent === 'van' ? van : ridgeTent)(look.color);
const put = (parent, o, x, y, z, ry = 0, k = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); parent.add(o); return o; };
function hearth(parent, x, z, k = 1) { const g = new THREE.Group(), R = rnd(4); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, s = 0.17 + R() * 0.06; mesh(new THREE.IcosahedronGeometry(s, 0), i % 2 ? '#8f6a72' : '#a9848a', g, { x: Math.cos(a) * 0.74, y: 0.1, z: Math.sin(a) * 0.74, ry: R() * 3 }); } for (let i = 0; i < 4; i++) { const a = i * 0.8; rod(g, [Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55], [-Math.cos(a) * 0.3, 0.36, -Math.sin(a) * 0.3], 0.075, '#6b3a2a'); } return put(parent, g, x, 0, z, 0, k); }
function flames(parent, x, z, k = 1) { const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 14, 12); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const s = 1 - y * 0.82; p.setXYZ(i, p.getX(i) * s, y * 1.9, p.getZ(i) * s); } } const list = [['#ff7a2e', 0.42, 0, 0], ['#ff7a2e', 0.26, 0.3, 0], ['#ff7a2e', 0.24, -0.29, 0], ['#ffb23d', 0.29, 0.03, 0.2], ['#fff0b0', 0.16, -0.01, 0.38]].map(([c, r, fx, fz]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(fx, 0.34, fz); m.userData.r = r; g.add(m); return m; }); put(parent, g, x, 0, z, 0, k);
  return { g, wave(t, a = 0) { g.rotation.y = a; list.forEach((m, i) => { const r = m.userData.r, f = Math.sin(t * 0.21 + i * 2.1) * 0.12 + Math.sin(t * 0.37 + i) * 0.08; m.scale.set(r * (1 - f * 0.5), r * (1.05 + f), r * (1 - f * 0.5)); m.position.x += (Math.sin(t * 0.13 + i * 1.7) * 0.05 + [0, 0.3, -0.29, 0.03, -0.01][i] - m.position.x) * 0.3; }); } }; }

/** Everything that never moves becomes one mesh per material. */
function merge(group) {
  group.updateMatrixWorld(true); const by = new Map(), out = new THREE.Group();
  group.traverse(o => { if (!o.isMesh) return; const key = o.material.uuid + o.castShadow + o.receiveShadow; if (!by.has(key)) by.set(key, { o, list: [] }); let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); g.applyMatrix4(o.matrixWorld); by.get(key).list.push(g); });
  for (const { o, list } of by.values()) { const m = new THREE.Mesh(mergeGeometries(list), o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; out.add(m); list.forEach(g => g.dispose()); } return out;
}
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(0.3, 'rgba(255,255,255,.32)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
const tuft = (parent, x, z, k, color) => { for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.035 * k, 0.42 * k, 4), color, parent, { x: x + (i - 2) * 0.05 * k, y: 0.18 * k, z: z + (i % 2) * 0.05, rz: (2 - i) * 0.26, cast: false }); };

export function createScene(canvas, { reduced }) {
  const w = world(canvas, { fov: 40, fog: [30, 150], shadow: 15 }), { scene, camera, renderer, sun: key } = w, hemi = scene.children.find(o => o.isHemisphereLight);
  renderer.shadowMap.autoUpdate = false; scene.background = null;
  const uni = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 top,mid,low;varying float h;void main(){vec3 c=mix(low,mid,smoothstep(-.02,.2,h));c=mix(c,top,smoothstep(.12,.62,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); dome.renderOrder = -10; scene.add(dome);

  // stars, moon and the two suns move with the camera
  const far = new THREE.Group(); scene.add(far); const R = rnd(11), starSets = [0, 1, 2].map(n => { const p = []; for (let i = 0; i < [1700, 700, 170][n]; i++) { const band = i % 2 === 0, a = R() * Math.PI * 2, y = band ? 0 : R() ** 0.8, v = band ? V(Math.cos(a), Math.sin(a) * 0.8, Math.sin(a) * -0.6 + (R() + R() - 1) * 0.32).normalize() : V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); v.multiplyScalar(200); p.push(v.x, v.y, v.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: n === 1 ? '#ffd9a8' : '#fff6e0', size: [2, 2.9, 4.4][n] * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })); m.renderOrder = -8; far.add(m); return m; });
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })(); starSets.forEach(s => { s.material.map = dot; });
  const tex = glowTex(), disc = (r, color, dir, glow, craters = []) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, depthWrite: false }), s = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m); s.renderOrder = -6; const halo = new THREE.Mesh(new THREE.PlaneGeometry(r * 7, r * 7), new THREE.MeshBasicMaterial({ map: tex, color: glow, transparent: true, opacity: 0.6, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.renderOrder = -7; g.add(halo, s); for (const [x, y, k] of craters) { const c = new THREE.Mesh(new THREE.CircleGeometry(r * k, 24), new THREE.MeshBasicMaterial({ color: '#efdcae', fog: false, transparent: true, depthWrite: false })); c.position.set(x * r, y * r, 0.1); c.renderOrder = -5; g.add(c); } g.position.copy(V(...dir).normalize().multiplyScalar(190)); g.lookAt(0, 0, 0); far.add(g); return g; };
  const moon = disc(17, '#fff6cf', [0.13, 0.55, -1], '#a996ff', [[-0.4, 0.2, 0.17], [0.3, -0.3, 0.22], [0.2, 0.45, 0.1], [-0.15, -0.5, 0.09]]), dusk = disc(13, '#fff1c4', [-0.36, 0.1, -1], '#ff9a50'), dawn = disc(15, '#fffbe0', [0.78, 0.17, -0.82], '#ffd98a');
  const hills = horizon({ seed: 6, y: -9, near: 76, colors: ['#111111', '#222222', '#333333'] }); hills.children.at(-1).visible = false; scene.add(hills); const hillM = [...new Set(hills.children.slice(0, -1).map(o => o.material))].reverse(); // the kit builds the nearest layer first; here: far, middle, near

  // ground: flat under the camp, dunes further out
  const soil = new THREE.PlaneGeometry(300, 300, 100, 100).rotateX(-Math.PI / 2); { const p = soil.attributes.position, c = [], a = new THREE.Color('#dd8a5c'), b = new THREE.Color('#c9714c'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x - 4, z + 1), n = Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13) + Math.sin(x * 0.05 - z * 0.07) * 0.8; p.setY(i, clamp((d - 26) / 30) * (n + 0.5) * 1.7); q.lerpColors(a, b, clamp(0.5 + n * 0.4)); c.push(q.r, q.g, q.b); } soil.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); soil.computeVertexNormals(); }
  const soilM = mat('#ffffff', true); soilM.vertexColors = true; const ground = new THREE.Mesh(soil, soilM); ground.receiveShadow = true; scene.add(ground);

  const st = new THREE.Group(), stand = (o, x, z, ry, k) => put(st, o, x, 0, z, ry, k);
  stand(bellTent('#fff3dc'), -6.4, -4.2, 0.72, 1.12); stand(ridgeTent('#ffd139'), -2.4, -7.2, 0.22, 1.1); stand(bellTent('#f9b9b7'), 3.1, -7.6, -0.12, 1.25); stand(van('#1f7a68'), 9.2, -4.6, -0.62, 1.12); stand(ridgeTent('#f28f86'), -10.6, 1.4, 1.25, 1.05); stand(ridgeTent('#6cc9dc'), 13.2, -1.8, -0.9, 1);
  hearth(st, 0, 0); for (const [a, b] of [[[-1.6, 0.2, 2.2], [0.4, 0.2, 2.75]], [[2.1, 0.2, -1.3], [2.6, 0.2, 0.7]]]) { rod(st, a, b, 0.21, '#7a4430'); } rod(st, [-2.8, 0.2, -0.9], [-2.1, 0.2, -2.3], 0.21, '#7a4430');
  // rocks: block tops sit at their own y
  const block = (x, z, w0, d, h, seed, ry = 0) => { const r = rockBlock(w0, d, h + 0.4, seed); r.position.set(x, h, z); r.rotation.y = ry; r.children.forEach(m => { m.receiveShadow = false; }); mesh(new THREE.PlaneGeometry(w0 * 0.86, d * 0.86).rotateX(-Math.PI / 2), '#ffc27a', r, { y: 0.006, cast: false, receive: true }); st.add(r); };
  block(-13.5, -8.5, 6, 5, 5.2, 3, 0.3); block(-10.8, -10.5, 4, 4, 8.4, 4, 0.1); block(-8.2, -11.5, 3.6, 3.4, 3.4, 8, 0.5); block(14.5, -10, 6, 5, 6.6, 5, -0.2); block(11, -12, 4.6, 4, 3.6, 9); block(18.3, 6.6, 3.4, 2.8, 2.3, 7, 0.35); block(20.6, 4.6, 3.6, 3.4, 4.1, 2, 0.1); block(16, 5, 1.7, 1.5, 1.0, 12, 0.4); block(-15.5, 4, 3, 3, 1.6, 13);
  for (const [x, z, k, s] of [[-4.4, 3.6, 1.05, 1], [6.3, -1.2, 1.25, 2], [-8.6, -7.2, 1.7, 3], [6.8, -9.6, 1.9, 4], [15.2, -4.6, 1.6, 5], [-12.6, 5.6, 1.4, 6], [21.8, 9.6, 1.5, 7], [14.6, 11, 0.9, 8], [0.4, -12, 1.8, 9], [24, 0, 2, 10]]) { const c = cactus3d(k, s); c.position.set(x, 0, z); st.add(c); }
  const Q = rnd(21); for (let i = 0; i < 90; i++) { const a = Q() * Math.PI * 2, d = 3.4 + Q() ** 0.7 * 21, x = 2 + Math.cos(a) * d, z = Math.sin(a) * d, s = 0.05 + Q() * 0.13; if (i % 3) mesh(new THREE.IcosahedronGeometry(s, 0), i % 2 ? '#b8605a' : '#e8a070', st, { x, y: s * 0.4, z, ry: Q() * 3, cast: false }); else tuft(st, x, z, 0.7 + Q() * 0.8, i % 2 ? '#c98d4a' : '#8f7a4a'); }
  // a table with a lamp, crates, and lanterns along the path
  mesh(new RoundedBoxGeometry(1.5, 0.09, 0.8, 2, 0.03), '#a5603c', st, { x: 5, y: 0.72, z: 1.2, ry: 0.4 }); for (const [x, z] of [[4.45, 1.1], [5.5, 0.85], [4.6, 1.65], [5.6, 1.35]]) rod(st, [x, 0, z], [x, 0.7, z], 0.035, '#7a4430');
  const lamps = [[5.1, 0.78, 1.15], [-3.2, 0, 5.2], [-1.2, 0, 7], [1.6, 0, 8.4], [-5, 0, -1.6], [5.7, 0, -5.3], [15.8, 1, 5], [8.2, 0, 8.6]]; for (const [x, y, z] of lamps) { mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.07, 8), C.ink, st, { x, y: y + 0.04, z }); mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 8), bulbM, st, { x, y: y + 0.17, z, cast: false }); mesh(new THREE.ConeGeometry(0.14, 0.11, 8), C.ink, st, { x, y: y + 0.32, z }); }
  // strings of lights between poles
  const poles = [[-5.2, 1.2], [-1.6, -4.4], [4.4, -4.2], [7.4, 2.6]]; for (const [x, z] of poles) rod(st, [x, 0, z], [x, 3.7, z], 0.06, '#6b3a2a');
  const bulb = new THREE.SphereGeometry(0.075, 8, 6), bulbs = []; for (let i = 0; i < poles.length - 1; i++) { const a = V(poles[i][0], 3.6, poles[i][1]), b = V(poles[i + 1][0], 3.6, poles[i + 1][1]), c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(2.35), b); mesh(new THREE.TubeGeometry(c, 20, 0.014, 4), C.ink, st, { cast: false }); for (let j = 1; j < 10; j++) { const p = c.getPoint(j / 10); mesh(bulb, bulbM, st, { x: p.x, y: p.y - 0.09, z: p.z, cast: false }); bulbs.push(p); } }
  const haloG = new THREE.BufferGeometry(); haloG.setAttribute('position', new THREE.Float32BufferAttribute([...bulbs.flatMap(p => [p.x, p.y - 0.09, p.z]), ...lamps.flatMap(([x, y, z]) => [x, y + 0.18, z])], 3)); const halos = new THREE.Points(haloG, new THREE.PointsMaterial({ map: tex, color: '#ffb75a', size: 0.95, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(halos);
  scene.add(merge(st));

  const fire = flames(scene, 0, 0), light = new THREE.PointLight('#ff8b3d', 20, 15, 1.4), tentLight = new THREE.PointLight('#ffa552', 14, 9, 1.6), embers = particles(scene, 50); light.position.set(0.25, 1.5, 0.5); tentLight.position.set(3.2, 1.3, -4.6); scene.add(light, tentLight);
  const cy = coyote3d(); scene.add(cy.root);

  const now = Object.fromEntries(COLORS.map(c => [c, new THREE.Color()])); let night = 0, stars = 0, hour = -1, k = 0, t = 0, W = 1, H = 1, base = 0, shadowAt = '', onLedge = null;
  function setHour(h) { const i = Math.min(3, Math.floor(h)), f = h - i, a = pal[i], b = pal[i + 1]; hour = h; for (const c of COLORS) now[c].lerpColors(a[c], b[c], f); const n = q => lerp(a[q], b[q], f); night = n('night'); stars = n('stars');
    uni.top.value.copy(now.top); uni.mid.value.copy(now.mid); uni.low.value.copy(now.low); scene.fog.color.copy(now.low); hillM[0].color.copy(now.far); hillM[1]?.color.copy(now.near2); hillM[2]?.color.copy(now.near); key.color.copy(now.key); key.intensity = n('keyPower'); hemi.color.copy(now.sky); hemi.groundColor.copy(now.soil); hemi.intensity = n('hemi');
    key.target.position.set(4, 0, 0); key.position.set(4 + lerp(a.from[0], b.from[0], f) * 2, lerp(a.from[1], b.from[1], f) * 2, lerp(a.from[2], b.from[2], f) * 2); halos.material.opacity = 0.25 + night * 0.6;
    moon.visible = h > 0.9 && h < 3.9; moon.position.copy(V(0.13, lerp(-0.1, 0.55, ease(clamp((h - 0.9) / 1))) - clamp((h - 2.6) / 1.2) * 0.6, -1).normalize().multiplyScalar(190)); moon.lookAt(far.position.clone()); dusk.visible = h < 1.2; dusk.position.y = lerp(19, -16, clamp(h / 1.1)); dawn.visible = h > 2.9; dawn.position.y = lerp(-26, 28, clamp((h - 3) / 1)); setNight(night); }
  const pos = V(), look = V();
  function place(p) { const last = STOPS.length - 1, q = clamp(p, 0, last), i = Math.min(last - 1, Math.floor(q)), a = STOPS[i], b = STOPS[i + 1], f = ease(q - i), tall = clamp((1.15 - W / H) / 0.6), hourNow = lerp(a.hour, b.hour, f), still = reduced(); if (Math.abs(hourNow - hour) > 0.0005) setHour(hourNow);
    const A = still ? STOPS[0] : a, B = still ? STOPS[0] : b; look.set(...A.look).lerp(V(...B.look), f); pos.set(...A.at).lerp(V(...B.at), f); pos.sub(look).multiplyScalar(lerp(1, lerp(A.far, B.far, f), tall)).add(look); pos.y = Math.max(0.7, pos.y); camera.position.copy(pos); camera.lookAt(look);
    const s = j => lerp(lerp(A.wide[j], B.wide[j], f), lerp(A.tall[j], B.tall[j], f), tall); camera.setViewOffset(W, H, -s(0) * W, -s(1) * H, W, H); far.position.copy(pos); dome.position.copy(pos);
    const ledge = !still && hourNow > 3.2; if (ledge !== onLedge) { onLedge = ledge; if (ledge) { cy.root.position.set(18.1, 2.3, 6.8); cy.root.rotation.y = 2.05; } else { cy.root.position.set(-1.55, 0, 0.5); cy.root.rotation.y = 1.5; } } }
  function draw() { place(k); const s = `${Math.round(hour * 40)}${onLedge}`; if (s !== shadowAt || (t | 0) % 20 === 0) { shadowAt = s; renderer.shadowMap.needsUpdate = true; } w.render(); }

  // small pictures of each pitch, taken with the same renderer
  const mini = new THREE.Scene(), mk = new THREE.DirectionalLight('#fff', 2), mh = new THREE.HemisphereLight('#fff', '#fff', 1), mf = new THREE.PointLight('#ff8b3d', 16, 9, 1.5), mcam = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 400), mdome = dome.clone(), mground = new THREE.Mesh(new THREE.CircleGeometry(80, 40).rotateX(-Math.PI / 2), mat('#d98459', true)); mini.fog = new THREE.Fog('#fff', 24, 90); mini.add(mk, mk.target, mh, mf, mdome, mground); mcam.position.set(-3.2, 2.5, 11.5); mcam.lookAt(0, 1.45, 0);
  const mhills = horizon({ seed: 9, y: -9, near: 60, colors: ['#111112', '#222223', '#333334'] }); mhills.children.at(-1).visible = false; mini.add(mhills); const mhillM = [...new Set(mhills.children.slice(0, -1).map(o => o.material))].reverse(); const mstars = starSets.map(s => { const c = s.clone(); c.material = s.material.clone(); mini.add(c); return c; });
  function picture(pitch, out) {
    const { look: l } = pitch, p = pal[SKY[l.sky]], g = new THREE.Group(); put(g, shelter(l), l.tent === 'van' ? 0.2 : 0, 0, 0, l.tent === 'van' ? -0.42 : -0.34, l.tent === 'bell' ? 1.08 : l.tent === 'van' ? 1 : 1.2);
    const rock = (x, z, w0, h, s) => { const r = rockBlock(w0, w0 * 0.85, h + 0.4, s); r.position.set(x, h, z); r.rotation.y = 0.3; g.add(r); }; if (l.rock > 0) rock(3.7, -2.6, 2.8, 1.3 + l.rock * 0.75, l.rock + 3); if (l.rock > 1) rock(-3.9, -3.6, 2.8, 1 + l.rock * 0.55, l.rock + 8); if (l.rock > 3) rock(5, -0.6, 2.2, 2.3, 5);
    if (l.cactus) put(g, cactus3d(1.35, 3), -3.1, 0, -0.5, 0.4, 1.35); if (l.cactus > 1) put(g, cactus3d(1, 5), 3.2, 0, 0.6, 0.2, 1); for (let i = 0; i < 7; i++) tuft(g, -4 + i * 1.35, 2.5 + (i % 3) * 0.6, 0.9, '#a9823f'); let fl; if (pitch.fire) { hearth(g, 2.2, 2.1, 0.62); fl = flames(g, 2.2, 2.1, 0.62); fl.wave(pitch.price * 9); } mf.position.set(2.2, 0.8, 2.3); mf.intensity = pitch.fire ? 2 + p.night * 7 : 0;
    mini.add(g); mk.color.copy(p.key); mk.intensity = p.keyPower * 0.82 + 0.2; mk.position.set(-6, 9, 8); mh.color.copy(p.sky); mh.groundColor.copy(p.soil); mh.intensity = p.hemi + 0.1; mini.fog.color.copy(p.low); mhillM[0].color.copy(p.far); mhillM[1]?.color.copy(p.near2); mhillM[2]?.color.copy(p.near); mstars.forEach(s => { s.material.opacity = p.stars; s.material.size = 2; }); const keep = [uni.top, uni.mid, uni.low].map(u => u.value.clone()); uni.top.value.copy(p.top); uni.mid.value.copy(p.mid); uni.low.value.copy(p.low); setNight(Math.max(0.15, p.night)); 
    const el = renderer.domElement, ratio = renderer.getPixelRatio(), pw = Math.min(800, el.width, Math.floor(el.height / 0.75)), ph = Math.round(pw * 0.75), cw = el.width / ratio, ch = el.height / ratio; renderer.setViewport(0, 0, pw / ratio, ph / ratio); renderer.setScissor(0, 0, pw / ratio, ph / ratio); renderer.setScissorTest(true); renderer.render(mini, mcam);
    out.width = pw; out.height = ph; out.getContext('2d').drawImage(el, 0, el.height - ph, pw, ph, 0, 0, pw, ph); renderer.setScissorTest(false); renderer.setViewport(0, 0, cw, ch); [uni.top, uni.mid, uni.low].forEach((u, i) => u.value.copy(keep[i])); setNight(night); mini.remove(g);
  }
  let emberIn = 0;
  return { gl: true, resize(a, b) { W = a; H = b; w.resize(a, b); }, set(v) { k = v; }, draw, picture,
    tick(n = 1) { if (reduced()) { t = 0; } else t += n; fire.wave(t, Math.atan2(camera.position.x, camera.position.z)); const f = Math.sin(t * 0.19) * 0.09 + Math.sin(t * 0.47) * 0.06; light.intensity = (2 + night * 12) * (1 + f); tentLight.intensity = night * 5; starSets.forEach((s, i) => { s.material.opacity = stars * (0.78 + Math.sin(t * 0.03 + i * 2.1) * 0.22); });
      if (!reduced()) { if ((emberIn -= n) < 0) { emberIn = 9; embers.burst(0, 0.9, 0, { n: 1, color: ['#ffd139', '#ff9a50'], power: 0.012, up: 0.028, size: 0.035, life: 80, gravity: -0.0001, spread: 0.24 }); } embers.step(); }
      if (onLedge) { cy.pose({ t }); const c = Math.max(0, Math.sin(t * 0.012)); cy.head.rotation.x = -0.15 - c * 0.5; } else { cy.pose({ t, crouch: 0.35 }); cy.arms.forEach((m, i) => m.rotation.set(-1.25 + Math.sin(t * 0.05 + i) * 0.06, 0, (i ? 1 : -1) * 0.1)); cy.head.rotation.y = Math.sin(t * 0.011) * 0.28; } },
    state: () => ({ k, hour, night, camera: camera.position.toArray().map(v => +v.toFixed(3)), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }) };
}
