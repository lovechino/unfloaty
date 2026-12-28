import './page.css';
import { C, backdrop, coyote, fit, rock } from '../src/draw.js';
import { H, W } from '../src/engine.js';
import { isBroad, makeIndex, search, words } from './match.js';
import { SCENES, paint } from './vignettes.js';
import { NAMES, playName } from './names.js';

const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');

// The list on the page is the data: nothing is loaded twice.
const terms = [...document.querySelectorAll('.term-row')].map(row => ({ id: row.id, row, name: row.querySelector('h3').textContent.trim(), aliases: row.dataset.aliases.split('|').filter(Boolean), says: [...row.querySelectorAll('.t-says li')].map(l => l.textContent.slice(1, -1)), definition: row.querySelector('.t-def').textContent, game: row.classList.contains('is-game') }));
const byId = new Map(terms.map(t => [t.id, t])), index = makeIndex(terms), broad = JSON.parse($('#broad').textContent);

/* ---- search ---- */
const q = $('#q'), chain = $('#chain'), said = $('#said'), name = $('#name'), def = $('#def'), or = $('#or'), fix = $('#fix'), now = $('#now'), start = [said, name, def, or, fix].map(e => [...e.childNodes].map(n => n.cloneNode(true))), startHidden = or.hidden;
let best = $('#name a').hash.slice(1), shown = best, say;
const link = id => el('a', { href: `#${id}`, textContent: byId.get(id).name });

function answer(text) {
  text = text.trim();
  if (!text) { [said, name, def, or, fix].forEach((e, i) => e.replaceChildren(...start[i].map(n => n.cloneNode(true)))); or.hidden = startHidden; best = $('#name a').hash.slice(1); return pop(best); }
  const wide = broad.find(b => isBroad(b.phrases, text)), found = wide ? [] : search(index, text);
  const hits = new Set(found[0]?.hits);
  said.replaceChildren('“', ...text.split(/(\s+)/).map(w => hits.has(words(w).join('')) || words(w).some(x => hits.has(x)) ? el('mark', { textContent: w }) : w), '”');
  if (!found.length) {
    best = null; const pick = wide ? [...wide.areas].sort((a, b) => b.ids.length - a.ids.length).slice(0, 6).map(a => a.ids[0]) : [];
    name.replaceChildren(wide ? 'It asks you back' : 'No word for that yet');
    def.textContent = wide ? 'That could mean many things. Which of these is closest?' : 'Say what you did, what you saw, and what you expected instead.';
    or.hidden = !pick.length; or.replaceChildren(...pick.flatMap(id => [link(id), ' ']));
    fix.replaceChildren(el('p', { className: 'c-wait', textContent: wide ? 'It waits for your answer before changing anything.' : 'It has nothing to go on yet, so nothing changes.' }));
    return pop(wide ? 'broad' : 'none');
  }
  best = found[0].id; const t = byId.get(best);
  name.replaceChildren(link(best)); def.replaceChildren(...[...t.row.querySelector('.t-def').childNodes].map(n => n.cloneNode(true)));
  or.hidden = found.length < 2; or.replaceChildren(el('span', { textContent: 'Or was it' }), ...found.slice(1).flatMap(f => [' ', link(f.id)]));
  const steps = [...t.row.querySelectorAll('details ol li')].slice(0, t.row.querySelector('.t-values') ? 1 : 2).map(l => l.cloneNode(true));
  fix.replaceChildren(...[t.row.querySelector('.t-values')?.cloneNode(true), el('ol', {}, ...steps), t.row.querySelector('.t-links').cloneNode(true)].filter(Boolean));
  pop(best);
}
function pop(what) {
  if (what === shown) return; shown = what;
  chain.classList.remove('pop'); void chain.offsetWidth; chain.classList.add('pop'); hop = still.matches ? 0 : 1; sceneOnce();
  clearTimeout(say); say = setTimeout(() => { now.textContent = `${name.textContent}. ${def.textContent}`; }, 600);
}
q.addEventListener('input', () => answer(q.value));
$('#form').addEventListener('submit', e => { e.preventDefault(); if (!best) return; if (location.hash === `#${best}`) reveal(best); else location.hash = best; });
$('#samples').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; q.value = b.textContent; answer(q.value); if (innerWidth < 700) chain.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); });
const toFind = $('#to-find'), ask = () => { scrollTo({ top: 0 }); q.focus({ preventScroll: true }); q.select(); };
toFind.addEventListener('click', e => { e.preventDefault(); ask(); });
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { e.preventDefault(); ask(); } });

/* ---- arriving at a term ---- */
function reveal(id, focus = true) {
  const t = byId.get(id); document.querySelector('.found')?.classList.remove('found'); if (!t) return;
  t.row.classList.add('found'); const d = t.row.querySelector('details'); if (d) d.open = true;
  t.row.scrollIntoView({ block: 'start' }); if (focus) t.row.querySelector('h3 a').focus({ preventScroll: true });
  play(t.row); paintAll();
}
const fromHash = () => { let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch {} reveal(id); };
addEventListener('hashchange', fromHash);
// a click on the empty part of a row opens it too
document.querySelector('.lists').addEventListener('click', e => { if (e.target.closest('a,summary,details') || getSelection().toString()) return; const d = e.target.closest('.term-row')?.querySelector('details'); if (d) d.open = !d.open; });

/* ---- the words that show what they mean ---- */
const played = new WeakMap();
function play(row) { if (still.matches || !NAMES[row.id] || performance.now() - (played.get(row) ?? -9e9) < 1800) return; played.set(row, performance.now()); playName(row); }
for (const t of terms) if (NAMES[t.id]) t.row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') play(t.row); });
if (touch.matches) { const mid = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) play(e.target); }), { rootMargin: '-35% 0px -45%' }); for (const t of terms) if (NAMES[t.id]) mid.observe(t.row); }

/* ---- game scenes: only the ones on screen move ---- */
const live = new Set(), vigs = terms.filter(t => t.game && SCENES[t.id]).map((t, i) => { const cv = el('canvas', { className: 'vig' }); cv.setAttribute('aria-hidden', 'true'); t.row.querySelector('.t-grid').append(cv); return { cv, id: t.id, row: t.row, t: i * 17 % 60, scene: SCENES[t.id] }; });
const paintOne = v => paint(v.cv, v.id, still.matches ? v.scene.still : Math.floor(v.t) % v.scene.n, v.row.classList.contains('found') ? C.yellow : C.sky);
const paintAll = () => live.forEach(paintOne);
const near = new IntersectionObserver(es => { es.forEach(e => { const v = vigs.find(v => v.cv === e.target); if (e.isIntersecting) live.add(v); else live.delete(v); }); paintAll(); wake(); }, { rootMargin: '40px' });
vigs.forEach(v => near.observe(v.cv));
new ResizeObserver(() => { paintAll(); sceneOnce(); }).observe(document.body);

/* ---- the coyote who holds the sign ---- */
const scene = $('#scene'), post = $('#post'); let up = true, hop = 0, st = 200, blinkAt = 0;
function drawScene() {
  const { g, w, h } = fit(scene, 1.5), ground = h - 56, box = scene.getBoundingClientRect(), p = post.getBoundingClientRect(), x = p.left - box.left;
  backdrop(g, w, h, 340, h - 60, still.matches ? 200 : st);
  rock(g, { x: -30, y: ground, w: w + 60, h: 70 }, 120);
  const k = 1 - hop, y = hop > 0 ? -Math.sin(Math.min(1, k * 1.5) * Math.PI) * 16 : 0, s = hop > 0 && k > 0.66 ? Math.sin((k - 0.66) / 0.34 * Math.PI) * 0.12 : 0;
  g.save(); g.translate(x, ground + y); g.scale(2, 2);
  coyote(g, { x: -W / 2 - 3, y: -H, vx: 0, vy: 0, face: 1, ground: y === 0, sx: 1 + s, sy: 1 - s, step: 0, t: still.matches ? 0 : st }, { blink: st % 210 < 8 });
  g.restore();
}
function sceneOnce() { if (still.matches && up) drawScene(); }
new IntersectionObserver(([e]) => { up = e.isIntersecting; toFind.hidden = up; if (up) sceneOnce(); wake(); }).observe($('#find'));
new IntersectionObserver(([e]) => { if (e.isIntersecting) toFind.hidden = true; else toFind.hidden = up; }).observe(document.querySelector('.foot'));

let raf = 0, last = 0, owed = 0;
function frame(time) {
  raf = 0; if (still.matches || document.hidden || !(up || live.size)) return;
  owed = Math.min(4, owed + (last ? (time - last) * 0.06 : 1)); last = time;
  const n = Math.floor(owed); owed -= n;
  if (n) { if (up) { st += n; hop = Math.max(0, hop - n / 30); drawScene(); } live.forEach(v => { v.t += n; paintOne(v); }); }
  raf = requestAnimationFrame(frame);
}
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake); still.addEventListener('change', () => { paintAll(); sceneOnce(); wake(); });
drawScene(); wake(); document.fonts?.ready.then(sceneOnce);
if (q.value) answer(q.value);
// last, when everything it uses is ready
if (location.hash) { fromHash(); let moved = false; for (const ev of ['wheel', 'touchmove', 'keydown']) addEventListener(ev, () => { moved = true; }, { once: true, passive: true }); document.fonts?.ready.then(() => { if (!moved) byId.get(location.hash.slice(1))?.row.scrollIntoView({ block: 'start' }); }); }
