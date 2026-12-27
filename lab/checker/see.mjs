// Can a visitor read every text? Judged from pictures of the screen, so it shares no method with the page checker it is used to test.
// Two pictures are taken: one as the page is, one with all letters made invisible. What differs is the ink that really shows.
import { inflateSync } from 'node:zlib';

export const SCREENS = [{ width: 390, height: 800, touch: true }, { width: 1280, height: 800 }];

/** Reads the PNGs Chrome makes: 8 bits a channel, RGB or RGBA, not interlaced. */
export function decodePng(buf) {
  let p = 8, w, h, n; const parts = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len); p += len + 12;
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); n = { 2: 3, 6: 4 }[d[9]]; if (d[8] !== 8 || !n || d[12]) throw new Error('Unexpected kind of PNG'); } else if (type === 'IDAT') parts.push(d);
  }
  const raw = inflateSync(Buffer.concat(parts)), row = w * n, out = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    const from = y * (row + 1) + 1, f = raw[from - 1], to = y * row;
    if (f === 0) { out.set(raw.subarray(from, from + row), to); continue; }
    for (let x = 0; x < row; x++) {
      const i = to + x, v = raw[from + x], a = x >= n ? out[i - n] : 0, b = y ? out[i - row] : 0;
      if (f === 1) out[i] = v + a; else if (f === 2) out[i] = v + b; else if (f === 3) out[i] = v + ((a + b) >> 1);
      else { const c = x >= n && y ? out[i - row - n] : 0, pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); out[i] = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
    }
  }
  return { w, h, n, out };
}

/** Runs in the page: where each word is now, and how much ink it should have. */
function words(names) {
  const norm = s => s.replace(/\s+/g, ' ').trim(), all = [];
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const ink = (s, word) => {
    const size = parseFloat(s.fontSize); pen.canvas.width = Math.ceil(size * (word.length + 2) * 1.5); pen.canvas.height = Math.ceil(size * 2);
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; pen.fillText(s.textTransform === 'uppercase' ? word.toUpperCase() : word, size / 2, size * 1.4);
    const d = pen.getImageData(0, 0, pen.canvas.width, pen.canvas.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; return n;
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement; if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName) || !n.data.trim()) continue;
    const s = getComputedStyle(el), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    for (const m of n.data.matchAll(/\S+/g)) {
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect();
      all.push({ word: m[0], node: all.node === n ? all.id : (all.node = n, all.id = (all.id ?? 0) + 1), x: b.x, y: b.y, w: b.width, h: b.height, ink: ink(s, m[0]), big });
    }
  }
  const body = norm(all.map(a => a.word).join(' '));
  return names.map(name => {
    const at = body.indexOf(name); if (at < 0) return { name, words: [] };
    let pos = 0; const mine = all.filter(a => { const from = pos; pos += a.word.length + 1; return from + a.word.length > at && from < at + name.length; });
    const nodes = new Set(mine.map(a => a.node));
    for (const a of mine) a.under = all.find(b => !nodes.has(b.node) && b.w && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 3 && Math.min(a.y + a.h * 0.75, b.y + b.h * 0.75) - Math.max(a.y + a.h * 0.25, b.y + b.h * 0.25) > a.h * 0.15)?.word;
    return { name, words: mine };
  });
}

const light = (a, i) => { const f = k => { const v = a[i + k] / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(0) + 0.7152 * f(1) + 0.0722 * f(2); };

/** One word in the two pictures: null, or why it cannot be read. */
function unread(a, on, off) {
  if (!a.w) return 'is hidden';
  if (a.x < -1 || a.x + a.w > on.w + 1) return 'runs off the screen';
  if (a.under) return `lies on "${a.under}"`;
  const diffs = []; let ratio = 1;
  for (let y = Math.max(0, Math.floor(a.y)); y < Math.min(on.h, a.y + a.h); y++) for (let x = Math.max(0, Math.floor(a.x)); x < Math.min(on.w, a.x + a.w); x++) {
    const i = (y * on.w + x) * on.n, d = Math.abs(on.out[i] - off.out[i]) + Math.abs(on.out[i + 1] - off.out[i + 1]) + Math.abs(on.out[i + 2] - off.out[i + 2]); if (d < 6) continue;
    diffs.push(d); const [p, q] = [light(on.out, i), light(off.out, i)]; ratio = Math.max(ratio, (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05));
  }
  const most = Math.max(0, ...diffs), shown = diffs.filter(d => d > most / 2).length;
  // the 8 pixels: edges of very short words are never exact
  if (shown < a.ink * 0.7 - 8) return `only ${Math.round(shown / a.ink * 100)}% shows`;
  if (ratio < (a.big ? 2.9 : 4.3)) return `is pale, ${ratio.toFixed(1)}:1`; // a little under 3 and 4.5: thin letters never reach their full colour
  return null;
}

/** Null when every text can be read somewhere while scrolling, or the first one that cannot. */
export async function unreadable(t, names) {
  const open = new Map(names.map(n => [n, null]));
  await t.eval(() => { const s = document.createElement('style'); s.id = 'see'; s.textContent = '*,*::before,*::after{transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}'; document.head.append(s); });
  const max = await t.eval(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; open.size; y += t.height / 2) {
    await t.eval(y => scrollTo(0, y), y);
    const found = await t.eval(words, [...open.keys()]), on = decodePng(await t.shot());
    await t.eval(() => { document.getElementById('see').textContent += '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}'; });
    const off = decodePng(await t.shot());
    await t.eval(() => { const s = document.getElementById('see'); s.textContent = s.textContent.replace(/\*,\*::before,\*::after\{color:transparent.*$/, ''); });
    for (const { name, words: list } of found) {
      const bad = list.length ? list.map(a => [a.word, unread(a, on, off)]).find(([, why]) => why) : [name, 'is gone'];
      if (!bad) open.delete(name); else open.set(name, `"${bad[0]}" ${bad[1]}${name === bad[0] ? '' : ` (in "${name.slice(0, 40)}")`}`);
    }
    if (y >= max) break;
  }
  return [...open.values()][0] ?? null;
}
