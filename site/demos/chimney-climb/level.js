// The canyon as data. Heights (h) go up from the floor in world pixels; screen y is -h.
// Everything is rock until it is carved. Collision and drawing both read the same grid.
export const CELL = 5, X0 = -950, X1 = 1150, HB = -300, RIM = 2530, HT = RIM + 5;
const NX = (X1 - X0) / CELL, NH = (HT - HB) / CELL, grid = new Uint8Array(NX * NH).fill(1), hollow = new Uint8Array(NX * NH);
const paint = (v, x0, x1, h0, h1) => { for (let j = Math.round((h0 - HB) / CELL); j < Math.min(NH, Math.round((h1 - HB) / CELL)); j++) grid.fill(v, j * NX + Math.round((x0 - X0) / CELL), j * NX + Math.round((x1 - X0) / CELL)); };
const cut = (...a) => paint(0, ...a), fill = (...a) => paint(1, ...a);

cut(X0, X1, RIM, HT);
// 1. floor, thorn shelf, first ledge, first shaft with a zigzag beside it
cut(-180, 180, 0, 985); cut(-180, 110, 985, 1035); cut(-150, 80, 1035, 1050); fill(-90, 30, 110, 150); fill(100, 180, 0, 115); fill(20, 50, 260, 520);
fill(-180, -105, 200, 225); fill(-60, 20, 275, 300); fill(-180, -100, 350, 375); fill(-180, -150, 420, 445); fill(-70, 50, 495, 520);
// 2. slabs that give way, then a gallery to the right
fill(40, 180, 845, 885); cut(110, 380, 885, 995); cut(215, 295, 995, 1050); cut(380, 510, 885, 1290);
// 3. the hall, two ledges just out of reach
cut(-180, 510, 1290, 1400); cut(210, 480, 1400, 1440); cut(250, 420, 1440, 1465); cut(-180, -20, 1400, 1520); fill(-180, -90, 1290, 1405); fill(-180, -140, 1450, 1475); cut(-180, 180, 1520, 2300); fill(100, 180, 1595, 1635);
// 4. second shaft with a zigzag beside it
fill(-180, 25, 1650, 1680); fill(0, 30, 1750, 2125); fill(160, 180, 1635, 2125); fill(-60, 0, 1735, 1760); fill(-180, -100, 1805, 1830); fill(-60, 0, 1880, 1905); fill(-180, -100, 1955, 1980); fill(-180, -150, 2025, 2050); fill(-70, 30, 2100, 2125);
// 5. the top opens
cut(-200, 200, 2190, 2300); cut(-215, 215, 2230, 2450); cut(-215, 215, 2450, 2475); cut(-60, 110, 2475, RIM); fill(-215, -190, 2290, 2315); fill(185, 215, 2250, 2275);
// hollows in the rock on both sides, only for looks: [x0, x1, h0, height, what lives there]
export const CAVES = [
  [-450, -270, 30, 100, 'shrooms'], [250, 430, 120, 95, 'eyes'], [-470, -280, 285, 115, 'crystals'], [270, 460, 400, 105, 'shrooms'], [-440, -260, 580, 100, 'eyes'], [260, 450, 640, 100, 'cart'],
  [-470, -290, 850, 120, 'crystals'], [-140, 70, 1130, 95, 'fossil'], [600, 790, 980, 110, 'shrooms'], [-450, -270, 1290, 125, 'open'], [620, 800, 1290, 120, 'open'], [270, 450, 1570, 110, 'owl'],
  [-470, -270, 1700, 140, 'open'], [270, 480, 1840, 140, 'open'], [-450, -290, 2020, 100, 'cactus'], [290, 470, 2160, 110, 'cactus'], [-480, -320, 2280, 105, 'open'],
];
const arch = (x, a, b, h, t) => { const u = Math.min(1, Math.abs((x - a) / (b - a) * 2 - 1)), bump = 0.9 + 0.1 * Math.sin(x * 0.055 + h); return h + 20 + (t - 20) * bump * (1 - u ** 3.2) ** 0.55; };
for (const [a, b, h, t] of CAVES) for (let x = a; x < b; x += CELL) { const top = arch(x + 2.5, a, b, h, t); cut(x, x + CELL, h, top); for (let j = Math.round((h - HB) / CELL); j < Math.round((top - HB) / CELL); j++) hollow[j * NX + Math.round((x - X0) / CELL)] = 1; }

const at = (i, j) => j >= NH ? 0 : i < 0 || i >= NX || j < 0 ? 1 : grid[j * NX + i];
/** Is the world point (x, y) inside rock? y is screen y, so up is negative. */
export const solid = (x, y) => at(Math.floor((x - X0) / CELL), Math.floor((-y - HB - 1e-6) / CELL));
export function boxSolid(x, y, w, h) { const a = Math.floor((x - X0 + 1e-6) / CELL), b = Math.floor((x + w - X0 - 1e-6) / CELL), c = Math.floor((-(y + h) - HB + 1e-6) / CELL), d = Math.floor((-y - HB - 1e-6) / CELL); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (at(i, j)) return true; return false; }

// thorns: side is where they point. [x0, x1, h0, h1, side]
export const THORNS = [[-86, 26, 97, 110, 'down'], [114, 211, 982, 995, 'down'], [299, 376, 982, 995, 'down'], [-16, 206, 1387, 1400, 'down'], [498, 510, 1040, 1080, 'left'], [380, 392, 1135, 1175, 'right'], [30, 42, 1865, 1900, 'right'], [148, 160, 1950, 1985, 'left']].map(([x0, x1, h0, h1, side]) => ({ x: x0, y: -h1, w: x1 - x0, h: h1 - h0, side }));
// boards that drop 24 frames after a foot touches them. rope: height the ropes hang from; none = wedged in the wall on that side
export const SLABS = [[110, 70, 595, 1], [-6, 64, 668, 0, 1050], [-180, 85, 740, -1], [-74, 64, 812, 0, 1050], [115, 85, 2198, 1], [-22, 60, 2270, 0, 2612], [-132, 62, 2342, 0, 2475], [-22, 60, 2414, 0, 2612, 1]].map(([x, w, h, wall, rope, firm]) => ({ x, w, home: -h, y: -h, wall, rope, firm }));
// slow lifts, the way up when a technique is off. [x, low, high, rope height, speed]
export const LIFTS = [[42, 0, 78, 300, 0.8], [423, 885, 1228, 1455, 1.5], [-84, 1290, 1366, 1650, 0.8], [30, 1520, 1596, 1800, 0.8], [50, 2404, 2482, 2612, 0.8]].map(([x, lo, hi, rope, v]) => ({ x, w: 44, lo, hi, rope, v, y: -lo, dy: 0 }));
export const BUGS = [[-126, 62, 0], [95, 200, 885], [235, 370, 885], [20, 250, 1290]].map(([a, b, h], i) => ({ a, b, h, x: i === 0 ? 20 : (a + b) / 2 + i * 13, dir: -1 }));
export const LAMPS = [[-130, 0], [-25, 520], [64, 885], [325, 1290], [135, 1635], [-45, 2125]].map(([x, h]) => ({ x, h }));

/** The rock with rounded corners and slightly uneven walls: `all` to fill, near(y0, y1) for only the edges at that height, to stroke. */
export function outline() {
  const key = (i, j) => j * (NX + 1) + i, next = new Map(), rock = k => grid[k] || hollow[k], add = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (let j = 0; j < NH; j++) for (let i = 0; i < NX; i++) if (rock(j * NX + i)) {
    if (!j || !rock((j - 1) * NX + i)) add(key(i, j), key(i + 1, j)); if (i === NX - 1 || !rock(j * NX + i + 1)) add(key(i + 1, j), key(i + 1, j + 1));
    if (j === NH - 1 || !rock((j + 1) * NX + i)) add(key(i + 1, j + 1), key(i, j + 1)); if (!i || !rock(j * NX + i - 1)) add(key(i, j + 1), key(i, j));
  }
  const all = new Path2D(), edges = []; let px = 0, py = 0, sx = 0, sy = 0;
  const path = { moveTo(x, y) { all.moveTo(x, y); px = sx = x; py = sy = y; }, lineTo(x, y) { all.lineTo(x, y); edges.push([px, py, x, y]); px = x; py = y; }, quadraticCurveTo(a, b, x, y) { all.quadraticCurveTo(a, b, x, y); edges.push([px, py, x, y, a, b]); px = x; py = y; }, closePath() { all.closePath(); edges.push([px, py, sx, sy]); px = sx; py = sy; } };
  while (next.size) {
    const start = next.keys().next().value, pts = []; let a = start;
    do { const l = next.get(a), b = l.pop(); if (!l.length) next.delete(a); pts.push([X0 + (a % (NX + 1)) * CELL, -(HB + Math.floor(a / (NX + 1)) * CELL)]); a = b; } while (a !== start);
    const c = pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length], r = pts[(i + 1) % pts.length]; return (p[0] - q[0]) * (r[1] - p[1]) !== (p[1] - q[1]) * (r[0] - p[0]); });
    c.forEach((p, i) => {
      const q = c[(i + c.length - 1) % c.length], r = c[(i + 1) % c.length], la = Math.hypot(p[0] - q[0], p[1] - q[1]), lb = Math.hypot(r[0] - p[0], r[1] - p[1]), ra = Math.min(11, la / 2), rb = Math.min(11, lb / 2), ux = (r[0] - p[0]) / lb, uy = (r[1] - p[1]) / lb;
      const s = [p[0] - (p[0] - q[0]) / la * ra, p[1] - (p[1] - q[1]) / la * ra]; if (i) path.lineTo(...s); else path.moveTo(...s); path.quadraticCurveTo(p[0], p[1], p[0] + ux * rb, p[1] + uy * rb);
      // walls bow a little into the rock, so nothing the coyote touches sticks out
      if (!ux && lb > 60) { const n = Math.round(lb / 34), into = uy < 0 ? -1 : 1; for (let k = 1; k < n; k++) { const y = p[1] + uy * lb * k / n, d = 1.5 + 2.6 * Math.abs(Math.sin(y * 0.071 + p[0])); path.lineTo(p[0] + into * d, y); } }
    });
    path.closePath();
  }
  // the side hollows are smooth arches cut out of the rock (even-odd)
  for (const [a, b, h, t] of CAVES) { path.moveTo(a + 8, -h); path.quadraticCurveTo(a, -h, a, -h - 8); for (let x = a; x <= b; x += 5) path.lineTo(x, -arch(x, a, b, h, t)); path.lineTo(b, -h - 8); path.quadraticCurveTo(b, -h, b - 8, -h); path.closePath(); }
  return { all, near(y0, y1) { const n = new Path2D(); let lx, ly; for (const [ax, ay, bx, by, cx, cy] of edges) { if (Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue; if (ax !== lx || ay !== ly) n.moveTo(ax, ay); if (cx === undefined) n.lineTo(bx, by); else n.quadraticCurveTo(cx, cy, bx, by); lx = bx; ly = by; } return n; } };
}
/** Flat tops, for the sunlit edge and the plants: [x, y, w]. */
export function tops() { const out = []; for (let j = 0; j < NH; j++) for (let i = 0; i < NX; i++) if (at(i, j) && !at(i, j + 1)) { const s = i; while (i < NX && at(i, j) && !at(i, j + 1)) i++; out.push([X0 + s * CELL, -(HB + (j + 1) * CELL), (i - s) * CELL]); } return out; }
