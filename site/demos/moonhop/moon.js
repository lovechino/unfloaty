// The ground as numbers. The real crater map (200 km across) is shrunk 200 times and stretched 1.6 times in height, then small craters,
// cracks, a rock wall, three terraces, a flat pad and a driving lane with a wide rille are added by hand with a fixed seed.
// Physics and picture both read the arrays made here. compute() is the slow half and runs in a worker, revive() turns its numbers into functions.
// Local frame: x is right, s is forward (s = -z), forward points at the Earth, 114.5 degrees from north. One unit is one metre for the coyote.
const MAP = 384, CELL = 1000 / MAP, TALL = 1.6 / 200, FLOOR = -3700, AZ = 114.5 * Math.PI / 180, FX = Math.sin(AZ), FR = -Math.cos(AZ), C0 = 150.5, R0 = 202.5;
export const EARTH_UP = 11.7 * Math.PI / 180, SUN_UP = 11.5 * Math.PI / 180, SUN_AZ = 97.5 * Math.PI / 180;
export const SUN = [Math.sin(SUN_AZ) * Math.cos(SUN_UP), Math.sin(SUN_UP), -Math.cos(SUN_AZ) * Math.cos(SUN_UP)], EARTH = [0, Math.sin(EARTH_UP), -Math.cos(EARTH_UP)];
/** Where the picture of the ground sits: map column = C0 + (s * FX - x * FR) / CELL and so on. */
export const FRAME = { C0, R0, FX, FR, CELL, MAP };
export const NEAR = { w: 512, h: 1728, cell: 0.25, x: -74, z: -376 }, FAR = { w: 1024, h: 1024, cell: 1, x: -582, z: -599 };
export const BIG_R = 8687; // the Moon's radius at this scale: the far ground curves down by d * d / 2R
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const rand = seed => { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

const LAT = new Float32Array(65536); { const r = rand(77); for (let i = 0; i < 65536; i++) LAT[i] = r() * 2 - 1; }
/** Smooth random numbers, -1 to 1. */
export function noise(x, y) { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a & 255, j = (b & 255) << 8, k = (a + 1) & 255, l = ((b + 1) & 255) << 8, p = LAT[i + j], q = LAT[i + l]; return (p + (LAT[k + j] - p) * u) * (1 - v) + (q + (LAT[k + l] - q) * u) * v; }

// ---- the course, all in metres ----
// Everything starts at the pad: through the arch and over the cracks lies the dark bowl, to the left the terraces, straight on the driving lane.
export const PAD = { x: 24, s: 118, r: 5.5 };
export const laneX = s => 24 + 9.5 * Math.sin((s - 118) * 0.024) * smooth(118, 150, s);
/** Humps across the lane, high enough to fly off at full speed. */
export const HUMPS = [{ s: 151, h: 0.95, w: 5.5 }, { s: 179, h: 1.25, w: 6 }, { s: 206, h: 1.45, w: 6.2 }, { s: 233, h: 1.6, w: 6 }];
/** A rille: a collapsed lava channel, 30 m wide where the lane meets it, with both lips raised like ramps. */
export const RILLE = { s: 283, half: 15, depth: 11, lip: 1.9, run: 14 };
export const rilleMid = x => RILLE.s + 5 * Math.sin((x - 17) * 0.045) + noise(x * 0.06, 12.4) * 2 * smooth(6, 20, Math.abs(x - 17));
/** Metres to the edge of the rille: negative inside. */
export const rille = (x, s) => { const w = smooth(7, 24, Math.abs(x - 17)); return Math.abs(s - rilleMid(x)) - RILLE.half * (1 + w * (noise(x * 0.05 + 7, 3.3) * 0.25 - 0.08)) * Math.sqrt(Math.max(0, 1 - ((x + 5) / 150) ** 4)) - noise(x * 0.4, s * 0.4) * 0.5 * w; };
const rilleCut = (x, s) => { if (s < 245 || s > 320 || Math.abs(x + 5) > 149) return 0; const e = rille(x, s); return e > 0 ? 0 : RILLE.depth * (1 - Math.exp(e / 2.4)) + noise(x * 0.3, s * 0.3) * Math.min(1.2, -e * 0.3); };
export const pathX = s => -4 * smooth(88, 104, s) - 14 * smooth(112, 134, s);
const ALL = [{ s: 21, w: 2.9, tilt: 0.16, half: 27 }, { s: 35.5, w: 3.9, tilt: -0.1, half: 44 }, { s: 47.2, w: 3.9, tilt: 0.05, half: 31 }, { s: 59, w: 4.2, tilt: 0.19, half: 38 }, { s: 79.2, w: 1.45, tilt: 0, half: 5 }].map((c, i) => ({ depth: 7, i, ...c }));
export const CRACKS = ALL.slice(1);
export const WALL = { s0: 74.6, s1: 83.4, h: 5.2, gap: 3.1, roof: 2.5, thick: 1.5 };
export const BOWL = { s: 11, x: -1, r: 11, depth: 4.7, rim: 0.65 };
/** The slumped foot of the mountain: three scarps, like contour lines. They run across the way, turned toward the sun, bend round a nose on the right and die out in the slope on the left. */
export const BENCH = { gap: 7.6, rise: [0, 3.05, 6.1, 11], end: 169, fans: [-10, -11.5, -22] };
const scarp = (k, x, s) => { const a = s - 136 - 0.35 * (x + 18) + noise(x * 0.11, 4.4) * 1.6, b = 4 - x + noise(9.5, s * 0.12) * 1.8 + noise(s * 0.4, 2.5) * 0.5; return 0.5 * (a + b - Math.sqrt((a - b) * (a - b) + 64)) - k * BENCH.gap + noise(x * 0.21 + k * 11, s * 0.21) * 0.9 - Math.abs(noise(x * 0.6 + k * 5, s * 0.6)) * 0.55 + smooth(3.5, 10, Math.abs(x + 18)) * (noise(x * 0.17 + k * 31, s * 0.1 + 5) * 2.3 - Math.pow(Math.max(0, noise(x * 0.32 + k * 17, 8.8)), 2) * 3.4); };
/** Where scarp k stands on the line x, 999 where it does not cross it. */
export function edge(k, x) { let a = 112, b = 172; if (scarp(k, x, b) < 0) return 999; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (scarp(k, x, m) < 0) a = m; else b = m; } return b; }
const wide = x => smooth(5, 15, Math.abs(x)), crackMid = (c, x) => c.s + c.tilt * x * wide(x) + noise(x * 0.09 + c.i * 17, c.i * 5.3) * (c.half < 10 ? 0.15 : 0.7 + wide(x) * 1.6) + noise(x * 0.5, c.i * 9.1) * 0.22;
const crackHalf = (c, x) => c.w * (1 + noise(x * 0.33 + 40, c.i * 3.7) * 0.1 + (noise(x * 0.17 + 9, c.i * 7.7) * 0.6 - 0.15) * wide(x)) * Math.sqrt(Math.max(0, 1 - (x / c.half) ** 4));
/** How much is cut away here by a crack: 0 on solid ground. back moves the far wall away, for the ground that hides behind a cliff mesh. */
export function cut(x, s, back = 0) { let d = 0; for (const c of CRACKS) { if (Math.abs(x) >= c.half || Math.abs(s - c.s) > c.w * 1.7 + 4 + Math.abs(c.tilt * x)) continue; const e = Math.abs(s - crackMid(c, x)) - crackHalf(c, x) + noise(x * 1.3 + c.i, s * 1.3) * 0.2 - (back && c.i < 4 ? back : 0); if (e < 0.6) d = Math.max(d, c.depth * (0.5 * smooth(0.12, -0.6, e) + 0.5 * smooth(-0.5, -1.5, e)) + 0.16 * smooth(0.6, 0, e)); } return d; }
/** The lip of crack c on the line x: side 1 is the far one, -1 the near one. */
export const lipAt = (c, x, side) => crackMid(c, x) + crackHalf(c, x) * side;
const wallAt = (x, s) => { // a spur of broken rock that runs down from the mountain, with one way through
  const w = noise(x * 0.16, 3.1) * 1.3 * smooth(3, 9, Math.abs(x)) - noise(x * 0.07, 1.7) * 2 * smooth(6, 16, Math.abs(x)), along = smooth(-46, -38, x) * smooth(54, 49, x), a = smooth(WALL.s0 - 0.5 + w, WALL.s0 + 1.3 + w, s) * smooth(WALL.s1 + 0.5 + w * 0.7, WALL.s1 - 1.4 + w * 0.7, s), gap = smooth(WALL.gap - 0.2, WALL.gap + 1, Math.abs(x) + noise(s * 0.5, 8) * 0.25);
  return along * a * gap * (WALL.h + noise(x * 0.21, s * 0.2) * 1.1 + noise(x * 0.09, 6.6) * 1.2 * smooth(6, 12, Math.abs(x)) + 1.6 * smooth(10, 34, -x)); };

/** What revive() needs to know again: heights along the two ways, and the terraces that stand on them. */
function course(lane) {
  const level = s => { const k = clamp(s + 60, 0, 289), i = Math.floor(k); return (lane[i] + (lane[i + 1] - lane[i]) * (k - i)) * 0.45 + 0.3; };
  const benchLevel = level(130), top = k => benchLevel + BENCH.rise[k];
  // talus fans: half cones of rubble against the scarps. The first of each scarp is high enough to climb by, for a jump that cannot grab.
  const fans = [0, 1, 2].map(k => [[BENCH.fans[k], 1.75, 0.55], ...[[[-31, 1.3], [-24.5, 0.7], [-3, 1.2]], [[-33, 1.1], [-26, 0.8], [-5.5, 1]], [[-33, 1.2], [-12.5, 0.9]]][k].map(f => [...f, 0.6])].map(([x, h, lean]) => ({ x, s: edge(k, x) - 0.2, h, lean })));
  /** Puts the terraces on ground of height h0. back moves the scarps away and leaves out the rubble at their feet. */
  function terraces(x, s, h0, back = 0) {
    if (s < 112 || s > 184 || x < -62 || x > 12) return h0; let h = h0; const calm = smooth(3, 8, Math.abs(x + 18));
    for (let k = 0; k < 3; k++) { const d = scarp(k, x, s) - back; if (d < -7) break; const T = top(k + 1) + (noise(x * 0.13 + k * 7, s * 0.07) * 1.25 * calm + noise(x * 0.5, s * 0.5) * 0.07 + noise(x * 1.7, s * 1.7) * 0.03) + 0.05 * Math.max(0, -26 - x); if (T <= h) continue;
      const up = 0.9 * smooth(-0.15, 0.4, d) + 0.1 * smooth(0.2, 1.3, d); let foot = 0; if (!back && d < 0.5) { foot = smooth(-2.4, 0, d) * (0.24 + 0.3 * calm * (noise(x * 0.35 + k * 9, s * 0.35) + 0.6)); for (const f of fans[k]) { const r = Math.hypot(x - f.x, s - f.s), c = Math.min(f.h, f.h + 0.3 - r * f.lean * (1 + noise(x * 0.8, s * 0.8) * 0.12)); if (c > foot) foot = c; } foot *= smooth(0, 2, T - h); }
      h = Math.max(h + foot, h + (T - h) * up); }
    return h0 + (h - h0) * smooth(BENCH.end + 13, BENCH.end - 1, s) * smooth(-62, -41, x);
  }
  return { level, top, terraces };
}
/** The real map as heights, without anything made by hand: a smooth surface through its 521 m cells. */
function mapped(raw) {
  const real = new Float32Array(MAP * MAP); for (let i = 0, v = 0; i < real.length; i++) { v = (v + (raw[i] | raw[i + MAP * MAP] << 8)) << 16 >> 16; real[i] = (v * 2 - FLOOR) * TALL; }
  const turn = i => i < 0 ? -i - 1 : i >= MAP ? 2 * MAP - 1 - i : i; // past the edge of the map the ground is mirrored, far behind the crater wall
  const px = (c, r) => real[turn(r) * MAP + turn(c)];
  return (x, s) => {
    const c = C0 + (s * FX - x * FR) / CELL, r = R0 + (s * FR + x * FX) / CELL, C = Math.floor(c), R = Math.floor(r), t = c - C, w = r - R, u = 1 - t, q = 1 - w;
    const a0 = u * u * u / 6, a1 = (3 * t * t * t - 6 * t * t + 4) / 6, a3 = t * t * t / 6, a2 = 1 - a0 - a1 - a3, b0 = q * q * q / 6, b1 = (3 * w * w * w - 6 * w * w + 4) / 6, b3 = w * w * w / 6, b2 = 1 - b0 - b1 - b3;
    const row = j => a0 * px(C - 1, j) + a1 * px(C, j) + a2 * px(C + 1, j) + a3 * px(C + 2, j); return b0 * row(R - 1) + b1 * row(R) + b2 * row(R + 1) + b3 * row(R + 2);
  };
}
/** The ground as seen from orbit, 4 km across. The real map gives rim, terraces and central mountain, once where we are and once more, turned over and a quarter larger, on the ground ahead that the orbiter flies toward; round craters of all sizes from 9 m up are added
    between them, few big and many small. Nothing finer, because from there finer things only flicker. Texture: lean x and z, brightness, sunlight. */
export const HIGH_SUN = 25 * Math.PI / 180, WIDE = { w: 1536, h: 1536, cell: 8 / 3, x: -2048, z: -3500 };
export function orbital(raw) {
  const G = WIDE, L = G.cell, AHEAD = { x: 70, s: 1560 }, base = mapped(raw), H = new Float32Array(G.w * G.h), B = new Float32Array(H.length), R = rand(1972); for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) { const x = G.x + i * L, s = -G.z - j * L, r = Math.hypot(x + 88, s - 112), a = (x - AHEAD.x) / 1.25, b = (s - AHEAD.s) / 1.25, near = smooth(620, 420, r), next = smooth(620, 420, Math.hypot(a, b)); H[o] = ((near && base(x, s) * near) + (next && base(-88 - a, 112 + b) * 1.25 * next) + (1 - near - next) * 14) * 1.15 + noise(x * 0.021, s * 0.021) * 0.9 + noise(x * 0.055, s * 0.055) * 0.3 - rilleCut(x, s) * 0.6; }
  // smooth plains: outside the big crater the map's hills are rounded off, so that craters, not lumps, carry the picture
  const T = new Float32Array(H.length), P = H.slice(), W = G.w; for (let n = 0; n < 22; n++) { const k = n < 11 ? 1 : 2; for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < W; i++, o++) T[o] = (P[i < k ? o : o - k] + 2 * P[o] + P[i >= W - k ? o : o + k]) / 4; for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < W; i++, o++) P[o] = (T[j < k ? o : o - W * k] + 2 * T[o] + T[j >= G.h - k ? o : o + W * k]) / 4; }
  for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < W; i++, o++) { const x = G.x + i * L, s = -G.z - j * L, k = smooth(300, 400, Math.min(Math.hypot(x + 88, s - 112), Math.hypot(x - AHEAD.x, s - AHEAD.s) / 1.25)); H[o] += (P[o] - H[o]) * (0.25 + 0.67 * k); }
  const list = []; for (let i = 0; i < 5600; i++) list.push({ x: G.x + R() * 4096, s: -G.z - R() * 4096, r: 5.2 * Math.pow(1 - R() * 0.9965, -0.52), k: 0.35 + 0.65 * R() ** 1.3 }); list.sort((a, b) => b.r - a.r);
  for (const c of list) { const dep = c.r * 0.44 * c.k * (1 - smooth(14, 50, c.r) * 0.45), rim = dep * 0.24, big = smooth(12, 30, c.r) * 0.45, m = c.r * 3, x0 = c.x - G.x, z0 = -c.s - G.z, old = look(H, G, c.x, -c.s); // big ones have flat floors
    for (let j = Math.max(0, Math.ceil((z0 - m) / L)); j <= Math.min(G.h - 1, (z0 + m) / L); j++) for (let i = Math.max(0, Math.ceil((x0 - m) / L)); i <= Math.min(G.w - 1, (x0 + m) / L); i++) { const dx = i * L - x0, dz = j * L - z0, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) / c.r * (1 + 0.05 * Math.sin(a * 3 + c.x) + 0.03 * Math.sin(a * 7 + c.s)); if (d > 3) continue; const o = j * G.w + i;
      H[o] += d < 1 ? (dep + rim) * smooth(big - 0.35, 1.12, d) / smooth(big - 0.35, 1.12, 1) - dep + (old - H[o]) * 0.25 * (1 - d) : rim * (1 / (d * d * d) - 0.037); if (c.k > 0.8) B[o] += (c.k - 0.8) * 2.2 * (d < 1 ? 1 : Math.max(0, 1 - (d - 1) / 2) ** 1.5 * (0.75 + 0.25 * Math.sin(a * 11 + c.x))); } }
  // the sun stands a little higher here than down on the plain, so pits show a wall and a floor instead of a black hole
  const S = new Float32Array(H.length), tan = Math.tan(HIGH_SUN), side = SUN[2] / SUN[0], drop = L * Math.cos(SUN_UP) / SUN[0] * tan; for (let i = G.w - 1; i >= 0; i--) for (let j = 0; j < G.h; j++) { const o = j * G.w + i; if (i === G.w - 1) { S[o] = -99; continue; } const a = o + 1, b = Math.min(j + 1, G.h - 1) * G.w + i + 1, p = Math.max(S[a], H[a]), q = Math.max(S[b], H[b]); S[o] = p + (q - p) * side - drop; }
  const d = new Uint8Array(H.length * 4), b8 = v => clamp(Math.round(v * 255), 0, 255), at = (i, j) => H[clamp(j, 0, G.h - 1) * G.w + clamp(i, 0, G.w - 1)];
  for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) { const x = (at(i + 1, j) - at(i - 1, j)) / (2 * L), z = (at(i, j + 1) - at(i, j - 1)) / (2 * L), l = 1 / Math.sqrt(1 + x * x + z * z); d[o * 4] = b8(0.5 - x * l * 0.5); d[o * 4 + 1] = b8(0.5 - z * l * 0.5); d[o * 4 + 2] = b8(0.45 + B[o] * 0.55 + noise(3 + i * 0.011, j * 0.011) * 0.2 + noise(i * 0.045, 9 + j * 0.045) * 0.05); d[o * 4 + 3] = b8(smooth(2.2, -0.6, S[o] - H[o])); }
  return d;
}
export function compute(raw) {
  const base = mapped(raw);
  const lane = []; for (let s = -60; s <= 230; s++) { let v = 0; for (let k = -4; k <= 4; k++) v += base(pathX(s), s + k * 3) / 9; lane.push(v); }
  const { level, top, terraces } = course(lane);
  const road = []; for (let s = 90; s <= 376; s++) { let v = 0; for (let k = -6; k <= 6; k++) v += base(laneX(s + k * 3), s + k * 3) / 13; road.push(v); }
  const roadLevel = s => { const k = clamp(s - 90, 0, 285), i = Math.floor(k); return road[i] + (road[i + 1] - road[i]) * (k - i); }, padLevel = roadLevel(PAD.s);
  const way = (x, s) => smooth(-44, -14, s) * smooth(196, 172, s) * smooth(26, 11, Math.abs(x - pathX(s)));
  const onPad = (x, s) => smooth(21, 9, Math.hypot(x - PAD.x, s - PAD.s)), onLane = (x, s) => s < 118 || s > 352 ? 0 : smooth(22, 9, Math.abs(x - laneX(s))) * smooth(118, 134, s) * smooth(352, 330, s);
  /** How far a place is hand-made, 0 to 1: no big craters and no gullies there. */
  const flat = (x, s) => Math.max(s > -44 && s < 196 ? way(x, s) : 0, s > 95 && s < 352 ? Math.max(onPad(x, s), onLane(x, s)) : 0);
  function ground(x, s) {
    let h = base(x, s); if (s > -44 && s < 196) h += (level(s) - h) * way(x, s);
    if (s > 95 && s < 352) {
      const f = onLane(x, s); if (f) { let y = roadLevel(s); for (const u of HUMPS) { const d = (s - u.s - noise(x * 0.08, u.s) * 3 * smooth(3, 12, Math.abs(x - laneX(s)))) / u.w; if (d * d < 9) y += u.h * Math.exp(-d * d) * (1 + noise(x * 0.12, u.s + 3) * 0.35 * smooth(4, 10, Math.abs(x - laneX(s)))); } h += (y - h) * f; }
      const e = Math.max(0, rille(x, s)); if (e < RILLE.run) h += RILLE.lip * (1 - e / RILLE.run) ** 2 * (0.45 + 0.55 * f);
      h += (padLevel - h) * onPad(x, s);
    }
    return h - rilleCut(x, s);
  }

  // craters, big to small, sizes by the usual power law; none on the hand-made places
  const R = rand(1961), craters = [], busy = (x, s, r) => { for (const c of CRACKS) if (Math.abs(s - c.s - c.tilt * x) < c.w * 1.3 + r * 1.5 + 1 && Math.abs(x) < c.half) return true; return s > 70 && s < 88 && Math.abs(x) < 46 + r || Math.hypot(x - BOWL.x, s - BOWL.s) < BOWL.r * 1.5 + r * 1.5 || s > 122 - r && s < 176 + r && x > -40 - r && x < 8 + r || Math.hypot(x - PAD.x, s - PAD.s) < 10 + r * 2 || s > 120 && s < 350 && Math.abs(x - laneX(s)) < (r < 0.7 ? 0 : 8 + r * 1.6) || s > 240 && s < 330 && rille(x, s) < r * 1.6 + 1; };
  for (let i = 0; i < 520; i++) { const r = 4.5 * Math.pow(1 - R() * 0.985, -0.42), x = FAR.x + R() * 1024, s = -FAR.z - R() * 1024; craters.push({ x, s, r, k: 0.45 + R() * 0.55 }); }
  for (let i = 0; i < 900; i++) craters.push({ x: -240 + R() * 420, s: -120 + R() * 420, r: 1.5 * Math.pow(1 - R() * 0.97, -0.4), k: 0.4 + R() * 0.6 });
  const small = []; for (let i = 0; i < 1500; i++) small.push({ x: NEAR.x + R() * 128, s: 200 - R() * 240, r: 0.32 * Math.pow(1 - R() * 0.992, -0.52), k: 0.2 + R() * R() * 0.8 });
  for (let i = 0; i < 1200; i++) { const q = R() * 192; small.push({ x: NEAR.x + R() * 128, s: q < 16 ? -40 - q : 184 + q, r: 0.32 * Math.pow(1 - R() * 0.992, -0.52), k: 0.2 + R() * R() * 0.8 }); }
  const stamp = (H, B, G, c) => { // bowl a fifth as deep as wide when fresh, raised rim, skirt that falls off with the cube of the distance
    if (busy(c.x, c.s, c.r) || c.r > 3.2 && c.s > -30 && c.s < 172 && Math.abs(c.x - pathX(c.s)) < c.r * 1.3 + 7) return; const dep = c.r * 0.4 * c.k, rim = c.r * 0.085 * c.k, m = c.r * 2.6, z = -c.s, i0 = Math.max(0, Math.ceil((c.x - m - G.x) / G.cell)), i1 = Math.min(G.w - 1, Math.floor((c.x + m - G.x) / G.cell)), j0 = Math.max(0, Math.ceil((z - m - G.z) / G.cell)), j1 = Math.min(G.h - 1, Math.floor((z + m - G.z) / G.cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = G.x + i * G.cell - c.x, dz = G.z + j * G.cell - z, wob = 1 + noise(c.x + dx * 1.3 / c.r, z + dz * 1.3 / c.r) * 0.1, d = Math.sqrt(dx * dx + dz * dz) / c.r * wob; if (d > 2.6) continue; const o = j * G.w + i; H[o] += d < 1 ? (dep + rim) * Math.pow(d, 2.3) - dep : rim * (1 / (d * d * d) - 0.057); if (B && c.k > 0.7) B[o] += (d < 1 ? 0.2 : 0.2 * smooth(2.6, 1, d)) * (c.k - 0.7) * 3; }
  };

  /** The map is too coarse for what runs down a slope: gullies and shoulders, deeper where it is steep, none on the flat. */
  const gullies = (H, G) => { const n = Math.round(4 / G.cell), O = H.slice(); for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) { const a = O[j * G.w + Math.min(G.w - 1, i + n)] - O[j * G.w + Math.max(0, i - n)], b = O[Math.min(G.h - 1, j + n) * G.w + i] - O[Math.max(0, j - n) * G.w + i], k = clamp((Math.hypot(a, b) / 8 - 0.1) * 2.4, 0, 1); if (!k) continue; const x = G.x + i * G.cell, s = -G.z - j * G.cell, f = 1 - flat(x, s); if (!f) continue;
    const dx = x + 88, ds = s - 112, r = Math.hypot(dx, ds), w = noise(x * 0.045, s * 0.045) * 1.6, main = smooth(75, 35, r), ang = Math.atan2(ds, dx) * 7 + w; // round the mountain they run straight down
    const run = 1 - 2 * Math.abs(noise(ang, 3.3 + r * 0.012)), fine = 1 - 2 * Math.abs(noise(ang * 2.7 + 9, 7.1 + r * 0.03)), lump = 1 - 2 * Math.abs(noise(x * 0.07 + w * 0.3, s * 0.07)); H[o] += k * f * (main * (run * 1.35 + fine * 0.7) + (1 - main * 0.6) * lump * 1.4 + noise(x * 0.23, s * 0.23) * 0.6 + (1 - 2 * Math.abs(noise(x * 0.4 + 3, s * 0.4))) * 0.22); } };
  const F = new Float32Array(FAR.w * FAR.h); for (let j = 0, o = 0; j < FAR.h; j++) for (let i = 0; i < FAR.w; i++, o++) { const x = FAR.x + i, s = -FAR.z - j, b = ground(x, s); F[o] = b + (noise(x * 0.13, s * 0.13) * 0.35 + noise(x * 0.31 + 9, s * 0.31) * 0.16) * (1 + clamp(b * 0.09, 0, 1.6)) * (1 - flat(x, s) * 0.8); }
  gullies(F, FAR, null); for (const c of craters) stamp(F, null, FAR, c);
  const N = new Float32Array(NEAR.w * NEAR.h), N0 = N.slice(), V = N.slice(), B = new Float32Array(N.length);
  for (let j = 0, o = 0; j < NEAR.h; j++) for (let i = 0; i < NEAR.w; i++, o++) { const x = NEAR.x + i * 0.25, s = -NEAR.z - j * 0.25, b = ground(x, s), f = flat(x, s); N[o] = b + (noise(x * 0.13, s * 0.13) * 0.35 + noise(x * 0.31 + 9, s * 0.31) * 0.16) * (1 + clamp(b * 0.09, 0, 1.6)) * (1 - f * 0.8); }
  gullies(N, NEAR); for (const c of craters) stamp(N, B, NEAR, c); for (const c of small) stamp(N, B, NEAR, c);
  for (let j = 0, o = 0; j < NEAR.h; j++) for (let i = 0; i < NEAR.w; i++, o++) {
    const x = NEAR.x + i * 0.25, s = -NEAR.z - j * 0.25, edge = Math.min(i, j, NEAR.w - 1 - i, NEAR.h - 1 - j); let h = N[o];
    // grain the map cannot know, rougher on slopes
    if (edge > 2) h += smooth(2, 30, edge) * (noise(x * 0.9, s * 0.9) * 0.032 + noise(x * 1.9 + 31, s * 1.9) * 0.011) * (1 + clamp(h * 0.12, 0, 2.2));
    if (Math.abs(x) < 47 && s > 72 && s < 87) h = Math.max(h, level(s) + wallAt(x, s)); if (Math.abs(x) < WALL.gap + 1 && s > 72 && s < 86) { const k = smooth(WALL.gap + 0.6, WALL.gap - 0.6, Math.abs(x)); if (wallAt(x, s) < 0.3) h += (level(79) - h) * k * smooth(72, 74, s) * smooth(86, 84, s); }
    const d = Math.hypot(x - BOWL.x, s - BOWL.s) / BOWL.r * (1 + noise(x * 0.16, s * 0.16) * 0.05); if (d < 2.4) h += d < 1 ? (BOWL.depth + BOWL.rim) * Math.pow(d, 2.1) - BOWL.depth : BOWL.rim * (1 / (d * d * d) - 0.072);
    N0[o] = h; const T = terraces(x, s, h), c = cut(x, s); N[o] = T - c; V[o] = (T === h ? h : terraces(x, s, h, 1)) - (c || (s > 26 && s < 74) ? cut(x, s, 0.9) : 0);
  }

  // boulders: where rock is broken (wall, crack rims, benches, mountain foot) and here and there on the plain
  const rocks = [], Q = rand(1972), at = (x, s) => look(N, NEAR, x, -s);
  const add = (x, s, r, o = {}) => rocks.push({ x, s, r, sy: 0.62 + Q() * 0.3, turn: Q() * 6.28, tilt: (Q() - 0.5) * 0.5, kind: Math.floor(Q() * 3), y: at(x, s) + r * 0.22, ...o });
  const free = (x, s, r) => cut(x, s) < 0.05 && cut(x, s + r) < 0.3 && cut(x, s - r) < 0.3 && Math.abs(x - pathX(s)) > 5.5 + r && Math.hypot(x - PAD.x, s - PAD.s) > 13 + r && (s < 118 || Math.abs(x - laneX(s)) > 7.5 + r);
  for (let i = 0; i < 520 && rocks.length < 150; i++) { const x = -60 + Q() * 105, s = -22 + Q() * 200, r = 0.3 * Math.pow(1 - Q() * 0.985, -0.5), steep = clamp(at(x, s) * 0.12, 0, 0.75); if (Q() < 0.32 + steep && free(x, s, r) && !(s > 72 && s < 86)) add(x, s, Math.min(r, 2.6)); }
  for (let i = 0; i < 64; i++) { const x = (Q() < 0.5 ? -1 : 1) * (WALL.gap + 1.2 + Q() * Q() * 26), front = Q() < 0.72, s = front ? WALL.s0 - 0.4 - Q() * 2.4 : WALL.s1 + 0.5 + Q() * 1.8; add(x, s, 0.35 + Q() * Q() * 1.3); }
  for (const c of ALL.slice(0, 4)) for (let i = 0; i < 9; i++) { const x = (Q() < 0.5 ? -1 : 1) * (6 + Q() * 22), side = Q() < 0.5 ? -1 : 1, r = 0.25 + Q() * 0.5; add(x, crackMid(c, x) + side * (crackHalf(c, x) + 0.5 + r + Q()), c.i ? r : 0); }
  for (let i = 0; i < 14; i++) { const a = Q() * 6.28; add(BOWL.x + Math.cos(a) * BOWL.r * (1.1 + Q() * 0.5), BOWL.s + Math.sin(a) * BOWL.r * (1.1 + Q() * 0.5), 0.25 + Q() * 0.45); } for (let i = rocks.length - 14; i < rocks.length; i++) if (Math.abs(rocks[i].x - pathX(rocks[i].s)) < 3.4) rocks[i].x += rocks[i].x < pathX(rocks[i].s) ? -4 : 4;
  // two blocks in the mouth of the arch: room for a coyote, not for a rover
  for (const [x, s, r] of [[-2.55, 84.3, 1.05], [2.7, 85, 1.15]]) add(x, s, r, { tilt: 0.1 });
  // along the lane and on the lips of the rille
  for (let i = 0; i < 130; i++) { const s = 122 + Q() * 240, side = Q() < 0.5 ? -1 : 1, r = 0.22 * Math.pow(1 - Q() * 0.985, -0.5), x = laneX(s) + side * (8.5 + r * 1.3 + Q() * Q() * 34); if (x < 50 && x > -40 && !(x < 12 && s < 184) && rille(x, s) > r + 0.3) add(x, s, Math.min(r, 2.3)); }
  for (let i = 0; i < 34; i++) { const side = Q() < 0.5 ? -1 : 1, x = 17 + (Q() < 0.5 ? -1 : 1) * (8.5 + Q() * 24), r = 0.3 + Q() * Q() * 1.2; let s = rilleMid(x); while (rille(x, s) < 0.6 + r && Math.abs(s - RILLE.s) < 40) s += side * 0.5; add(x, s + side * Q() * 3, r); }
  // rubble under the scarps, thicker on the fans, and a few blocks that have not fallen yet; the way itself stays free of big ones
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 40; i++) { const x = -38 + Q() * 40, e = edge(k, x), r = 0.18 + Q() * Q() * Q() * 1.15, off = Math.abs(x + 18); if (e > 180 || off < 3.2 && r > 0.3 || Math.abs(x - BENCH.fans[k]) < 2.6 && r > 0.34) continue; add(x, e - 0.5 - r - Q() * Q() * 3.2, r, { box: Q() < 0.25 }); }
    for (let i = 0; i < 9; i++) { const x = -36 + Q() * 34, e = edge(k, x), r = 0.2 + Q() * 0.4; if (e < 180 && Math.abs(x + 18) > 3) add(x, e + 0.9 + Q() * 1.4, r, { box: Q() < 0.25 }); }
    for (let i = 0; i < 12; i++) { const s = 142 + k * 6 + Q() * 26; let x = 9; while (scarp(k, x, s) < 0 && x > -20) x -= 0.25; const r = 0.25 + Q() * Q() * 0.9; add(x + 0.7 + r + Q() * 2, s, r, { box: Q() < 0.25 }); } }

  for (let i = rocks.length; i--;) if (!rocks[i].r) rocks.splice(i, 1);
  // sunlight: walk away from the sun, keeping the height the shadow edge has above each point
  const tan = Math.tan(SUN_UP), side = SUN[2] / SUN[0], reach = 1 / (SUN[0] / Math.cos(SUN_UP));
  const shade = (O, G, first) => { const S = new Float32Array(O.length), drop = G.cell * reach * tan; for (let i = G.w - 1; i >= 0; i--) for (let j = 0; j < G.h; j++) { const o = j * G.w + i; if (i === G.w - 1) { S[o] = first ? first(G.x + i * G.cell, G.z + j * G.cell) : -99; continue; } const a = Math.min(j, G.h - 1) * G.w + i + 1, b = Math.min(j + 1, G.h - 1) * G.w + i + 1, p = Math.max(S[a], O[a]), q = Math.max(S[b], O[b]); S[o] = p + (q - p) * side - drop; } return S; };
  const SF = shade(F, FAR), sf = (x, z) => look(SF, FAR, x, z), SG = shade(N, NEAR, sf), O = N.slice();
  const dome = (x, s, rx, rz, y, h) => { for (let j = Math.ceil((-s - rz - NEAR.z) / 0.25); j <= (-s + rz - NEAR.z) / 0.25; j++) for (let i = Math.ceil((x - rx - NEAR.x) / 0.25); i <= (x + rx - NEAR.x) / 0.25; i++) { const d = ((NEAR.x + i * 0.25 - x) / rx) ** 2 + ((NEAR.z + j * 0.25 + s) / rz) ** 2, o = j * NEAR.w + i; if (d < 1 && O[o] !== undefined) O[o] = Math.max(O[o], y + h * Math.sqrt(1 - d)); } };
  for (const r of rocks) if (r.r > 0.3) dome(r.x, r.s, r.r * 0.8, r.r * 0.8, r.y, r.r * r.sy * 0.85);
  const roofY = level(79) + WALL.roof; for (let j = 0; j < NEAR.h; j++) for (let i = 0; i < NEAR.w; i++) { const x = NEAR.x + i * 0.25, s = -NEAR.z - j * 0.25; if (Math.abs(x) < 4.6 && s > 75.4 && s < 82.6) O[j * NEAR.w + i] = roofY + WALL.thick; }
  const SN = shade(O, NEAR, sf);
  const blur = (S, G, n) => { const T = new Float32Array(S.length); for (; n--;) { for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) T[o] = (S[i ? o - 1 : o] + 2 * S[o] + S[i < G.w - 1 ? o + 1 : o]) / 4; for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) S[o] = (T[j ? o - G.w : o] + 2 * T[o] + T[j < G.h - 1 ? o + G.w : o]) / 4; } return S; };
  blur(SF, FAR, 2); blur(SN, NEAR, 1);
  const pack = (H, S, G, Br) => { const d = new Uint8Array(H.length * 4), b8 = v => clamp(Math.round(v * 255), 0, 255); for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o++) { const x = (H[o + (i < G.w - 1 ? 1 : 0)] - H[o - (i ? 1 : 0)]) / (2 * G.cell), z = (H[o + (j < G.h - 1 ? G.w : 0)] - H[o - (j ? G.w : 0)]) / (2 * G.cell), l = 1 / Math.sqrt(1 + x * x + z * z); d[o * 4] = b8(0.5 - x * l * 0.5); d[o * 4 + 1] = b8(0.5 - z * l * 0.5); d[o * 4 + 2] = b8(0.4 + (Br ? Br[o] : 0) * 0.6); d[o * 4 + 3] = b8((S[o] - H[o] + 1) / 2); } return d; };

  return { lane, N, N0, V, F, SN, SG, SF, nearN: pack(V, SN, NEAR, B), farN: pack(F, SF, FAR), rocks, roofY };
}
/** Functions over the numbers from compute(). */
export function revive({ lane, N, N0, V, F, SN, SG, SF, nearN, farN, rocks, roofY }) {
  const { level, top, terraces } = course(lane), raw = (x, s) => look(N0, NEAR, x, -s);
  /** The same ground between the grid points, for the cliff meshes. */
  const fine = (x, s) => terraces(x, s, raw(x, s)) - cut(x, s);
  // for the physics: boulders you can stand on, looked up by square
  const grid = new Map(), key = (x, s) => Math.floor(x / 4) * 1000 + Math.floor(s / 4); for (const r of rocks) if (r.r > 0.5) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = key(r.x + a * r.r, r.s + b * r.r); if (!grid.has(k)) grid.set(k, new Set()); grid.get(k).add(r); }
  const height = (x, s) => look(N, NEAR, x, -s, F);
  function solid(x, s) { let h = height(x, s); const g = grid.get(key(x, s)); if (g) for (const r of g) { const d = ((x - r.x) ** 2 + (s - r.s) ** 2) / (r.r * r.r * 0.86); if (d < 1) h = Math.max(h, r.y + r.r * r.sy * 0.93 * Math.sqrt(1 - d)); } return h; }
  return { near: V, far: F, fine, raw, scarp, nearN, farN, height, solid, level, top, roofY, rocks,
    /** Height of the shadow edge over a point: anything lower is in the dark. body = true counts boulders and the roof too. */
    shadow: (x, s, body = true) => look(body ? SN : SG, NEAR, x, -s, SF),
    slope: (x, s) => [(height(x + 0.3, s) - height(x - 0.3, s)) / 0.6, (height(x, s + 0.3) - height(x, s - 0.3)) / 0.6] };
}
/** Between the four nearest numbers. Outside the fine grid the coarse one answers. */
function look(H, G, x, z, other) { const a = (x - G.x) / G.cell, b = (z - G.z) / G.cell; if (other && (a < 0 || b < 0 || a > G.w - 1 || b > G.h - 1)) return look(other, FAR, x, z); const i = clamp(Math.floor(a), 0, G.w - 2), j = clamp(Math.floor(b), 0, G.h - 2), u = clamp(a - i, 0, 1), v = clamp(b - j, 0, 1), o = j * G.w + i; return (H[o] + (H[o + 1] - H[o]) * u) * (1 - v) + (H[o + G.w] + (H[o + G.w + 1] - H[o + G.w]) * u) * v; }

/** Reads height.bin. Some servers unpack gzip by themselves, so look at the first two bytes. */
export async function load(url) { const r = await fetch(url); if (!r.ok) throw Error(`height map ${r.status}`); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (b.length !== MAP * MAP * 2) throw Error('height map has the wrong size'); return b; }
