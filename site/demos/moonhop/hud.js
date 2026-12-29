// Everything that is text or line work over the picture. One aim at a time, one hint at a time, each hint gone once its key was used.
import './mission.css';
import * as THREE from 'three';
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const NS = 'http://www.w3.org/2000/svg';

export function makeHud({ box, stage, hud, again }) {
  let boxes = [], looked = 0;
  box.dataset.moon = ''; box.querySelector('.m-over')?.remove(); const over = el('div', 'm-over'); stage.after(over);
  const coarse = matchMedia('(pointer: coarse)').matches, v = new THREE.Vector3(), size = { w: 1, h: 1 }, btn = k => box.querySelector(`.d-btns [data-key=${k}]`);
  const mark = [0, 1, 2, 3].map(() => { const m = el('div', 'm-mark', '<i></i><span></span>'); m.hidden = true; over.append(m); return m; });
  const tip = el('p', 'm-tip'); tip.hidden = true; over.append(tip);
  const fuel = el('div', 'm-fuel', '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="15.9"/><circle cx="22" cy="22" r="15.9"/></svg>'); fuel.hidden = true; over.append(fuel); const arc = fuel.querySelector('circle+circle');
  const sight = document.createElementNS(NS, 'svg'), [ring, own, line] = ['circle', 'circle', 'line'].map(n => sight.appendChild(document.createElementNS(NS, n))); sight.setAttribute('class', 'm-sight'); own.setAttribute('class', 'own'); sight.style.display = 'none'; over.append(sight);
  const shots = el('div', 'm-shots'); box.querySelector('.d-hud').append(shots); const card = el('div', 'm-card', '<canvas width="640" height="400"></canvas><div><b></b><p></p></div>'); card.hidden = true; over.append(card);
  const flash = el('div', 'm-flash'); over.append(flash); const end = el('div', 'm-end'); end.hidden = true; over.append(end); const skip = el('button', 'm-skip'); skip.hidden = true; const close = el('button', 'm-close', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>'); close.setAttribute('aria-label', 'Stop playing'); over.append(close, skip);
  close.addEventListener('click', () => stage.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))); // the page's own way out
  let used = new Set(), now = null, tipT = 0, cardT = 0, labels = {}; const BRIEF = ['jet', 'jump', 'hop', 'climb', 'line']; // these go away after ten seconds even if nobody listens
  skip.addEventListener('click', () => { api.onSkip?.(); stage.focus({ preventScroll: true }); });

  const api = {
    coarse, size, onSkip: null, on: false,
    show(on) { api.on = on; over.style.visibility = on ? '' : 'hidden'; if (!on) { hud('aim', null); hud('num', null); hud('num2', null); } },
    aim: text => hud('aim', api.on ? text : null), num: (a, b = null) => { hud('num', api.on ? a : null); hud('num2', api.on ? b : null); },
    /** Names on the thumb buttons. A dimmed one does nothing right now. */
    keys(main, action) { for (const [k, text] of [['jump', main], ['act', action]]) { if (labels[k] === text) continue; labels[k] = text; const b = btn(k); if (!b) continue; if (text) b.textContent = text; b.classList.toggle('idle', !text); } },
    /** hint('jet', 'jump', 'Space', 'Again in the air: jetpack'). It stays until done('jet'). */
    hint(id, key, keys, text) {
      if (used.has(id) || now === id) return; now = id; tipT = 0; tip.innerHTML = ''; if (!coarse) tip.append(...keys.split(' ').map(k => el('kbd', '', k)));
      tip.append(text); tip.hidden = false; tip.classList.remove('in'); void tip.offsetWidth; tip.classList.add('in'); for (const k of ['jump', 'act']) btn(k)?.classList.toggle('want', coarse && k === key);
    },
    done(id) { used.add(id); if (now === id) api.quiet(); }, quiet(id = now) { if (id !== now) return; now = null; tip.hidden = true; for (const k of ['jump', 'act']) btn(k)?.classList.remove('want'); }, get hinting() { return now; }, seen: id => used.has(id),
    /** Pointers to places: [{ x, y, z, text, tint }]. Those out of view stick to the side of the picture with an arrow. */
    marks(list, camera) {
      if (looked++ % 12 === 0) { const o = stage.getBoundingClientRect(); boxes = [hud, box.querySelector('.d-say'), card].filter(e => e && !e.hidden && e.offsetWidth && e.offsetHeight).map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.right - o.left, r.bottom - o.top, r.top - o.top]; }).sort((a, b) => a[2] - b[2]); }
      mark.forEach((m, i) => { const q = list[i]; if (!q) { m.hidden = true; return; } v.set(q.x, q.y, q.z).project(camera); const behind = v.z > 1; let x = v.x * (behind ? -1 : 1), y = v.y * (behind ? -1 : 1); const { w, h } = size, side = Math.min(64, w * 0.14), top = h < 480 ? 96 : 150, low = coarse && h > w ? 330 : 140; let px = (x * 0.5 + 0.5) * w, py = (0.5 - y * 0.5) * h; const off = behind || px < side * 0.6 || px > w - side * 0.6 || py < top * 0.6 || py > h - low * 0.6;
        if (off) { if (behind) px = x < 0 ? -1e4 : 1e4; px = Math.max(side, Math.min(w - side, px)); py = Math.max(top, Math.min(h - low, behind ? h * 0.46 : py)); m.style.setProperty('--turn', `${px <= side + 1 ? -90 : px >= w - side - 1 ? 90 : py <= top + 1 ? 0 : 180}deg`); } else py -= 34; for (const b of boxes) if (px > b[0] - 48 && px < b[1] + 48 && py > b[3] - 36 && py < b[2] + 36) py = b[2] + 36; // under the messages, never behind them
        m.hidden = false; m.classList.toggle('off', off); m.style.setProperty('--tint', q.tint ?? 'var(--yellow)'); m.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%)`; const s = m.lastElementChild; if (s.textContent !== q.text) s.textContent = q.text; });
    },
    fuel(k, x, y, z, camera) { if (k == null) { fuel.hidden = true; return; } v.set(x, y, z).project(camera); fuel.hidden = v.z > 1; fuel.style.transform = `translate(${((v.x * 0.5 + 0.5) * size.w + 54).toFixed(1)}px,${((0.5 - v.y * 0.5) * size.h).toFixed(1)}px)`; arc.style.strokeDashoffset = (100 - k * 100).toFixed(1); fuel.classList.toggle('low', k < 0.3); },
    /** The docking sight: the port as a ring, our own nose as a small ring, a line between them. */
    sight(o, camera) { if (!o) { sight.style.display = 'none'; return; } sight.style.display = ''; const at = p => { v.copy(p).project(camera); return [(v.x * 0.5 + 0.5) * size.w, (0.5 - v.y * 0.5) * size.h]; }, a = at(o.port), e = at(o.rim), b = at(o.nose), r = Math.hypot(e[0] - a[0], e[1] - a[1]); for (const [c, p, q] of [[ring, a, r], [own, b, Math.max(5, r * 0.28)]]) { c.setAttribute('cx', p[0].toFixed(1)); c.setAttribute('cy', p[1].toFixed(1)); c.setAttribute('r', q.toFixed(1)); } ['x1', 'y1', 'x2', 'y2'].forEach((k, i) => line.setAttribute(k, [...a, ...b][i].toFixed(1))); sight.classList.toggle('ok', o.ok); },
    slots(n) { shots.innerHTML = ''; for (let i = 0; i < n; i++) shots.append(el('i')); shots.dataset.n = n; api.album(n); },
    /** The three pictures, empty until taken. Only shown where pictures can be taken. */
    album(on) { shots.hidden = !on || !+shots.dataset.n; },
    /** Puts the picture that is on `from` right now into the logbook. */
    photo(from, i, name, text) {
      const c = card.querySelector('canvas'), g = c.getContext('2d'), k = Math.min(from.width / 8, from.height / 5), w = k * 8, h = k * 5; g.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, 640, 400);
      const copy = document.createElement('canvas'); copy.width = 640; copy.height = 400; copy.getContext('2d').drawImage(c, 0, 0); copy.dataset.name = name; shots.children[i]?.replaceWith(copy); card.querySelector('b').textContent = name; card.querySelector('p').textContent = text;
      card.hidden = false; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); cardT = size.w < 761 || size.h < 481 ? 270 : 420;
    },
    flash(k) { flash.animate([{ opacity: k }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); },
    ending(line) { end.innerHTML = ''; const ul = el('ul'); for (const c of [...shots.children]) { const li = el('li'), d = document.createElement('canvas'); d.width = 640; d.height = 400; if (c.getContext) d.getContext('2d').drawImage(c, 0, 0); li.append(d, c.dataset.name ?? ''); ul.append(li); } const p = el('p'), b = el('button', 'btn', 'Fly again'); p.textContent = line; b.addEventListener('click', again); end.append(ul, p, b); end.hidden = false; end.classList.add('in'); shots.hidden = card.hidden = true; },
    skip(text) { if (skip.hidden !== !text || skip.textContent !== text) { skip.hidden = !text; skip.textContent = text ?? ''; } },
    step() { if (cardT && !--cardT) card.hidden = true; if (now && ++tipT > 600 && BRIEF.includes(now)) api.done(now); },
    reset(all) { if (all) used = new Set(); api.quiet(); cardT = 0; card.hidden = end.hidden = fuel.hidden = true; mark.forEach(m => { m.hidden = true; }); sight.style.display = 'none'; labels = {}; api.skip(null); },
  }; return api;
}
