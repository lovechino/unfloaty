// What the two motion sets share: a page frame, a film of the page frame by frame, and ways to read it.
// The pilot (cases-motion.mjs) was graded with exactly this code, so a change here changes a result that is already published.
import { css, page, swap } from './cases.mjs';

export const site = (title, lang, style, body, script = '') => page(title, lang, `main { max-width: 600px; margin: 0 auto; padding: 30px 20px; }\n${style.trim()}`, `<main>\n${body.trim()}\n</main>`, script);
export const all = (...changes) => html => changes.reduce((h, f) => f(h), html);

/* Runs in the page. Finds things by their words, because a repair may change classes and structure. */
export const tools = () => {
  const norm = s => s.replace(/\s+/g, ' ').trim(), wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(requestAnimationFrame);
  const seek = name => [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && norm(e.textContent) === name).at(-1) ?? null;
  const find = name => { const e = seek(name); if (!e) throw new Error(`"${name}" is gone`); return e; };
  const click = name => { const e = find(name); (e.closest('button, summary, a, label, input, [role=button]') ?? e).click(); };
  /** Place, visible height and opacity of an element, counting everything around it. null when nothing of it is shown. */
  const state = e => {
    if (!e?.isConnected || !e.checkVisibility({ visibilityProperty: true })) return null;
    const r = e.getBoundingClientRect(); let o = 1, top = r.top, bottom = r.bottom, clip = '';
    for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); o *= +s.opacity; if (s.clipPath !== 'none') clip += s.clipPath; if (p !== e && p !== document.body && p !== document.documentElement && s.overflowY !== 'visible') { const q = p.getBoundingClientRect(); top = Math.max(top, q.top); bottom = Math.min(bottom, q.bottom); } }
    return { x: r.x, y: r.y, w: r.width, h: r.height, o, shown: Math.max(0, bottom - top), clip };
  };
  /** The same words may be there twice, for example in a cross-fade. The copy that people see counts. */
  const shownNow = name => {
    const same = [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && norm(e.textContent) === name && ![...e.children].some(k => norm(k.textContent) === name)).reverse().map(state), seen = s => s ? s.o * Math.min(1, s.shown) : -1;
    return same.reduce((a, b) => seen(b) > seen(a) + 0.01 ? b : a, null);
  };
  const groups = () => document.getAnimations().map(a => a.effect?.pseudoElement ?? '').filter(p => p.startsWith('::view-transition'));
  /** Does something, then notes where each name is in every frame. */
  const record = async (names, act, ms) => {
    const now = () => ({ at: names.map(shownNow), vt: groups() }), t0 = performance.now(), out = [{ t: 0, ...now() }];
    act?.(); while (performance.now() - t0 < ms) { await frame(); out.push({ t: performance.now() - t0, ...now() }); }
    return out;
  };
  const pace = { frames: 0, late: 0 }; let last = performance.now(); (function beat() { requestAnimationFrame(() => { const now = performance.now(); pace.frames++; if (now - last > 50) pace.late++; last = now; beat(); }); })();
  window.__m = { pace, norm, wait, frame, seek, find, click, state, record };
};
export const start = async (open, o) => { const t = await open(o); await t.eval(tools); return t; };
export const film = (t, names, press, ms = 1600) => t.eval((names, press, ms) => __m.record(names, press && (() => __m.click(press)), ms), names, press, ms);

/* Reads a film. k: which of the names. */
export const sig = s => s && s.o > 0.02 && (s.shown > 0.5 || !s.h) ? [s.x, s.y, s.w, s.h, s.shown].map(v => Math.round(v)).join() + s.o.toFixed(2) + s.clip : 'gone';
/** How many different looks there are between the first and the last one. */
export const between = (f, k = 0, of = sig) => { const a = f.map(x => of(x.at[k])), ends = new Set([a[0], a.at(-1)]); return new Set(a.filter(x => !ends.has(x))).size; };
export const place = axis => s => s ? String(Math.round(s[axis])) : 'gone';
/** When the thing has reached its last look for good, in ms after the click. */
export const settled = (f, k = 0) => { const end = f.at(-1).at[k]; if (!end) return null; const near = s => s && Math.abs(s.x - end.x) < 2 && Math.abs(s.y - end.y) < 2 && Math.abs(s.shown - end.shown) < 2 && Math.abs(s.o - end.o) < 0.06; let i = f.length - 1; while (i > 0 && near(f[i - 1].at[k])) i--; return f[i].t; };
export const readable = s => !!s && s.o > 0.9 && s.shown > s.h * 0.95;

/** A busy computer drops frames, and a film with gaps proves nothing. Then the check runs again, up to three times. */
export const calm = check => async open => {
  for (let i = 1; ; i++) {
    const tabs = [], result = await check(async o => { const t = await open(o); tabs.push(t); return t; });
    const late = await Promise.all(tabs.map(t => t.eval(() => window.__m ? __m.pace.late / Math.max(1, __m.pace.frames) : 0))); if (i === 3 || Math.max(...late) < 0.05) return result;
  }
};

/** Good repairs that also "improve" something else. They must be caught. */
export const OVERDONE = { 'another title colour and size': css('h1 { color: #8a7b6c; font-size: 1.4em; }'), 'a sentence nobody asked for': swap(['</main>', '<p>We hope you like it here.</p></main>']) };
