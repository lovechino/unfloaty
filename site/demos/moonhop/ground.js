// Everything made of Moon dust and rock: one mesh of nested grids that follows the player, boulders, pebbles, footprints, thrown grains.
// They share one light model (GLSL below): a hard sun, the way lunar soil shines back toward the sun, a trace of blue earthshine, lamp and samples.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIG_R, EARTH, FAR, FRAME, NEAR, SUN, clamp, noise, rand } from './moon.js';

/** Lamp and ice light cost time in every pixel, so each material has a second version with them, used only when one is near. */
const both = []; const lamps = m => { m.defines = {}; both.push(m); return m; };
let lit = false; export function localLight(on) { if (on === lit) return; lit = on; for (const m of both) { if (on) m.defines.LAMPS = ''; else delete m.defines.LAMPS; m.needsUpdate = true; } }
const v2 = (a, b) => new THREE.Vector2(a, b), v3 = a => new THREE.Vector3(...a);
/** Uniforms shared by all of it. */
export const U = {
  uSun: { value: v3(SUN) }, uEarth: { value: v3(EARTH) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uTile: { value: null }, uMap: { value: null }, uNearH: { value: null }, uFarH: { value: null }, uNearN: { value: null }, uFarN: { value: null },
  uC: { value: v2(0, 0) }, uEye: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector4() }, uLampD: { value: new THREE.Vector3(0, 0, -1) }, uGlow: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uFoot: { value: new THREE.Vector4() }, uPool: { value: 0 }, uFine: { value: 1 },
};
const BEND = `vec3 bend(vec3 p){ vec2 d = p.xz - uEye.xz; p.y -= dot(d, d) * ${(0.5 / BIG_R).toExponential(4)}; return p; }`;
const LIGHT = /* glsl */`
uniform vec3 uSun, uEarth, uEye, uLampD; uniform vec4 uLamp, uFoot, uGlow[3]; uniform float uPool; uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM; uniform sampler2D uTile;
float sunMap(vec3 p, vec3 n){ vec4 c = uShadowM * vec4(p + n * 0.015, 1.0); c.xyz /= c.w; if (min(c.x, c.y) < 0.002 || max(c.x, c.y) > 0.998 || c.z > 1.0) return 1.0; c.z -= 0.0004; return texture(uShadow, c.xyz); }
// a = albedo, lit = how much of the sun gets here (0..1)
vec3 moonlight(vec3 p, vec3 n, float a, float lit, vec3 tint){
  vec3 v = normalize(uEye - p); float mu0 = dot(n, uSun), mu = max(dot(n, v), 0.03), g = dot(uSun, v);
  float s = max(mu0, 0.0), ls = s / (s + mu + 0.02), q = 0.5 + 0.5 * g, q4 = q * q * q * q, back = 1.0 + 0.45 * q4 * q4 * q * q + 0.08 * g; // brighter when the sun is behind you
  vec3 c = tint * vec3(1.0, 0.965, 0.915) * (mix(s * 0.85, ls, 0.66) * back * lit * smoothstep(-0.01, 0.04, mu0));
  c += tint * vec3(0.30, 0.45, 0.8) * (0.012 + 0.016 * max(dot(n, uEarth) + 0.15, 0.0)); // earthshine
  c += tint * vec3(0.010, 0.009, 0.008); // light thrown back by the bright ground around
  c += tint * vec3(1.0, 0.95, 0.87) * (0.015 * clamp(0.75 - n.y * 0.75, 0.0, 1.0) * (0.55 + 0.45 * n.x + 0.35 * n.z)); // and by sunlit dust onto upright rock
#ifdef LAMPS
  if (uLamp.w > 0.0) { vec3 d = uLamp.xyz - p; float l = length(d); d /= l; float k = smoothstep(0.72, 0.97, dot(-d, uLampD)); c += tint * vec3(1.0, 0.93, 0.78) * (uLamp.w * k * max(dot(n, d) + 0.12, 0.0) * 4.6 / (1.0 + l * l * 0.07)); }
  for (int i = 0; i < 3; i++) if (uGlow[i].w > 0.0) { vec3 d = uGlow[i].xyz - p; float l2 = dot(d, d); if (l2 < 90.0) c += tint * vec3(0.16, 0.78, 1.0) * (uGlow[i].w * max(dot(n, d) / sqrt(l2) * 0.8 + 0.2, 0.0) * 2.6 / (0.35 + l2) * (1.0 - l2 / 90.0)); }
#endif
  return c * a * 5.5; }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** A repeating square of dust seen under this sun: red and green lean, blue brightness, alpha how much is not in its own tiny shadows. */
export function dustTile(size = 512) {
  const R = rand(11), n = size, H = new Float32Array(n * n), M = n - 1, wrap = (x, y) => ((y & M) * n + (x & M));
  for (const [f, a] of [[8, 1.5], [16, 1.2], [32, 0.95], [64, 0.8], [128, 0.65]]) { const l = Float32Array.from({ length: f * f }, () => R() - 0.5), k = n / f; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / k, Y = y / k, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => l[(b % f) * f + a % f]; H[y * n + x] += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); } }
  for (let i = 0; i < 170; i++) { const r = 2.6 * Math.pow(1 - R() * 0.99, -0.55), k = 0.2 + R() * 0.55, cx = R() * n, cy = R() * n, m = Math.ceil(r * 2.4); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / r; if (d < 2.4) H[wrap(cx + x | 0, cy + y | 0)] += k * r * (d < 1 ? 0.5 * Math.pow(d, 2.2) - 0.4 : 0.1 * (1 / (d * d * d) - 0.07)); } }
  const Br = new Float32Array(n * n); for (let i = 0; i < 1100; i++) { const r = 0.8 * Math.pow(1 - R() * 0.99, -0.45), cx = R() * n, cy = R() * n, m = Math.ceil(r), b = R() * 0.35 - 0.08; for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / r; if (d < 1) { const o = wrap(cx + x | 0, cy + y | 0); H[o] += r * 1.1 * Math.sqrt(1 - d * d); Br[o] = b; } } }
  for (let i = 0; i < n * n; i++) { H[i] += (R() - 0.5) * 0.6; Br[i] += (R() - 0.5) * 0.12; }
  const S = new Float32Array(n * n).fill(-1e9), drop = 0.2035; for (let k = 0, x = n - 1; k < n * 1.4; k++, x = (x - 1) & M) for (let y = 0; y < n; y++) S[y * n + x] = Math.max(S[y * n + ((x + 1) & M)], H[y * n + ((x + 1) & M)]) - drop;
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, gx = (H[wrap(x + 1, y)] - H[wrap(x - 1, y)]) * 0.5, gy = (H[wrap(x, y + 1)] - H[wrap(x, y - 1)]) * 0.5, l = 1 / Math.sqrt(1 + gx * gx + gy * gy); d[o * 4] = 127.5 - gx * l * 127; d[o * 4 + 1] = 127.5 - gy * l * 127; d[o * 4 + 2] = clamp(0.5 + Br[o] + H[o] * 0.012, 0, 1) * 255; d[o * 4 + 3] = clamp(1 - (S[o] - H[o]) * 1.4, 0, 1) * 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const floats = (H, G) => { const t = new THREE.DataTexture(H, G.w, G.h, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const leans = (d, G) => { const t = new THREE.DataTexture(d, G.w, G.h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; };

/** Seven grids inside each other, 0.25 m to 16 m between points, joined without gaps and drawn in one call. */
export function terrain(moon) {
  U.uNearH.value = floats(moon.near, NEAR); U.uFarH.value = floats(moon.far, FAR); U.uNearN.value = leans(moon.nearN, NEAR); U.uFarN.value = leans(moon.farN, FAR); U.uTile.value ??= dustTile();
  const pos = [], idx = [], E = 36; for (let l = 0; l < 7; l++) { const id = new Map(), cell = 0.25 * 2 ** l, hole = l ? E / 2 : 0, at = (x, z) => { const k = x * 1000 + z; if (!id.has(k)) { id.set(k, pos.length / 3); pos.push(x, z, l && Math.max(Math.abs(x), Math.abs(z)) === hole ? -cell : cell); } return id.get(k); }; for (let z = -E; z < E; z++) for (let x = -E; x < E; x++) { if (l && x >= -hole && x < hole && z >= -hole && z < hole) continue; const a = at(x, z), b = at(x + 1, z), c = at(x, z + 1), d = at(x + 1, z + 1); if ((x + z) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = lamps(new THREE.ShaderMaterial({ uniforms: U, vertexShader: /* glsl */`
    precision highp float; precision highp sampler2D; uniform sampler2D uNearH, uFarH; uniform vec2 uC; uniform vec3 uEye; uniform sampler2D uMap; varying vec3 vP, vTone; ${BEND}
    float four(sampler2D t, vec2 q, ivec2 m){ vec2 e = vec2(m - 1); q = e - abs(e - mod(q, 2.0 * e)); ivec2 i = clamp(ivec2(floor(q)), ivec2(0), m - 2); vec2 f = clamp(q - vec2(i), 0.0, 1.0); return mix(mix(texelFetch(t, i, 0).r, texelFetch(t, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(t, i + ivec2(0, 1), 0).r, texelFetch(t, i + ivec2(1, 1), 0).r, f.x), f.y); }
    float height(vec2 p){ vec2 q = (p - vec2(${NEAR.x}.0, ${NEAR.z}.0)) * 4.0; if (all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(${NEAR.w - 1}.0, ${NEAR.h - 1}.0)))) return four(uNearH, q, ivec2(${NEAR.w}, ${NEAR.h})); return four(uFarH, p - vec2(${FAR.x}.0, ${FAR.z}.0), ivec2(${FAR.w}, ${FAR.h})); }
    void main(){ float c = abs(position.z); vec2 g = position.xy, o = floor(uC / (2.0 * c)) * 2.0 * c, p = o + g * c;
      if (position.z < 0.0) p += floor(uC / c) * c - o; // the hole follows the finer grid inside it
      else { float a = smoothstep(0.72, 0.95, max(abs(p.x - uC.x), abs(p.y - uC.y)) / (c * ${E}.0)); p -= mod(g, 2.0) * c * a; }
      vP = vec3(p.x, height(p), p.y); vec2 r = vec2(p.x, -p.y), mp = vec2(${FRAME.C0} + (r.y * ${FRAME.FX.toFixed(6)} - r.x * ${FRAME.FR.toFixed(6)}) / ${FRAME.CELL.toFixed(6)}, ${FRAME.R0} + (r.y * ${FRAME.FR.toFixed(6)} + r.x * ${FRAME.FX.toFixed(6)}) / ${FRAME.CELL.toFixed(6)}) / ${FRAME.MAP}.0; vTone = mix(vec3(1.0), pow(textureLod(uMap, vec2(mp.x, 1.0 - mp.y), max(0.0, log2(c))).rgb / vec3(0.66, 0.63, 0.59), vec3(1.7)), 0.8); gl_Position = projectionMatrix * viewMatrix * vec4(bend(vP), 1.0); }`, fragmentShader: /* glsl */`
    precision highp float; varying vec3 vP, vTone; uniform sampler2D uNearN, uFarN; uniform float uFine; ${LIGHT}
    void main(){
      vec2 q = (vP.xz - vec2(${NEAR.x}.0, ${NEAR.z}.0) + 0.125) / vec2(${NEAR.w / 4}.0, ${NEAR.h / 4}.0), e = min(q, 1.0 - q) * vec2(${NEAR.w / 4}.0, ${NEAR.h / 4}.0); float inn = clamp(min(e.x, e.y) * 0.25, 0.0, 1.0), dist = distance(vP, uEye);
      vec4 m = inn > 0.999 ? texture2D(uNearN, q) : mix(texture2D(uFarN, (vP.xz - vec2(${FAR.x}.0, ${FAR.z}.0) + 0.5) / ${FAR.w}.0), texture2D(uNearN, q), inn);
      vec2 l = m.xy * 2.0 - 1.0; float steep = smoothstep(0.25, 0.6, length(l)) * inn; if (steep > 0.0) { vec2 wl = textureLod(uNearN, q, 3.0).xy * 2.0 - 1.0; l = mix(l, wl * min(length(l) / max(length(wl), 0.05), 2.5), steep * 0.85 * step(length(wl), 0.96)); } // tall faces: calmer lean, or every column of the grid shows
      float up = sqrt(max(1.0 - dot(l, l), 0.02)); vec3 n = vec3(l.x, up, l.y);
      float lit = smoothstep(0.018, -0.018, m.a * 2.0 - 0.5);
      vec2 u = up > 0.5 ? vP.xz : abs(l.x) > abs(l.y) ? vP.zy : vP.xy; // steep rock is read from the side
      vec4 a = dist < 60.0 ? texture2D(uTile, u * 0.55) : vec4(0.498, 0.498, 0.5, 1.0), b = texture2D(uTile, u * 0.093 + 0.37), c = dist > 22.0 ? texture2D(uTile, u * 0.0137 + 0.71) : vec4(0.498);
      float k = up > 0.5 ? 1.0 : 1.7, f = smoothstep(60.0, 8.0, dist) * uFine; vec2 d = (a.xy - 0.498) * 0.75 * k * f + (b.xy - 0.498) * 0.5 * k + (c.xy - 0.498) * 0.42 * smoothstep(22.0, 45.0, dist);
      n = normalize(n + (up > 0.5 ? vec3(d.x, 0.0, d.y) : vec3(d.x, d.y, d.x) * 0.8));
      float way = -vP.z; if (way > 13.0 && way < 68.0) lit *= smoothstep(-0.25, 0.25, vP.y - (0.18 + way * 0.008) + 1.0 + (b.b - 0.5) * 2.0 + (texture2D(uTile, vP.xz * 0.021).x - 0.498) * 3.0); // deep in a crack it is dark: the grid is too coarse for the broken walls that block a sun this low
      float k2 = smoothstep(0.55, 0.2, dot(vec3(l.x, up, l.y), uSun)); // the tiny shadows are drawn for flat ground, slopes that face the sun have less
      lit *= mix(1.0, a.a, 0.75 * f * k2) * mix(1.0, b.a, 0.5 * k2);
      float alb = 0.125 * (0.72 + 0.7 * m.b) * (0.62 + 0.42 * a.b * f + 0.21 * (1.0 - f) + 0.36 * b.b);
      vec3 col = moonlight(vP, n, alb, lit > 0.001 ? lit * sunMap(vP, vec3(l.x, up, l.y)) : 0.0, vTone);
      if (uPool > 0.0) { float h = distance(vP.xz, uFoot.xz); col *= 1.0 - 0.55 * smoothstep(uFoot.w, uFoot.w * 0.35, h) * step(vP.y, uFoot.y + 0.4); }
      gl_FragColor = vec4(col, 1.0); ${END} }` }));
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 1; return o; // after the things that stand on it, so hidden ground costs nothing
}

const ROCK_V = /* glsl */`
  precision highp float; varying vec3 vP, vN; varying float vLit; uniform vec3 uEye; attribute vec4 aShade; ${BEND}
  void main(){ mat4 w = modelMatrix; 
  #ifdef USE_INSTANCING
    w = w * instanceMatrix;
  #endif
    vec4 p = w * vec4(position, 1.0); vP = p.xyz; mat3 k = mat3(w); vN = normalize(k * (normal / vec3(dot(k[0], k[0]), dot(k[1], k[1]), dot(k[2], k[2]))));
    vLit = p.y - (aShade.x + dot(p.xz - aShade.yz, vec2(${(SUN[0] / Math.cos(Math.asin(SUN[1])) * Math.tan(Math.asin(SUN[1]))).toFixed(5)}, ${(SUN[2] / Math.cos(Math.asin(SUN[1])) * Math.tan(Math.asin(SUN[1]))).toFixed(5)}))); gl_Position = projectionMatrix * viewMatrix * vec4(bend(p.xyz), 1.0); }`;
const ROCK_F = /* glsl */`
  precision highp float; varying vec3 vP, vN; varying float vLit; uniform float uFine; ${LIGHT}
  void main(){ vec3 n = normalize(vN), w = abs(n); vec2 u = w.y > max(w.x, w.z) ? vP.xz : w.x > w.z ? vP.zy : vP.xy; vec4 a = texture2D(uTile, u * 0.7), b = texture2D(uTile, u * 0.11 + 0.2); vec2 d = (a.xy - 0.498) * 0.9 * uFine + (b.xy - 0.498) * 0.9;
    vec3 g = normalize(n + (w.y > max(w.x, w.z) ? vec3(d.x, 0.0, d.y) : w.x > w.z ? vec3(0.0, d.y, d.x) : vec3(d.x, d.y, 0.0)));
    float lit = smoothstep(-0.04, 0.04, vLit) * mix(1.0, a.a, 0.35); gl_FragColor = vec4(moonlight(vP, g, 0.15 * (0.72 + 0.3 * a.b + 0.3 * b.b), lit * sunMap(vP, n), vec3(1.02, 1.0, 0.97)), 1.0); ${END} }`;
export const rockMat = () => lamps(new THREE.ShaderMaterial({ uniforms: U, vertexShader: ROCK_V, fragmentShader: ROCK_F }));
/** Broken rock: a ball cut by random flat planes, corners slightly worn. box = true starts from a box, for slabs. */
export function rockShape(seed, detail, box = false) {
  const R = rand(seed * 131 + 7), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3(), cuts = []; if (box) for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const s of [1, -1]) cuts.push([new THREE.Vector3(...a).multiplyScalar(s).add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(a[1] && s > 0 ? 0.04 : 0.3)).normalize(), 0.92 + R() * 0.12]);
  for (let i = 0; i < (box ? 7 : 11); i++) cuts.push([new THREE.Vector3(R() * 2 - 1, R() * 1.6 - 0.6, R() * 2 - 1).normalize(), box ? 1.12 + R() * 0.3 : 0.66 + R() * 0.3]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = box ? 1.8 : 1.02; for (const [n, d] of cuts) { const k = v.dot(n); if (k > 0.05) { const q = d / k; r = Math.min(r, q); } } r *= 1 + noise(v.x * 2.6 + seed * 9, v.y * 2.6 + v.z * 3.1) * 0.05 + noise(v.x * 7 + v.z * 5, v.y * 7 + seed) * 0.022; p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals(); const flat = g.attributes.normal.clone(), soft = mergeVertices(g.clone().deleteAttribute('normal'), 1e-4); soft.computeVertexNormals(); const id = soft.index; for (let i = 0; i < p.count; i++) { const j = id.getX(i), sn = soft.attributes.normal; v.set(flat.getX(i) * 0.65 + sn.getX(j) * 0.35, flat.getY(i) * 0.65 + sn.getY(j) * 0.35, flat.getZ(i) * 0.65 + sn.getZ(j) * 0.35).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Boulders and slabs. Those near the player are drawn finer and cast real shadows; the rest only use the shadows worked out at the start. */
export function rocks(scene, moon) {
  const mat = rockMat(), kinds = 3, all = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const place = (list, box) => { for (const r of list) { q.setFromEuler(e.set(box ? 0 : r.tilt, r.turn, box ? 0 : r.tilt * 0.7)); all.push({ x: r.x, s: r.s, set: box ? 1 : 0, kind: r.kind, m: new THREE.Matrix4().compose(P.set(r.x, r.y, -r.s), q, S.set(box ? r.w : r.r, box ? r.h : r.r * r.sy, box ? r.d : r.r)), a: [moon.shadow(r.x + (box ? 0.2 : r.r * 0.9), r.s, false) - 0.12, r.x + (box ? 0.2 : r.r * 0.9), -r.s, 0], big: box ? 9 : r.r }); } };
  place(moon.rocks, false); place(moon.slabs, true);
  const make = (geo, n, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); m.geometry.setAttribute('aShade', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m.frustumCulled = false; m.castShadow = cast; m.count = 0; scene.add(m); return m; };
  const near = [], far = []; for (const box of [0, 1]) for (let k = 0; k < kinds; k++) { near.push(make(rockShape(k + 1 + box * 5, box ? 4 : 3, !!box), 80, true)); far.push(make(rockShape(k + 1 + box * 5, 2, !!box), 200, false)); }
  let lx = 1e9, ls = 1e9; const put = (m, r) => { const i = m.count; if (i >= m.instanceMatrix.count) return; m.count = i + 1; m.setMatrixAt(i, r.m); m.geometry.attributes.aShade.setXYZW(i, ...r.a); };
  return { mat, update(x, s) { if (Math.hypot(x - lx, s - ls) < 2.5) return; lx = x; ls = s; for (const m of [...near, ...far]) m.count = 0; for (const r of all) { const d = Math.hypot(r.x - x, (r.s - s - 5) * 0.8); if (d < (r.big < 0.55 ? 9 : 16.5)) put(near[r.set * kinds + r.kind], r); else if (d < 34 + r.big * 80) put(far[r.set * kinds + r.kind], r); } for (const m of [...near, ...far]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aShade.needsUpdate = true; } } };
}

/** A small lump with 36 faces, none alike. */
function chip() { const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.3 * noise(x * 3.1 + 5, y * 3.1 + z * 4.7); p.setXYZ(i, x * k * 1.15 + y * 0.18, y * k * 0.8, z * k * 0.9 + x * 0.2); } g.computeVertexNormals(); return g; }
/** Loose stones around the player, always the same ones in the same place. */
export function pebbles(scene, moon) {
  const n = 460, near = 16, m = new THREE.InstancedMesh(chip(), rockMat(), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); m.geometry.setAttribute('aShade', A); m.frustumCulled = false; m.castShadow = true; scene.add(m); let was = '';
  return { update(x, s) { const cx = Math.round(x), cs = Math.round(s), k = cx + ',' + cs; if (k === was) return; was = k; let i = 0; for (let b = cs - near + 6; b <= cs + near + 6; b++) for (let a = cx - near; a <= cx + near && i < n; a++) { const h = Math.imul(a * 374761393 + b * 668265263, 1274126177) >>> 0, r = rand(h); if (r() > 0.36 + noise(a * 0.13, b * 0.13) * 0.42) continue; const px = a + r(), ps = b + r(), d = Math.hypot(px - x, ps - s - 6) / near; if (d > 1) continue; const size = 0.022 * Math.min(5.5, Math.pow(1 - r() * 0.985, -0.55)) * Math.min(1, (1 - d) * 5), y = moon.height(px, ps); q.setFromEuler(e.set(r() * 3, r() * 6, r() * 3)); m.setMatrixAt(i, M.compose(P.set(px, y + size * 0.3, -ps), q, S.set(size, size * (0.6 + r() * 0.4), size * (0.8 + r() * 0.4)))); A.setXYZW(i, moon.shadow(px, ps) - 0.03, px, -ps, 0); i++; } m.count = i; m.instanceMatrix.needsUpdate = true; A.needsUpdate = true; } };
}

/** Boot prints that stay: a ring of 420, the oldest go first. */
export function prints(scene, moon) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808000'; g.fillRect(0, 0, 64, 128); // red: height, blue: how much of it is print
  g.filter = 'blur(2.5px)'; g.fillStyle = '#d080ff'; g.beginPath(); g.ellipse(32, 40, 25, 36, 0, 0, 7); g.ellipse(32, 94, 20, 28, 0, 0, 7); g.fill(); g.filter = 'blur(1px)'; g.fillStyle = '#4080ff'; g.beginPath(); g.ellipse(32, 40, 18, 29, 0, 0, 7); g.ellipse(32, 94, 14, 21, 0, 0, 7); g.fill(); g.fillStyle = '#7080ff'; for (let y = 16; y < 116; y += 9) g.fillRect(17, y, 30, 4);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; const n = 420, geo = new THREE.PlaneGeometry(0.23, 0.44); geo.rotateX(-Math.PI / 2); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aShade', A);
  const mat = lamps(new THREE.ShaderMaterial({ uniforms: { ...U, uPrint: { value: tex } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: ROCK_V.replace('void main(){', 'varying vec2 vU; varying mat3 vK; void main(){ vU = uv; vK = mat3(instanceMatrix);'), fragmentShader: /* glsl */`
    precision highp float; varying vec3 vP, vN; varying float vLit; varying vec2 vU; varying mat3 vK; uniform sampler2D uPrint; ${LIGHT}
    void main(){ vec2 e = vec2(1.0 / 64.0, 1.0 / 128.0); vec4 t = texture2D(uPrint, vU); if (t.b < 0.02) discard; float x = texture2D(uPrint, vU + vec2(e.x, 0.0)).r - texture2D(uPrint, vU - vec2(e.x, 0.0)).r, y = texture2D(uPrint, vU + vec2(0.0, e.y)).r - texture2D(uPrint, vU - vec2(0.0, e.y)).r;
      vec3 n = normalize(vK * normalize(vec3(-x * 2.4, 1.0, y * 2.4))); vec4 a = texture2D(uTile, vP.xz * 0.55); n = normalize(n + vec3(a.x - 0.498, 0.0, a.y - 0.498) * 0.5); float lit = smoothstep(-0.04, 0.04, vLit) * mix(0.55, 1.0, smoothstep(0.3, 0.6, t.r));
      gl_FragColor = vec4(moonlight(vP, n, 0.098 * (0.8 + 0.4 * a.b), lit * sunMap(vP, normalize(vN)), vec3(1.0)), t.b * 0.92 * smoothstep(26.0, 14.0, distance(vP, uEye))); ${END} }` }));
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = 2; scene.add(m); let k = 0; const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  return { clear() { m.count = 0; k = 0; }, add(x, s, yaw) { const [a, b] = moon.slope(x, s); if (a * a + b * b > 1.6) return; Y.set(-a, 1, b).normalize(); Z.set(-Math.sin(yaw), 0, -Math.cos(yaw)); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(x, moon.height(x, s) + 0.012, -s); m.setMatrixAt(k, M); A.setXYZW(k, moon.shadow(x, s) - 0.02, x, -s, 0); k = (k + 1) % n; m.count = Math.min(n, Math.max(m.count, k || n)); m.instanceMatrix.needsUpdate = true; A.needsUpdate = true; } };
}

/** Thrown dust: each clump is a fan of 18 grains on a plain arc. No air here, so nothing slows down, floats or puffs. */
export function grains(scene, moon) {
  const n = 40, R = rand(5), base = new THREE.TetrahedronGeometry(1, 0), P = [], N = [], F = []; for (let i = 0; i < 18; i++) { base.rotateX(R() * 3).rotateY(R() * 6); const a = R() * 6.28, d = Math.sqrt(R()), k = 0.07 + R() * R() * 0.2, o = [Math.cos(a) * d, (R() - 0.4) * 0.9, Math.sin(a) * d]; for (let j = 0; j < base.attributes.position.count; j++) { P.push(...[0, 1, 2].map(q => base.attributes.position.array[j * 3 + q] * k)); N.push(...base.attributes.normal.array.slice(j * 3, j * 3 + 3)); F.push(...o); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aFan', new THREE.Float32BufferAttribute(F, 3)); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aShade', A);
  const mat = lamps(new THREE.ShaderMaterial({ uniforms: U, vertexShader: ROCK_V.replace('void main(){', 'attribute vec3 aFan; void main(){').replace('vec4 p = w * vec4(position, 1.0);', 'vec4 p = w * vec4(position, 1.0); p.xyz += aFan * aShade.w;'), fragmentShader: ROCK_F }));
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false; m.count = 0; scene.add(m); let list = []; const M = new THREE.Matrix4();
  return { get count() { return list.length; }, clear() { list = []; m.count = 0; },
    burst(x, y, s, k, power, up, size, dx = 0, ds = 0) { const sh = moon.shadow(x, s) - 0.03; for (let i = 0; i < k; i++) { if (list.length >= n) list.shift(); const a = (i + Math.random() * 0.8) / k * 6.283, q = power * (0.55 + Math.random() * 0.6); list.push({ x: x + Math.cos(a) * 0.12, y: y + 0.03, s: s + Math.sin(a) * 0.12, vx: Math.cos(a) * q + dx, vs: Math.sin(a) * q + ds, vy: up * (0.6 + Math.random() * 0.55), size: size * (0.6 + Math.random() * 0.7), age: 0, sh, sx: x, ss: s }); } },
    step(g) { for (const p of list) { p.x += p.vx; p.s += p.vs; p.y += p.vy; p.vy -= g; p.age++; } list = list.filter(p => p.age < 48 && p.y > moon.height(p.x, p.s) - 0.02); },
    draw() { list.forEach((p, i) => { const k = p.size; M.makeScale(k, k, k).setPosition(p.x, p.y, -p.s); m.setMatrixAt(i, M); A.setXYZW(i, p.sh, p.sx, -p.ss, 0.05 + p.age * 0.011); }); m.count = list.length; m.instanceMatrix.needsUpdate = true; A.needsUpdate = true; } };
}
