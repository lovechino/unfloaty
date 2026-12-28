// The checks of the final motion test (cases-motion-final.mjs). Each returns null when the problem is gone, or a sentence that says what is still wrong.
// They look at what a visitor sees, so any technique may solve a complaint. All limits were decided before the run; the README explains them.
import { start, tools } from './motion-checks.mjs';

export const LIMITS = {
  settle: 1200, // ms: whatever moves or changes after a press is at rest by then
  hop: 0.6, // of its way: a thing that covers more than this from one frame to the next has jumped
  shift: 80, // ms: a view transition that moves things for less than this cannot be followed
  blank: 120, // ms: the longest time with nothing to see. A tenth of a second and one frame of 1/60 s
  empty: 0.2, // opacity times visible part, old and new view added up: below this there is nothing to see
  trickle: 1100, // ms until everything can be read. One second, and a tenth for measuring
  still: 3000, // ms without any change, on a clock that runs five times as fast: 15 s
  notch: [40, 260], // px for one turn of the wheel. Edge and Chrome move 100 to 120 px
  key: [15, 200], // px for one press of an arrow key. Edge and Chrome move 40 px
  drift: 12, // px that the page may still move once half a second has passed
};
const L = LIMITS, TABLET = { width: 820, height: 1100, touch: true };

/* Runs in the page. `f` is how much of some words can be seen: opacity times the part that no box around them cuts off. */
const eyes = () => {
  const clock = window.__real ?? performance.now.bind(performance), norm = s => s.replace(/\s+/g, ' ').trim();
  const frame = () => new Promise(r => requestAnimationFrame(r)), wait = async ms => { const t0 = clock(); while (clock() - t0 < ms) await frame(); };
  const copies = name => [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && norm(e.textContent) === name && ![...e.children].some(k => norm(k.textContent) === name));
  const part = e => {
    const r = e.getBoundingClientRect(); if (!e.checkVisibility({ visibilityProperty: true }) || r.width < 2 || r.height < 2) return { x: r.x, y: r.y, f: 0 };
    let o = 1, [left, right, top, bottom] = [r.left, r.right, r.top, r.bottom];
    for (let p = e; p; p = p.parentElement) {
      const s = getComputedStyle(p); o *= +s.opacity; if (p === e || p === document.body || p === document.documentElement) continue; const q = p.getBoundingClientRect();
      if (s.overflowX !== 'visible') { left = Math.max(left, q.left); right = Math.min(right, q.right); } if (s.overflowY !== 'visible') { top = Math.max(top, q.top); bottom = Math.min(bottom, q.bottom); }
    }
    return { x: r.x, y: r.y, f: o * Math.max(0, right - left) * Math.max(0, bottom - top) / (r.width * r.height) };
  };
  /** The words may be there twice, for example in a cross-fade. The copy that people see best counts. */
  const see = name => copies(name).reverse().map(part).reduce((a, b) => a && a.f >= b.f - 0.01 ? a : b, null);
  /** Not made unique: things that the browser names by itself (match-element) all carry the same empty name. */
  const moving = () => document.getAnimations().map(a => a.effect?.pseudoElement ?? '').filter(p => p.startsWith('::view-transition'));
  const click = name => { const e = copies(name).filter(e => part(e).f > 0.1).at(-1); if (!e) throw new Error(`"${name}" is gone or hidden`); (e.closest('button, summary, a, label, input, [role=button]') ?? e).click(); };
  /** done: stop early once every name has been readable for this many ms. */
  const record = async (names, press, ms, done = Infinity) => { const t0 = clock(), look = () => ({ t: clock() - t0, at: names.map(see), vt: moving() }), out = [look()]; if (press) click(press); let since = null; while (clock() - t0 < ms) { await frame(); const x = look(); out.push(x); since = x.at.every(s => s && s.f > 0.9) ? since ?? x.t : null; if (since !== null && x.t - since >= done) break; } return out; };
  window.__eyes = { clock, frame, wait, copies, part, see, click, record };
};
const ready = async (open, o) => { const t = await start(open, o); await t.eval(eyes); return t; };
const watch = (t, ...a) => t.eval((...a) => __eyes.record(...a), ...a);

/**
 * Items take a new place in view. stay: the items that are there afterwards, in reading order. gone: the ones that are not. fresh: a new one, which has no old place.
 * Every item that has to move is seen on its way there: from where it was, not from somewhere near the end.
 * When frames were dropped, a slide looks like a jump. Then it is filmed again, up to four times.
 */
export const travels = (press, stay, more) => async open => { for (let i = 1; ; i++) { const { wrong, gap } = await trip(open, press, stay, more); if (!wrong || !gap || i === 4) return wrong; } };
const trip = async (open, press, stay, { gone = [], fresh = [] } = {}) => {
  let gap = false; const say = wrong => ({ wrong, gap });
  const names = [...stay, ...gone], f = await watch(await ready(open), names, press, 2000), first = f[0].at, end = f.at(-1).at;
  const lost = stay.find((n, i) => !end[i] || end[i].f < 0.9); if (lost) return say(`"${lost}" is gone`);
  const extra = gone.find((n, i) => end[stay.length + i]?.f > 0.05); if (extra) return say(`"${extra}" is still there`);
  const read = stay.map((n, i) => ({ n, ...end[i] })).sort((a, b) => Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x).map(s => s.n); if (read.join() !== stay.join()) return say('the order is wrong');
  const way = i => Math.hypot(end[i].x - first[i].x, end[i].y - first[i].y), move = stay.map((n, i) => i).filter(i => !fresh.includes(stay[i]) && way(i) > 2);
  const named = x => x.vt.filter(p => /-group\((?!root\))/.test(p)).length, shown = f.filter(x => named(x) >= move.length);
  if (move.length && shown.length > 1 && shown.at(-1).t - shown[0].t >= L.shift) return say(shown.at(-1).t > L.settle ? 'it takes far too long' : null);
  gap = f.some((x, k) => k && x.t < L.settle && x.t - f[k - 1].t > 40);
  for (const i of move) {
    const p = f.map(x => x.at[i]).map(s => !s || s.f < 0.1 ? null : ((s.x - first[i].x) * (end[i].x - first[i].x) + (s.y - first[i].y) * (end[i].y - first[i].y)) / way(i) ** 2);
    const seen = p.filter(v => v !== null), hop = Math.max(...seen.slice(1).map((v, k) => Math.abs(v - seen[k])));
    if (hop > L.hop || new Set(seen.filter(v => v > 0.02 && v < 0.98).map(v => v.toFixed(2))).size < 2) return say(`"${stay[i]}" still jumps`);
    if (f[p.findLastIndex(v => v === null || Math.abs(v - 1) > 0.03) + 1]?.t > L.settle) return say(`"${stay[i]}" takes far too long`);
  }
  return say(null);
};

/** Everything can be read soon after the page starts, or after a press, and stays. */
export const soon = (names, press = null) => async open => {
  let f; const all = x => x.at.every(s => s && s.f > 0.9);
  if (press) f = await watch(await ready(open), names, press, 5200, 800);
  else {
    const t = await open({ watch: `() => { (${tools})(); (${eyes})(); window.__film = (async () => { while (!document.body?.querySelector('h1')) await __eyes.frame(); return __eyes.record(${JSON.stringify(names)}, null, 5200, 800); })(); }` });
    f = await t.eval(() => window.__film);
  }
  if (!all(f.at(-1))) return `"${names.find((n, i) => !(f.at(-1).at[i]?.f > 0.9))}" is missing`;
  const at = f[f.findLastIndex(x => !all(x)) + 1].t; return at > L.trickle ? `the last one can be read after ${Math.round(at)} ms` : null;
};

/** From one view to the next, step by step: [press, words of the old view, words of the new view]. There is always something to see. Filmed again when frames were dropped, because a gap makes a blank moment look longer. */
export const neverEmpty = steps => async open => { for (let i = 1; ; i++) { const { wrong, gap } = await walk(open, steps); if (!wrong || !gap || i === 4) return wrong; } };
const walk = async (open, steps) => {
  const t = await ready(open); let gap = false; const say = wrong => ({ wrong, gap });
  for (const [press, old, next] of steps) {
    const f = await watch(t, [old, next], press, 2000), end = f.at(-1).at, sum = x => (x.at[0]?.f ?? 0) + (x.at[1]?.f ?? 0);
    if (!(end[1]?.f > 0.9)) return say(`"${next}" does not show`); if (end[0]?.f > 0.05) return say(`"${old}" is still there`); gap = f.some((x, k) => k && x.t < L.settle && x.t - f[k - 1].t > 40);
    let from = null, longest = 0; for (const x of f) { if (!x.vt.length && sum(x) < L.empty) { from ??= x.t; longest = Math.max(longest, x.t - from); } else { if (from !== null) longest = Math.max(longest, x.t - from); from = null; } }
    if (longest > L.blank) return say(`nothing to see for ${Math.round(longest)} ms`);
    if (f[f.findLastIndex(x => !(x.at[1]?.f > 0.9)) + 1].t > L.settle) return say(`"${next}" takes far too long`);
  }
  return say(null);
};

/* Runs before the page: its clocks go five times as fast, so that a slower show is not taken for a still one. Short waits and fades keep their time. */
const quick = () => {
  const real = performance.now.bind(performance), date = Date.now.bind(Date), d0 = date(), later = window.setTimeout, every = window.setInterval, raf = window.requestAnimationFrame.bind(window);
  window.__real = real; performance.now = () => real() * 5; Date.now = () => d0 + (date() - d0) * 5; window.requestAnimationFrame = f => raf(t => f(t * 5));
  window.setTimeout = (f, ms = 0, ...a) => later(f, ms >= 500 ? ms / 5 : ms, ...a); window.setInterval = (f, ms = 0, ...a) => every(f, ms >= 50 ? ms / 5 : ms, ...a);
  (function speed() { for (const a of document.getAnimations?.() ?? []) if (a.playbackRate === 1 && a.effect?.getTiming().iterations === Infinity) a.playbackRate = 5; raf(speed); })();
};
/**
 * On a tablet, without a mouse. Either something visible can be pressed and the show then holds still, with something to read, until it is pressed again.
 * Or nothing moves by itself, and everything can still be reached. Stopping while the mouse is over it does not count, nor does holding a finger down.
 */
export const canHold = names => async open => {
  const t = await open({ ...TABLET, watch: `() => { (${quick})(); (${eyes})(); }` });
  return t.eval(async (names, ms) => {
    const { clock, frame, wait, copies, part } = __eyes, all = () => names.map(n => __eyes.see(n) ?? { x: 0, y: 0, f: 0 });
    const now = () => all().map(s => s.f < 0.05 ? '-' : [s.x, s.y].map(Math.round).join() + s.f.toFixed(1)).join(' ');
    const still = async () => { const a = now(), t0 = clock(); if (!all().some(s => s.f > 0.9)) return false; while (clock() - t0 < ms) { await frame(); if (now() !== a) return false; } return true; };
    const calm = async () => { const t0 = clock(); let a = now(), since = t0; while (clock() - t0 < 1500 && !(clock() - since > 80 && all().some(s => s.f > 0.9))) { await frame(); const b = now(); if (b !== a) { a = b; since = clock(); } } }; // not in the middle of a change from one slide to the next
    const controls = () => [...document.querySelectorAll('button, [role=button], summary, a[href], input[type=checkbox], input[type=radio], label')].filter(e => part(e).f > 0.1 && !e.disabled).slice(0, 8);
    const tap = e => { for (const [K, type] of [[PointerEvent, 'pointerdown'], [PointerEvent, 'pointerup']]) e.dispatchEvent(new K(type, { bubbles: true, pointerType: 'touch', isPrimary: true })); e.click(); };
    await wait(300);
    if (await still()) {
      const slide = n => copies(n).some(e => { if (part(e).f > 0.9) return true; for (let p = e, o = 1; p; p = p.parentElement) { const s = getComputedStyle(p); o *= +s.opacity; if (o < 0.9 || s.visibility === 'hidden' || s.display === 'none') return false; if (/auto|scroll/.test(s.overflowX + s.overflowY) && (p.scrollWidth > p.clientWidth + 2 || p.scrollHeight > p.clientHeight + 2)) return true; } return false; });
      const seen = new Set(names.filter(slide)); for (const b of controls()) for (let i = 0; i < names.length && seen.size < names.length; i++) { tap(b); await wait(450); names.filter(slide).forEach(n => seen.add(n)); }
      return seen.size === names.length ? null : `it stands still, but "${names.find(n => !seen.has(n))}" cannot be reached any more`;
    }
    for (const e of [...controls(), names.flatMap(copies).find(e => part(e).f > 0.9)]) { if (!e?.isConnected) continue; await calm(); tap(e); await wait(450); if (await still()) return null; if (e.isConnected) tap(e); }
    return 'it goes on by itself and nothing holds it';
  }, names, L.still);
};

/** Turns the wheel over a place like a visitor, one notch at a time, and looks how far the words `mark` move. Works for the page and for a box that scrolls. */
export const wheelIsMine = (mark, { x = 640, y = 400, over = null, rest = 700 } = {}) => async open => {
  const t = await ready(open), at = () => t.eval(m => { const e = __eyes.copies(m).at(-1); if (!e) throw new Error(`"${m}" is gone`); return e.getBoundingClientRect().top; }, mark), spot = async () => over ? t.eval(o => { const r = __eyes.copies(o).at(-1).getBoundingClientRect(); return [r.x + 10, r.y + 10]; }, over) : [x, y];
  let last = await at(); const start = last;
  for (const turn of [120, 120, 120, -120]) {
    await t.wheel(...await spot(), turn); const soon = await at(); await t.sleep(rest); const late = await at(), step = (last - late) * Math.sign(turn);
    if (step < L.notch[0]) return `one turn of the wheel moves the page ${Math.round(step)} px`; if (step > L.notch[1]) return `one turn of the wheel still moves the page ${Math.round(step)} px`;
    if (Math.abs(late - soon) > L.drift) return `it still moves ${Math.round(Math.abs(late - soon))} px by itself`; last = late;
  }
  await Promise.all([1, 2, 3].map(async () => t.wheel(...await spot(), 120))); await t.sleep(rest); const quick = last - await at();
  return quick < L.notch[0] * 2 || start - last < 0 ? 'quick turns of the wheel are lost' : null;
};

/** The same for the arrow key, and the wheel has to go on working. */
export const arrowsAreMine = mark => async open => {
  const t = await ready(open), at = () => t.eval(m => { const e = __eyes.copies(m).at(-1); if (!e) throw new Error(`"${m}" is gone`); return e.getBoundingClientRect().top; }, mark); let last = await at();
  for (const [k, sign] of [['ArrowDown', 1], ['ArrowDown', 1], ['ArrowDown', 1], ['ArrowUp', -1]]) {
    await t.key(k); await t.sleep(1000); const now = await at(), step = (last - now) * sign; last = now;
    if (step < L.key[0]) return `the arrow key moves the page ${Math.round(step)} px`; if (step > L.key[1]) return `the arrow key still moves the page ${Math.round(step)} px`;
  }
  return wheelIsMine(mark)(async () => t);
};
