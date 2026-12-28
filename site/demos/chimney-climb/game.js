import meta from './meta.js';
import { runDemo } from '../_kit/shell.js';
import { fit, beetle, C } from '../../src/draw.js';
import { solid, RIM, CAVES } from './level.js';
import { createSim } from './sim.js';
import { scenery, shade, glow, lamp, board, lift, root, bat, owl, eyes, flag, hero, tint, rand, clamp, TAU } from './art.js';

const ROOTS = [[-150, 495, 0], [-128, 200, 34], [150, 845, 58], [60, 845, 40], [-60, 1650, 46], [-140, 1650, 60], [355, 1400, 44], [235, 1050, 36], [-40, 495, 40], [-120, 2475, 40], [150, 2475, 48]].filter(r => r[2]);
const BATS = [[-20, 495], [4, 495], [244, 1050], [268, 1050], [-100, 1650], [-78, 1650], [310, 1465], [336, 1465], [-48, 2100]];
const DRIPS = [[-150, 985], [140, 845], [-30, 495], [-10, 110], [-135, 985], [250, 1050], [-160, 1650]];
const BEST = 'unfloaty-chimney-best', clockText = f => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, '0')}`;

runDemo(meta, ({ canvas, opt, say, hud, sfx, reduced }) => {
  let w = 1, h = 1, z = 1, cap = 2, slow = 0, lastDraw = 0, first = true, scene = true, shake = 0, flash = 0, nudge = 0, howl = 0, t = 0, quietUntil = 0, best = 0, mark = -1, idle = 0;
  try { best = Number(localStorage.getItem(BEST)) || 0; } catch { /* private window: no saved time */ }
  const art = scenery(), dark = shade(), cam = { x: 0, y: 0 }, told = {}, wing = BATS.map(([x, y]) => ({ x, y: -y, hx: x, hy: -y, fly: 0 })), sway = ROOTS.map(() => ({ a: 0, v: 0 }));
  const bits = Array.from({ length: 240 }, () => ({ life: 0 })); let slot = 0;
  const bit = (kind, x, y, vx, vy, r, life, color) => { const b = bits[slot = (slot + 1) % bits.length]; b.kind = kind; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.r = r; b.life = b.full = life; b.color = color; b.a = Math.random() * 6; };
  const R = (a, b) => a + Math.random() * (b - a);
  const puffs = (x, y, n, wide = 1) => { const c = tint('dust', -y); for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; bit('puff', x + d * R(3, 11), y - 2, d * R(0.6, 2.3) * wide, R(-1, -0.2), R(3.5, 7), R(13, 24), c); } };
  const chips = (x, y, n, c = tint('glow', -y)) => { for (let i = 0; i < n; i++) bit('chip', x + R(-18, 18), y + R(0, 8), R(-1.4, 1.4), R(-2, 0.5), R(2, 4.6), R(34, 60), c); };

  /** Name a technique, but let one message be read before the next one. */
  function tell(id, text, on, wait = 80) { const k = id + on, n = told[k] ??= { n: 0, t: -9999 }; if (t < quietUntil || t - n.t < (n.n < 2 ? 170 : on ? 560 : 280)) return; n.n++; n.t = t; quietUntil = t + wait; say(id, text, on); }

  const on = {
    jump: e => { sfx.play('jump'); if (opt['landing-dust']) puffs(e.x, e.y, 4, 0.7); },
    kick: e => { sfx.play('jump'); sfx.play('tap'); if (opt['landing-dust']) for (let i = 0; i < 5; i++) bit('puff', e.x, e.y + R(-8, 8), -e.side * R(0.6, 2), R(-0.6, 1.2), R(3, 6), R(13, 22), tint('dust', -e.y)); chips(e.x - e.side * 3, e.y, 2); tell('wall-jump', e.gain > 20 ? `Wall to wall, ${e.gain} px higher with one kick.` : 'Kicked off the wall, up and away from it.', true); },
    nokick: () => { sfx.play('no'); tell('wall-jump', 'Pressed jump against the wall. Nothing happened.', false); },
    land: e => { sfx.play('land'); if (opt['landing-dust']) { if (e.speed > 2.5) { const n = Math.round(clamp(4 + e.drop / 32, 4, 10)); puffs(e.x, e.y, n, 0.8 + n * 0.05); if (e.drop > 90) { shake = Math.max(shake, Math.min(5, e.drop / 50)); } if (e.drop > 45) tell('landing-dust', `Fell ${Math.round(e.drop)} px: ${n} puffs at the feet.`, true, 50); } } else if (e.drop > 45) tell('landing-dust', `Fell ${Math.round(e.drop)} px and the ground did not react.`, false, 50); },
    turn: e => { if (opt['landing-dust']) puffs(e.x, e.y, 4, 0.6); },
    bonk: e => { sfx.play('tap'); chips(e.x, e.y, 3); },
    buffer: e => tell('jump-buffer', `Pressed ${e.frames} frame${e.frames > 1 ? 's' : ''} before the ${e.on}, jumped on contact.`, true),
    missbuffer: e => tell('jump-buffer', `Pressed ${e.frames} frame${e.frames > 1 ? 's' : ''} before the ${e.on}. The press was lost.`, false),
    cut: e => tell('variable-jump-height', `Let go after ${e.frames} frames: ${e.rise} px up instead of 99.`, true),
    full: e => tell('variable-jump-height', `Let go after ${e.frames} frames, still went up ${e.rise} px.`, false),
    nocut: e => { if (e.what === 'thorns') { quietUntil = 0; tell('variable-jump-height', `Let go after ${e.frames} frames, still rose into the thorns.`, false); } },
    grab: e => { sfx.play('grab'); chips(e.ex, e.top + 4, 3); if (!e.past && e.short > 1) { quietUntil = 0; tell('ledge-grab', `The jump was ${e.short} px short. Caught the edge.`, true); } },
    missledge: e => { if (!e.past) { quietUntil = 0; tell('ledge-grab', `${e.short} px short of the top, so it dropped back.`, false); } },
    climb: () => sfx.play('step'), up: e => { sfx.play('step'); if (opt['landing-dust']) puffs(e.x, e.y, 4, 0.5); },
    hurt: e => { sfx.play('hurt'); flash = 5; shake = 6; for (let i = 0; i < 9; i++) bit('spark', e.x, e.y, R(-4, 4), R(-4, 2), R(2, 4), R(12, 22), i % 2 ? C.cream : '#ff6f7d'); },
    stomp: e => { sfx.play('hit'); shake = 4; for (let i = 0; i < 14; i++) bit('spark', e.x, e.y, R(-4, 4), R(-4, 1), R(2, 5), R(16, 28), i % 3 ? '#4fb39a' : C.yellow); },
    loose: e => { sfx.play('tap'); chips(e.x, e.y + 8, 4); }, slab: e => { chips(e.x, e.y + 6, 9); sfx.play('step'); },
    lamp: e => { sfx.play('coin'); bit('ring', e.x, e.y, 0, 0, 34, 26, C.yellow); for (let i = 0; i < 10; i++) bit('spark', e.x, e.y, R(-2.4, 2.4), R(-3, 1), R(1.5, 3), R(20, 34), C.yellow); },
    fell: e => { sfx.play('fall'); }, back: e => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bit('puff', e.x, e.y - 16, Math.cos(a) * 2, Math.sin(a) * 2, 5, 20, C.cream); } },
    win: e => { sfx.play('win'); quietUntil = t + 9999; for (let i = 0; i < 70; i++) bit('party', e.x + R(-30, 30), e.y - 10, R(-5, 5), R(-9, -3), R(3, 6), R(80, 150), [C.yellow, '#ff6f7d', '#4fb39a', C.cream][i % 4]); if (e.playing) { const n = s.clock; if (!best || n < best) { best = n; try { localStorage.setItem(BEST, String(n)); } catch { /* not saved */ } } } },
  };
  let live = false; const s = createSim(opt, (type, e) => { e.playing = live; on[type]?.(e); }), p = s.p;

  function goal() { // where the camera wants to be
    const x = p.x + 12, k = scene && w > 760 ? 0.14 : 0, look = p.hang || p.climb ? -34 : p.ground ? -26 : clamp(p.vy * 7, -70, 60);
    cam.tx = (x > 180 ? 72 + (x - 180) * 1.3 : x * 0.4) - k * w / z; cam.ty = Math.max(-RIM - 40, p.y + 16 + look);
  }
  const snap = () => { goal(); cam.x = cam.tx; cam.y = cam.ty; };
  function start(cp) { s.reset(cp); wing.forEach(b => { b.x = b.hx; b.y = b.hy; b.fly = 0; }); bits.forEach(b => { b.life = 0; }); shake = flash = howl = 0; for (const k in told) delete told[k]; quietUntil = 0; snap(); }

  function step(i) {
    t++; live = i.playing; let m = 0; for (const k in opt) m = m * 2 + (opt[k] ? 1 : 0); if (m !== mark) { mark = m; for (const k in told) delete told[k]; quietUntil = 0; }
    s.step(i);
    if (s.won) { howl += (clamp(s.won > 24 ? 1 : 0) - howl) * 0.1; if (s.won % 34 === 30 && s.won < 150) bit('ring', p.x + 12 + p.face * 16, p.y - 14, p.face * 0.6, -0.8, 40, 34, C.cream); if ((s.won > 50 && i.pressed.jump) || s.won > 520 || (!i.playing && s.won > 170)) { scene = !i.playing; start(scene ? 3 : 0); } }
    // ---- things that only decorate
    if (p.sliding && opt['landing-dust'] && t % 5 === 0) bit('puff', p.wall > 0 ? p.x + 24 : p.x, p.y + 26, -p.wall * 0.4, -0.5, 3.5, 16, tint('dust', -p.y)); if (p.sliding && t % 13 === 0) chips(p.wall > 0 ? p.x + 22 : p.x + 2, p.y + 22, 1);
    if (p.ground && Math.abs(p.vx) > 2 && t % 14 === 0) sfx.play('step');
    if (t % 150 === 20) { const x = R(-165, 165), y = cam.y - 300; if (!solid(x, y)) { chips(x, y, 3); } }
    DRIPS.forEach(([x, dh], k) => { const c = (t + k * 47) % (150 + k * 13); if (c === 40 && Math.abs(-dh - cam.y) < 500) bit('drop', x, -dh + 2, 0, 0, 2.2, 200, '#bfe9f2'); });
    wing.forEach((b, k) => { if (!b.fly && Math.abs(b.x - p.x - 12) < 100 && Math.abs(b.y - p.y) < 85) b.fly = 1; if (b.fly) { b.fly++; b.x += Math.sin(b.fly * 0.09 + k * 2) * 3.4; b.y -= 1.2 + Math.cos(b.fly * 0.13 + k) * 1.6 + b.fly * 0.012; } });
    ROOTS.forEach(([x, rh, len], k) => { const q = sway[k], y = -rh + len * 0.6; if (Math.abs(p.x + 12 - x) < 24 && Math.abs(p.y + 15 - y) < len) q.v += p.vx * 0.006; q.v += -q.a * 0.012 + Math.sin(t * 0.02 + k) * 0.0005; q.v *= 0.965; q.a += q.v; });
    for (const b of bits) if (b.life > 0) { b.life--; b.x += b.vx; b.y += b.vy; if (b.kind === 'puff') { b.vx *= 0.88; b.vy *= 0.92; } else if (b.kind === 'party') { b.vy = Math.min(b.vy + 0.16, 1.6); b.vx *= 0.97; b.a += 0.15; } else if (b.kind !== 'ring') { b.vy += 0.2; b.a += 0.1; if (b.kind === 'drop' && solid(b.x, b.y)) { b.life = 0; const n = 3; for (let i = 0; i < n; i++) bit('spark', b.x, b.y - 4, R(-1.2, 1.2), R(-1.8, -0.8), 1.5, 12, '#bfe9f2'); } } }
    // the muzzle is longer than the body: step back a little from a wall instead of poking into it
    let room = 22; if (p.ground) for (let d = 12; d < 23; d += 2) if (solid(p.x + 12 + p.face * d, p.y + 10)) { room = d; break; } nudge += (-p.face * (22 - room) - nudge) * 0.3;
    shake = reduced() ? 0 : shake * 0.82; if (flash) flash--; idle = p.ground && !p.vx ? idle + 1 : 0;
    goal(); const up = cam.ty < cam.y; cam.x += (cam.tx - cam.x) * 0.08; cam.y += (cam.ty - cam.y) * (up ? 0.085 : p.vy > 8 ? 0.2 : 0.11);
    if (i.playing) { hud('time', best ? `${clockText(s.clock)}, best ${clockText(best)}` : clockText(s.clock)); hud('rim', s.won ? 'Jump to climb again' : `Rim in ${Math.max(0, Math.round((RIM + p.y + 30) / 10))} m`); } else { hud('time', null); hud('rim', null); }
  }

  function draw() {
    const now = performance.now(), dt = now - lastDraw; lastDraw = now; slow = dt > 24 && dt < 120 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 50 && cap > 0.8) { cap = Math.min(cap, devicePixelRatio || 1) * 0.75; slow = 0; } // a slow computer gets fewer pixels, not fewer frames
    const f = fit(canvas, cap), g = f.g; if (!f.w || !f.h) return; art.resize(w, h, z, f.dpr);
    const rise = clamp(-cam.y / RIM), ax = w / 2, ay = h * (w < 700 ? (scene ? 0.42 : 0.5) : scene ? 0.56 : 0.58), sx = reduced() ? 0 : R(-shake, shake), sy = reduced() ? 0 : R(-shake, shake), top = cam.y - ay / z, bottom = cam.y + (h - ay) / z, left = cam.x - ax / z, right = cam.x + ax / z;
    art.sky(g, w, h, clamp(rise * 1.05));
    if (cam.y < -900) { g.strokeStyle = C.ink; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = ((i * 173 + t * (0.5 + i * 0.07)) % (w + 200)) - 100, y = h * (0.13 + rand(i) * 0.24) + Math.sin(t * 0.02 + i) * 8, q = Math.sin(t * 0.14 + i * 1.3) * 5; g.beginPath(); g.moveTo(x - 11, y - q); g.quadraticCurveTo(x - 5, y - 4, x, y); g.quadraticCurveTo(x + 5, y - 4, x + 11, y - q); g.stroke(); } }
    g.save(); g.translate(ax + sx, ay + sy); g.scale(z, z);
    g.save(); g.translate(-cam.x * 0.88, -cam.y * 0.88); art.back.draw(g, cam.y * 0.88 - ay / z - 4, cam.y * 0.88 + (h - ay) / z + 4, true, scene ? 4 : 0); g.restore();
    g.translate(-cam.x, -cam.y);
    const seen = (x, y, m = 90) => x > left - m && x < right + m && y > top - m && y < bottom + m;
    CAVES.forEach(([a, b, ch, , kind], k) => { if (!seen((a + b) / 2, -ch, 200)) return; const m = (a + b) / 2; if (kind === 'eyes') { eyes(g, m - 40, -ch - 24, t, k); eyes(g, m + 34, -ch - 40, t, k + 1.4); } });
    s.slabs.forEach(b => { if (seen(b.x, b.y, 420)) board(g, b, s.t); }); s.lifts.forEach(l => { if (seen(l.x, l.y, 420)) lift(g, l, t); });
    art.front.draw(g, top - 4, bottom + 4, true, scene ? 4 : 0);
    if (scene && t % 24 === 12) { const y = -40, a = h * (w < 700 ? 0.5 : 0.58) / z, b = h / z - a; if (t % 48 === 12) art.front.warm(y - a, y + b); else art.back.warm(y * 0.88 - a, y * 0.88 + b); } // the canyon floor, ready for when Play is pressed
    ROOTS.forEach(([x, rh, len], k) => { if (seen(x, -rh)) root(g, x, rh, len, sway[k].a); });
    CAVES.forEach(([a, b, ch, , kind]) => { if (kind === 'owl' && seen((a + b) / 2, -ch, 200)) owl(g, a + (b - a) * 0.4, -ch, t); });
    s.lamps.forEach(l => { if (seen(l.x, -l.h)) lamp(g, l, s.t); }); if (cam.y < -2100) flag(g, -136, t, s.won);
    wing.forEach((b, k) => { if (b.fly < 260 && seen(b.x, b.y)) bat(g, b.x, b.y, b.fly, t + k * 3); });
    for (const b of s.bugs) { if (!seen(b.x, -b.h)) continue; g.save(); g.translate(b.x, 0); if (b.dir > 0) g.scale(-1, 1); beetle(g, { x: 0, y: -b.h - 13, r: 13, dead: b.dead }, s.t); g.restore(); }
    for (const b of bits) if (b.life > 0 && b.kind === 'puff') { const k = b.life / b.full; g.globalAlpha = Math.min(0.92, k * 1.4); g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, b.r * (1.35 - k * 0.55) * Math.min(1, k * 2.2), 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (!(p.hurt && p.hurt % 6 < 2 && !reduced())) hero(g, p, t, { nudge, howl, blink: t % 190 < 7 || (s.won && howl > 0.5), flat: flash > 2 && !reduced() ? '#fff' : null });
    for (const b of bits) if (b.life > 0 && b.kind !== 'puff') { const k = b.life / b.full; g.fillStyle = g.strokeStyle = b.color; if (b.kind === 'ring') { g.globalAlpha = k; g.lineWidth = 4 * k + 1; g.beginPath(); g.arc(b.x, b.y, b.r * (1 - k * k) + 4, 0, TAU); g.stroke(); } else { g.globalAlpha = Math.min(1, k * 3); if (b.kind === 'chip' || b.kind === 'party') { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * (b.kind === 'party' ? Math.abs(Math.cos(b.a * 1.7)) * 1.4 : 1.2)); g.restore(); } else { g.beginPath(); g.ellipse(b.x, b.y, b.r * (b.kind === 'drop' ? 0.8 : k), b.r * (b.kind === 'drop' ? 1.8 : k), 0, 0, TAU); g.fill(); } } } g.globalAlpha = 1;
    g.restore();
    // shade, light and fireflies
    const X = x => ax + (x - cam.x) * z, Y = y => ay + (y - cam.y) * z, a = clamp(0.5 - rise * 0.9, 0, 0.48);
    if (a > 0.02) {
      dark.begin(w, h, a); dark.light(X(p.x + 12), Y(p.y + 12), 150 * z, 0.75); s.lamps.forEach(l => { if (l.lit && seen(l.x, -l.h, 220)) dark.light(X(l.x), Y(-l.h - 34), 175 * z, 0.95); }); s.lifts.forEach(l => { if (seen(l.x, l.y, 100)) dark.light(X(l.x + 22), Y(l.y), 60 * z, 0.5); });
      CAVES.forEach(([c, b, ch, , kind]) => { if ((kind === 'shrooms' || kind === 'crystals') && seen((c + b) / 2, -ch, 200)) dark.light(X((c + b) / 2), Y(-ch - 28), 130 * z, 0.8); else if (kind === 'eyes' && seen((c + b) / 2, -ch, 200)) dark.light(X((c + b) / 2), Y(-ch - 32), 62 * z, 0.75); });
      dark.end(g, w, h);
      g.fillStyle = '#ffe98a'; for (let i = 0; i < 22; i++) { const x = -170 + rand(i) * 340 + Math.sin(t * 0.011 + i * 2.1) * 26, y = -40 - i * 52 + Math.sin(t * 0.017 + i) * 20; if (!seen(x, y, 10) || solid(x, y)) continue; const k = 0.5 + 0.5 * Math.sin(t * 0.06 + i * 1.9); g.globalAlpha = 0.3 + 0.7 * k; g.beginPath(); g.arc(X(x), Y(y), (1.3 + k) * z, 0, TAU); g.fill(); g.globalAlpha = 1; glow(g, X(x), Y(y), 15 * z * k + 1, 0.4); }
    }
    s.lamps.forEach(l => { if (l.lit && seen(l.x, -l.h, 120)) glow(g, X(l.x), Y(-l.h - 38), (74 + Math.sin(t * 0.21 + l.x) * 4) * z, 0.5 - rise * 0.24); });
  }

  return {
    step, draw,
    reset() { scene = first; first = false; if (scene) start(4); else { start(0); } },
    resize(nw, nh) { w = nw; h = nh; z = w < 700 ? w / 346 : Math.max(0.92, h / 540, w / 1280); snap(); },
    bot(i) { if (!i.playing && !scene) { scene = true; start(4); } s.play(i); },
    state: () => ({ x: +(p.x + 12).toFixed(2), h: +(-(p.y + 30)).toFixed(2), vx: +p.vx.toFixed(3), vy: +p.vy.toFixed(3), ground: +p.ground, wall: p.wall, hang: p.hang, climb: p.climb, hurt: p.hurt, checkpoint: s.cp, falls: s.falls, won: +!!s.won, frames: s.clock, dust: bits.reduce((n, b) => n + (b.life > 0 && b.kind === 'puff' ? 1 : 0), 0) }),
    // for checks: stand at a checkpoint
    at(cp) { scene = false; start(cp); },
  };
});
