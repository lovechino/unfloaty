// The course as plain data. d is distance along the course (forward), x is right, y is the height of the top face.
const P = (d0, d1, x, w, y, more = {}) => ({ d0, d1, d: (d0 + d1) / 2, l: d1 - d0, x, x0: x, w, y, y0: y, kind: 'mesa', ...more });
export const FERRY = { from: 0, to: 10, rest: 40, travel: 110 };
export const PLATS = [
  P(-7, 9, 0, 11, 0, { h: 7 }),
  // plain gaps: a late press matters
  P(12.5, 18.5, 0, 6.5, 0.3, { h: 5 }), P(22.1, 27.5, -1, 5.6, 0.9, { h: 6 }), P(31.2, 41, 0, 8.4, 0.9, { h: 8 }),
  // small gaps with flying beetles above: a small hop matters
  P(42.8, 46.4, 0, 5.4, 0.9, { h: 4 }), P(48.2, 51.8, 0, 5.4, 0.9, { h: 5, hop: true }), P(53.6, 57.2, 0, 5.4, 0.9, { h: 4, hop: true }), P(59, 68, 0, 9, 0.9, { h: 7, hop: true }),
  // stones that give way, one jump apart: an early press matters
  ...[0, 0.5, 0, -0.5, 0].map((x, i) => P(70.6 + i * 4.8, 72.8 + i * 4.8, x, 3.3, 1 + i * 0.08, { h: 1.7, kind: 'stone' })),
  P(94.6, 101, 0, 7.4, 1.4, { h: 6 }),
  P(102.5, 106.5, 0, 4.4, 1.4, { h: 1.8, kind: 'ferry' }),
  P(108, 118, 10, 9, 1.5, { h: 7 }), P(121.4, 126, 10, 5.4, 2.6, { h: 6 }),
  P(127.8, 132, 10, 5.4, 2.6, { h: 5, hop: true }), P(133.8, 138, 10, 5.4, 2.6, { h: 6, hop: true }),
  P(140.6, 142.8, 10.4, 3.3, 2.8, { h: 1.7, kind: 'stone' }), P(145.4, 147.6, 9.8, 3.3, 3, { h: 1.7, kind: 'stone' }),
  P(151.2, 160.5, 9.5, 9, 3.2, { h: 7 }), P(164, 169, 8, 6, 4, { h: 6 }), P(172.6, 177.4, 6.5, 5.4, 4.8, { h: 5 }), P(179.2, 183.4, 6, 5.4, 4.8, { h: 6, hop: true }),
  ...[6, 5.4, 6].map((x, i) => P(186 + i * 4.8, 188.2 + i * 4.8, x, 3.3, 4.9 + i * 0.1, { h: 1.7, kind: 'stone' })),
  P(201.5, 217.5, 6, 13, 5.2, { h: 9 }),
];
export const FIRE = { x: 6, d: 210, y: 5.2 };
export const SHARDS = [[0, 10.8, 3], [-0.5, 29.4, 3.7], [0, 47.3, 2.3], [3, 63.6, 2], [0.2, 79, 3.8], [5, 104.5, 4.2], [8.8, 162.2, 6.2], [6, 199.6, 7.9]].map(([x, d, y]) => ({ x, d, y }));
export const WALKERS = [[0, 37.4, 0.9, 2.2], [10, 114.4, 1.5, 2.4], [9.5, 157.2, 3.2, 2.4]].map(([x, d, y, range]) => ({ x0: x, d, y, range }));
export const FLYERS = [[0, 47.3, 0.9], [0, 52.7, 0.9], [0, 58.1, 0.9], [10, 126.9, 2.6], [10, 132.9, 2.6], [6.2, 178.3, 4.8]].flatMap(([x, d, y], i) => [-0.85, 0.85].map(s => ({ x0: x + s, d, y0: y + 3.3, phase: i * 1.7 })));
