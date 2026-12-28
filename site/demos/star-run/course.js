// What comes at you, and where. s is the distance from the start of a stretch; x and y are where it crosses the rocket's plane (x -5.5..5.5, y -3.2..3.2).
// kinds: rock (solid), geode (breaks), beetle, hoop, star. aim: takes the rocket's own x and y when it appears, plus x and y.
const star = (s, x, y) => ({ k: 'star', s, x, y }), rock = (s, x, y, r, o) => ({ k: 'rock', s, x, y, r, ...o }), geode = (s, x, y, r = 1, o) => ({ k: 'geode', s, x, y, r, hp: r > 2 ? 5 : r > 1.3 ? 3 : 2, ...o }), beetle = (s, x, y, o) => ({ k: 'beetle', s, x, y, r: 0.85, hp: 2, ...o }), hoop = (s, x, y) => ({ k: 'hoop', s, x, y, r: 5.8 });
const line = (s, n, gap, f) => Array.from({ length: n }, (_, i) => star(s + i * gap, ...f(i, n)));
/** Two boulders with a gap that is a little narrower than the drawn rocket. */
const squeeze = (s, x, y, up = false) => [rock(s, x - (up ? 0 : 2.65), y - (up ? 2.5 : 0), 1.75), rock(s, x + (up ? 0 : 2.65), y + (up ? 2.5 : 0), 1.75), star(s - 5, x, y), star(s, x, y), star(s + 5, x, y)];
const vee = (s, x, y, n, o) => Array.from({ length: n }, (_, i) => { const j = i - (n - 1) / 2; return beetle(s + Math.abs(j) * 7, x + j * 2.1, y + Math.abs(j) * 0.7, o); });

export const STRETCHES = [
  { len: 440, items: [ // first rocks
    ...line(62, 5, 5, i => [i * 0.5, 0]), geode(105, 2.4, 0.2, 1), geode(122, -1.5, 0.8, 1), geode(140, 0.6, 0, 2.2), rock(150, -4.2, 0.5, 1.7), ...squeeze(184, 1.4, 0.3), rock(205, 0, 0.9, 1.3, { aim: true }),
    geode(228, -2.6, -0.8, 1.5), geode(236, 2.8, 1, 1), ...line(246, 6, 5, i => [-2 + i * 0.9, Math.sin(i) * 1.2]), rock(262, -1.6, 0.4, 1.4, { aim: true }), rock(284, 3.4, -1.2, 2.1), rock(284, -3.6, 1.4, 1.9), geode(306, 0, 0, 2.2), rock(334, 0, 0, 1.5, { aim: true }), ...squeeze(364, -1.8, -0.4), geode(392, 1, 1.4, 1), geode(398, -1.2, -1.2, 1)] },
  { len: 470, items: [ // the beetles arrive
    ...vee(75, 0, 0.6, 3), ...line(90, 4, 5, i => [-1.5 + i, -1.6]), ...vee(128, -2, 0.2, 3, { sway: 1.6 }), rock(150, 1.1, -1, 1.5, { aim: true }), ...vee(172, 2, -0.8, 3, { sway: 1.6 }), geode(196, -3, 1, 1.5), geode(200, 3, -1, 1.5),
    beetle(222, -4.5, 2, { dive: true }), beetle(236, 4.5, 2, { dive: true }), beetle(250, 0, 2.6, { dive: true }), ...line(262, 6, 5, i => [Math.sin(i * 0.9) * 2.4, 0.5]), rock(290, -2.8, 0, 2.1), rock(300, 2.8, 0.6, 2.1), ...vee(330, 0, -0.6, 5, { sway: 1.1 }), geode(362, 0, 0.6, 2.2), beetle(386, -4, -1.5, { dive: true }), beetle(392, 4, -1.5, { dive: true }), rock(414, 0.3, -1.1, 1.5, { aim: true })] },
  { len: 480, items: [ // hoops
    hoop(80, 0, 0), ...line(70, 5, 5, () => [0, 0]), geode(112, -1.5, 0.8), geode(118, 1.8, -0.4), hoop(146, 2.4, 0.9), ...line(132, 6, 5, i => [i * 0.48, i * 0.18]), ...vee(182, 1, 0, 3, { sway: 1.5 }), hoop(214, -2.4, -0.7), ...line(198, 6, 5, i => [2 - i * 0.88, 0.6 - i * 0.26]),
    rock(244, 0, 0, 1.4, { aim: true }), ...squeeze(272, 1.2, 0, true), beetle(296, 4, 2, { dive: true }), beetle(304, -4, 2, { dive: true }), hoop(338, 0, 1), geode(338, 0, 1, 1.5), ...line(354, 5, 5, i => [i * -0.5, 1 - i * 0.4]), rock(384, 1.2, 0.4, 1.5, { aim: true }), ...squeeze(412, 0.8, -0.6)] },
  { len: 460, items: [ // a field of pale rocks
    ...line(64, 5, 5, i => [Math.sin(i * 1.2) * 1.5, 0.8]), geode(92, -2, 0.6, 1.5), geode(96, 1.6, -0.6, 1.5), geode(112, 0, 1.6, 1), geode(116, -3.6, -1, 1), geode(120, 3.4, 1.2, 1), geode(136, 0.4, 0, 2.2), rock(136, 4.4, 0, 1.8), rock(136, -3.8, 0.3, 1.8),
    ...vee(172, 0, -0.4, 5, { sway: 1.4 }), rock(196, 1.2, 0.8, 1.5, { aim: true }), ...squeeze(222, 1.8, 0.2), geode(246, -2.4, -0.6, 2.2), geode(258, 2, 0.8, 1.5), beetle(276, -4.5, 0, { dive: true }), beetle(288, 4.5, 0, { dive: true }), rock(306, 0, -1.2, 1.4, { aim: true }), ...line(318, 7, 4, i => [Math.sin(i * 0.8) * 2, Math.cos(i * 0.8) * 1.2]),
    rock(352, -2.6, 0.6, 2, { drift: -0.7 }), rock(362, 2.6, -0.6, 2, { drift: 0.7 }), geode(384, 0, 0.4, 1.5), ...vee(408, 1, 0.4, 3, { sway: 1.8 }), geode(430, -1.4, 0, 1.5)] },
  { len: 470, items: [ // the thick of it
    rock(70, -3.6, 0, 2.1, { drift: 0.6 }), rock(84, 3.4, 0.8, 1.9, { drift: -0.6 }), ...line(76, 4, 5, i => [i * 0.3, -1]), geode(104, 0, 0, 2.2), rock(104, -4.6, 0.4, 1.9), rock(104, 4.6, -0.3, 1.9), ...vee(140, 0, 1, 5, { sway: 1.2 }), rock(164, -1.2, -0.3, 1.5, { aim: true }),
    ...squeeze(190, -1.4, 0.8), geode(214, 2.6, 0, 1.5), beetle(226, -4.5, -2, { dive: true }), beetle(236, 4.5, 2, { dive: true }), beetle(246, -4.5, 2, { dive: true }), rock(268, 0.4, 1.2, 1.7, { aim: true }), hoop(300, 0.8, 0), ...line(290, 4, 5, () => [0.8, 0]), geode(330, -1.4, 0.4, 1.5), geode(336, 1.8, -0.8, 1.5), rock(356, -1.1, 0.2, 1.4, { aim: true }), ...vee(384, 0, 0, 3, { sway: 2 }), ...line(404, 7, 4, i => [Math.cos(i * 0.9) * 1.8, Math.sin(i * 0.9) * 1.5])] },
];
STRETCHES.forEach(st => { st.items.sort((a, b) => a.s - b.s); let n = 0; st.items.forEach((i, m) => { i.m = m; if (i.k === 'rock') i.n = n++; }); });
export const LENGTH = STRETCHES.reduce((a, b) => a + b.len, 0);
