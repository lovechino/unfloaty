import { motion } from './motion.js';
import { step, makePlayer, W, H, TUNE } from './engine.js';
import { coyote, beetle, rock, tumbleweed, birds, cactus, backdrop, fit, C } from './draw.js';

const L = 3000; // the level repeats every L pixels
const GROUND = [[0, 0, 520], [640, 0, 360], [1130, -50, 210], [1450, -100, 300], [1870, -40, 190], [2170, 0, 460], [2750, 0, 250]];
const PLANKS = [[250, -96, 120], [2420, -104, 130]];
const FOES = [[880, 0], [1660, -100], [2350, 0], [2560, 0]];
const PLANTS = [[90, 0, 1], [430, 0, 0.7], [700, 0, 0.85], [1290, -50, 0.8], [1960, -40, 1], [2220, 0, 0.75], [2900, 0, 1.1]];

export function startHero({ canvas, stage, opt, onEvent, reduced, onMode, onFrame }) {
  const keys = { left: false, right: false, jump: false };
  let p = makePlayer(60, reduced ? -H : -560), intro = reduced ? 1 : 0, playing = false, raf = 0, last = 0, acc = 0, t = 0, cam = -160, shake = 0, flash = 0, visible = true;
  let cap = 2, slow = 0, tapped = false, parts = [], weeds = [], foes = new Map(), safe = { x: 60, y: -H }, bot = { late: true, hold: 0 };

  const solidsNear = x => {
    const out = [];
    for (let k = Math.floor((x - 700) / L); k <= Math.floor((x + 1600) / L); k++) {
      for (const [gx, gy, w] of GROUND) out.push({ x: gx + k * L, y: gy, w, h: 900 });
      for (const [gx, gy, w] of PLANKS) out.push({ x: gx + k * L, y: gy, w, h: 22 });
    }
    return out;
  };
  const foesNear = x => {
    const out = [];
    for (let k = Math.floor((x - 700) / L); k <= Math.floor((x + 1600) / L); k++) {
      if (!foes.has(k)) foes.set(k, FOES.map(([fx, fy]) => ({ home: fx + k * L, x: fx + k * L, y: fy - 11, r: 13, dead: 0 })));
      out.push(...foes.get(k));
    }
    return out;
  };
  const floorAt = (solids, x, y) => solids.some(s => x > s.x && x < s.x + s.w && y >= s.y - 4 && y < s.y + 30);

  function think(solids, near) { // the demo player: runs right, sometimes presses jump late on purpose
    const inp = { left: false, right: true, jump: false };
    if (bot.hold > 0) { bot.hold--; inp.jump = true; return inp; }
    const foot = p.y + H, front = p.x + W;
    const go = () => { bot.hold = 22; inp.jump = true; };
    if (p.ground) {
      const foe = near.find(f => !f.dead && f.x - front > 96 && f.x - front < 118 && Math.abs(f.y - foot) < 40);
      const wall = solids.find(s => s.h > 60 && s.x > front && s.x - front < 34 && s.y < foot - 6 && s.y > foot - 90);
      const edge = !floorAt(solids, p.x + 6, foot + 2);
      if (foe || wall || (edge && !bot.late)) { go(); bot.late = !bot.late; }
    } else if (!p.jumped && p.air === 4) { go(); bot.late = !bot.late; }
    return inp;
  }

  const puff = (x, y, n, color, power = 2.4) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * power * 2, vy: -Math.random() * power, r: 2 + Math.random() * 4, life: 1, color }); };

  function tick() {
    t++; intro = Math.min(1, intro + 1 / 95);
    const solids = solidsNear(p.x), near = foesNear(p.x);
    for (const f of near) if (!f.dead && !p.freeze) f.x = f.home + Math.sin(t * 0.018 + f.home) * 26;
    // tapped: a press and release that both fell between two frames still counts
    const input = playing ? { ...keys, jump: keys.jump || tapped } : think(solids, near); tapped = false;
    const events = step(p, input, solids, near, opt);
    for (const e of events) {
      if (e.type === 'jump') puff(p.x + W / 2, p.y + H, 5, '#ffd9a8');
      if (e.type === 'land') puff(p.x + W / 2, p.y + H, Math.round(e.speed * 0.7), '#ffd9a8');
      if (e.type === 'stomp') { puff(e.x, e.y, 14, C.cactus, 4.4); puff(e.x, e.y, 8, C.yellow, 5); if (opt.hitstop && !reduced) shake = 7; }
      onEvent(e, playing);
    }
    if (p.ground) {
      const s = solids.find(s => s.h > 60 && p.x + W / 2 > s.x && p.x + W / 2 < s.x + s.w);
      if (s) safe = { x: s.x + 24, y: s.y - H };
    }
    if (p.y > 330) { const had = p; p = makePlayer(safe.x, safe.y - 60); p.held = had.held; p.t = had.t; flash = 1; bot.hold = 0; puff(p.x + 12, p.y + 20, 14, '#fff'); onEvent({ type: 'fell' }, playing); }
    if (!p.freeze) { for (const q of parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.09; q.life -= 0.035; } parts = parts.filter(q => q.life > 0); }
    if (!p.freeze) { // tumbleweeds bounce along the same ground and drop into the same pits
      if (weeds.length < 2 && Math.random() < 0.012) weeds.push({ x: p.x + 900, y: -160, vx: -2.6 - Math.random() * 1.6, vy: 0, a: 0 });
      for (const b of weeds) { b.vy += 0.3; b.x += b.vx; b.y += b.vy; b.a += b.vx * 0.09; const s = solids.find(s => b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y - b.vy <= s.y + 6); if (s) { b.y = s.y; b.vy = -Math.abs(b.vy) * 0.55 - 1.7; } }
      weeds = weeds.filter(b => b.y < 500 && b.x > p.x - 900);
    }
    shake *= 0.8; flash *= 0.88;
    for (const k of foes.keys()) if (k < Math.floor(p.x / L) - 1 || k > Math.floor(p.x / L) + 1) foes.delete(k);
  }

  function draw() {
    const { g, w, h } = fit(canvas, cap), narrow = w < 700;
    const z = Math.max(0.86, Math.min(1.7, Math.min(w / 780, h / 540))), horizon = h * (narrow ? 0.6 : 0.7);
    const want = p.x - (w / z) * (narrow ? 0.3 : 0.4) + p.vx * 14;
    cam += (want - cam) * (Math.abs(want - cam) > 900 ? 1 : 0.1);
    backdrop(g, w, h, cam, horizon + 30, t, horizon - 6, intro);
    g.save();
    g.translate(-cam * z + (Math.random() - 0.5) * shake, horizon + (Math.random() - 0.5) * shake); g.scale(z, z);
    const seen = s => s.x + s.w > cam - 60 && s.x < cam + w / z + 60;
    for (let k = Math.floor((cam - 100) / L); k <= Math.floor((cam + w / z) / L); k++) for (const [x, y, s] of PLANTS) cactus(g, x + k * L, y, s);
    const solids = solidsNear(cam + w / z / 2).filter(seen);
    solids.forEach((s, i) => { const k = Math.max(0, Math.min(1, (intro - i * 0.05) / 0.42)), y = (1 - k) ** 3 * 420; rock(g, y ? { ...s, y: s.y + y } : s); });
    weeds.forEach(b => tumbleweed(g, b.x, b.y - 11, 11, b.a));
    if (!narrow) birds(g, cam, w / z, t);
    foesNear(p.x).forEach(f => beetle(g, f, p.t));
    for (const q of parts) { g.globalAlpha = Math.max(0, q.life); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r * q.life, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    coyote(g, p, { flat: p.freeze > TUNE.hitstop - 3 ? '#fff' : null, blink: t % 190 < 7 });
    g.restore();
    onFrame((p.x + W / 2 - cam) * z, horizon + (p.y - 16) * z, w);
    if (flash > 0.03) { g.globalAlpha = flash * 0.28; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    // on a slow machine, trade sharpness for speed instead of dropping frames
    const dt = now - last; slow = dt > 24 && dt < 120 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && cap > 0.8) { cap = Math.min(cap, devicePixelRatio || 1) * 0.75; slow = 0; }
    acc += Math.min(dt, 100); last = now;
    let n = 0; while (acc >= 1000 / 60 && n++ < 6) { tick(); acc -= 1000 / 60; }
    draw();
  }
  const shouldRun = () => visible && !document.hidden && (playing || !motion.still);
  function sync() { cancelAnimationFrame(raf); raf = 0; if (shouldRun()) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); } else draw(); }

  const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump' };
  const clear = () => { tapped = false; keys.left = keys.right = keys.jump = false; };
  function setPlaying(v) { if (v === playing) return; playing = v; clear(); bot.hold = 0; onMode(v); sync(); }
  stage.addEventListener('keydown', e => {
    if (e.code === 'Escape') { setPlaying(false); stage.blur(); return; }
    const k = map[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey || !playing) return;
    e.preventDefault(); if (k === 'jump' && !e.repeat) tapped = true; keys[k] = true;
  });
  stage.addEventListener('keyup', e => { const k = map[e.code]; if (k) keys[k] = false; });
  stage.addEventListener('blur', clear);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) setPlaying(false); sync(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { clear(); sync(); });
  new ResizeObserver(() => { if (!raf) draw(); }).observe(canvas);
  if (reduced) { for (let i = 0; i < 40; i++) tick(); cam = p.x - 300; }
  sync();
  return { play: () => { setPlaying(true); stage.focus({ preventScroll: true }); }, stop: () => setPlaying(false), sync, press: (k, v) => { keys[k] = v; if (k === 'jump' && v) tapped = true; }, draw, get state() { return { p, playing, cap }; } };
}
