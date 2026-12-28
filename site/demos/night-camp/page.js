import meta from './meta.js';
import { PITCHES } from './pitches.js';
import { createScene, STOPS } from './scene.js';
import { createFlat } from './flat.js';
import { reorder } from '../../../skills/uxmotion/assets/code/reorder.js'; // the skill's own code, as anyone would copy it
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches, touch = matchMedia('(pointer: coarse)');
const opt = Object.fromEntries(meta.terms.map(t => [t.id, true])), term = Object.fromEntries(meta.terms.map(t => [t.id, t]));
const bar = $('#bar'), screenful = () => bar.getBoundingClientRect().top;

// ---- the message that names a technique
const sayEl = $('#say'); let sayTimer = 0, quiet = {};
function say(id, text, on = opt[id]) {
  const now = performance.now(), k = id + on; if (now - (quiet[k] ?? -9e9) < 2600) return; quiet[k] = now;
  sayEl.innerHTML = ''; const b = document.createElement('b'); b.textContent = on ? term[id].fix ?? term[id].name : term[id].fix ? term[id].name : `${term[id].name} is off`; sayEl.append(b, text);
  sayEl.classList.toggle('off', !on); sayEl.hidden = false; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop');
  clearTimeout(sayTimer); sayTimer = setTimeout(() => { sayEl.hidden = true; }, 2900);
}

// ---- the scene: it only reads the scroll position
let canvas = $('#cv'), scene;
try { scene = createScene(canvas, { reduced: still }); } catch { const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; scene = createFlat(canvas); }
const stops = $$('[data-stop]'), camp = $('#camp'); let ranges = [], place = 0, seen = true, hold = false, raf = 0, last = 0, steps = 0;
function measure() { const v = screenful(); ranges = stops.map((s, i) => { const top = s.getBoundingClientRect().top + scrollY, spare = s.offsetHeight - v; return i ? [top + Math.min(0, spare / 2), top + Math.max(0, spare)] : [0, 0]; }); }
function routeAt(y) { for (let i = 0; i < ranges.length; i++) { const [a, b] = ranges[i]; if (y <= b) { if (y >= a || !i) return i; const from = ranges[i - 1][1]; return i - 1 + (y - from) / (a - from); } } return ranges.length - 1; }
function size() { const r = canvas.parentNode.getBoundingClientRect(); scene.resize(r.width, r.height); measure(); place = routeAt(scrollY); scene.set(place); scene.draw(); }
function loop(now) { raf = requestAnimationFrame(loop); const n = Math.min(4, (now - last) / (1000 / 60)); last = now; const to = routeAt(scrollY); place += (to - place) * Math.min(1, 0.24 * n); if (Math.abs(to - place) < 0.0004) place = to; scene.set(place); scene.tick(n); scene.draw(); steps++; }
const run = () => { cancelAnimationFrame(raf); raf = 0; if (seen && !hold && !document.hidden && !still() && scene.gl) { last = performance.now(); raf = requestAnimationFrame(loop); } else paintNow(); };
function paintNow() { place = routeAt(scrollY); scene.set(place); scene.tick(0); scene.draw(); }
let asked = false; addEventListener('scroll', () => { if (raf || hold || asked || !seen) return; asked = true; requestAnimationFrame(() => { asked = false; paintNow(); }); }, { passive: true });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(camp); document.addEventListener('visibilitychange', run);

// ---- scroll hijacking. The bad version listens to the wheel and moves the page itself. Keys, touch and the scroll bar are left alone.
let glide = 0, gliding = false, turned = 0;
const letGo = () => { cancelAnimationFrame(glide); gliding = false; };
function grab(e) {
  if (e.ctrlKey || current) return; e.preventDefault(); const turn = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 32 : 1); if (gliding) { turned += turn; return; } if (!e.deltaY) return;
  const from = scrollY, to = clamp(from + Math.sign(e.deltaY) * screenful(), 0, root.scrollHeight - innerHeight), t0 = performance.now(); if (to === from) return;
  turned = turn; gliding = true;
  const done = () => { gliding = false; say('scroll-hijacking', `You turned the wheel ${Math.round(turned)} pixels. The page went ${Math.round(Math.abs(scrollY - from))}.`, false); };
  if (still()) { scrollTo({ top: to, behavior: 'instant' }); return done(); }
  const move = now => { const k = Math.min(1, (now - t0) / 1200), s = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo({ top: from + (to - from) * s, behavior: 'instant' }); if (k < 1) glide = requestAnimationFrame(move); else done(); }; glide = requestAnimationFrame(move);
}
let told = false; addEventListener('wheel', () => { if (opt['scroll-hijacking'] && !told && !current) { told = true; say('scroll-hijacking', 'The page moves as far as you turn the wheel. The camera just follows.'); } }, { passive: true });
function wheelMode() { letGo(); told = false; removeEventListener('wheel', grab); if (!opt['scroll-hijacking']) addEventListener('wheel', grab, { passive: false }); }
for (const e of ['keydown', 'pointerdown', 'touchstart']) addEventListener(e, letGo, { passive: true, capture: true });

// ---- the pitches
const grid = $('#grid'), cards = PITCHES.map(p => {
  const li = document.createElement('li'); li.innerHTML = `<button class="nc-card" data-pitch="${p.id}"><canvas width="4" height="3" aria-hidden="true"></canvas><b>${p.name}</b><span><i style="font-style:normal">$${p.price}</i><i style="font-style:normal">${p.shade} h shade</i></span></button>`;
  li.firstChild.addEventListener('click', () => openPitch(p)); return { p, li, pic: li.querySelector('canvas') };
}); grid.append(...cards.map(c => c.li));
const shoot = () => cards.forEach(c => { if (c.pic.width < 5) scene.picture(c.p, c.pic); });

// stagger: how long each card waits before it appears
const waitFor = i => opt.stagger ? Math.min(i * 30, 150) : i * 250; let enters = [], hurried = false; const hurry = () => { hurried = true; enters.forEach(a => a.finish()); };
function enter(list) {
  enters.forEach(a => a.cancel()); hurried = false; grid.classList.remove('wait'); if (still() || !list.length) { enters = []; return 0; }
  enters = list.map((li, i) => li.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 350, delay: waitFor(i), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  const total = waitFor(list.length - 1) + 350, on = opt.stagger, n = list.length; const batch = enters; if (n > 2) batch.at(-1).finished.then(() => { if (batch === enters && !hurried) say('stagger', on ? `All ${n} pitches were there after ${(total / 1000).toFixed(1)} seconds.` : `You waited ${(total / 1000).toFixed(1)} seconds for the last pitch.`, on); }, () => {}); return total;
}
const showing = () => [...grid.children].filter(li => !li.hidden); let inside = false;
new IntersectionObserver(([e]) => { if (e.isIntersecting && e.intersectionRatio > 0.12) { if (!inside) { inside = true; enter(showing()); } } else if (!e.isIntersecting) { inside = false; enters.forEach(a => a.cancel()); if (!still()) grid.classList.add('wait'); } }, { threshold: [0, 0.13] }).observe(grid);
grid.addEventListener('focusin', () => { if (enters.some(a => a.playState !== 'finished')) hurry(); });

// layout animation: the order changes at once either way
let sortBy = 'map', onlyFire = false; const spot = li => `${li.offsetLeft},${li.offsetTop}`;
function arrange() {
  const before = new Map(cards.filter(c => !c.li.hidden).map(c => [c.li, spot(c.li)])), order = [...cards].sort((a, b) => sortBy === 'price' ? a.p.price - b.p.price : sortBy === 'shade' ? b.p.shade - a.p.shade : 0), hidden = cards.filter(c => c.li.hidden).map(c => c.li);
  const change = () => { grid.append(...order.map(c => c.li)); cards.forEach(c => { c.li.hidden = onlyFire && !c.p.fire; }); }, on = opt['layout-animation'];
  if (enters.some(a => a.playState !== 'finished')) hurry();
  if (on) reorder(cards.map(c => c.li), change, { duration: 300 }); else { cards.forEach(c => c.li.getAnimations().forEach(a => a.cancel())); change(); }
  const back = hidden.filter(li => !li.hidden).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1); if (back.length) enter(back);
  const moved = [...before].filter(([li, s]) => !li.hidden && spot(li) !== s).length; measure();
  if (moved) say('layout-animation', still() ? `${moved} pitches changed places. They do not slide, because you asked for less motion.` : on ? `${moved} pitches glided to their new places in 0.3 seconds.` : `${moved} pitches jumped to new places at once. Where did yours go?`);
}
$$('[data-sort]').forEach(b => b.addEventListener('click', () => { sortBy = b.dataset.sort; $$('[data-sort]').forEach(x => x.setAttribute('aria-pressed', x === b)); arrange(); }));
$('#fire').addEventListener('click', e => { onlyFire = !onlyFire; e.currentTarget.setAttribute('aria-pressed', onlyFire); arrange(); });

// view transition: from the list to one pitch and back
const detail = $('#detail'), behind = [$('#main'), $('.nav'), $('.foot'), $('.skip')]; let latest = 0, current = null;
function fill(p) {
  $('#d-name').textContent = p.name; $('#d-price').textContent = `$${p.price} a night`; $('#d-text').textContent = p.text;
  $('#d-facts').innerHTML = [['For', p.kind], ['Sleeps', p.sleeps], ['Shade', `${p.shade} hours in summer`], ['Water tap', `${p.walk} minute${p.walk > 1 ? 's' : ''} on foot`], ['Fire pit', p.fire ? 'Yes, wood included' : 'No, use the shared fire']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const src = cards.find(c => c.p === p).pic, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Drawing of ${p.name}`); $('#d-pic').replaceChildren(c);
}
const flights = new Set(), fly = (el, frames, more) => { const a = el.animate(frames, { duration: 300, easing: 'cubic-bezier(.3,.1,.1,1)', ...more }); flights.add(a); return a; };
const cardOf = p => cards.find(c => c.p === p);
function shown(p) { const was = current; current = p; if (p) { fill(p); detail.scrollTop = 0; } detail.hidden = !p; behind.forEach(e => { e.inert = !!p; }); root.classList.toggle('nc-locked', !!p); if (p) $('#back').focus({ preventScroll: true }); else if (was) cardOf(was).li.firstChild.focus({ preventScroll: true }); }
function settle() { flights.forEach(a => a.cancel()); flights.clear(); cards.forEach(c => { c.pic.style.visibility = ''; }); detail.classList.remove('blank', 'leaving'); if (!current) detail.hidden = true; }
/** Both views overlap: the list stays where it is while the picture travels between its card and the pitch page. */
async function change(p) {
  const mine = ++latest, from = p ?? current; letGo();
  const half = !detail.hidden && $('#d-name').textContent === from.name ? $('#d-pic canvas').getBoundingClientRect() : null; settle(); // where the picture is on screen right now
  if (!opt['view-transition']) { // the old view is cleared first, the new one is built after
    if (p) shown(p); detail.classList.add('blank'); await new Promise(r => setTimeout(r, 380)); if (mine !== latest) return; detail.classList.remove('blank'); if (p) $('#back').focus({ preventScroll: true }); else shown(p); say('view-transition', 'The screen was empty for 0.38 seconds.'); return;
  }
  const quietly = still(); shown(p); if (quietly) { say('view-transition', 'The new view replaced the old one at once, with no empty moment.'); return; }
  if (!p) { detail.hidden = false; detail.classList.add('leaving'); } // already closed for the keyboard; only its picture is still on the way back
  const pic = $('#d-pic canvas'), rest = pic.getBoundingClientRect(), card = cardOf(from).pic, home = card.getBoundingClientRect(), at = q => ({ transformOrigin: '0 0', transform: `translate(${q.left - rest.left}px, ${q.top - rest.top}px) scale(${q.width / rest.width})` });
  card.style.visibility = 'hidden'; const last = fly(pic, p ? [at(half ?? home), at(rest)] : [at(half ?? rest), at(home)], { fill: 'both' });
  fly(detail, { backgroundColor: p ? ['#fff3dc00', '#fff3dc'] : ['#fff3dc', '#fff3dc00'] }, { fill: 'both' }); fly($('.nc-info'), { opacity: p ? [0, 1] : [1, 0], translate: p ? ['0 18px', '0 0'] : ['0 0', '0 0'] }, { fill: 'both', ...(p ? {} : { duration: 140 }) });
  await last.finished.catch(() => {}); if (mine !== latest) return; settle(); say('view-transition', p ? 'The picture you pressed grew into the page. Nothing went blank.' : 'The picture went back to its place in the list.');
}
const openPitch = p => { if (current !== p) return change(p); }, closePitch = () => { if (current) return change(null); };
$('#back').addEventListener('click', closePitch); addEventListener('keydown', e => { if (e.key === 'Escape' && current) closePitch(); });

// ---- pause control: the strip of notes runs by itself
const strip = $('#strip'), track = $('#track'), pause = $('#pause'); let held = still(), over = false, tabbed = false, inView = false, ride;
{ const copy = track.firstElementChild.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); track.append(copy); ride = track.animate([{ transform: 'none' }, { transform: 'translateX(-50%)' }], { duration: track.scrollWidth / 2 * 10, iterations: Infinity }); ride.pause(); }
function notes() {
  const on = opt['pause-control'], go = inView && !hold && (on ? !held && !over && !tabbed : !still());
  if (go) { if (ride.playState !== 'running') ride.play(); } else ride.pause();
  pause.hidden = !on; pause.lastElementChild.textContent = held ? 'Play' : 'Pause'; pause.querySelector('path').setAttribute('d', held ? 'M7 4v16l13-8z' : 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z');
}
pause.addEventListener('click', () => { held = !held; over = false; notes(); if (held) say('pause-control', 'The notes stay where they are until you press Play.'); });
const cannot = () => { if (!opt['pause-control'] && !still()) say('pause-control', 'You want to read this one, but nothing here stops it.'); };
strip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = true; notes(); if (opt['pause-control'] && !held) say('pause-control', 'The notes wait while you point at them.'); } cannot(); }); strip.addEventListener('pointerdown', cannot); strip.addEventListener('pointerleave', () => { over = false; notes(); });
strip.addEventListener('focus', () => { if (strip.matches(':focus-visible')) { tabbed = true; notes(); if (opt['pause-control'] && !held) say('pause-control', 'The notes wait while you are on them.'); else cannot(); } }); strip.addEventListener('blur', () => { tabbed = false; notes(); });
new IntersectionObserver(([e]) => { inView = e.isIntersecting; notes(); }).observe(strip);

// ---- switches
const feels = $$('[data-feel]'), switches = $$('[data-term]');
function applied(ids) {
  quiet = {}; sayEl.hidden = true; switches.forEach(b => b.setAttribute('aria-checked', opt[b.dataset.term])); const v = Object.values(opt), all = v.every(Boolean), none = !v.some(Boolean); feels.forEach(b => { const on = b.dataset.feel === 'unfloaty' ? all : none; b.setAttribute('aria-checked', on); b.tabIndex = on || (!all && !none && b.dataset.feel === 'unfloaty') ? 0 : -1; });
  if (ids.includes('scroll-hijacking')) { wheelMode(); if (ids.length === 1 && touch.matches && !opt['scroll-hijacking']) say('scroll-hijacking', 'This one grabs a mouse wheel. Your finger still scrolls normally.', false); }
  if (ids.includes('pause-control')) { held = still(); notes(); } if (ids.includes('stagger') && inside && !current) enter(showing());
}
const set = (id, v) => { opt[id] = v; applied([id]); }, feel = name => { const ids = Object.keys(opt).filter(k => opt[k] !== (name === 'unfloaty')); ids.forEach(k => { opt[k] = name === 'unfloaty'; }); applied(ids); };
feels.forEach(b => { b.addEventListener('click', () => feel(b.dataset.feel)); b.addEventListener('keydown', e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = feels.find(x => x !== b); feel(o.dataset.feel); o.focus(); } }); });
switches.forEach(b => b.addEventListener('click', () => set(b.dataset.term, !opt[b.dataset.term])));
$('#open-terms').addEventListener('click', e => { const o = $('#switches').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#cmd').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren($('#cmd')); } setTimeout(() => { b.textContent = 'Copy'; }, 1800); });

calm.addEventListener('change', () => { held = still(); grid.classList.remove('wait'); notes(); run(); });
applied(Object.keys(opt)); size(); shoot(); new ResizeObserver(size).observe(canvas.parentNode); new ResizeObserver(measure).observe(camp); document.fonts?.ready.then(measure); run();

window.__demo = { opt, stops: STOPS, feel, set, term: set, draw: () => { paintNow(); }, hold(v = true) { hold = v; run(); notes(); }, step(n = 1) { scene.set(place = routeAt(scrollY)); scene.tick(n); scene.draw(); }, go(i) { measure(); scrollTo({ top: (ranges[i][0] + ranges[i][1]) / 2, behavior: 'instant' }); paintNow(); }, open: id => openPitch(PITCHES.find(p => p.id === id)), close: closePitch,
  sort: k => $(`[data-sort=${k}]`).click(), state: () => ({ scroll: scrollY, place, gliding, frames: steps, webgl: scene.gl, order: showing().map(li => li.firstChild.dataset.pitch), visible: showing().filter(li => +getComputedStyle(li).opacity > 0.99).length, open: current?.id ?? null, blank: !detail.hidden && detail.classList.contains('blank'), notes: ride.playState, notesAt: Math.round(new DOMMatrix(getComputedStyle(track).transform).m41), held, over, tabbed, inView, scene: scene.state() }) };
