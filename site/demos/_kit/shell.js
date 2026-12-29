// Runs one game inside the shared page: 60 fixed steps a second, keyboard, touch, the Floaty switch, messages and sound.
import './shell.css';
import * as sfx from './sfx.js';
const $ = (s, el = document) => el.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const MOVE = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };

/**
 * meta: this demo's meta.js. create(env) returns { step(input), draw(), reset(), state?(), bot?(input), resize?(w, h) }.
 * env: { canvas, opt, say, hud, sfx, reduced() }. opt[termId] is true while that technique is on; read it live.
 * input: { x, y (-1..1, y up), held: {key: bool}, pressed: {key: bool} (true for exactly one step), playing }.
 * step() is one 1/60 s frame. Before Play, bot(input) may fill the input so the scene plays itself.
 */
export function runDemo(meta, create) {
  const game = $('#game'), stage = $('#stage'), canvas = $('#cv'), sayEl = $('.d-say', game), hudEl = $('#hud'), pad = $('#pad'), stick = $('#stick');
  const opt = Object.fromEntries(meta.terms.map(t => [t.id, true])), names = Object.fromEntries(meta.terms.map(t => [t.id, t.name]));
  const keys = Object.fromEntries(meta.buttons.flatMap(b => b.codes.map(c => [c, b.key]))), downs = new Set(), touch = { x: 0, y: 0, held: {} }, queue = new Set();
  let playing = false, raf = 0, last = 0, acc = 0, visible = true, sayTimer = 0, quiet = {}, manual = false, still = false;

  /** Name a technique the moment it acts (on = true) or the moment its absence hurt (on = false). */
  function say(id, text, on = opt[id]) {
    if (!playing) return; const now = performance.now(), k = id + on; if (now - (quiet[k] ?? -9e9) < 2600) return; quiet[k] = now;
    sayEl.innerHTML = ''; const b = document.createElement('b'); b.textContent = on ? names[id] : `${names[id]} is off`; sayEl.append(b, text);
    sayEl.classList.toggle('off', !on); sayEl.hidden = false; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop');
    clearTimeout(sayTimer); sayTimer = setTimeout(() => { sayEl.hidden = true; }, 2300);
  }
  const lines = {};
  /** hud('score', '3 of 8'): one line per name; null removes it. */
  function hud(name, text) { let p = lines[name]; if (text == null) { p?.remove(); delete lines[name]; return; } if (!p) { p = lines[name] = document.createElement('p'); hudEl.append(p); } if (p.textContent !== text) p.textContent = text; }

  const g = create({ canvas, opt, say, hud, sfx, reduced: () => reduced.matches });
  const blank = () => ({ x: 0, y: 0, held: Object.fromEntries(meta.buttons.map(b => [b.key, false])), pressed: {}, playing });
  function read() {
    const i = blank(); if (!playing) { g.bot?.(i); return i; }
    for (const c of downs) { const m = MOVE[c]; if (m && !(keys[c])) { i.x += m[0]; i.y += m[1]; } }
    i.x += touch.x; i.y += touch.y; const l = Math.hypot(i.x, i.y); if (l > 1) { i.x /= l; i.y /= l; }
    for (const c of downs) if (keys[c]) i.held[keys[c]] = true; for (const k in touch.held) if (touch.held[k]) i.held[k] = true;
    for (const k of queue) { i.pressed[k] = true; i.held[k] = true; } queue.clear(); return i;
  }
  function size() { const w = game.clientWidth, h = game.clientHeight; g.resize?.(w, h); g.draw(); }
  function loop(now) { raf = requestAnimationFrame(loop); acc += Math.min(now - last, 100); last = now; let n = 0; while (acc >= 1000 / 60 - 0.01 && n++ < 6) { g.step(read()); acc -= 1000 / 60; } if (n) g.draw(); }
  function sync() { cancelAnimationFrame(raf); raf = 0; if (!manual && visible && !document.hidden && (playing || !reduced.matches && !still)) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); } else g.draw(); }
  const clear = () => { downs.clear(); queue.clear(); touch.x = touch.y = 0; touch.held = {}; stick.firstElementChild.style.transform = ''; $$('.d-btns .down').forEach(b => b.classList.remove('down')); };
  function setPlaying(v) { if (v === playing) return; playing = v; clear(); quiet = {}; game.classList.toggle('is-playing', v); pad.hidden = !v || !matchMedia('(pointer: coarse)').matches; if (v) { sfx.wake(); g.reset(); stage.focus({ preventScroll: true }); } else { sayEl.hidden = true; $('#play').textContent = 'Play'; } sync(); }

  // switches
  const feel = $$('[data-feel]'), sw = $$('[data-term]');
  function show() { sw.forEach(b => b.setAttribute('aria-checked', opt[b.dataset.term])); const v = Object.values(opt), all = v.every(Boolean), none = v.every(x => !x); feel.forEach(b => { const on = b.dataset.feel === 'unfloaty' ? all : none; b.setAttribute('aria-checked', on); b.tabIndex = on || (!all && !none && b.dataset.feel === 'unfloaty') ? 0 : -1; }); }
  const setFeel = name => { for (const k in opt) opt[k] = name === 'unfloaty'; quiet = {}; sayEl.hidden = true; show(); sfx.play('ui'); if (!raf) g.draw(); };
  const back = () => { if (playing) stage.focus({ preventScroll: true }); };
  feel.forEach(b => { b.addEventListener('click', () => { setFeel(b.dataset.feel); back(); }); b.addEventListener('keydown', e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = feel.find(x => x !== b); setFeel(o.dataset.feel); o.focus(); } }); });
  sw.forEach(b => b.addEventListener('click', () => { opt[b.dataset.term] = !opt[b.dataset.term]; quiet = {}; show(); sfx.play('ui'); back(); if (!raf) g.draw(); }));
  $('#open-terms').addEventListener('click', e => { const o = $('#switches').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
  $('#again').addEventListener('click', () => { if (playing) { clear(); quiet = {}; g.reset(); back(); } else setPlaying(true); });
  $('#mute').addEventListener('click', e => { const m = e.currentTarget.getAttribute('aria-pressed') !== 'true'; sfx.mute(m); e.currentTarget.setAttribute('aria-pressed', m); e.currentTarget.textContent = m ? 'Sound off' : 'Sound on'; back(); });
  $('#play').addEventListener('click', () => setPlaying(true));
  if (document.body.classList.contains('demo-page')) $('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#cmd').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren($('#cmd')); } setTimeout(() => { b.textContent = 'Copy'; }, 1800); });

  // keyboard: only while the stage has focus, so the page still scrolls normally
  stage.addEventListener('keydown', e => { if (e.code === 'Escape') { setPlaying(false); $('#play').focus({ preventScroll: true }); return; } if (e.ctrlKey || e.metaKey || e.altKey || !playing || !(keys[e.code] || MOVE[e.code])) return; e.preventDefault(); if (!e.repeat && keys[e.code]) queue.add(keys[e.code]); downs.add(e.code); });
  stage.addEventListener('keyup', e => downs.delete(e.code)); stage.addEventListener('blur', () => downs.clear());
  // tapping or clicking the picture is the main action
  stage.addEventListener('pointerdown', e => { if (playing && e.pointerType === 'mouse') { queue.add(meta.click ?? meta.buttons[0].key); stage.focus({ preventScroll: true }); } });
  // touch
  let id = null; const R = 44; const moveStick = e => { const r = stick.getBoundingClientRect(); let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (stick.dataset.axis === 'x') y = 0; const l = Math.hypot(x, y), k = l > R ? R / l : 1; x *= k; y *= k; stick.firstElementChild.style.transform = `translate(${x}px,${y}px)`; touch.x = Math.abs(x) < 8 ? 0 : x / R; touch.y = Math.abs(y) < 8 ? 0 : -y / R; };
  stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); moveStick(e); }); stick.addEventListener('pointermove', e => { if (e.pointerId === id) moveStick(e); });
  for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, e => { if (e.pointerId === id) { id = null; touch.x = touch.y = 0; stick.firstElementChild.style.transform = ''; } });
  $$('.d-btns button').forEach(b => { const k = b.dataset.key, set = v => { touch.held[k] = v; b.classList.toggle('down', v); if (v) queue.add(k); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => set(false)); b.addEventListener('contextmenu', e => e.preventDefault()); });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) setPlaying(false); sync(); }, { threshold: 0.15 }).observe(game);
  document.addEventListener('visibilitychange', () => { clear(); if (document.hidden) sfx.sleep(); else if (playing) sfx.wake(); sync(); }); reduced.addEventListener('change', sync);
  game.addEventListener('still', e => { still = e.detail; sync(); }); // the home page's button that stops all motion
  new ResizeObserver(size).observe(game);
  show(); g.reset(); size(); sync();

  // for tests: drive the game by hand, one exact frame at a time
  window.__demo = { opt, get playing() { return playing; }, state: () => g.state?.(), hold() { manual = true; sync(); }, play: () => setPlaying(true), feel: setFeel,
    step(n = 1, i = {}) { for (let f = 0; f < n; f++) { const b = blank(); Object.assign(b, { x: i.x ?? 0, y: i.y ?? 0 }); for (const k of i.held ?? []) b.held[k] = true; if (!f) for (const k of i.press ?? []) { b.pressed[k] = true; b.held[k] = true; } g.step(b); } return g.state?.(); },
    demo(n = 1) { for (let f = 0; f < n; f++) { const b = blank(); g.bot?.(b); g.step(b); } return g.state?.(); }, draw: () => g.draw() };
}
