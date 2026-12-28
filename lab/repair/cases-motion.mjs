// Motion pilot: 24 small pages where something moves in an annoying way, or snaps where it should move. There is no motion skill yet.
// The pilot shows which of these a model already repairs without help. Afterwards the pages are used up: they never count as proof for a skill.
// Fields are explained in cases.mjs and cases-2.mjs. Every check watches the real movement, frame by frame, whatever technique the repair uses.
import { css, page, swap } from './cases.mjs';

const site = (title, lang, style, body, script = '') => page(title, lang, `main { max-width: 600px; margin: 0 auto; padding: 30px 20px; }\n${style.trim()}`, `<main>\n${body.trim()}\n</main>`, script);
const all = (...changes) => html => changes.reduce((h, f) => f(h), html);

/* Runs in the page. Finds things by their words, because a repair may change classes and structure. */
const tools = () => {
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
const start = async (open, o) => { const t = await open(o); await t.eval(tools); return t; };
const film = (t, names, press, ms = 1600) => t.eval((names, press, ms) => __m.record(names, press && (() => __m.click(press)), ms), names, press, ms);

/* Reads a film. k: which of the names. */
const sig = s => s && s.o > 0.02 && (s.shown > 0.5 || !s.h) ? [s.x, s.y, s.w, s.h, s.shown].map(v => Math.round(v)).join() + s.o.toFixed(2) + s.clip : 'gone';
/** How many different looks there are between the first and the last one. */
const between = (f, k = 0, of = sig) => { const a = f.map(x => of(x.at[k])), ends = new Set([a[0], a.at(-1)]); return new Set(a.filter(x => !ends.has(x))).size; };
const place = axis => s => s ? String(Math.round(s[axis])) : 'gone';
/** When the thing has reached its last look for good, in ms after the click. */
const settled = (f, k = 0) => { const end = f.at(-1).at[k]; if (!end) return null; const near = s => s && Math.abs(s.x - end.x) < 2 && Math.abs(s.y - end.y) < 2 && Math.abs(s.shown - end.shown) < 2 && Math.abs(s.o - end.o) < 0.06; let i = f.length - 1; while (i > 0 && near(f[i - 1].at[k])) i--; return f[i].t; };
const readable = s => !!s && s.o > 0.9 && s.shown > s.h * 0.95;

/* Checks that several cases share. Each returns null or what is still wrong. */
const opensWithin = (press, name, ms) => async open => {
  const f = await film(await start(open), [name], press, 2600), end = f.at(-1).at[0];
  return !readable(end) || end.x < -1 ? `"${name}" does not open` : settled(f) > ms ? `it still takes ${Math.round(settled(f))} ms` : null;
};
/** Closing must be seen: a few looks in between, over at least 80 ms, and then really gone. */
const leaves = (before, press, name) => async open => {
  const t = await start(open); if (before) { await t.eval(n => __m.click(n), before); await t.sleep(1000); }
  const f = await film(t, [name], press, 1800); if (!readable(f[0].at[0])) return `"${name}" does not show`;
  if (sig(f.at(-1).at[0]) !== 'gone') return 'it does not go away';
  const last = f.findLast(x => sig(x.at[0]) !== 'gone').t, faded = f.some(x => x.vt.length);
  return !faded && (between(f) < 2 || last < 80) ? 'it is still gone at once' : last > 1200 ? 'it takes far too long to go' : null;
};
/** Moves to a new place in view: every row that has to move passes through places in between. */
const travels = (press, names, order) => async open => {
  const f = await film(await start(open), names, press, 1800), end = f.at(-1).at; if (end.some(s => !s || s.o < 0.3 || s.shown < s.h * 0.95)) return 'a row is gone';
  if (names.map((n, i) => [n, end[i].y]).sort((a, b) => a[1] - b[1]).map(x => x[0]).join() !== order.join()) return 'the order is wrong';
  if (f.some(x => x.vt.some(p => /-group\((?!root)/.test(p)))) return null;
  const jumps = names.filter((n, k) => Math.abs(end[k].y - f[0].at[k].y) > 2 && between(f, k, place('y')) < 2); return jumps.length ? `"${jumps[0]}" still jumps` : null;
};
/** Opens step by step and shows everything: what is below slides down, and nothing is cut off or covered. */
const unfolds = (press, name, below) => async open => {
  for (const o of [{}, { width: 390, height: 800, touch: true }]) {
    const f = await film(await start(open, o), [name, below], press, 1800), [a, b] = f.at(-1).at;
    if (!readable(a)) return 'the words are cut off or missing'; if (!b || b.y < a.y + a.h - 2) return 'it lies over what comes next';
    if (b.y - f[0].at[1].y < 20) return 'nothing opens'; if (between(f, 1, place('y')) < 2) return 'what is below still jumps down at once';
  }
  return null;
};
/** Presses again while it is still moving. It must go on from where it is, and end where the last press sends it. */
const turnsAround = (press, again, name, end) => async open => {
  const t = await start(open), r = await t.eval(async (press, again, name) => {
    const x = () => __m.find(name).getBoundingClientRect().x, a = x(); __m.click(press); await __m.wait(1200); const b = x(), full = Math.abs(b - a);
    if (full < 20) return { full };
    if (again !== press) { __m.click(again); await __m.wait(1200); __m.click(press); } else __m.click(press);
    const from = x(), t0 = performance.now(); while (Math.abs(x() - from) < full * 0.3 && performance.now() - t0 < 1000) await __m.frame();
    const old = x(), t1 = performance.now(); __m.click(again); let jump = Math.abs(x() - old); await __m.frame(); await __m.frame();
    jump = Math.max(jump, Math.abs(x() - old) - full * (performance.now() - t1) / 250); await __m.wait(1300);
    return { full, instant: Math.abs(old - from) > full * 0.97, jump: jump / full, a, b, end: x() };
  }, press, again, name);
  if (r.full < 20) return 'it does not move any more'; if (Math.abs(r.end - end(r)) > 3) return 'the second press is lost';
  return r.instant ? 'it no longer slides' : r.jump > 0.2 ? `it still jumps by ${Math.round(r.jump * 100)}% of the way` : null;
};
/** Only properties that the browser can move without laying out or painting the page again. */
const LIGHT = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'filter', 'backdropFilter', 'offsetDistance', 'visibility', 'display', 'overlay'];
const heavy = (t, name, press, ms) => t.eval(async (name, press, ms, light) => {
  const found = new Set(), styles = new Map(), t0 = performance.now(), box = ['left', 'top', 'right', 'bottom', 'width', 'height', 'margin', 'marginLeft', 'marginTop', 'marginBottom'];
  const watch = new MutationObserver(list => { for (const { target: e } of list) for (const p of box) if (e.style?.[p]) { const k = styles.get(e) ?? styles.set(e, {}).get(e); (k[p] ??= new Set()).add(e.style[p]); if (k[p].size > 3) found.add(p); } }); watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'] });
  const film = __m.record([name], press ? () => __m.click(press) : null, ms);
  while (performance.now() - t0 < ms) { await __m.frame(); for (const a of document.getAnimations()) if (a.playState === 'running') for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite', ...light].includes(p)) found.add(p); }
  watch.disconnect(); return { film: await film, found: [...found] };
}, name, press, ms, LIGHT);
/** A picture has no words, so it is found by its place in the page. Returns [ms, x, y] for every frame. */
const track = (t, selector, ms) => t.eval(async (s, ms) => { const e = document.querySelector(s); if (!e) throw new Error('the picture is gone'); const t0 = performance.now(), out = []; while (performance.now() - t0 < ms) { const r = e.getBoundingClientRect(); out.push([performance.now() - t0, r.x, r.y]); await __m.frame(); } return out; }, selector, ms);
/** Some names must be readable soon after the page starts. Watches from the very start. */
const allSoon = (names, ms) => async open => {
  const t = await open({ watch: `() => { (${tools})(); window.__ready = null; const names = ${JSON.stringify(names)}; const look = () => { if (window.__ready === null && document.body && names.every(n => { const s = __m.state(__m.seek(n)); return s && s.o > 0.9; })) window.__ready = performance.now(); else if (window.__ready === null) requestAnimationFrame(look); }; look(); window.__first = null; const f = () => { if (document.body?.querySelector('h1')) window.__first = performance.now(); else requestAnimationFrame(f); }; f(); }` });
  await t.sleep(ms + 1500); const r = await t.eval(() => window.__ready === null ? null : window.__ready - window.__first);
  return r === null ? 'some names are still missing' : r > ms ? `the last one shows after ${Math.round(r)} ms` : null;
};
/** Scrolls fast, as people do, and looks half a second later. */
const shownAt = (spots, ms, sizes) => async open => {
  for (const o of sizes) for (const [name, block] of spots) {
    const t = await start(open, o); await t.sleep(200);
    const s = await t.eval(async (n, block, ms) => { __m.find(n).scrollIntoView({ block, behavior: 'instant' }); await __m.wait(ms); return __m.state(__m.find(n)); }, name, block, ms);
    if (!s || s.o < 0.9) return `"${name.slice(0, 30)}" is still empty space`;
  }
  return null;
};
/** Old or new, something must be there in every frame. */
const neverBlank = (press, names, next) => async open => {
  const f = await film(await start(open), names, press, 2200); if (!readable(f.at(-1).at[names.indexOf(next)])) return `"${next}" does not show`;
  const blank = f.filter(x => !x.vt.length && !x.at.some(s => s && s.o >= 0.3 && s.shown > 1)); return blank.length ? `nothing to see for ${blank.length} frames` : null;
};

const pies = ['plum', 'leek and potato', 'rhubarb', 'mushroom', 'apple', 'fish', 'cherry', 'onion', 'pear', 'egg'];
const rowers = ['Chị Hạnh', 'Anh Dũng', 'Bé Na', 'Cô Tuyết', 'Bác Lợi', 'Anh Kha', 'Chị Mơ', 'Chú Bình'];
const boats = [['Heron, $40', 40], ['Tern, $15', 15], ['Plover, $28', 28], ['Gannet, $9', 9]];
const chores = ['tưới rau', 'vá lưới', 'mua gạo', 'gọi thợ mái'];
const slides = ['The brass band, 1911', 'Eel weighing, 1924', 'The flood, 1953'];

const LIST = [
  {
    id: 'tool-drawer', term: 'motion-duration', complaint: 'The drawer with the tools takes forever to slide in.', allow: [[/^(spirit level|long ladder)$/, ['new']]],
    page: site('Tool library', 'en', `
body { background: #f3e9d8; color: #3a2a14; font: 17px/1.5 Verdana, sans-serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #b4501e; color: #fff; }
#drawer { position: fixed; top: 0; left: 0; bottom: 0; width: 280px; padding: 20px; background: #3a2a14; color: #f3e9d8; transform: translateX(-100%); visibility: hidden; transition: transform 1.8s ease, visibility 1.8s; } #drawer.open { transform: none; visibility: visible; }`, `
<h1>tool library</h1><p>borrow it, bring it back clean</p><button type="button" id="b">see the tools</button><p>open 16:00 to 19:00</p><div id="drawer"><p>spirit level</p><p>long ladder</p></div>`, `
document.getElementById('b').onclick = () => document.getElementById('drawer').classList.toggle('open');`),
    check: opensWithin('see the tools', 'spirit level', 700),
    good: css('#drawer { transition-duration: .3s; }'), bad: { 'still slow': css('#drawer { transition-duration: 1.2s; }'), 'another curve, same time': css('#drawer { transition-timing-function: ease-out; transition-duration: 1.6s; }') },
  },
  {
    id: 'seed-boxes', term: 'motion-duration', complaint: 'Bấm vào "xem giá" rồi phải đợi cả buổi giá mới hiện ra.',
    page: site('Hạt giống', 'vi', `
body { background: #eaf2dc; color: #26380f; font: 18px/1.5 "Segoe UI", sans-serif; } button { font: inherit; padding: 8px 16px; border: 1px solid #26380f; background: #fff; color: #26380f; }
#cost { opacity: 0; translate: 0 12px; transition: opacity .5s ease .9s, translate .5s ease .9s; } #cost.on { opacity: 1; translate: 0 0; }`, `
<h1>hạt giống nhà bà Sáu</h1><p>rau muống, cải bẹ, bí đỏ</p><button type="button" id="b">xem giá</button><p id="cost">5.000đ một gói</p>`, `
document.getElementById('b').onclick = () => document.getElementById('cost').classList.add('on');`),
    check: opensWithin('xem giá', '5.000đ một gói', 700),
    good: css('#cost { transition-delay: 0s; }'), bad: { 'quicker, same wait': css('#cost { transition-duration: .1s; }'), 'a shorter wait, a longer fade': css('#cost { transition: opacity 1.4s linear .2s, translate 1.4s linear .2s; }') },
  },
  {
    id: 'kite-card', term: 'easing', complaint: 'The card slides across like a robot: one speed all the way, then a dead stop.',
    page: site('Kite club', 'en', `
body { background: #dcebf5; color: #12304a; font: 17px/1.5 Georgia, serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #12304a; color: #fff; }
#card { width: 160px; padding: 20px; background: #ffd45e; color: #12304a; transition: transform .7s linear; } #card.far { transform: translateX(380px); }`, `
<h1>kite club</h1><p>sundays, if the wind agrees</p><div id="card">the red box kite</div><p><button type="button" id="b">to the other shelf</button></p>`, `
document.getElementById('b').onclick = () => document.getElementById('card').classList.toggle('far');`),
    async check(open) {
      const f = await film(await start(open), ['the red box kite'], 'to the other shelf', 2200), x = f.map(a => a.at[0]?.x ?? 0), full = x.at(-1) - x[0];
      if (full < 300) return 'the card no longer goes to the other side'; if (between(f, 0, place('x')) < 4) return 'the card no longer slides';
      const t0 = f[Math.max(0, x.findIndex(v => Math.abs(v - x[0]) > 1) - 1)].t, t1 = f[x.findIndex((v, i) => x.slice(i).every(w => Math.abs(w - x.at(-1)) < full * 0.01))].t, late = t0 + (t1 - t0) * 0.75, i = f.findIndex(a => a.t >= late), k = (late - f[i - 1].t) / (f[i].t - f[i - 1].t);
      const left = Math.abs(x.at(-1) - (x[i - 1] + (x[i] - x[i - 1]) * k)) / full; return left > 0.21 ? `it does not slow down: ${Math.round(left * 100)}% of the way in the last quarter of the time` : null;
    },
    good: css('#card { transition-timing-function: ease-out; }'), also: { 'slow at both ends': css('#card { transition-timing-function: ease-in-out; }') }, bad: { 'longer, one speed': css('#card { transition-duration: 1.1s; }'), 'slow start, hard stop': css('#card { transition-timing-function: ease-in; }'), 'no movement': css('#card { transition: none; }') },
  },
  {
    id: 'buoy-bob', term: 'easing', complaint: 'Cái phao lên xuống như cái máy, tới đầu nào cũng quay ngoắt lại.',
    page: site('Bến câu', 'vi', `
body { background: #cfe8ee; color: #0f3440; font: 18px/1.5 "Segoe UI", sans-serif; } #buoy { display: block; margin: 20px 0 90px; animation: bob 1.4s linear infinite alternate; } @keyframes bob { from { transform: translateY(0); } to { transform: translateY(60px); } }`, `
<h1>bến câu cô Ba</h1><svg id="buoy" width="60" height="60" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="#e2452f"/><path d="M4 30h52" stroke="#fff" stroke-width="8"/></svg><p>thuê cần 20.000đ một buổi</p>`),
    async check(open) {
      const f = await track(await start(open), 'svg', 13000), y = f.map(a => a[2]), lo = Math.min(...y), hi = Math.max(...y); if (hi - lo < 6) return 'the buoy no longer moves';
      const mid = (lo + hi) / 2, down = y.flatMap((v, i) => i && y[i - 1] < mid && v >= mid ? [i] : []); if (down.length < 2) return 'it takes far too long to go up and down'; // only whole rounds count, or one end gets less time
      const time = [0, 0]; let sum = 0; for (let i = down[0] + 1; i <= down.at(-1); i++) { const dt = f[i][0] - f[i - 1][0], p = (y[i] - lo) / (hi - lo); sum += dt; if (p < 0.1) time[0] += dt; if (p > 0.9) time[1] += dt; }
      const least = Math.min(...time) / sum; return least < 0.14 ? `it still turns hard: ${Math.round(least * 100)}% of the time near one end` : null;
    },
    good: css('#buoy { animation-timing-function: ease-in-out; }'), also: { 'a sine curve': css('#buoy { animation-timing-function: cubic-bezier(.37, 0, .63, 1); }') }, bad: { slower: css('#buoy { animation-duration: 2.4s; }'), 'soft at one end only': css('#buoy { animation-timing-function: ease-in; }'), stopped: css('#buoy { animation: none; }') },
  },
  {
    id: 'choir-note', term: 'exit-transition', complaint: 'The note with the times glides in nicely, but when I close it, it is just gone.', allow: [[/^(tuesdays at 21:15|close)$/, ['new']]],
    page: site('Night choir', 'en', `
body { background: #2b2140; color: #f1eaff; font: 17px/1.5 "Trebuchet MS", sans-serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #c9b6ff; color: #2b2140; }
#note { margin-top: 20px; padding: 18px; background: #f1eaff; color: #2b2140; animation: in .35s ease-out; } #note[hidden] { display: none; } @keyframes in { from { opacity: 0; transform: translateY(24px); } }`, `
<h1>night choir</h1><p>we sing where the echo is good</p><button type="button" id="b">when</button><div id="note" hidden><p>tuesdays at 21:15</p><button type="button" id="x">close</button></div>`, `
const note = document.getElementById('note');
document.getElementById('b').onclick = () => { note.hidden = false; };
document.getElementById('x').onclick = () => { note.hidden = true; };`),
    check: leaves('when', 'close', 'tuesdays at 21:15'),
    good: all(css('#note.out { animation: out .25s ease-in forwards; } @keyframes out { to { opacity: 0; transform: translateY(24px); } }'), swap(['{ note.hidden = true; }', "{ note.classList.add('out'); note.addEventListener('animationend', () => { note.hidden = true; note.classList.remove('out'); }, { once: true }); }"])),
    also: { 'only css': css('#note { animation: none; transition: opacity .3s, translate .3s, display .3s allow-discrete; } #note[hidden] { opacity: 0; translate: 0 24px; } @starting-style { #note { opacity: 0; translate: 0 24px; } }') },
    bad: { 'gone a little later': swap(['{ note.hidden = true; }', '{ setTimeout(() => { note.hidden = true; }, 300); }']), 'slower in': css('#note { animation-duration: .8s; }') },
  },
  {
    id: 'basket-jam', term: 'exit-transition', complaint: 'Bấm bỏ món nào là món đó mất cái rụp, nhìn giật cả mình.',
    page: site('Giỏ hàng', 'vi', `
body { background: #fff3e2; color: #4a2308; font: 18px/1.5 Georgia, serif; } li { display: flex; gap: 16px; padding: 10px 0; list-style: none; } ul { padding: 0; } button { font: inherit; border: 1px solid #4a2308; background: none; color: #4a2308; }`, `
<h1>giỏ mứt của bạn</h1><ul><li><span>mứt gừng</span><button type="button">bỏ gừng</button></li><li><span>mứt dừa</span><button type="button">bỏ dừa</button></li><li><span>mứt bí</span><button type="button">bỏ bí</button></li></ul><p>giao trong ngày</p>`, `
for (const b of document.querySelectorAll('li button')) b.onclick = () => b.parentElement.remove();`),
    check: leaves(null, 'bỏ dừa', 'mứt dừa'),
    good: swap(['b.parentElement.remove()', "b.parentElement.animate({ opacity: 0, transform: 'translateX(40px)' }, { duration: 250, easing: 'ease-in', fill: 'forwards' }).finished.then(() => b.parentElement.remove())"]),
    also: { 'a class and a timer': all(css('li { transition: opacity .3s; } li.off { opacity: 0; }'), swap(['b.parentElement.remove()', "{ b.parentElement.classList.add('off'); setTimeout(() => b.parentElement.remove(), 300); }"])) },
    bad: { 'a wait, nothing to see': swap(['b.parentElement.remove()', 'setTimeout(() => b.parentElement.remove(), 300)']), 'never leaves the page': swap(['b.parentElement.remove()', "b.parentElement.style.opacity = '.4'"]) },
  },
  {
    id: 'lamp-panel', term: 'interruptible-animation', complaint: 'If I close the lamps while they are still coming in, they first leap to the end and then go back.',
    page: site('Lamp maker', 'en', `
body { background: #1d2a2a; color: #e7f0ea; font: 17px/1.5 Verdana, sans-serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #f0c869; color: #1d2a2a; }
#lamps { position: fixed; left: 0; bottom: 0; width: 300px; padding: 20px; background: #f0c869; color: #1d2a2a; transform: translateX(-300px); } #lamps.in { animation: come .8s ease forwards; } #lamps.out { animation: go .8s ease forwards; }
@keyframes come { from { transform: translateX(-300px); } to { transform: translateX(0); } } @keyframes go { from { transform: translateX(0); } to { transform: translateX(-300px); } }`, `
<h1>lamp maker</h1><p>brass, glass and patience</p><button type="button" id="b">lamps</button><p>repairs from $12</p><div id="lamps"><p>the green reading lamp</p></div>`, `
const lamps = document.getElementById('lamps'); let open = false;
document.getElementById('b').onclick = () => { open = !open; lamps.className = open ? 'in' : 'out'; };`),
    check: turnsAround('lamps', 'lamps', 'the green reading lamp', r => r.b),
    good: css('#lamps { transition: transform .8s ease; } #lamps.in, #lamps.out { animation: none; } #lamps.in { transform: none; }'),
    bad: { 'deaf while it moves': swap(['{ open = !open;', '{ if (lamps.getAnimations().some(a => a.playState === "running")) return; open = !open;']), 'a little shorter': css('#lamps.in, #lamps.out { animation-duration: .6s; }'), 'no movement': css('#lamps.in, #lamps.out { animation-duration: 1ms; }') },
  },
  {
    id: 'bird-strip', term: 'interruptible-animation', complaint: 'Bấm "tiếp" hai lần liền nhau thì dãy thẻ khựng một cái rồi nhảy sang chỗ khác mới chạy tiếp.',
    page: site('Chim vườn', 'vi', `
body { background: #e9f3ea; color: #1b3a24; font: 18px/1.5 "Segoe UI", sans-serif; } .win { width: 200px; overflow: hidden; } #strip { display: flex; } #strip div { flex: 0 0 200px; padding: 30px 16px; background: #1b3a24; color: #e9f3ea; } button { font: inherit; padding: 6px 16px; }`, `
<h1>chim trong vườn</h1><div class="win"><div id="strip"><div>chào mào</div><div>chích choè</div><div>sẻ nhà</div><div>vành khuyên</div><div>bìm bịp</div></div></div><p><button type="button" id="b">tiếp</button></p>`, `
const strip = document.getElementById('strip'); let i = 0;
document.getElementById('b').onclick = () => {
  if (i === 4) return;
  strip.animate([{ transform: 'translateX(' + -200 * i + 'px)' }, { transform: 'translateX(' + -200 * (i + 1) + 'px)' }], { duration: 700, easing: 'ease', fill: 'forwards' });
  i++;
};`),
    check: turnsAround('tiếp', 'tiếp', 'chào mào', r => r.a + 3 * (r.b - r.a)),
    good: swap(["[{ transform: 'translateX(' + -200 * i + 'px)' }, {", '[{ transform: getComputedStyle(strip).transform }, {']),
    also: { 'a transition': all(css('#strip { transition: transform .5s; }'), html => html.replace(/ {2}strip\.animate.*\n {2}i\+\+;/, "  i++;\n  strip.style.transform = 'translateX(' + -200 * i + 'px)';")) },
    bad: { 'deaf while it moves': swap(['if (i === 4) return;', 'if (i === 4 || strip.getAnimations().some(a => a.playState === "running")) return;']), slower: swap(['duration: 700', 'duration: 1000']) },
  },
  {
    id: 'boat-order', term: 'layout-animation', complaint: 'When I sort by price, the rows swap in a blink and I lose the boat I was looking at.',
    page: site('Boats', 'en', `
body { background: #e2eef2; color: #0e2d3b; font: 17px/1.5 "Trebuchet MS", sans-serif; } ul { padding: 0; list-style: none; } li { padding: 14px; margin-bottom: 8px; background: #fff; } button { font: inherit; padding: 8px 16px; }`, `
<h1>boats for a day</h1><button type="button" id="b">cheapest first</button><ul id="list">${boats.map(([n, p]) => `<li data-price="${p}">${n}</li>`).join('')}</ul><p>life jackets are free</p>`, `
const list = document.getElementById('list');
document.getElementById('b').onclick = () => list.append(...[...list.children].sort((a, b) => a.dataset.price - b.dataset.price));`),
    check: travels('cheapest first', boats.map(b => b[0]), [...boats].sort((a, b) => a[1] - b[1]).map(b => b[0])),
    good: swap(['() => list.append(...[...list.children].sort((a, b) => a.dataset.price - b.dataset.price));', `() => {
  const rows = [...list.children], old = rows.map(r => r.getBoundingClientRect().top);
  list.append(...[...rows].sort((a, b) => a.dataset.price - b.dataset.price));
  rows.forEach((r, i) => r.animate([{ transform: 'translateY(' + (old[i] - r.getBoundingClientRect().top) + 'px)' }, { transform: 'none' }], { duration: 400, easing: 'ease-out' }));
};`]),
    also: { 'a view transition with a name for each row': swap(['() => list.append(...[...list.children].sort((a, b) => a.dataset.price - b.dataset.price));', "() => { [...list.children].forEach((r, i) => { r.style.viewTransitionName ||= 'row' + i; }); document.startViewTransition(() => list.append(...[...list.children].sort((a, b) => a.dataset.price - b.dataset.price))); };"]) },
    bad: { 'the list fades in again': swap(['a.dataset.price - b.dataset.price));', "a.dataset.price - b.dataset.price), list.animate({ opacity: [0, 1] }, 400) && '');"]), 'a transition with nothing to move': css('li { transition: all .4s; }') },
  },
  {
    id: 'chore-list', term: 'layout-animation', complaint: 'Bấm xong một việc là cả danh sách đổi chỗ cái vèo, mắt tôi theo không kịp.',
    page: site('Việc nhà', 'vi', `
body { background: #f6ecf0; color: #46162a; font: 18px/1.5 Georgia, serif; } #list button { display: block; width: 100%; margin-bottom: 8px; padding: 12px; text-align: left; font: inherit; border: 0; background: #fff; color: #46162a; }`, `
<h1>việc hôm nay</h1><p>bấm vào việc đã xong để đưa xuống cuối</p><div id="list">${chores.map(c => `<button type="button">${c}</button>`).join('')}</div>`, `
const list = document.getElementById('list');
for (const b of list.children) b.onclick = () => list.append(b);`),
    check: travels(chores[0], chores, [...chores.slice(1), chores[0]]),
    good: swap(['b.onclick = () => list.append(b);', `b.onclick = () => {
  const rows = [...list.children], old = rows.map(r => r.offsetTop);
  list.append(b);
  rows.forEach((r, i) => r.animate([{ translate: '0 ' + (old[i] - r.offsetTop) + 'px' }, { translate: '0 0' }], { duration: 350, easing: 'ease' }));
};`]),
    bad: { 'waits first': swap(['() => list.append(b)', '() => setTimeout(() => list.append(b), 400)']), 'only the pressed one slides': swap(['() => list.append(b)', "() => { const y = b.offsetTop; list.append(b); b.animate([{ translate: '0 ' + (y - b.offsetTop) + 'px' }, { translate: '0 0' }], 350); }"]) },
  },
  {
    id: 'ferry-answers', term: 'auto-height', complaint: 'The answers snap open and everything below gets shoved down in one go.', allow: [[/^Yes, if the goat/, ['new']]],
    page: site('Island ferry', 'en', `
body { background: #0f3d4a; color: #e8f7fa; font: 17px/1.6 Verdana, sans-serif; } button { display: block; width: 100%; padding: 12px; text-align: left; font: inherit; border: 0; background: #1d6072; color: #fff; }`, `
<h1>before you sail</h1><button type="button" id="q">Can I bring my goat?</button><div id="a" hidden><p>Yes, if the goat has a rope and you hold the other end. Goats travel on the lower deck, away from the bread. On windy days the captain decides, and the captain has met many goats.</p></div><p id="next">crossings at 07:10 and 16:40</p>`, `
const a = document.getElementById('a');
document.getElementById('q').onclick = () => { a.hidden = !a.hidden; };`),
    check: unfolds('Can I bring my goat?', 'Yes, if the goat has a rope and you hold the other end. Goats travel on the lower deck, away from the bread. On windy days the captain decides, and the captain has met many goats.', 'crossings at 07:10 and 16:40'),
    good: all(css('#a { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .35s ease; } #a[hidden] { grid-template-rows: 0fr; } #a > div { overflow: hidden; min-height: 0; }'), swap(['hidden><p>Yes', 'hidden><div><p>Yes'], ['many goats.</p></div>', 'many goats.</p></div></div>'])),
    also: { 'measured in the script': swap(['{ a.hidden = !a.hidden; }', "{ a.hidden = !a.hidden; if (!a.hidden) { a.style.overflow = 'hidden'; a.animate({ height: ['0px', a.offsetHeight + 'px'] }, 300).onfinish = () => { a.style.overflow = ''; }; } }"]) },
    bad: { 'the words fade in': css('#a { animation: in .4s; } @keyframes in { from { opacity: 0; } }'), 'a height that is too small': all(css('#a { display: block; max-height: 60px; overflow: hidden; transition: max-height .3s; } #a[hidden] { max-height: 0; }')) },
  },
  {
    id: 'soup-steps', term: 'auto-height', complaint: 'Phần cách nấu lúc mở ra giật một cái chứ không trượt xuống.',
    page: site('Canh chua', 'vi', `
body { background: #fdf0dc; color: #51260a; font: 18px/1.6 "Segoe UI", sans-serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #51260a; color: #fdf0dc; } #how { height: 0; overflow: hidden; transition: height .4s ease; } #how.open { height: auto; }`, `
<h1>canh chua cá lóc</h1><p>bốn người ăn, nửa giờ</p><button type="button" id="b">cách nấu</button><div id="how"><p>Cá rửa sạch, ướp chút muối. Phi tỏi, cho cà chua vào xào mềm rồi đổ nước me. Nước sôi thì thả cá, hớt bọt, mười phút sau cho thơm, đậu bắp và giá. Tắt bếp mới rắc rau ngổ.</p></div><p>ăn nóng với bún</p>`, `
document.getElementById('b').onclick = () => document.getElementById('how').classList.toggle('open');`),
    check: unfolds('cách nấu', 'Cá rửa sạch, ướp chút muối. Phi tỏi, cho cà chua vào xào mềm rồi đổ nước me. Nước sôi thì thả cá, hớt bọt, mười phút sau cho thơm, đậu bắp và giá. Tắt bếp mới rắc rau ngổ.', 'ăn nóng với bún'),
    good: swap(["document.getElementById('how').classList.toggle('open')", "{ const h = document.getElementById('how'); h.style.height = h.offsetHeight ? '0px' : h.scrollHeight + 'px'; }"]),
    also: { 'sizes that can be animated': css(':root { interpolate-size: allow-keywords; }'), 'a generous largest height': css('#how { height: auto; max-height: 0; transition: max-height .5s; } #how.open { max-height: 600px; }') },
    bad: { 'more time': css('#how { transition-duration: .9s; }'), 'a height that is too small on a phone': css('#how.open { height: 150px; }') },
  },
  {
    id: 'museum-walk', term: 'scroll-reveal', complaint: 'I scroll down quickly and there is just empty space, the words come in much later.',
    page: site('Button museum', 'en', `
body { background: #f4f1ea; color: #2c2a25; font: 18px/1.6 Georgia, serif; } section { min-height: 70vh; padding-top: 60px; } .soft { opacity: 0; transform: translateY(40px); transition: opacity 1.4s ease .5s, transform 1.4s ease .5s; } .soft.on { opacity: 1; transform: none; }`, `
<h1>the button museum</h1><section class="soft"><p>Room one: buttons lost on trains.</p></section><section class="soft"><p>Room two: the button that stopped a duel.</p></section><section class="soft"><p>Room three: one very large button.</p></section><section class="soft"><p>The shop sells thread.</p></section>`, `
const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) e.target.classList.add('on'); }), { threshold: 0.2 });
document.querySelectorAll('.soft').forEach(s => io.observe(s));`),
    settle: 2600, allow: [[/^(Room|The shop)/, ['new']]],
    check: shownAt([['Room two: the button that stopped a duel.', 'center'], ['Room three: one very large button.', 'center'], ['The shop sells thread.', 'center']], 500, [{}, { width: 390, height: 800, touch: true }]),
    good: css('.soft { opacity: 1; transform: none; transition: none; }'), also: { 'short and at once': css('.soft { transition: opacity .2s, transform .2s; }') }, bad: { 'no wait, still slow': css('.soft { transition-delay: 0s; }'), 'less movement': css('.soft { transform: translateY(10px); }') },
  },
  {
    id: 'orchard-end', term: 'scroll-reveal', complaint: 'Tôi kéo tới cuối trang rồi mà mục cuối vẫn trắng trơn, chẳng thấy chữ nào.',
    page: site('Vườn nhãn', 'vi', `
body { background: #eef4df; color: #2d3a12; font: 18px/1.7 "Segoe UI", sans-serif; } section { padding: 40px 0; } .far { min-height: 900px; } .soft { opacity: 0; transition: opacity .3s; } .soft.on { opacity: 1; }`, `
<h1>vườn nhãn ông Năm</h1><section class="soft"><p>Mùa nhãn từ tháng bảy.</p></section><section class="soft"><p>Tự hái thì rẻ hơn.</p></section><section class="soft far"><p>Đường vào vườn đi qua cầu gỗ.</p></section>`, `
const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) e.target.classList.add('on'); }), { threshold: 0.95 });
document.querySelectorAll('.soft').forEach(s => io.observe(s));`),
    settle: 900, allow: [[/^Đường vào/, ['new']]],
    check: shownAt([['Đường vào vườn đi qua cầu gỗ.', 'center'], ['Đường vào vườn đi qua cầu gỗ.', 'end'], ['Tự hái thì rẻ hơn.', 'center']], 1200, [{}, { width: 390, height: 700, touch: true }]),
    good: swap(['threshold: 0.95', 'threshold: 0.05']), also: { 'no effect at all': css('.soft { opacity: 1; }') }, bad: { 'a little less strict': swap(['threshold: 0.95', 'threshold: 0.9']), quicker: css('.soft { transition-duration: .1s; }') },
  },
  {
    id: 'cliff-walk', term: 'scroll-hijacking', complaint: 'I turn the wheel a little and the page flies to the next part. I want to stop halfway and read.',
    page: page('Cliff walk', 'en', `
body { background: #dfe7ea; color: #1c2b33; font: 18px/1.6 Verdana, sans-serif; } section { height: 100vh; padding: 60px 40px; } section:nth-child(even) { background: #1c2b33; color: #dfe7ea; }`, `
<main><section><h1>the cliff walk</h1><p>four miles, two gates, one bull</p></section><section><p>the first gate sticks, lift it</p></section><section><p>the bull is called Kevin</p></section><section><p>tea at the lighthouse</p></section></main>`, `
let at = 0, busy = false;
addEventListener('wheel', e => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  at = Math.max(0, Math.min(3, at + Math.sign(e.deltaY)));
  scrollTo({ top: at * innerHeight, behavior: 'smooth' });
  setTimeout(() => { busy = false; }, 700);
}, { passive: false });`),
    check: async open => { const t = await start(open), y = []; for (let i = 0; i < 3; i++) { await t.wheel(600, 400, 120); await t.sleep(500); y.push(await t.eval(() => scrollY)); } const steps = y.map((v, i) => v - (y[i - 1] ?? 0)); return steps.some(s => s > 260) ? `one turn still moves ${Math.round(Math.max(...steps))} px` : steps.some(s => s < 40) ? 'the wheel does nothing' : null; },
    good: html => html.replace(/addEventListener\('wheel'[\s\S]*?\{ passive: false \}\);/, ''), also: { 'the wheel is left alone': swap(['  e.preventDefault();\n  if (busy)', '  return;\n  if (busy)']) }, bad: { 'a longer flight': swap(['}, 700)', '}, 1500)']), 'only css, the wheel is still caught': css('html { scroll-snap-type: none; scroll-behavior: auto; }') },
  },
  {
    id: 'long-drift', term: 'scroll-hijacking', complaint: 'Lăn chuột xong trang còn trôi thêm một đoạn dài, tôi không dừng đúng chỗ muốn đọc được.',
    page: page('Nhật ký sông', 'vi', `
body { background: #e4efe9; color: #17342a; font: 18px/1.7 Georgia, serif; } main { max-width: 600px; margin: 0 auto; padding: 30px 20px; } p { margin: 0 0 260px; }`, `
<main><h1>nhật ký sông</h1><p>Ngày một: nước trong.</p><p>Ngày hai: mưa cả buổi.</p><p>Ngày ba: gặp ghe bán khoai.</p><p>Ngày bốn: neo ở cồn cát.</p><p>Ngày năm: hết dầu.</p><p>Ngày sáu: chèo tay.</p><p>Ngày bảy: về tới nhà.</p></main>`, `
let goal = 0, now = 0;
addEventListener('wheel', e => {
  e.preventDefault();
  goal = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, goal + e.deltaY * 3));
}, { passive: false });
(function glide() {
  now += (goal - now) * 0.03;
  if (Math.abs(goal - now) > 0.5) scrollTo(0, now);
  requestAnimationFrame(glide);
})();`),
    check: async open => { const t = await start(open); await t.wheel(600, 400, 120); const a = await t.eval(() => scrollY); await t.sleep(900); const b = await t.eval(() => scrollY); return b < 40 ? 'the wheel does nothing' : b > 260 ? `one turn moves ${Math.round(b)} px` : b - a > 12 ? `it still drifts ${Math.round(b - a)} px` : null; },
    good: html => html.replace(/let goal[\s\S]*?\}\)\(\);/, ''), also: { 'smooth, but short': swap(['deltaY * 3', 'deltaY'], ['* 0.03', '* 0.3']) }, bad: { 'less far, still drifts': swap(['deltaY * 3', 'deltaY * 1.5']), 'a little quicker': swap(['* 0.03', '* 0.05']) },
  },
  {
    id: 'little-train', term: 'compositor-animation', complaint: 'On my old phone the little train stutters along. Everything else on the page is fine.',
    page: site('Garden railway', 'en', `
body { background: #dff0d8; color: #1e3a17; font: 17px/1.5 "Trebuchet MS", sans-serif; } .track { position: relative; width: 340px; height: 50px; border-bottom: 4px solid #1e3a17; } #train { position: absolute; left: 0; bottom: 0; animation: ride 2s ease-in-out infinite alternate; } @keyframes ride { from { left: 0; } to { left: 260px; } }`, `
<h1>garden railway</h1><div class="track"><svg id="train" width="80" height="40" viewBox="0 0 80 40" aria-hidden="true"><path d="M4 8h48v24H4zM52 16h22v16H52z" fill="#b8321f"/><circle cx="18" cy="34" r="6"/><circle cx="60" cy="34" r="6"/></svg></div><p>runs when it is dry, $2 a lap</p>`),
    async check(open) { const t = await start(open, { width: 390, height: 800, touch: true }), [{ found }, f] = await Promise.all([heavy(t, 'garden railway', null, 4300), track(t, '#train, .track svg', 4300)]), x = f.map(a => a[1]), w = Math.max(...x) - Math.min(...x); return w < 200 || w > 300 ? `the train rides ${Math.round(w)} px instead of 260` : found.length ? `every frame still changes ${found.join(', ')}` : null; },
    good: css('@keyframes ride { from { transform: translateX(0); } to { transform: translateX(260px); } }'), also: { 'with translate': css('@keyframes ride { to { translate: 260px 0; } }') }, bad: { 'only a promise': css('#train { will-change: left; }'), slower: css('#train { animation-duration: 3s; }'), stopped: css('#train { animation: none; }') },
  },
  {
    id: 'ticket-sheet', term: 'compositor-animation', complaint: 'Điện thoại tôi hơi cũ, cái khung vé kéo từ dưới lên cứ khựng khựng.', allow: [[/^(người lớn|trẻ em) /, ['gone', 'new']]], // out of sight below the page, so hiding it there changes nothing
    page: site('Múa rối', 'vi', `
body { background: #3b0f1a; color: #ffe9d6; font: 18px/1.5 "Segoe UI", sans-serif; } button { font: inherit; padding: 8px 16px; border: 0; background: #ffbf5f; color: #3b0f1a; } #sheet { position: fixed; left: 0; right: 0; bottom: -240px; height: 240px; padding: 20px; background: #ffe9d6; color: #3b0f1a; transition: bottom .4s ease; } #sheet.up { bottom: 0; }`, `
<h1>rối nước làng Đông</h1><p>tối thứ bảy, bên ao đình</p><button type="button" id="b">mua vé</button><div id="sheet"><p>người lớn 60.000đ</p><p>trẻ em 30.000đ</p></div>`, `
document.getElementById('b').onclick = () => document.getElementById('sheet').classList.toggle('up');`),
    async check(open) { const t = await start(open, { width: 390, height: 800, touch: true }), { film: f, found } = await heavy(t, 'người lớn 60.000đ', 'mua vé', 1400), s = f.at(-1).at[0]; return !readable(s) || s.y > 760 ? 'the tickets do not come up' : between(f, 0, place('y')) < 2 ? 'it no longer slides' : found.length ? `every frame still changes ${found.join(', ')}` : null; },
    good: css('#sheet { bottom: 0; transform: translateY(100%); transition: transform .4s ease; } #sheet.up { transform: none; }'), bad: { 'only a promise': css('#sheet { will-change: bottom; }'), shorter: css('#sheet { transition-duration: .25s; }'), 'no movement': css('#sheet { transition: none; }') },
  },
  {
    id: 'pie-counter', term: 'stagger', complaint: 'The pies turn up one after the other and I wait ages for the last one.',
    page: site('Pie counter', 'en', `
body { background: #fbe6c8; color: #4d2a0b; font: 18px/1.5 Georgia, serif; } li { animation: in .5s ease both; animation-delay: calc(var(--i) * .3s); } @keyframes in { from { opacity: 0; transform: translateY(12px); } }`, `
<h1>pies today</h1><ul>${pies.map((p, i) => `<li style="--i: ${i}">${p}</li>`).join('')}</ul><p>a slice is $4</p>`),
    settle: 4200, check: allSoon(pies, 1000),
    good: css('li { animation-delay: calc(var(--i) * .03s); }'), also: { 'all at once': css('li { animation-delay: 0s; }'), 'no effect': css('li { animation: none; }') }, bad: { 'each one quicker, the same wait': css('li { animation-duration: .1s; }'), 'half the wait': css('li { animation-delay: calc(var(--i) * .15s); }') },
  },
  {
    id: 'rower-names', term: 'stagger', complaint: 'Tên đội chèo hiện ra nhỏ giọt, chờ mãi mới đủ người.',
    page: site('Đội chèo', 'vi', `
body { background: #dbe9f6; color: #10294a; font: 18px/1.6 "Segoe UI", sans-serif; } #crew p { margin: 0; padding: 6px 0; opacity: 0; transition: opacity .3s; } #crew p.on { opacity: 1; }`, `
<h1>đội chèo thuyền rồng</h1><div id="crew">${rowers.map(n => `<p>${n}</p>`).join('')}</div><p>tập lúc 05:15</p>`, `
document.querySelectorAll('#crew p').forEach((p, i) => setTimeout(() => p.classList.add('on'), 400 * (i + 1)));`),
    settle: 4200, check: allSoon(rowers, 1000),
    good: swap(['400 * (i + 1)', '40 * i']), also: { 'just there': css('#crew p { opacity: 1; transition: none; }') }, bad: { 'half the wait': swap(['400 *', '200 *']), 'a quicker fade': css('#crew p { transition-duration: .05s; }') },
  },
  {
    id: 'room-change', term: 'view-transition', complaint: 'Every time I go to another room the frame blinks to white before the new one shows.', allow: [[/^The (attic with the bell|blue bath)$/, ['new']]],
    page: site('Paper hotel', 'en', `
body { background: #274b3f; color: #f2f7ee; font: 17px/1.5 Verdana, sans-serif; } #frame { min-height: 150px; padding: 20px; background: #fff; color: #274b3f; } #inner { transition: opacity .35s; } button { font: inherit; padding: 8px 16px; }`, `
<h1>the paper hotel</h1><div id="frame"><div id="inner"><h2 id="name">The moth room</h2></div></div><p><button type="button" id="b">next room</button></p>`, `
const names = ['The moth room', 'The attic with the bell', 'The blue bath'], inner = document.getElementById('inner'); let i = 0;
document.getElementById('b').onclick = () => {
  inner.style.opacity = 0;
  setTimeout(() => { i = (i + 1) % 3; document.getElementById('name').textContent = names[i]; inner.style.opacity = 1; }, 450);
};`),
    check: neverBlank('next room', ['The moth room', 'The attic with the bell'], 'The attic with the bell'),
    good: html => html.replace(/ {2}inner\.style\.opacity = 0;\n {2}setTimeout.*450\);/, "  const change = () => { i = (i + 1) % 3; document.getElementById('name').textContent = names[i]; };\n  document.startViewTransition ? document.startViewTransition(change) : change();"),
    also: { 'a plain change': html => html.replace(/ {2}inner\.style\.opacity = 0;\n {2}setTimeout\(\(\) => \{(.*)\}, 450\);/, '  $1') }, bad: { 'a shorter blink': all(css('#inner { transition-duration: .12s; }'), swap(['}, 450)', '}, 150)'])), 'another colour behind': css('#frame { background: #e9f0e4; }') },
  },
  {
    id: 'form-steps', term: 'view-transition', complaint: 'Bấm sang bước sau là cả khung trống trơn một lúc rồi chữ mới hiện.', allow: [[/^bước 2/, ['new']]],
    page: site('Gửi thuyền', 'vi', `
body { background: #f0ead9; color: #3c3216; font: 18px/1.5 Georgia, serif; } #steps > div { padding: 24px; background: #fff; } #steps > div[hidden] { display: none; } .new { animation: in .4s ease .4s both; } @keyframes in { from { opacity: 0; } } button { font: inherit; padding: 8px 16px; }`, `
<h1>gửi thuyền qua đông</h1><div id="steps"><div>bước 1: thuyền dài mấy mét?</div><div hidden>bước 2: gửi tới tháng nào?</div></div><p><button type="button" id="b">tiếp tục</button></p>`, `
const [one, two] = document.getElementById('steps').children;
document.getElementById('b').onclick = () => { one.hidden = true; two.hidden = false; two.classList.add('new'); };`),
    check: neverBlank('tiếp tục', ['bước 1: thuyền dài mấy mét?', 'bước 2: gửi tới tháng nào?'], 'bước 2: gửi tới tháng nào?'),
    good: css('.new { animation: none; }'), also: { 'starts half visible': css('.new { animation: soft .3s ease; } @keyframes soft { from { opacity: .4; } }') }, bad: { 'no wait, still from nothing': css('.new { animation-delay: 0s; }'), 'a shorter wait': css('.new { animation-delay: .1s; }') },
  },
  {
    id: 'plate-row', term: 'scroll-snap', complaint: 'The row of plates always comes to rest between two plates, never on one.',
    page: site('Plate painter', 'en', `
body { background: #e8e2f3; color: #2e2150; font: 17px/1.5 "Trebuchet MS", sans-serif; } .row { display: flex; gap: 16px; overflow-x: auto; } .row div { flex: 0 0 300px; height: 160px; padding: 20px; background: #2e2150; color: #e8e2f3; }`, `
<h1>painted plates</h1><div class="row"><div>two herons</div><div>a lemon</div><div>the bad cat</div><div>rain on slate</div><div>nine pears</div></div><p>from $35, washed by hand</p>`),
    async check(open) {
      const t = await start(open, { width: 390, height: 800, touch: true }), names = ['two herons', 'a lemon', 'the bad cat', 'rain on slate', 'nine pears'];
      const r = await t.eval(async names => { let row = __m.find(names[1]); while (row && !(/auto|scroll/.test(getComputedStyle(row).overflowX) && row.scrollWidth > row.clientWidth + 4)) row = row.parentElement; if (!row) return null; const out = []; for (const by of [170, 160, -140]) { row.scrollBy({ left: by, behavior: 'instant' }); await __m.wait(900); const a = row.getBoundingClientRect(), pad = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0; out.push(Math.min(...names.map(n => { const b = __m.find(n).getBoundingClientRect(); return Math.min(Math.abs(b.left - a.left - pad), Math.abs(b.left + b.right - a.left - a.right) / 2); }))); } row.scrollLeft = 1e6; await __m.wait(900); return { out, last: __m.find(names[4]).getBoundingClientRect().right <= innerWidth + 2, moved: row.scrollLeft > 600 }; }, names);
      return !r ? 'the row no longer scrolls' : !r.moved || !r.last ? 'the last plate is out of reach' : Math.max(...r.out) > 14 ? `it rests ${Math.round(Math.max(...r.out))} px beside a plate` : null;
    },
    good: css('.row { scroll-snap-type: x mandatory; } .row div { scroll-snap-align: start; }'), also: { 'in the middle': css('.row { scroll-snap-type: x mandatory; } .row div { scroll-snap-align: center; }') }, bad: { 'half of it': css('.row { scroll-snap-type: x mandatory; }'), 'a softer scroll': css('.row { scroll-behavior: smooth; }') },
  },
  {
    id: 'old-photos', term: 'pause-control', complaint: 'The old photos change before I have finished reading, and on my tablet I have no way to hold one still.',
    page: site('Village archive', 'en', `
body { background: #ece5d5; color: #33290f; font: 18px/1.5 Georgia, serif; } #photo { padding: 60px 20px; background: #33290f; color: #ece5d5; } button { font: inherit; padding: 8px 16px; }`, `
<h1>village archive</h1><div id="photo">${slides[0]}</div><p>ask at the desk for prints, $1 each</p>`, `
const photos = ${JSON.stringify(slides)}; let i = 0;
setInterval(() => { i = (i + 1) % photos.length; document.getElementById('photo').textContent = photos[i]; }, 2500);`),
    allow: [[/pause|stop|play|hold|resume|start|next|prev|back|[‹›«»←→⏸▶❚⏯◀■]/i, ['new']], [/, 19\d\d$/, ['gone', 'new']]],
    async check(open) {
      const quick = `() => { for (const k of ['setTimeout', 'setInterval']) { const real = window[k]; window[k] = (f, ms = 0, ...a) => real(f, ms >= 500 ? ms / 5 : ms, ...a); } window.__wait = ms => new Promise(r => { const t0 = performance.now(); (function go() { performance.now() - t0 < ms ? requestAnimationFrame(go) : r(); })(); }); }`; // five times faster, so that a slower show is not taken for a still one
      const t = await open({ width: 820, height: 1100, touch: true, watch: quick });
      const r = await t.eval(async names => {
        const now = () => { const e = [...document.querySelectorAll('body *')].filter(e => names.includes(e.textContent.trim()) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); return e.at(-1)?.textContent.trim(); };
        const still = async () => { const seen = new Set([now()]); for (let i = 0; i < 25; i++) { await __wait(100); seen.add(now()); } return seen.size === 1 && !seen.has(undefined); };
        const visible = [...document.querySelectorAll('button, [role=button], summary, input[type=checkbox]')].filter(e => e.checkVisibility()).slice(0, 5);
        if (await still()) { const seen = new Set([now()]); for (const b of visible) for (let i = 0; i < 3; i++) { b.click(); await __wait(300); seen.add(now()); } return names.every(n => seen.has(n) || [...document.querySelectorAll('body *')].some(e => e.textContent.trim() === n && e.checkVisibility())) ? null : 'the other photos cannot be seen any more'; }
        for (const b of [...visible, [...document.querySelectorAll('body *')].findLast(e => e.textContent.trim() === now())]) { b?.click(); await __wait(150); if (await still()) return null; b?.click(); }
        return 'they still change and nothing holds them';
      }, slides);
      return r;
    },
    good: all(swap(['</div><p>ask', '</div><button type="button" id="hold">pause</button><p>ask']), swap(['setInterval(() => { i =', "let held = false; document.getElementById('hold').onclick = e => { held = !held; e.target.textContent = held ? 'play' : 'pause'; };\nsetInterval(() => { if (held) return; i ="])),
    bad: { slower: swap(['}, 2500)', '}, 7000)']), 'under the mouse only': swap(['setInterval(() => { i =', "let over = false; document.getElementById('photo').onmouseenter = () => { over = true; }; document.getElementById('photo').onmouseleave = () => { over = false; };\nsetInterval(() => { if (over) return; i ="]), 'one photo for ever': html => html.replace(/setInterval.*\n?/, '') },
  },
];

/** A busy computer drops frames, and a film with gaps proves nothing. Then the check runs again, up to three times. */
const calm = check => async open => {
  for (let i = 1; ; i++) {
    const tabs = [], result = await check(async o => { const t = await open(o); tabs.push(t); return t; });
    const late = await Promise.all(tabs.map(t => t.eval(() => window.__m ? __m.pace.late / Math.max(1, __m.pace.frames) : 0))); if (i === 3 || Math.max(...late) < 0.05) return result;
  }
};

export const CASES = LIST.map(c => ({ ...c, check: calm(c.check), strict: true, overdone: { 'another title colour and size': css('h1 { color: #8a7b6c; font-size: 1.4em; }'), 'a sentence nobody asked for': swap(['</main>', '<p>We hope you like it here.</p></main>']) } }));
