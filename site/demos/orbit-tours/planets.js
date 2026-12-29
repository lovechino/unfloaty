// The small worlds: ground, things that stand on it, and what moves. Every body faces its visitor with its +z side.
import { THREE, mesh, rnd, C, indexed, coyote3d } from '../_kit/kit3d.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---- one toon material for everything the sun shines on. The light comes from a point (the sun), so every planet has its own day side.
const ramp = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 96, 165, 226, 255, 255, 255, 255, 255]), 16, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
// The ground is painted per pixel from up to three smooth values stored at each corner, so coast lines stay sharp on a coarse ball.
const LAND = `
uniform int kind; uniform vec3 tones[6]; varying vec3 vLand;
float over( float edge, float v ) { float w = fwidth( v ) * .8; return smoothstep( edge - w, edge + w, v ); }
vec3 bands( float v ) { float i = floor( v ), f = v - i, w = min( fwidth( v ), .5 ); return mix( tones[ int( mod( i, 6. ) ) ], tones[ int( mod( i + 1., 6. ) ) ], smoothstep( 1. - w * 1.5, 1., f ) ); }
vec3 landColor( vec3 v ) {
  vec3 c;
  if ( kind == 1 ) { c = mix( tones[ 0 ], tones[ 1 ], over( .35, sin( v.x ) ) ); c = mix( c, tones[ 2 ], over( .7, v.y ) ); c = mix( c, tones[ 3 ], over( .735, v.y ) ); return mix( tones[ 4 ], c, over( .05, abs( v.z ) ) ); }
  if ( kind == 2 ) { c = mix( tones[ 0 ], tones[ 1 ], over( .5, v.x ) ); c = mix( c, tones[ 2 ], over( .63, v.y ) ); return mix( c, tones[ 3 ], over( .645, v.y ) ); }
  if ( kind == 3 ) { c = mix( tones[ 2 ], tones[ 3 ], over( .021, abs( v.y - .5 ) ) ); c = mix( c, tones[ 5 ], over( .478, v.x ) ); c = mix( c, tones[ 0 ], over( .492, v.x ) ); c = mix( c, tones[ 1 ], over( .66, v.x ) ); c = mix( tones[ 5 ], c, over( .27, v.z ) ); return mix( tones[ 4 ], c, over( .225, v.z ) ); }
  if ( kind == 4 ) { c = bands( v.x ); c = mix( tones[ 5 ], c, over( .25, v.y ) ); return mix( vec3( .018, .012, .065 ), c, over( .2, v.y ) ); }
  if ( kind == 5 ) { c = bands( v.x ); c = mix( tones[ 2 ], c, over( .3, v.y ) ); return mix( tones[ 3 ], c, over( .2, v.y ) ); }
  c = mix( tones[ 0 ], tones[ 1 ], over( .53, v.x ) ); c = mix( tones[ 3 ], c, over( 1.04, v.y ) ); return mix( tones[ 2 ], c, over( .8, v.y ) );
}`;
const CHUNK = THREE.ShaderChunk.lights_fragment_begin, CALL = 'getDirectionalLightInfo( directionalLight, directLight );';
export const sunAt = { value: V(0, 0, 0) }, lampAt = { value: V(0, 0, 0) }; // lampAt lights Crumb, which stands in front of the sun in the first view
export function lit({ at = sunAt, color = '#ffffff', painted = true, always = false, side = THREE.FrontSide, edge = '#8f86d8', kind = 0, tones = [] } = {}) {
  const m = new THREE.MeshToonMaterial({ color, vertexColors: painted && !kind, gradientMap: ramp, side });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { sunAt: at, edge: { value: new THREE.Color(edge) }, kind: { value: kind }, tones: { value: Array.from({ length: 6 }, (_, i) => new THREE.Color(tones[i] ?? '#ffffff')) } });
    if (kind) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 land; varying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = land;'); }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sunAt, edge;' + (kind ? LAND : '')).replace('#include <color_fragment>', kind ? 'diffuseColor.rgb = landColor( vLand );' : '#include <color_fragment>').replace('#include <lights_fragment_begin>', CHUNK.replace(CALL, `${CALL} directLight.direction = ${always ? 'normal' : 'normalize( ( viewMatrix * vec4( sunAt, 1. ) ).xyz - geometryPosition )'};`)).replace('#include <opaque_fragment>', always ? '#include <opaque_fragment>' : 'outgoingLight += edge * pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.5 ) * .42;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `lit${always}${!!kind}`; return m;
}
const PAINT = lit(), CRUMB = lit({ at: lampAt }), RING = lit({ always: true, side: THREE.DoubleSide }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

/** Joins everything in a group into one lit mesh and one glowing mesh, colours kept as vertex colours. */
function join(group, material = PAINT) {
  group.updateMatrixWorld(true); const lists = { lit: [], glow: [] };
  group.traverse(o => { if (!o.isMesh) return; const g = indexed(o.geometry), n = g.attributes.position.count; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.color) { const c = o.material.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } g.applyMatrix4(o.matrixWorld); lists[o.userData.glow ? 'glow' : 'lit'].push(g); });
  const out = new THREE.Group(); for (const [k, list] of Object.entries(lists)) if (list.length) { const m = new THREE.Mesh(mergeGeometries(list), k === 'glow' ? GLOW : material); m.castShadow = m.receiveShadow = k !== 'glow'; out.add(m); list.forEach(g => g.dispose()); } return out;
}
const glow = (geo, color, parent, o) => { const m = mesh(geo, color, parent, { cast: false, ...o }); m.userData.glow = true; return m; };
const facet = g => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cap = (r, h) => new THREE.CapsuleGeometry(r, h, 3, 8), rbox = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, r);

// ---- noise and ground
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = v => v * v * (3 - 2 * v), a = s(x - X), b = s(y - Y), c = s(z - Z); let r = 0; for (let i = 0; i < 8; i++) { const p = i & 1, q = (i >> 1) & 1, w = i >> 2; r += hash(X + p, Y + q, Z + w) * (p ? a : 1 - a) * (q ? b : 1 - b) * (w ? c : 1 - c); } return r; }
const col = h => new THREE.Color(h);
/** A ball whose shape and paint come from ground(n) -> [height as a part of r, three values for the paint]. Two sizes: near and far. */
function globe(r, ground, fine = 28) {
  return [fine, 9].map(detail => { let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5); const p = g.attributes.position, c = new Float32Array(p.count * 3), n = V(); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); const [h, ...land] = ground(n); c.set(land, i * 3); n.multiplyScalar(r * (1 + h)); p.setXYZ(i, n.x, n.y, n.z); } g.setAttribute('land', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; });
}
const at = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return V(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)); };
/** Stands an object on the ground, pointing away from the centre. */
function stand(parent, r, ground, dir, o, { turn = 0, k = 1, sink = 0.03 } = {}) { const n = dir.clone().normalize(); o.position.copy(n).multiplyScalar(r * (1 + ground(n)[0]) - sink); o.quaternion.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, turn)); o.scale.setScalar(k); parent.add(o); return o; }
/** Where along a track (a circle round the pivot's own axis) something has to be to pass in front. */
const upFront = (pivot, dir) => { const d = dir.clone().applyQuaternion(pivot.quaternion.clone().invert()); return Math.atan2(-d.z, d.x); };
function body(id, r, ground, props, { material = PAINT, fine, kind, tones } = {}) {
  const paint = lit({ at: material === CRUMB ? lampAt : sunAt, kind, tones });
  const root = new THREE.Group(), spin = new THREE.Group(), [hi, lo] = globe(r, ground, fine).map(g => { const m = new THREE.Mesh(g, paint); m.receiveShadow = m.castShadow = true; spin.add(m); return m; }), things = join(props, material); spin.add(things); root.add(spin); lo.visible = false;
  return { id, r, root, spin, near(v) { hi.visible = v; lo.visible = !v; }, tick() {}, auto: 0.0012, yaw: 0, vx: 0, vy: 0 };
}

// ---- Tumble: sand, mesas, cacti and a train
function cactus(R) { const g = new THREE.Group(), c = R() > 0.5 ? '#1f7a68' : '#2f8f6d'; mesh(cap(0.09, 0.5), c, g, { y: 0.3 }); for (const s of [-1, 1]) { const y = 0.26 + R() * 0.16; mesh(cap(0.055, 0.1), c, g, { x: s * 0.13, y, rz: Math.PI / 2 }); mesh(cap(0.055, 0.15), c, g, { x: s * 0.2, y: y + 0.11 }); } mesh(ball(0.05, 6, 5), '#ff6f7d', g, { y: 0.66 }); return g; }
function mesa(R, w, h) { const g = new THREE.Group(), n = 9, tones = ['#a5342f', '#bf4a38', '#92293a', '#c9573d']; let y = h, k = w; mesh(facet(cyl(w, w * 1.03, 0.09, n)), '#ffc27a', g, { y: h }); while (y > -0.15) { const s = 0.16 + R() * 0.2, k1 = k * (1.05 + R() * 0.06); mesh(facet(cyl(k * 0.95, k1 * 0.96, s, n)), tones[(R() * 4) | 0], g, { y: y - s / 2 - 0.04, ry: R() * 0.2 }); y -= s; k = k1; } return g; }
function train() {
  const cars = [], R = 0.55; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), c = ['#1f7a68', '#fff3dc', '#f2786b', '#ffd139'][i];
    for (const x of [-0.15, 0.15]) for (const z of [-0.13, 0.13]) mesh(cyl(0.07, 0.07, 0.05, 9), C.ink, g, { x: x * 1.05, y: 0.07, z, rz: Math.PI / 2 });
    if (!i) { mesh(rbox(0.28, 0.12, 0.5), C.ink, g, { y: 0.15 }); mesh(cyl(0.12, 0.12, 0.34, 12), c, g, { y: 0.31, z: 0.08, rx: Math.PI / 2 }); mesh(cyl(0.125, 0.125, 0.04, 12), C.yellow, g, { y: 0.31, z: 0.22, rx: Math.PI / 2 }); mesh(rbox(0.28, 0.34, 0.2), c, g, { y: 0.36, z: -0.15 }); mesh(rbox(0.34, 0.05, 0.27, 0.02), C.yellow, g, { y: 0.55, z: -0.15 }); mesh(cyl(0.075, 0.045, 0.17, 8), C.ink, g, { y: 0.48, z: 0.16 }); for (const [x, y, z, r] of [[0, 0.68, 0.1, 0.075], [0.03, 0.84, -0.03, 0.11], [-0.02, 1.02, -0.22, 0.14]]) mesh(ball(r, 8, 6), '#fff3dc', g, { x, y, z }); }
    else { mesh(rbox(0.3, 0.3, 0.44, 0.06), c, g, { y: 0.29 }); mesh(rbox(0.34, 0.06, 0.48, 0.03), i === 1 ? '#f2786b' : '#fff3dc', g, { y: 0.46 }); for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) glow(rbox(0.02, 0.1, 0.11, 0.005), '#ffe08a', g, { x: s * 0.15, y: 0.31, z }); }
    g.position.z = -i * R; cars.push(g); } return cars;
}
export function tumble() {
  const r = 4, R = rnd(5), axis = at(58, 118);
  const ground = n => { const track = n.dot(axis), w = noise(n.x * 1.7 + 9, n.y * 1.7 + 3, n.z * 1.7 + 6) + noise(n.x * 4, n.y * 4, n.z * 4 + 7) * 0.28, open = soft(0.1, 0.2, Math.abs(track)), wave = n.y * 17 + noise(n.x * 3, n.y * 3, n.z * 3) * 9; return [soft(0.68, 0.76, w) * open * 0.05 + Math.sin(wave) * 0.0022 * open, wave, w * open, track]; };
  const p = new THREE.Group(), clear = d => Math.abs(d.dot(axis)) > 0.17;
  for (const [la, lo, w, h] of [[36, 32, 0.52, 1.2], [24, 45, 0.36, 0.7], [50, -44, 0.58, 0.95], [10, -62, 0.46, 1.1], [-24, -18, 0.55, 0.9], [70, 150, 0.6, 1.4], [20, 160, 0.72, 1.1], [-30, 120, 0.6, 1.3], [-10, 75, 0.5, 1.25], [-50, 40, 0.5, 0.8], [30, -120, 0.62, 1.5], [-20, -150, 0.6, 1]]) { const d = at(la, lo); if (clear(d)) stand(p, r, ground, d, mesa(R, w, h), { turn: R() * 3 }); }
  for (let i = 0, k = 0; i < 90 && k < 19; i++) { const d = at(Math.asin(R() * 2 - 1) * 57.3, R() * 360); if (!clear(d) || p.children.some(o => o.position.clone().normalize().distanceTo(d) < 0.3)) continue; stand(p, r, ground, d, cactus(R), { turn: R() * 6, k: 1 + R() * 0.55 }); k++; }
  for (let i = 0; i < 46; i++) { const d = at(Math.asin(R() * 2 - 1) * 57.3, R() * 360), s = 0.05 + R() * 0.09; if (Math.abs(d.dot(axis)) < 0.07) continue; stand(p, r, ground, d, mesh(new THREE.IcosahedronGeometry(s, 0), i % 2 ? '#a5443c' : '#ffc48a', null), { sink: -s * 0.2, turn: R() * 6 }); }
  const rails = new THREE.Group(); rails.quaternion.setFromUnitVectors(UP, axis); p.add(rails); for (const y of [-0.09, 0.09]) mesh(new THREE.TorusGeometry(r + 0.045, 0.018, 4, 90), '#5a2433', rails, { y, rx: Math.PI / 2 }); for (let i = 0; i < 84; i++) { const q = i / 84 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.03, 0.3, 0.05), '#7a4430', rails, { x: Math.cos(q) * (r + 0.012), z: Math.sin(q) * (r + 0.012), ry: -q }); }
  const b0 = body('tumble', r, ground, p, { kind: 1, tones: ['#f0935a', '#e07a4c', '#a83c33', '#ffb872', '#d2693f'] }), pivot = new THREE.Group(); pivot.quaternion.copy(rails.quaternion); const cars = new THREE.Group(); // each car sits on its own bit of the curve
  train().forEach((g, i) => { const q = i * 0.142, arm = new THREE.Group(); arm.rotation.y = q; g.position.set(0, 0, 0); const seat = new THREE.Group(); seat.position.x = r + 0.055; seat.rotation.set(0, 0, -Math.PI / 2); seat.add(g); arm.add(seat); cars.add(arm); });
  const t = join(cars); pivot.add(t); b0.spin.add(pivot); t.rotation.y = upFront(pivot, at(40, -6)) - 0.1; b0.tick = n => { t.rotation.y -= 0.0026 * n; }; return b0;
}

// ---- Posy: mushrooms, flowers and one snail
function mushroom(R, h, w, color) { const g = new THREE.Group(); mesh(cyl(w * 0.24, w * 0.36, h, 10), '#fff0d6', g, { y: h / 2 }); mesh(new THREE.SphereGeometry(w, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), color, g, { y: h * 0.94, sy: 0.72 }); mesh(cyl(w * 0.98, w * 0.7, w * 0.12, 20), '#ffd9b8', g, { y: h * 0.92 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 0.35 + (i / 9) * 0.95 : 0.05, s = w * (0.1 + R() * 0.07); mesh(ball(s, 8, 5), '#fff3dc', g, { x: Math.sin(q) * Math.cos(a) * w * 0.98, y: h * 0.94 + Math.cos(q) * w * 0.7, z: Math.sin(q) * Math.sin(a) * w * 0.98, sy: 0.55, rx: Math.sin(a) * q, rz: -Math.cos(a) * q }); } return g; }
function flower(h, w, petal, heart, n = 8) { const g = new THREE.Group(), top = new THREE.Group(); mesh(cyl(0.035, 0.05, h, 6), '#1f7a68', g, { y: h / 2 }); for (const s of [-1, 1]) mesh(ball(0.17, 7, 5), '#2f9b78', g, { x: s * 0.15, y: h * 0.32, sy: 0.25, rz: s * 0.6 }); top.position.y = h; top.rotation.set(0.75, 0, 0.1); g.add(top); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; mesh(ball(1, 8, 5), petal, top, { x: Math.cos(a) * w * 0.62, y: 0.02, z: Math.sin(a) * w * 0.62, sx: w * 0.46, sy: w * 0.12, sz: w * 0.27, ry: -a, rz: 0 }); } mesh(ball(w * 0.36, 12, 7), heart, top, { y: 0.06, sy: 0.6 }); return g; }
function snail() { const g = new THREE.Group(), s = '#ffb89a'; mesh(cap(0.13, 0.62), s, g, { y: 0.12, z: 0.02, rx: Math.PI / 2 }); mesh(cap(0.1, 0.22), s, g, { y: 0.3, z: 0.42, rx: 0.35 }); mesh(ball(0.14, 10, 8), s, g, { y: 0.46, z: 0.48 }); for (const x of [-0.07, 0.07]) { mesh(cyl(0.018, 0.022, 0.18, 5), s, g, { x, y: 0.62, z: 0.5, rz: -x * 3 }); mesh(ball(0.04, 7, 5), C.ink, g, { x: x * 1.35, y: 0.71, z: 0.5 }); } mesh(ball(0.36, 16, 12), '#f2786b', g, { y: 0.42, z: -0.1, sx: 0.72 }); for (const x of [-0.23, 0.23]) { mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 18), '#ffd139', g, { x, y: 0.42, z: -0.1, ry: Math.PI / 2 }); mesh(ball(0.08, 8, 6), '#ffd139', g, { x: x * 1.1, y: 0.42, z: -0.1 }); } mesh(rbox(0.34, 0.16, 0.38, 0.05), '#8a5a2b', g, { y: 0.84, z: -0.1 }); mesh(cyl(0.012, 0.012, 0.44, 5), C.ink, g, { x: 0.13, y: 1.05, z: -0.24 }); mesh(rbox(0.02, 0.12, 0.2, 0.008), C.yellow, g, { x: 0.13, y: 1.2, z: -0.34 }); return g; }
export function posy() {
  const r = 3.4, R = rnd(8), axis = at(66, -60);
  const ground = n => { const w = noise(n.x * 2 + 4, n.y * 2 + 8, n.z * 2 + 1), m = noise(n.x * 3.2 + 30, n.y * 3.2, n.z * 3.2); return [soft(0.45, 0.6, w) * 0.022 + soft(0.62, 0.67, m) * 0.014, w, m, 0]; };
  const p = new THREE.Group(), put = (la, lo, o, k = 1) => { const d = at(la, lo); stand(p, r, ground, d, o, { turn: R() * 6, k }); };
  for (const [la, lo, h, w, c] of [[42, 14, 1.7, 0.95, '#f2786b'], [22, 34, 0.9, 0.52, '#ff9c6b'], [30, -34, 1.15, 0.66, '#ffd139'], [68, -90, 1.3, 0.7, '#f2786b'], [5, 88, 1.5, 0.85, '#f2786b'], [-22, 62, 0.8, 0.5, '#ffd139'], [-8, -80, 1.4, 0.8, '#ff9c6b'], [20, 170, 1.7, 0.95, '#f2786b'], [48, 130, 0.95, 0.55, '#ffd139'], [-30, -150, 1.2, 0.7, '#ff9c6b'], [30, -130, 1, 0.6, '#f2786b']]) put(la, lo, mushroom(R, h, w, c));
  for (const [la, lo, h, w, c] of [[-34, 44, 0.8, 0.4, '#fff3dc'], [58, 50, 1.25, 0.5, '#ffd139'], [60, -20, 1.05, 0.46, '#f9b9b7'], [-8, 44, 0.7, 0.36, '#ffd139'], [2, -36, 0.9, 0.42, '#f9b9b7'], [20, 65, 0.95, 0.42, '#fff3dc'], [35, -75, 1, 0.45, '#fff3dc'], [-5, 130, 1, 0.45, '#ffd139'], [45, 180, 1.1, 0.46, '#fff3dc'], [-30, 100, 0.8, 0.4, '#f9b9b7'], [0, -120, 0.9, 0.42, '#ffd139'], [-50, 60, 0.7, 0.36, '#fff3dc']]) put(la, lo, flower(h, w, c, c === '#ffd139' ? '#c9573d' : '#ffd139'));
  for (let i = 0; i < 60; i++) { const d = at(Math.asin(R() * 2 - 1) * 57.3, R() * 360); stand(p, r, ground, d, mesh(new THREE.ConeGeometry(0.045, 0.2 + R() * 0.12, 4), i % 3 ? '#1f7a68' : '#8fd48a', null), { turn: R() * 6, sink: -0.06 }); }
  const b0 = body('posy', r, ground, p, { kind: 2, tones: ['#3aa07a', '#5fbd84', '#1f7a68', '#f6a49c'] }), pivot = new THREE.Group(), arm = new THREE.Group(), g = new THREE.Group(); pivot.quaternion.setFromUnitVectors(UP, axis); const s = snail(); s.scale.setScalar(0.95); g.add(s); g.position.x = r * 1.012; g.rotation.set(0, 0, -Math.PI / 2); arm.add(g); const t = join(arm); pivot.add(t); b0.spin.add(pivot); t.rotation.y = upFront(pivot, at(8, -4)); b0.tick = n => { t.rotation.y -= 0.0009 * n; }; return b0;
}

// ---- Shiver: ice, crystals, firs and a warm pool
const shard = (h, w, color, parent, o) => { const g = new THREE.Group(); mesh(facet(cyl(w * 0.86, w, h * 0.72, 6)), color, g, { y: h * 0.36 }); mesh(facet(new THREE.ConeGeometry(w * 0.86, h * 0.28, 6)), color, g, { y: h * 0.86 }); Object.assign(g.rotation, { x: o.rx ?? 0, y: o.ry ?? 0, z: o.rz ?? 0 }); g.position.set(o.x ?? 0, o.y ?? -0.08, o.z ?? 0); parent.add(g); };
function crystals(R, k) { const g = new THREE.Group(), c = ['#7fd8dc', '#b8f0ec', '#56b4cc', '#f9b9b7']; shard(1.7 * k, 0.24 * k, c[0], g, { rz: 0.06 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R() * 0.6, t = 0.28 + R() * 0.3, h = (0.6 + R() * 0.75) * k; shard(h, (0.1 + R() * 0.09) * k, c[(1 + i) % 4], g, { x: Math.cos(a) * 0.24 * k, z: Math.sin(a) * 0.24 * k, rx: Math.sin(a) * t, rz: -Math.cos(a) * t }); } return g; }
function fir() { const g = new THREE.Group(); mesh(cyl(0.05, 0.06, 0.2, 6), '#7a4430', g, { y: 0.08 }); [[0.3, 0.42, 0.34], [0.23, 0.36, 0.56], [0.15, 0.3, 0.76]].forEach(([w, h, y]) => { mesh(new THREE.ConeGeometry(w, h, 9), '#1f7a68', g, { y }); mesh(new THREE.ConeGeometry(w * 0.72, h * 0.62, 9), '#f4fbf6', g, { y: y + h * 0.215 }); }); return g; }
function igloo() { const g = new THREE.Group(); mesh(new THREE.SphereGeometry(0.46, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#f4fbf6', g, { y: -0.03 }); mesh(cyl(0.2, 0.2, 0.36, 12), '#dff3f5', g, { y: 0.06, z: 0.42, rx: Math.PI / 2 }); glow(new THREE.CircleGeometry(0.145, 14), '#ffc665', g, { y: 0.07, z: 0.603 }); return g; }
export function shiver() {
  const r = 3.2, R = rnd(12), pool = at(20, 26);
  const ground = n => { const w = noise(n.x * 2.1 + 14, n.y * 2.1 + 2, n.z * 2.1 + 9) + noise(n.x * 5, n.y * 5, n.z * 5) * 0.18, d = n.distanceTo(pool), away = soft(0.24, 0.36, d); return [soft(0.46, 0.51, w) * 0.024 * away + soft(0.62, 0.7, w) * 0.012 * away - (1 - soft(0.19, 0.25, d)) * 0.014 + 0.012 * (1 - away), lerp(0.56, w, soft(0.26, 0.34, d)), noise(n.x * 4 + 3, n.y * 4, n.z * 4 + 5), d]; };
  const p = new THREE.Group(), put = (la, lo, o, k = 1, turn = R() * 6) => stand(p, r, ground, at(la, lo), o, { k, turn });
  for (const [la, lo, k] of [[52, 30, 0.95], [38, 6, 0.7], [80, 0, 1.15], [30, -52, 0.95], [-18, 60, 0.9], [-30, -30, 0.75], [10, 110, 1.2], [40, 160, 1], [-12, -110, 1.1], [35, -140, 0.8], [-45, 140, 0.9]]) put(la, lo, crystals(R, k));
  for (const [la, lo] of [[8, -22], [15, -30], [2, -31], [62, -40], [55, -58], [-8, 14], [-15, 5], [58, 90], [15, 75], [5, 150], [-5, 170], [20, -100], [-25, 95], [28, -85], [60, -150]]) put(la, lo, fir(), 0.95 + R() * 0.4); put(28, -14, igloo(), 1, 0.4); put(-20, 175, igloo(), 1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, d = pool.clone().add(V(Math.cos(a), Math.sin(a), 0).projectOnPlane(pool).normalize().multiplyScalar(0.285)); stand(p, r, ground, d, mesh(new THREE.IcosahedronGeometry(0.09 + R() * 0.05, 0), i % 2 ? '#c9b3c9' : '#a58fb0', null), { turn: R() * 6, sink: -0.02 }); }
  for (const [x, y, s] of [[0, 0.24, 0.11], [0.08, 0.45, 0.15], [-0.03, 0.72, 0.19]]) stand(p, r, ground, pool, mesh(ball(s, 9, 7), '#ffffff', null), { sink: -y }).translateX(x);
  const b0 = body('shiver', r, ground, p, { kind: 3, tones: ['#eaf7f5', '#b9e3ea', '#3f9abb', '#74c5d6', '#2f9c98', '#ffffff'] }), flakes = new THREE.Group(), q = rnd(3); for (let i = 0; i < 130; i++) { const d = at(Math.asin(q() * 2 - 1) * 57.3, q() * 360).multiplyScalar(r * (1.22 + q() * 0.42)); glow(new THREE.OctahedronGeometry(0.018 + q() * 0.02, 0), '#f4fbff', flakes, { x: d.x, y: d.y, z: d.z }); } const f = join(flakes); b0.root.add(f); b0.tick = n => { f.rotation.y += 0.0022 * n; f.rotation.x += 0.0007 * n; }; return b0;
}

// ---- Grumble: bands of storm, a face, lightning and a balloon cabin
export function grumble() {
  const r = 4.4, R = rnd(31), eyes = [at(18, -21), at(18, 21)];
  const ground = n => { const w = n.y * 5.4 + (noise(n.x * 1.6, n.y * 2.4, n.z * 1.6 + 5) - 0.5) * 3 + 12; return [Math.sin(w * 6.28) * 0.004, w, Math.min(...eyes.map(e => n.distanceTo(e))), 0]; };
  const p = new THREE.Group(), puff = (parent, dir, k, c, out = 1.03) => { const g = new THREE.Group(); for (const [x, y, z, s] of [[0, 0.16, 0, 0.5], [0.52, 0.04, 0.08, 0.38], [-0.5, 0.06, -0.05, 0.4], [0.9, -0.04, 0, 0.25], [-0.88, -0.03, 0.05, 0.27], [0.2, 0, 0.36, 0.33], [-0.24, 0, -0.34, 0.34]]) mesh(new THREE.IcosahedronGeometry(1, 1), c, g, { x, y, z, sx: s, sy: s * 0.72, sz: s * 0.9 }); g.position.copy(dir).multiplyScalar(r * out); g.quaternion.setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, R() * 3)); g.scale.setScalar(k); parent.add(g); return g; };
  for (const [i, s] of [[0, -1], [1, 1]]) { const e = eyes[i]; stand(p, r, () => [0], e, mesh(ball(0.36, 16, 9), '#fff3dc', null), { sink: 0.02 }).scale.set(1, 0.34, 1); const look = e.clone().add(V(-s * 0.02, -0.035, 0)).normalize(); stand(p, r, () => [0], look, mesh(ball(0.17, 12, 8), '#241c48', null), { sink: -0.07 }).scale.set(1, 0.4, 1);
    const brow = new THREE.Group(); for (let j = 0; j < 5; j++) mesh(new THREE.IcosahedronGeometry(1, 2), '#b5a3e0', brow, { x: (j - 2) * 0.19, y: (j - 2) * 0.075 * s, sx: 0.25 - Math.abs(j - 2) * 0.03, sy: 0.17, sz: 0.2 }); brow.position.copy(at(26.5, s * 20)).multiplyScalar(r * 1.05); brow.lookAt(brow.position.clone().multiplyScalar(2)); p.add(brow); }
  { const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16 * 2 - 1; pts.push(at(-9 - k * k * 6 + Math.sin(i * 1.1) * 0.8, k * 17).multiplyScalar(r * 1.008)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.085, 6), '#241c48', p); }
  const b0 = body('grumble', r, ground, p, { kind: 4, tones: ['#3f3570', '#594893', '#7a69b0', '#44548f', '#2f6f86', '#4d3c7c'] }), sky = new THREE.Group(); for (const [la, lo, k, c] of [[52, 30, 1.5, 0], [58, -35, 1.3, 1], [42, 75, 1.4, 1], [-34, 40, 1.5, 0], [-30, -48, 1.6, 1], [-52, 0, 1.4, 0], [5, 80, 1.3, 0], [-5, -78, 1.35, 1], [45, -100, 1.6, 0], [20, 130, 1.7, 1], [-30, 110, 1.4, 0], [60, 170, 1.4, 1], [0, 180, 1.6, 0], [-40, -160, 1.6, 1], [20, -140, 1.5, 0]]) puff(sky, at(la, lo), k * 0.72, ['#8d7bc2', '#a99ad6'][c], 1.05);
  const clouds = join(sky); b0.spin.add(clouds);
  const bolts = [[-39, 34], [-36, -42], [38, 70], [50, -40], [14, 126]].map(([la, lo]) => { const s = new THREE.Shape(); [[0, 0], [0.24, 0], [0.1, -0.34], [0.26, -0.34], [-0.12, -1.02], [0, -0.5], [-0.16, -0.5]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false })); const d = at(la, lo); m.position.copy(d).multiplyScalar(r * 1.13); m.lookAt(d.clone().multiplyScalar(20)); m.rotateX(-0.1); m.scale.setScalar(1.15); g.add(m); b0.spin.add(g); return m; });
  const ship = new THREE.Group(); mesh(ball(0.62, 18, 14), '#f2786b', ship, { y: 1.35, sy: 1.12 }); for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.62, 0.035, 5, 24), '#fff3dc', ship, { y: 1.35, sy: 1.12, ry: i / 6 * Math.PI }); mesh(rbox(0.62, 0.34, 0.42, 0.06), '#8a5a2b', ship, { y: 0.2 }); mesh(rbox(0.72, 0.08, 0.52, 0.03), '#ffd139', ship, { y: 0.4 }); for (const x of [-0.16, 0.16]) for (const s of [-1, 1]) glow(rbox(0.16, 0.15, 0.02, 0.005), '#ffe08a', ship, { x, y: 0.21, z: s * 0.215 }); for (const x of [-0.24, 0.24]) for (const z of [-0.14, 0.14]) mesh(cyl(0.012, 0.012, 0.42, 4), C.ink, ship, { x, y: 0.6, z });
  const s = join(ship), orbit = new THREE.Group(); orbit.add(s); b0.root.add(orbit); let t = 0; b0.auto = 0; b0.faces = true;
  b0.tick = (n, still) => { t += n; clouds.rotation.y = Math.sin(t * 0.004) * 0.05; const a = still ? 0.85 : 0.85 + Math.sin(t * 0.0021) * 0.42; s.position.set(Math.sin(a) * r * 1.42, r * 0.72 + Math.sin(t * 0.02) * 0.08, Math.cos(a) * r * 1.42); s.rotation.z = Math.sin(t * 0.017) * 0.05; bolts.forEach((m, i) => { m.visible = still ? i < 2 : (t + i * 97) % 480 < 26; }); }; b0.tick(0); return b0;
}

// ---- Lasso: a butter-yellow ball with rings you can hop on
export function lasso() {
  const r = 3.3, R = rnd(44), swirl = at(-18, 24);
  const ground = n => [0, n.y * 6 + (noise(n.x * 1.3 + 2, n.y * 2, n.z * 1.3) - 0.5) * 1.1 + 12, n.distanceTo(swirl), 0];
  const p = new THREE.Group(), hut = new THREE.Group(); mesh(rbox(0.6, 0.42, 0.5, 0.06), '#fff3dc', hut, { y: 0.2 }); mesh(facet(new THREE.ConeGeometry(0.52, 0.36, 4)), '#f2786b', hut, { y: 0.58, ry: Math.PI / 4 }); glow(rbox(0.14, 0.24, 0.02, 0.005), '#ffc665', hut, { y: 0.15, z: 0.26 }); mesh(cyl(0.02, 0.02, 1.2, 5), C.ink, hut, { x: 0.45, y: 0.5 }); mesh(rbox(0.36, 0.22, 0.02, 0.008), C.cactus, hut, { x: 0.64, y: 0.98 }); stand(p, r, ground, at(64, 24), hut, { k: 1.1 });
  const b0 = body('lasso', r, ground, p, { kind: 5, tones: ['#ffd98f', '#f8b765', '#fff0c8', '#f08d62', '#ffcf6b', '#fbe3ae'] }), ring = new THREE.Group(), stones = new THREE.Group();
  for (const [a, b, c] of [[1.36, 1.44, '#f2786b'], [1.99, 2.05, '#fff3dc'], [2.12, 2.24, '#3fa796']]) { const m = new THREE.Mesh(new THREE.RingGeometry(r * a, r * b, 110, 1), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; stones.add(m); } const flat = join(stones, RING).children[0]; flat.castShadow = false; ring.add(flat);
  const rocks = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 1), cs = ['#fff0c8', '#e9a071', '#ffd139', '#f9b9b7', '#c98c86', '#fff3dc']; for (let i = 0; i < 170; i++) { const a = R() * Math.PI * 2, d = r * (1.5 + R() * 0.44), s = 0.06 + R() ** 2 * 0.17; mesh(geo, cs[(R() * 6) | 0], rocks, { x: Math.cos(a) * d, y: (R() - 0.5) * 0.12, z: Math.sin(a) * d, sx: s * 1.15, sy: s * 0.72, sz: s }); } const k = join(rocks); ring.add(k); b0.spin.add(ring); b0.tick = n => { ring.rotation.y += 0.0007 * n; }; b0.wide = 2.25; b0.auto = 0; b0.sway = 0.0005; return b0;
}

// ---- Crumb: a moon with a rocket, a suitcase and a coyote
function rocketShip() {
  const g = new THREE.Group(), prof = [[0.001, 0.42], [0.24, 0.42], [0.36, 0.62], [0.47, 1], [0.51, 1.45], [0.47, 1.95], [0.36, 2.4], [0.2, 2.76], [0.001, 2.98]], hull = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(34).map(p => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 26);
  const c = new Float32Array(hull.attributes.position.count * 3), cream = col('#fff3dc'), coral = col('#ef6f62'), y0 = hull.attributes.position; for (let i = 0; i < y0.count; i++) { const y = y0.getY(i); (y > 2.18 || (y > 0.86 && y < 1.05) ? coral : cream).toArray(c, i * 3); } hull.setAttribute('color', new THREE.BufferAttribute(c, 3)); mesh(hull, '#ffffff', g);
  mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 22), '#ffd139', g, { y: 1.62, z: 0.475 }); glow(new THREE.CircleGeometry(0.19, 20), '#bfeef0', g, { y: 1.62, z: 0.5 }); mesh(ball(0.045, 8, 6), '#ffd139', g, { y: 3.02 }); mesh(cyl(0.16, 0.26, 0.2, 14), C.ink, g, { y: 0.34 });
  const fin = new THREE.Shape(); fin.moveTo(0.3, 1.02); fin.quadraticCurveTo(0.86, 0.86, 0.9, 0.02); fin.lineTo(0.72, 0.02); fin.quadraticCurveTo(0.62, 0.42, 0.26, 0.52); const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 8 }); for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.y = Math.PI / 2 + i * Math.PI * 2 / 3; g.add(h); mesh(fg, '#2b8f7b', h, { z: -0.05 }); } return g;
}
export function crumb() {
  const r = 2.1, R = rnd(3), pits = [[20, 30, 0.3], [-14, -12, 0.36], [30, -50, 0.26], [-30, 46, 0.24], [5, 78, 0.34], [-6, -62, 0.2], [10, 170, 0.4], [45, 130, 0.3], [-35, -130, 0.34], [25, -120, 0.28], [-52, 10, 0.3], [2, 14, 0.13], [38, 8, 0.12], [-20, 120, 0.2]].map(([a, b, s]) => [at(a, b), s]);
  const ground = n => { let h = 0, near = 9; for (const [d, s] of pits) { const k = n.distanceTo(d) / s, deep = Math.min(1, s / 0.3); near = Math.min(near, k); if (k < 1.25) h += (k < 0.7 ? -0.045 : k < 1 ? lerp(-0.045, 0.026, soft(0.7, 1, k)) : 0.026 * (1 - soft(1, 1.25, k))) * deep; } return [h, noise(n.x * 3, n.y * 3 + 5, n.z * 3), near, 0]; };
  const p = new THREE.Group(), flat = () => [0]; const lug = (w, h, c, o) => { const g = new THREE.Group(); mesh(rbox(w, h, 0.24, 0.05), c, g, { y: h / 2 }); for (const x of [-w * 0.28, w * 0.28]) mesh(rbox(0.05, h + 0.02, 0.26, 0.01), '#7a4430', g, { x, y: h / 2 }); mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 10, Math.PI), '#7a4430', g, { y: h }); Object.assign(g.position, o); return g; };
  const bags = new THREE.Group(); bags.add(lug(0.62, 0.42, '#2b8f7b', { x: 0 }), lug(0.44, 0.28, '#f2786b', { x: 0.03, y: 0.45 })); stand(p, r, flat, at(68, -100), bags, { turn: 0.1, sink: 0.04 });
  const post = new THREE.Group(); mesh(cyl(0.03, 0.035, 1.05, 6), '#7a4430', post, { y: 0.5 }); mesh(rbox(0.66, 0.2, 0.05, 0.02), '#ffd139', post, { x: 0.1, y: 0.92, rz: 0.06 }); mesh(rbox(0.56, 0.18, 0.05, 0.02), '#f2786b', post, { x: -0.07, y: 0.68, rz: -0.07 }); stand(p, r, flat, at(38, -62), post, { turn: 0.5, sink: 0.05 });
  for (let i = 0; i < 26; i++) { const s = 0.04 + R() * 0.07; stand(p, r, ground, at(Math.asin(R() * 2 - 1) * 57.3, R() * 360), mesh(new THREE.IcosahedronGeometry(s, 0), i % 2 ? '#b89a90' : '#fff3dc', null), { sink: -s * 0.3, turn: R() * 5 }); }
  const b0 = body('crumb', r, ground, p, { material: CRUMB, kind: 6, fine: 20, tones: ['#ecdcc6', '#dcc6b2', '#c4a799', '#fff3dc'] }), pad = new THREE.Group(), ship = join(rocketShip(), CRUMB); stand(b0.spin, r, flat, at(70, 80), pad, { turn: -0.9, sink: 0.02 }); pad.scale.setScalar(1.05); pad.add(ship);
  const cy = coyote3d(), own = new Map(); cy.root.traverse(o => { if (!o.isMesh) return; const key = o.material.vertexColors ? 'v' : o.material.color.getHexString(); if (!own.has(key)) own.set(key, key === 'v' ? CRUMB : lit({ at: lampAt, painted: false, color: o.material.color })); o.material = own.get(key); o.castShadow = true; });
  const seat = new THREE.Group(); stand(b0.spin, r, flat, at(79, -40), seat, { sink: 0.01 }); seat.scale.setScalar(1.06); seat.add(cy.root);
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 16), new THREE.MeshBasicMaterial({ color: '#d9f4f2', transparent: true, opacity: 0.16, depthWrite: false, fog: false })), shine = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.022, 6, 14, 0.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, fog: false })); bubble.position.y = shine.position.y = 0.26; shine.position.z = 0.27; shine.rotation.z = 1.75; cy.head.add(bubble, shine);
  return Object.assign(b0, { ship, pad, cy, seat, auto: 0, only: true });
}
