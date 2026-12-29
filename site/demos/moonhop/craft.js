// The rover, the orbiter, the pad lights, engine flames, the sheet of dust under an engine, and what there is to find. All made-up designs, built from code.
import * as THREE from 'three';
import { SUN, noise, rand } from './moon.js';
import { bar, box, halo } from './props.js';
import { Part, shaded } from './suit.js';

const cyl = (a, b, h, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), ring = (r, t, n = 28) => new THREE.TorusGeometry(r, t, 8, n), ball = new THREE.SphereGeometry(1, 22, 14);
const flat = [Math.PI / 2, 0, 0], side = [0, 0, Math.PI / 2], WHITE = '#cfccc4', GREY = '#77777a', DARK = '#242428', GOLD = '#f0a03a', ORANGE = '#e8621c', STEEL = '#a9abb0';
export const WHEEL = { r: 0.43, x: 0.98, z: 1.12 };

/** One wheel, axle along x: an open mesh of springs with a tread, no tyre. */
function wheelShape() {
  const p = new Part(), r = WHEEL.r; p.add(cyl(r - 0.045, r - 0.045, 0.29, 30, true).rotateZ(Math.PI / 2), '#8b8c90').add(cyl(r - 0.06, r - 0.06, 0.29, 30, true).rotateZ(Math.PI / 2).scale(-1, 1, 1), '#4b4b50');
  for (const s of [-1, 1]) p.add(ring(r - 0.045, 0.022, 32), STEEL, { at: [s * 0.145, 0, 0], turn: [0, Math.PI / 2, 0] }).add(ring(r * 0.55, 0.016, 22), GREY, { at: [s * 0.07, 0, 0], turn: [0, Math.PI / 2, 0] });
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; for (const s of [-1, 1]) p.add(box(0.17, 0.035, 0.05, 0.008), '#c9c7c0', { at: [s * 0.07, Math.cos(a) * (r - 0.015), Math.sin(a) * (r - 0.015)], turn: [a, s * 0.45, 0] }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = a + 0.5; bar(p, [0, Math.cos(a) * 0.09, Math.sin(a) * 0.09], [0.05, Math.cos(b) * (r - 0.06), Math.sin(b) * (r - 0.06)], 0.016, ORANGE); }
  p.add(cyl(0.1, 0.1, 0.2, 18), DARK, { turn: side }).add(cyl(0.06, 0.06, 0.24, 14), STEEL, { turn: side }); return p;
}
/** Local forward is +z, the origin is between the four hubs. */
export function rover({ foil, skin }) {
  const edge = { value: new THREE.Vector4(-99, 0, 0, 0) }, paint = shaded(skin.clone(), edge), gold = shaded(foil.clone(), edge), root = new THREE.Group(), body = new THREE.Group(), P = new Part(), F = new Part(), { x: X, z: Z } = WHEEL; root.add(body);
  // two long rails bent up at the ends, a floor of slats, cross tubes
  for (const s of [-1, 1]) { bar(P, [s * 0.52, 0.12, -1.3], [s * 0.52, 0.12, 1.15], 0.04, WHITE, 10); bar(P, [s * 0.52, 0.12, 1.15], [s * 0.4, 0.34, 1.62], 0.04, WHITE, 10); bar(P, [s * 0.52, 0.12, -1.3], [s * 0.46, 0.46, -1.52], 0.035, WHITE, 10); }
  for (const z of [-1.3, -0.4, 0.45, 1.15]) bar(P, [-0.52, 0.12, z], [0.52, 0.12, z], 0.032, GREY, 8); bar(P, [-0.4, 0.34, 1.62], [0.4, 0.34, 1.62], 0.04, ORANGE, 10); bar(P, [-0.46, 0.46, -1.52], [0.46, 0.46, -1.52], 0.035, WHITE, 10);
  for (let i = 0; i < 9; i++) P.add(box(0.94, 0.02, 0.07, 0.006), '#5a5b60', { at: [0, 0.165, -0.28 + i * 0.12] });
  // seat with straps, a T handle on a post
  P.add(box(0.56, 0.09, 0.5, 0.035), '#3a3b42', { at: [0, 0.36, -0.42] }).add(box(0.56, 0.6, 0.07, 0.03), '#3a3b42', { at: [0, 0.68, -0.7], turn: [-0.16, 0, 0] }).add(box(0.58, 0.05, 0.075, 0.02), ORANGE, { at: [0, 0.86, -0.725], turn: [-0.16, 0, 0] }); for (const s of [-1, 1]) { bar(P, [s * 0.24, 0.14, -0.6], [s * 0.26, 0.36, -0.62], 0.022, GREY); bar(P, [s * 0.24, 0.14, -0.2], [s * 0.26, 0.36, -0.22], 0.022, GREY); }
  bar(P, [0, 0.15, 0.36], [0, 0.72, 0.2], 0.03, GREY, 10); bar(P, [-0.24, 0.73, 0.19], [0.24, 0.73, 0.19], 0.028, DARK, 10); P.add(box(0.34, 0.2, 0.06, 0.02), '#5d5e63', { at: [0, 0.6, 0.34], turn: [-0.5, 0, 0] }).add(box(0.12, 0.07, 0.02, 0.005), '#7fd8e8', { at: [-0.07, 0.64, 0.315], turn: [-0.5, 0, 0] });
  // batteries in foil at the back, a tool rack, a rolled sail
  F.add(box(0.84, 0.36, 0.44, 0.05), GOLD, { at: [0, 0.36, -1.08], uv: 0.8 }).add(box(0.72, 0.22, 0.34, 0.04), '#d8d8dc', { at: [0, 0.3, 0.92], uv: 0.6 }); P.add(cyl(0.075, 0.075, 0.8, 16), '#c6c3bc', { at: [0, 0.62, -1.16], turn: side }).add(cyl(0.078, 0.078, 0.06, 16), ORANGE, { at: [0.2, 0.62, -1.16], turn: side }).add(cyl(0.078, 0.078, 0.06, 16), ORANGE, { at: [-0.2, 0.62, -1.16], turn: side });
  // mast with a wide dish of thin ribs, two lamps, a whip aerial
  bar(P, [0.42, 0.3, 1.5], [0.42, 1.45, 1.42], 0.022, STEEL, 8); P.add(new THREE.SphereGeometry(0.4, 26, 8, 0, 6.283, 0, 0.8), WHITE, { at: [0.42, 1.36, 1.66], turn: [1.9, 0, 0] }); bar(P, [0.42, 1.5, 1.46], [0.42, 1.56, 1.86], 0.01, DARK); P.add(ball, ORANGE, { at: [0.42, 1.565, 1.88], size: [0.03, 0.03, 0.03] });
  for (const s of [-1, 1]) P.add(cyl(0.085, 0.06, 0.1, 18), DARK, { at: [s * 0.24, 0.4, 1.68], turn: flat }); bar(P, [-0.44, 0.46, -1.5], [-0.5, 1.75, -1.62], 0.008, DARK, 5); P.add(ball, ORANGE, { at: [-0.5, 1.76, -1.62], size: [0.028, 0.028, 0.028] });
  P.mesh(paint, body); F.mesh(gold, body); const eyes = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), new THREE.MeshBasicMaterial({ color: '#fff1d0' })); eyes.position.set(0.24, 0.4, 1.735); const eye2 = eyes.clone(); eye2.position.x = -0.24; body.add(eyes, eye2);
  // arms and mudguards follow their wheel, so they are one shape drawn four times
  const wheels = new THREE.InstancedMesh(wheelShape().mesh(paint, new THREE.Group()).geometry, paint, 4), A = new Part(); A.add(new THREE.CylinderGeometry(WHEEL.r + 0.11, WHEEL.r + 0.11, 0.36, 18, 1, true, -1.15, 2.3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), ORANGE).add(new THREE.CylinderGeometry(WHEEL.r + 0.1, WHEEL.r + 0.1, 0.36, 18, 1, true, -1.15, 2.3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(-1, 1, 1), '#8d3d14'); bar(A, [0, 0, 0], [0, WHEEL.r + 0.1, 0], 0.02, GREY);
  const guards = new THREE.InstancedMesh(A.mesh(paint, new THREE.Group()).geometry, paint, 4), armGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8).rotateX(Math.PI / 2), arms = new THREE.InstancedMesh(armGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(armGeo.attributes.position.count * 3).fill(0.42), 3)), paint, 8);
  for (const m of [wheels, guards, arms]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), fwd = new THREE.Vector3(0, 0, 1), sc = new THREE.Vector3();
  const link = (i, p0, p1) => { b.subVectors(p1, p0); const l = b.length(); arms.setMatrixAt(i, M.compose(a.addVectors(p0, p1).multiplyScalar(0.5), q.setFromUnitVectors(fwd, b.divideScalar(l)), sc.set(1, 1, l))); }, p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  return { root, body, edge, SEAT: [0, 0.43, -0.36],
    /** lift[i]: how far wheel i hangs above (+) or below its rest place; order: front left, front right, back left, back right. */
    pose({ lift, spin, steer, give = 0 }) {
      body.position.y = -give; for (let i = 0; i < 4; i++) { const sx = i % 2 ? -1 : 1, sz = i < 2 ? 1 : -1, y = lift[i], st = i < 2 ? steer : -steer * 0.5;
        wheels.setMatrixAt(i, M.compose(a.set(sx * X, y, sz * Z), q.setFromEuler(e.set(spin[i], st, 0, 'YXZ')), one)); guards.setMatrixAt(i, M.compose(a.set(sx * X, y, sz * Z), q.setFromEuler(e.set(0, st, 0)), one));
        for (let k = 0; k < 2; k++) link(i * 2 + k, p0.set(sx * 0.5, 0.12 - give - k * 0.1, sz * (Z - 0.12 + k * 0.24)), p1.set(sx * (X - 0.13), y + 0.04 - k * 0.09, sz * Z)); }
      wheels.instanceMatrix.needsUpdate = guards.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true; } };
}

/** Waits in orbit. The docking port is at the origin and looks along +z; the rest lies behind it. */
export function orbiter({ foil, skin }) {
  const root = new THREE.Group(), P = new Part(), F = new Part(), long = [Math.PI / 2, 0, 0];
  // port, neck, round shoulder, drum with windows and handrails
  P.add(ring(0.42, 0.05, 34), '#e4e2dc', { at: [0, 0, -0.02] }).add(cyl(0.42, 0.5, 0.7, 30), GREY, { at: [0, 0, -0.38], turn: long }).add(cyl(0.34, 0.34, 0.02, 28), '#17171a', { at: [0, 0, -0.03], turn: long });
  P.add(box(0.5, 0.035, 0.012, 0.003), WHITE, { at: [0, 0, -0.012] }).add(box(0.035, 0.5, 0.012, 0.003), WHITE, { at: [0, 0, -0.012] }).add(ball, WHITE, { at: [0, 0, -1.55], size: [1.32, 1.32, 0.85] }).add(cyl(1.32, 1.32, 3.1, 40), WHITE, { at: [0, 0, -3.1], turn: long, uv: 2 }).add(cyl(1.335, 1.335, 0.16, 40), ORANGE, { at: [0, 0, -1.95], turn: long }).add(cyl(1.335, 1.335, 0.05, 40), DARK, { at: [0, 0, -4.4], turn: long });
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; P.add(cyl(0.17, 0.17, 0.06, 20), GREY, { at: [Math.sin(a) * 1.32, Math.cos(a) * 1.32, -2.7], turn: [0, 0, -a] }).add(cyl(0.125, 0.125, 0.07, 20), '#14161c', { at: [Math.sin(a) * 1.325, Math.cos(a) * 1.325, -2.7], turn: [0, 0, -a] }); }
  for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39; bar(P, [Math.sin(a) * 1.4, Math.cos(a) * 1.4, -3.3], [Math.sin(a) * 1.4, Math.cos(a) * 1.4, -4.3], 0.018, i % 2 ? ORANGE : STEEL); }
  // service half in foil, tanks, the big bell
  F.add(cyl(1.18, 1.18, 1.9, 12), GOLD, { at: [0, 0, -5.45], turn: long, uv: [8, 2] }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; F.add(ball, i % 2 ? '#d98a2e' : '#d8d8dc', { at: [Math.sin(a) * 1.05, Math.cos(a) * 1.05, -5.6], size: [0.42, 0.42, 0.62] }); }
  P.add(cyl(1.24, 1.24, 0.1, 40), GREY, { at: [0, 0, -4.52], turn: long }).add(cyl(0.95, 1.18, 0.4, 24), DARK, { at: [0, 0, -6.55], turn: [-Math.PI / 2, 0, 0] }).add(cyl(0.3, 0.86, 1.2, 32, true), '#47454a', { at: [0, 0, -7.25], turn: long }).add(ring(0.86, 0.03, 36), '#6a6460', { at: [0, 0, -7.85] });
  // two round sun panels like fans, twelve blades each
  for (const s of [-1, 1]) { bar(P, [s * 1.1, 0, -4.9], [s * 2.2, 0, -4.9], 0.06, STEEL, 12); P.add(cyl(0.26, 0.26, 0.16, 20), DARK, { at: [s * 4.1, 0, -4.9], turn: long }).add(ring(1.92, 0.03, 44), STEEL, { at: [s * 4.1, 0, -4.9] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, g = new THREE.BufferGeometry(), w = 0.235, v = [], put = (x, y, z) => v.push(x, y, z); for (const f of [1, -1]) { const A = [-0.06, 0.28], B = [0.06, 0.28], C = [w * 1.9, 1.86], D = [-w * 1.9, 1.86], z = f * 0.014; for (const [x, y] of f > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) put(x, y, z); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); P.add(g, i % 2 ? '#22355f' : '#1b2a4d', { at: [s * 4.1, 0, -4.9], turn: [0, 0, a] }); bar(P, [s * 4.1, 0, -4.88], [s * 4.1 + Math.sin(a + 0.26) * 1.9, Math.cos(a + 0.26) * 1.9, -4.88], 0.014, '#9a9ca4'); } }
  // dish on an arm, thruster blocks
  bar(P, [0, 1.2, -4.6], [0, 2.3, -4.9], 0.04, STEEL, 10); P.add(new THREE.SphereGeometry(0.75, 30, 10, 0, 6.283, 0, 0.9), WHITE, { at: [0, 2.0, -4.6], turn: [0.7, 0, 0] }); bar(P, [0, 2.35, -4.75], [0, 3.0, -4.2], 0.014, DARK);
  for (let i = 0; i < 4; i++) { const a = i * 1.571; P.add(box(0.26, 0.2, 0.4, 0.04), '#b9b6ae', { at: [Math.sin(a) * 1.36, Math.cos(a) * 1.36, -2.2], turn: [0, 0, -a] }); for (const z of [-1, 1]) P.add(cyl(0.03, 0.07, 0.12, 10), DARK, { at: [Math.sin(a) * 1.4, Math.cos(a) * 1.4, -2.2 + z * 0.25], turn: [z * Math.PI / 2, 0, 0] }); }
  P.mesh(skin, root); F.mesh(foil, root); const lamp = new THREE.MeshBasicMaterial({ color: '#ffb45a' }), geo = new THREE.SphereGeometry(0.035, 10, 8), dots = new THREE.InstancedMesh(geo, lamp, 12), M = new THREE.Matrix4(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; dots.setMatrixAt(i, M.makeTranslation(Math.sin(a) * 0.52, Math.cos(a) * 0.52, -0.08)); } dots.frustumCulled = false; root.add(dots);
  const glow = halo('#ffb45a', 1.7); glow.position.z = 0.1; root.add(glow); return { root, lamp, glow };
}

/** Four low lamps on stakes around the flat place to land. */
export function padLights(moon, pad, { skin }) {
  const root = new THREE.Group(), P = new Part(), lights = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = pad.x + Math.sin(a) * pad.r, s = pad.s + Math.cos(a) * pad.r, y = moon.height(x, s); P.add(cyl(0.02, 0.03, 0.5, 8), STEEL, { at: [x, y + 0.24, -s] }).add(cyl(0.16, 0.2, 0.05, 14), ORANGE, { at: [x, y + 0.03, -s] }).add(cyl(0.07, 0.07, 0.11, 14), DARK, { at: [x, y + 0.53, -s] }); const h = halo('#ffc46a', 1); h.position.set(x, y + 0.62, -s); root.add(h); lights.push(h); }
  P.mesh(skin, root); return { root, blink(t, eye) { lights.forEach((h, i) => { const d = h.position.distanceTo(eye), k = 0.5 + 0.5 * Math.sin(t * 0.1 - i * 1.57); h.scale.setScalar((0.7 + 0.7 * k * k) * Math.max(1, d / 14)); }); } };
}

const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec2 vU; varying float vF; void main(){ float k = vU.y; vec3 c = mix(vec3(0.35, 0.55, 1.0), vec3(1.0, 0.86, 0.66), k * k); gl_FragColor = vec4(c * (k * k * 0.75 + pow(k, 9.0) * 1.6) * smoothstep(0.0, 0.7, vF), 1.0); }' });
/** What an engine shows without air: a short bright core and a faint wide fan. Points down, top at the origin. scale.y is the power. */
export function flame(r, l) { const o = new THREE.Group(), a = new THREE.Mesh(cyl(r * 0.45, r * 1.5, l, 20, true).translate(0, -l / 2, 0), flameMat), b = new THREE.Mesh(cyl(r * 0.34, r * 0.08, l * 0.55, 16, true).translate(0, -l * 0.275, 0), flameMat); a.renderOrder = b.renderOrder = 4; o.add(a, b); o.visible = false; return o; }

/** Dust under an engine: it leaves along the ground in straight streaks, low and flat, because no air slows or lifts it. */
export function sheet() {
  const n = 72, rows = 7, P = [], uv = [], id = []; for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, k = j / (rows - 1), r = 0.7 + k * k * 15; P.push(Math.cos(a) * r, 0.05 + r * 0.055 * (1 + Math.sin(a * 5) * 0.2), Math.sin(a) * r); uv.push(i / n, k); if (i < n && j) { const o = j * (n + 1) + i; id.push(o, o - n - 1, o + 1, o + 1, o - n - 1, o - n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
  const u = { power: { value: 0 }, time: { value: 0 }, tile: { value: null } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `
    varying vec2 vU; varying vec3 vP; uniform float power, time; uniform sampler2D tile; void main(){ float r = length(vP.xz), a = vU.x; float s = texture2D(tile, vec2(a * 3.0, r * 0.022 - time * 0.022)).b, q = texture2D(tile, vec2(a * 7.0 + 0.3, r * 0.05 - time * 0.055)).b; float k = smoothstep(0.42, 0.66, s * 0.6 + q * 0.42) * 0.8 + 0.2;
      k *= smoothstep(0.7, 2.0, r) * smoothstep(1.0, 0.25, vU.y) * power; float sun = 0.62 + 0.38 * dot(normalize(vP.xz), vec2(${SUN[0].toFixed(3)}, ${SUN[2].toFixed(3)})); gl_FragColor = vec4(vec3(0.62, 0.595, 0.56) * sun, clamp(k * 0.85, 0.0, 0.9));
      #include <colorspace_fragment>
    }` })); m.renderOrder = 3; m.frustumCulled = false; m.visible = false; return { mesh: m, u };
}

// ---- what there is to find. Each is { root, glow } with its foot at the origin ----
/** A block of bright, coarse rock, half sunk, with splinters round it. */
export function paleRock() {
  const root = new THREE.Group(), P = new Part(), R = rand(404), v = new THREE.Vector3(); const lump = (r, x, z, y, seed) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, cuts = Array.from({ length: 12 }, () => [new THREE.Vector3(R() * 2 - 1, R() * 1.8 - 0.7, R() * 2 - 1).normalize(), 0.6 + R() * 0.32]); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let q = 1; for (const [n, d] of cuts) { const k = v.dot(n); if (k > 0.05) q = Math.min(q, d / k); } q *= 1 + noise(v.x * 5 + seed, v.y * 5 + v.z * 4) * 0.04; p.setXYZ(i, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); P.add(g, R() < 0.5 ? '#f4f1ea' : '#e9e6de', { at: [x, y, z], size: [r, r * 0.82, r * 0.9], turn: [R(), R() * 6, R() * 0.6] }); };
  lump(0.62, 0, 0, 0.3, 1); lump(0.3, 0.72, 0.25, 0.12, 2); lump(0.2, -0.6, 0.42, 0.08, 3); for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = 0.7 + R() * 0.8; lump(0.05 + R() * 0.07, Math.cos(a) * d, Math.sin(a) * d, 0.03, 5 + i); }
  P.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 90, specular: '#6a6a66' }), root); const glow = halo('#fff2d8', 2); glow.position.y = 0.7; root.add(glow); return { root, glow, tint: '#fff2d8' };
}
/** A patch of orange soil that follows the ground, and beads of glass lying in it. */
export function orangeGlass(moon, x, s) {
  const root = new THREE.Group(), n = 30, size = 3.4, P = [], C = [], id = [], y0 = moon.height(x, s); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 2 * size, b = (j / n - 0.5) * 2 * size, r = Math.hypot(a, b) / size + noise(a * 0.9 + 4, b * 0.9) * 0.3 + noise(a * 2.6, b * 2.6) * 0.12; P.push(a, moon.height(x + a, s - b) - y0 + 0.02, b); const k = Math.max(0, Math.min(1, (0.8 - r) * 2.6)), d = 0.75 + noise(a * 5, b * 5) * 0.3; C.push(0.5 * d, 0.155 * d, 0.026 * d, k * 0.93); if (i < n && j < n) { const o = j * (n + 1) + i; id.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(id); g.computeVertexNormals(); const soil = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, shininess: 30, specular: '#5a2a10' })); soil.receiveShadow = true; soil.renderOrder = 2; root.add(soil);
  const R = rand(17), beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhongMaterial({ color: '#ff7a1c', emissive: '#a83200', emissiveIntensity: 0.55, shininess: 160, specular: '#ffd9a0' }), 90), M = new THREE.Matrix4(); for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = Math.pow(R(), 0.7) * 2.1, bx = Math.cos(a) * d, bz = Math.sin(a) * d, r = 0.025 + R() * R() * 0.085; beads.setMatrixAt(i, M.makeScale(r, r, r).setPosition(bx, moon.height(x + bx, s - bz) - y0 + r * 0.6, bz)); } beads.castShadow = true; beads.frustumCulled = false; root.add(beads);
  const glow = halo('#ff9a4a', 2); glow.position.y = 0.6; root.add(glow); return { root, glow, tint: '#ff9a4a' };
}
