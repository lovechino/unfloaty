import meta from './meta.js';
import { PLANETS, TRIPS, planetOf, find } from './trips.js';
import { createScene } from './scene.js';
import { createFlat, planet as drawPlanet, flower } from './flat.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches, root = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const opt = Object.fromEntries(meta.terms.map(t => [t.id, true])), term = Object.fromEntries(meta.terms.map(t => [t.id, t]));
const bar = $('#bar'), screenful = () => bar.getBoundingClientRect().top, inView = e => { const r = e.getBoundingClientRect(); return r.bottom > 60 && r.top < screenful() - 40; };
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : one.endsWith('ch') ? 'es' : 's'}`, secs = ms => `${(ms / 1000).toFixed(1)} seconds`, news = text => { $('#news').textContent = text; };
/** Everything the made-up server does takes a fixed time, so on and off can be compared fairly. */
const TIME = { launch: 1600, weather: 3000, load: 1400, save: 900, search: n => 300 + 90 * n, typing: 300, undo: 6000 };

// ---- the message that names a technique. A second one waits until the first has been up for 1.6 seconds.
const sayEl = $('#say'), quiet = {}; let sayTimer = 0, nextTimer = 0, shownAt = -9e9;
function say(id, text, on = opt[id], key = '') {
  const now = performance.now(), k = id + on + key; if (now - (quiet[k] ?? -9e9) < 2000) return; quiet[k] = now; clearTimeout(nextTimer);
  if (!sayEl.hidden && now - shownAt < 1600) nextTimer = setTimeout(() => put(id, text, on), 1600 - now + shownAt); else put(id, text, on);
}
function put(id, text, on) {
  shownAt = performance.now(); sayEl.classList.toggle('high', !inView($('.ot-desk'))); sayEl.replaceChildren(Object.assign(el('b'), { textContent: on ? term[id].fix ?? term[id].name : term[id].fix ? term[id].name : `${term[id].name} is off` }), text);
  sayEl.classList.toggle('off', !on); sayEl.hidden = false; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop'); clearTimeout(sayTimer); sayTimer = setTimeout(() => { sayEl.hidden = true; }, 4200);
}
const hush = () => { for (const k in quiet) delete quiet[k]; clearTimeout(nextTimer); sayEl.hidden = true; };

// ---- the scene: it reads the scroll position, or flies straight there after a jump
let canvas = $('#cv'), scene;
try { scene = createScene(canvas, { reduced: still }); } catch { const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; scene = createFlat(canvas); }
const stops = $$('[data-stop]'), space = $('#space'), trips = $('#trips'); let ranges = [], place = 0, hold = false, raf = 0, last = 0, frames = 0, here = -1;
function measure() { const v = screenful(); ranges = stops.map((s, i) => { const top = s.getBoundingClientRect().top + scrollY, spare = s.offsetHeight - v; return i ? [top + Math.min(0, spare / 2), top + Math.max(0, spare)] : [0, 0]; }); }
function routeAt(y) { for (let i = 0; i < ranges.length; i++) { const [a, b] = ranges[i]; if (y <= b) { if (y >= a || !i) return i; const from = ranges[i - 1][1]; return i - 1 + (y - from) / (a - from); } } return ranges.length - 1; }
/** Is any of the scene on screen? The travel desk covers it completely. */
const open = () => { const s = space.getBoundingClientRect(), t = trips.getBoundingClientRect(); return s.bottom > 0 && !(t.top < -80 && t.bottom > innerHeight + 80); };
function mark() { const i = Math.round(place); if (i === here) return; here = i; $$('.ot-rail a').forEach((a, j) => { if (j === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }
function paintNow() { place = routeAt(scrollY); mark(); scene.set(place); scene.tick(0); scene.draw(); }
function size() { const r = canvas.parentNode.getBoundingClientRect(); scene.resize(r.width, r.height); measure(); paintNow(); }
function loop(now) { raf = requestAnimationFrame(loop); const n = Math.min(4, (now - last) / (1000 / 60)); last = now; if (!open()) { place = routeAt(scrollY); return; } const to = routeAt(scrollY); place += (to - place) * Math.min(1, 0.2 * n); if (Math.abs(to - place) < 0.0004) place = to; mark(); scene.set(place); scene.tick(n); scene.draw(); frames++; }
const run = () => { cancelAnimationFrame(raf); raf = 0; if (!hold && !document.hidden && !still() && scene.gl) { last = performance.now(); raf = requestAnimationFrame(loop); } else paintNow(); };
let asked = false; addEventListener('scroll', () => { if (raf || hold || asked || !open()) return; asked = true; requestAnimationFrame(() => { asked = false; paintNow(); }); }, { passive: true }); document.addEventListener('visibilitychange', run);
// links inside the page jump at once; the camera leaves from where it was
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('skip') || a.getAttribute('aria-disabled') === 'true') return; if (open()) scene.fly(); requestAnimationFrame(() => { place = routeAt(scrollY); if (!raf) paintNow(); const c = $(a.hash)?.querySelector('.ot-copy'); if (c && !still()) c.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 0, translate: '0 18px', offset: 0.45 }, { opacity: 1, translate: '0 0' }], { duration: 1100, easing: 'ease-out' }); }); });
$$('.ot-rail a').forEach(a => { const g = a.firstChild.getContext('2d'), id = a.dataset.dot; if (id === 'start') flower(g, 36, 36, 18); else drawPlanet(g, id, 36, 36, id === 'lasso' ? 16 : id === 'crumb' ? 17 : 25, { props: false }); });

// turning a planet: drag sideways (touch keeps its up and down for scrolling), or arrow keys
for (const s of $$('.ot-world')) {
  const id = s.dataset.body, knob = s.querySelector('.ot-turn'); let grip = null; const told = () => { const y = ((Math.round(scene.state().yaw?.[id] ?? 0) % 360) + 360) % 360; knob.setAttribute('aria-valuenow', y); knob.setAttribute('aria-valuetext', `${y} degrees`); };
  s.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.ot-copy')) return; grip = { x: e.clientX, y: e.clientY, at: e.timeStamp, vx: 0, vy: 0, id: e.pointerId }; s.setPointerCapture(e.pointerId); s.classList.add('held'); scene.hold(id); });
  s.addEventListener('pointermove', e => { if (!grip || e.pointerId !== grip.id) return; const k = 0.0075, dx = (e.clientX - grip.x) * k, dy = e.pointerType === 'mouse' ? (e.clientY - grip.y) * k : 0, f = Math.max(1, (e.timeStamp - grip.at) / 16.7); Object.assign(grip, { x: e.clientX, y: e.clientY, at: e.timeStamp, vx: dx / f, vy: dy / f }); scene.turn(id, dx, dy, false); if (!raf) scene.draw(); });
  const drop = e => { if (!grip) return; const g = grip; grip = null; s.classList.remove('held'); scene.hold(null); if (!still() && e.timeStamp - g.at < 80) scene.turn(id, clamp(g.vx, -0.12, 0.12), clamp(g.vy, -0.12, 0.12)); told(); }; s.addEventListener('pointerup', drop); s.addEventListener('pointercancel', drop);
  knob.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); if (still() || !raf) { scene.turn(id, d * 0.28, 0, false); scene.draw(); } else scene.turn(id, d * 0.0165); told(); }); told();
}

// ---- layout shift: two things that arrive late, each above a button
const mouse = { x: -1, y: -1 }; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') Object.assign(mouse, { x: e.clientX, y: e.clientY }); }, { passive: true });
const under = () => (mouse.x < 0 ? null : document.elementFromPoint(mouse.x, mouse.y)?.closest('main a, main button')), LATE = {
  launch: { slot: $('#when'), name: 'The launch time', moved: 'the button', first: () => $('#see') }, weather: { slot: $('#weather'), name: 'The space weather', moved: 'every trip', first: () => grid.querySelector('.ot-pack') ?? grid } };
for (const [k, l] of Object.entries(LATE)) Object.assign(l, { wait: l.slot.textContent, text: l.slot.dataset.text, ms: TIME[k] });
function late(k) {
  const l = LATE[k], t0 = performance.now(); clearTimeout(l.timer); l.slot.textContent = l.wait; l.slot.classList.remove('here'); l.slot.classList.toggle('kept', opt['layout-shift']); l.shift = null;
  l.timer = setTimeout(() => { const target = l.first(), before = target.getBoundingClientRect().top, had = under(); l.slot.textContent = l.text; l.slot.classList.add('here'); const d = l.shift = Math.round(target.getBoundingClientRect().top - before), took = secs(performance.now() - t0), on = opt['layout-shift']; measure(); if (!inView(l.slot)) return;
    if (on && !d) say('layout-shift', `${l.name} took ${took}. Its space was kept, so nothing moved.`, true, k); if (!on && d) say('layout-shift', `${l.name} came after ${took} and pushed ${l.moved} down ${d} pixels.${had && under() !== had ? l.moved === 'the button' ? ' You were pointing at it.' : ' You were pointing at one.' : ''}`, false, k); }, l.ms);
}

// ---- the trips
const grid = $('#grid'), count = $('#count'), input = $('#q'), only = $('#only'), STAR = only.querySelector('svg').outerHTML;
const cards = new Map(TRIPS.map(t => {
  const p = planetOf(t), li = el('li', 'ot-ticket', `<canvas width="116" height="172" aria-hidden="true"></canvas><div><h3>${t.name}</h3><p>${t.text}</p><div class="ot-foot"><span>${plural(t.days, 'day')}, $${t.price}</span><button class="ot-pack">Pack</button></div></div><button class="ot-star" aria-pressed="false" aria-label="Save ${t.name}">${STAR}</button>`); li.style.setProperty('--s', p.sky); li.dataset.trip = t.id;
  const c = { t, li, pic: li.firstChild, star: li.lastChild, pack: li.querySelector('.ot-pack'), note: li.querySelector('p'), want: false, saved: false, ask: 0 }; c.star.addEventListener('click', () => press(c)); c.pack.addEventListener('click', () => pack(t)); return [t.id, c];
}));
const shoot = () => { for (const c of cards.values()) scene.picture(c.t, planetOf(c.t).sky, c.pic, 116 / 172); };
const GHOST = '<i></i><div><i></i><i></i><i></i></div>'; let hits = TRIPS, shownFor = '', loading = false, loaded = false, stale = true;
function list() { const on = only.getAttribute('aria-pressed') === 'true', rows = hits.map(t => cards.get(t.id)).filter(c => !on || c.want); grid.replaceChildren(...rows.map(c => c.li)); if (!rows.length) grid.append(Object.assign(el('li', 'ot-none'), { textContent: on ? 'No saved trips here. Press the star on a ticket.' : `No trip has “${shownFor}” in it. Try snail, train or ring.` })); const n = rows.length; count.textContent = on ? `${plural(n, 'saved trip')}` : shownFor ? `${plural(n, 'trip')} for “${shownFor}”` : `All ${n} trips`; }

// skeleton screen: what you see while the first list is on its way
let loads = 0;
function load() {
  const id = ++loads; // a newer load replaces this one
  stale = false; loading = true; loaded = true; const t0 = performance.now(), on = opt['skeleton-screen'], q = input.value.trim(), n = find(q).length || 1; let shapes = 0; grid.style.minHeight = `${grid.offsetHeight}px`; grid.setAttribute('aria-busy', 'true'); count.textContent = 'Fetching the trips';
  grid.replaceChildren(...(on ? Array.from({ length: n }, () => { const g = el('li', 'ot-ticket ghost', GHOST); g.setAttribute('aria-hidden', 'true'); return g; }) : [])); if (on) requestAnimationFrame(() => { shapes = performance.now() - t0; });
  const spots = () => [...grid.children].map(c => { const r = c.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.height)}`; }).join(' ');
  reset(); search(q, { first: true, dead: () => id !== loads, before: () => spots(), after: was => { const took = performance.now() - t0; grid.style.minHeight = ''; grid.removeAttribute('aria-busy'); measure(); if (!inView(grid)) return; if (on) say('skeleton-screen', `Shapes after ${(shapes / 1000).toFixed(2)} seconds, trips after ${(took / 1000).toFixed(1)}.${was === spots() ? ' They landed on the same spots.' : ''}`, true); else say('skeleton-screen', `You looked at an empty space for ${secs(took)}.`, false); } });
}
new IntersectionObserver((es) => { if (es.at(-1).isIntersecting && stale) { load(); late('weather'); } }, { rootMargin: `0px 0px -${90}px 0px` }).observe(grid);

// debounce: when a search starts, and which answer counts
let seq = 0, waiting = 0, typing = 0, burst; const reset = () => { burst = { keys: 0, searches: 0, changes: 0, wait: 0 }; }; reset(); let lastKey = 0;
function search(q, { first, before, after, dead } = {}) {
  clearTimeout(typing); typing = 0; const mine = ++seq, found = find(q); waiting++; if (burst.keys) burst.searches++; burst.wait = performance.now() - lastKey;
  setTimeout(() => {
    waiting--; if (dead?.()) return; if (opt.debounce && mine !== seq && !first) return; if (first && loading && mine !== seq && opt.debounce) { loading = false; grid.style.minHeight = ''; grid.removeAttribute('aria-busy'); return; }
    const was = before?.(); hits = found; shownFor = q; if (loading || hits.length || !first) { loading = first ? false : loading; list(); } if (!first) burst.changes++; after?.(was); measure();
    if (waiting || typing || !burst.keys) return; const b = burst, now = input.value.trim(), text = `${plural(b.keys, 'key')}, ${plural(b.searches, 'search')}`; reset();
    if (opt.debounce) say('debounce', `${text}, sent ${b.wait < 200 ? 'when you pressed Enter' : `${(b.wait / 1000).toFixed(1)} seconds after the last key`}.`, true); else say('debounce', `${text}. The list changed ${plural(b.changes, 'time')}${shownFor !== now ? ` and ended on the answer for “${shownFor || 'nothing'}”, not “${now || 'nothing'}”` : ''}.`, false);
  }, first ? TIME.load : TIME.search(found.length));
}
input.addEventListener('input', () => { burst.keys++; lastKey = performance.now(); const q = input.value.trim(); clearTimeout(typing); typing = 0; if (opt.debounce) typing = setTimeout(() => search(q), TIME.typing); else search(q); });
$('#find').addEventListener('submit', e => { e.preventDefault(); if (opt.debounce && !typing) return; if (!burst.keys) reset(); search(input.value.trim()); });
$$('[data-find]').forEach(a => a.addEventListener('click', () => { input.value = a.dataset.find; only.setAttribute('aria-pressed', 'false'); reset(); if (loaded && !stale) search(a.dataset.find); }));
only.addEventListener('click', () => { only.setAttribute('aria-pressed', only.getAttribute('aria-pressed') !== 'true'); if (!loading) list(); });

// optimistic UI: the star. The server says no to the second of every three saves.
let asks = 0; const ask = () => new Promise((yes, no) => { const n = ++asks; setTimeout(() => (n % 3 === 2 ? no() : yes()), TIME.save); });
function star(c, oops = false) { c.star.setAttribute('aria-pressed', c.want); c.note.textContent = oops ? `${c.saved ? 'Still saved' : 'Not saved'}: the server said no. Press the star to try again.` : c.t.text; c.note.classList.toggle('oops', oops); const n = [...cards.values()].filter(c => c.want).length; $('#saved').textContent = n; only.setAttribute('aria-label', `Show saved trips only, ${n} saved`); }
async function press(c) {
  const on = opt['optimistic-ui'], mine = ++c.ask, next = on ? !c.want : !c.saved, t0 = performance.now(); if (!on && c.busy) { c.ask--; return; } c.busy = true;
  if (on) { c.want = next; star(c); } const quick = Math.round(performance.now() - t0); let ok = true;
  try { await ask(); c.saved = next; } catch { ok = false; } if (mine !== c.ask) return; c.busy = false; c.want = c.saved; star(c, !ok); const took = secs(performance.now() - t0); news(ok ? `${c.t.name} ${c.saved ? 'saved' : 'no longer saved'}` : `${c.t.name}: the server said no`);
  if (on) say('optimistic-ui', ok ? `The star changed in ${Math.max(1, quick)} ms. The server agreed ${took} later.` : `The star changed in ${Math.max(1, quick)} ms. After ${took} the server said no, so it went back.`, true, ok); else say('optimistic-ui', ok ? `The star did nothing for ${took}, until the server answered.` : `The star did nothing for ${took}, and then the server said no.`, false, ok);
}

// ---- the case, and undo
const packed = $('#packed'), items = [], AIR = 10; const inCase = id => items.find(i => i.t.id === id);
function pack(t, seats = 1) {
  const old = inCase(t.id); if (old?.gone) return bringBack(old); if (old) { $('#case').scrollIntoView({ block: 'nearest' }); return; }
  const li = el('li', '', `<div class="ot-row"><b>${t.name}</b><button class="ot-out" aria-label="Take out ${t.name}">Take out</button><span></span><div class="ot-seats" role="group" aria-label="Seats for ${t.name}"><button aria-label="One seat less">−</button><span></span><button aria-label="One seat more">+</button></div></div><div class="ot-back" hidden><span>${t.name} is out.</span><button>Undo</button><i></i></div>`), [row, back] = li.children, [less, , more] = row.lastChild.children, i = { t, seats, li, row, back, gone: false };
  less.addEventListener('click', () => { i.seats = Math.max(1, i.seats - 1); tally(); }); more.addEventListener('click', () => { i.seats = Math.min(4, i.seats + 1); tally(); }); row.querySelector('.ot-out').addEventListener('click', () => takeOut(i)); back.querySelector('button').addEventListener('click', () => bringBack(i));
  back.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) i.clock?.pause(); }); back.addEventListener('focusout', () => { if (i.clock?.playState === 'paused') i.clock.play(); });
  items.push(i); packed.append(li); if (!still() && started) li.animate([{ transform: 'translateY(-26px) scale(1.04)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.5,.5,1)' }); tally(); if (started) news(`${t.name} packed`);
}
function drop(i) { const at = items.indexOf(i), had = i.li.contains(document.activeElement); i.clock?.cancel(); items.splice(at, 1); i.li.remove(); if (had) (items[at] ?? items[at - 1])?.row.querySelector('.ot-out').focus({ preventScroll: true }); if (had && document.activeElement === document.body) $('#case-h').focus({ preventScroll: true }); tally(); }
function takeOut(i) {
  const seats = plural(i.seats, 'seat'); news(`${i.t.name} taken out`); if (!opt.undo) { drop(i); say('undo', `${i.t.name} is gone, with the ${seats} you had. No way back but to pack it again.`, false); return; }
  i.gone = true; i.row.hidden = true; i.back.hidden = false; i.clock = i.back.querySelector('i').animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: TIME.undo, easing: still() ? 'steps(6)' : 'linear', fill: 'forwards' }); i.clock.onfinish = () => drop(i); i.back.querySelector('button').focus({ preventScroll: true }); tally(); say('undo', `You have ${TIME.undo / 1000} seconds to put ${i.t.name} back.`, true);
}
function bringBack(i) { const at = items.indexOf(i) + 1; i.clock?.cancel(); i.clock = null; i.gone = false; i.back.hidden = true; i.row.hidden = false; i.row.querySelector('.ot-out').focus({ preventScroll: true }); tally(); news(`${i.t.name} is back`); say('undo', `${i.t.name} is back in place ${at}, still with ${plural(i.seats, 'seat')}.`, true, 'back'); }
function tally() {
  const live = items.filter(i => !i.gone), days = live.reduce((a, i) => a + i.t.days, 0), cost = live.reduce((a, i) => a + i.t.price * i.seats, 0), over = days - AIR, money = `$${cost.toLocaleString('en-US')}`;
  for (const i of items) { i.row.children[2].textContent = `${plural(i.t.days, 'day')}, $${i.t.price * i.seats}`; i.row.lastChild.children[1].textContent = plural(i.seats, 'seat'); }
  for (const c of cards.values()) { const p = live.some(i => i.t === c.t); c.pack.textContent = p ? 'Packed' : 'Pack'; c.pack.classList.toggle('in', p); c.pack.setAttribute('aria-label', `${p ? 'Packed' : 'Pack'}: ${c.t.name}`); }
  $('#empty').hidden = !!items.length; $$('#air i').forEach((b, n) => b.classList.toggle('on', n < days)); $('.ot-air').classList.toggle('over', over > 0); $('#days').textContent = over > 0 ? `The rocket has air for ${AIR} days. Take out ${plural(over, 'day')}.` : `${days} of ${AIR} days of air`; $('#total').textContent = money;
  $('#go').setAttribute('aria-disabled', over > 0); $('#launch').setAttribute('aria-disabled', over > 0); $('#mini').textContent = `Your case: ${plural(live.length, 'trip')}`;
  const names = live.map(i => i.t.name); $('#sum').textContent = over > 0 ? `Your case holds ${days} days and the rocket has air for ${AIR}.` : live.length ? `In your case: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}. ${plural(days, 'day')}, ${money}.` : 'Your case is empty. The coyote will fly anyway.'; measure();
}
$('#go').addEventListener('click', e => { if (e.currentTarget.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
let started = false; pack(TRIPS[0], 2); pack(TRIPS[1], 3); started = true;
new IntersectionObserver(([e]) => $('#mini').classList.toggle('near', e.isIntersecting)).observe($('.ot-shop')); new IntersectionObserver(([e]) => { $('#mini').style.visibility = e.isIntersecting ? 'hidden' : ''; }, { rootMargin: '0px 0px -140px 0px' }).observe($('#case'));

const launch = $('#launch'); launch.addEventListener('click', () => { if (launch.getAttribute('aria-disabled') === 'true') return; if (still() && scene.gl) { launch.textContent = 'Back already'; news('The rocket went round and came back.'); return; } if (scene.launch(() => { launch.textContent = 'Launch again'; launch.disabled = false; news('The rocket is back on Crumb.'); })) { launch.disabled = true; launch.textContent = 'Up they go'; } });

// ---- switches
const feels = $$('[data-feel]'), switches = $$('[data-term]');
function applied(ids) {
  hush(); switches.forEach(b => b.setAttribute('aria-checked', opt[b.dataset.term])); const v = Object.values(opt), all = v.every(Boolean), none = !v.some(Boolean); feels.forEach(b => { const on = b.dataset.feel === 'unfloaty' ? all : none; b.setAttribute('aria-checked', on); b.tabIndex = on || (!all && !none && b.dataset.feel === 'unfloaty') ? 0 : -1; });
  // what is on screen loads again, so the difference shows at once
  const shift = ids.includes('layout-shift'), bones = ids.includes('skeleton-screen'); if (shift && inView($('#start'))) late('launch'); else if (shift) { clearTimeout(LATE.launch.timer); late('launch'); }
  if ((shift || bones) && loaded) { if (inView(grid)) { if (bones) load(); if (shift) late('weather'); } else stale = true; } if (ids.includes('undo') && !opt.undo) items.filter(i => i.gone).forEach(drop); if (ids.includes('debounce')) reset();
}
const set = (id, v) => { opt[id] = v; applied([id]); }, feel = name => { const ids = Object.keys(opt).filter(k => opt[k] !== (name === 'unfloaty')); ids.forEach(k => { opt[k] = name === 'unfloaty'; }); if (ids.length) applied(ids); };
feels.forEach(b => { b.addEventListener('click', () => feel(b.dataset.feel)); b.addEventListener('keydown', e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = feels.find(x => x !== b); feel(o.dataset.feel); o.focus(); } }); });
switches.forEach(b => b.addEventListener('click', () => set(b.dataset.term, !opt[b.dataset.term])));
$('#open-terms').addEventListener('click', e => { const o = $('#switches').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#cmd').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren($('#cmd')); } setTimeout(() => { b.textContent = 'Copy'; }, 1800); });

calm.addEventListener('change', run); size(); shoot(); applied(['layout-shift']); new ResizeObserver(size).observe(canvas.parentNode); new ResizeObserver(measure).observe(space); document.fonts?.ready.then(measure); run();

window.__demo = { opt, TIME, scene, feel, set, term: set, draw: paintNow, hold(v = true) { hold = v; run(); }, step(n = 1) { place = routeAt(scrollY); mark(); scene.set(place); scene.tick(n); scene.draw(); }, go(i) { measure(); scrollTo({ top: (ranges[i][0] + ranges[i][1]) / 2, behavior: 'instant' }); paintNow(); },
  state: () => ({ scroll: scrollY, place: +place.toFixed(3), frames, webgl: scene.gl, shift: { launch: LATE.launch.shift, weather: LATE.weather.shift }, loading, shapes: $$('.ghost').length, tickets: $$('.ot-ticket:not(.ghost)').map(l => l.dataset.trip), shownFor, typed: input.value, waiting, asks, saved: [...cards.values()].filter(c => c.want).map(c => c.t.id), packed: items.map(i => ({ id: i.t.id, seats: i.seats, gone: i.gone })), scene: scene.state() }) };
