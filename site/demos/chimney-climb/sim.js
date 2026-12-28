// The climb, one frame at a time: running, jumping, walls, edges, boards and lifts. No drawing and no clock.
import { solid, boxSolid, THORNS, SLABS, LIFTS, BUGS, LAMPS, RIM } from './level.js';
export const W = 24, H = 30, T = { gravity: 0.56, jump: -10.8, run: 4.2, accel: 0.62, friction: 0.7, maxFall: 12, coyote: 5, buffer: 7, cut: 0.42, kickX: 5.4, kickY: -10.2, lock: 9, slide: 1.9, reach: 30, give: 24, back: 170 };

export function createSim(opt, emit) {
  const p = {}, slabs = SLABS.map(s => ({ ...s })), lifts = LIFTS.map(l => ({ ...l, at: 0 })), bugs = BUGS.map(b => ({ ...b, dead: 0 })), lamps = LAMPS.map(l => ({ ...l, lit: false }));
  const boards = [...lifts, ...slabs];
  const s = { p, slabs, lifts, bugs, lamps, t: 0, clock: 0, cp: 0, won: 0, falls: 0 };

  function place(x, h) { Object.assign(p, { x: x - W / 2, y: -h - H, vx: 0, vy: 0, face: 1, ground: true, air: 0, jumped: false, isCut: false, buf: 0, pressT: -99, waste: -99, wall: 0, wallS: 0, wallT: 99, lock: 0, glide: false, hang: 0, climb: 0, on: null, hurt: 0, still: 0, sx: 1, sy: 1, step: 0, t: s.t, apex: -h, from: -h, upT: 0, release: 0, miss: null, letgo: false, kicked: false, turn: 0 }); }
  s.reset = (cp = 0) => { s.t = 0; s.clock = 0; s.won = 0; s.falls = 0; s.cp = cp; lamps.forEach((l, i) => { l.lit = i <= cp; }); slabs.forEach(b => { b.y = b.home; b.touch = b.gone = b.v = 0; }); lifts.forEach((l, i) => { l.at = 60 + i * 47; }); bugs.forEach((b, i) => Object.assign(b, BUGS[i], { dead: 0 })); place(lamps[cp].x + (cp ? 0 : 6), lamps[cp].h); };

  const act = kind => { const early = s.t - p.pressT; if (early > 0) emit('buffer', { frames: early, on: kind }); p.buf = 0; p.waste = -99; p.sx = 0.74; p.sy = 1.28; p.isCut = false; p.upT = s.t; p.release = 0; };
  function jump() { act('ground'); p.vy = T.jump; p.jumped = true; p.ground = false; p.on = null; p.from = p.y + H; p.apex = p.from; p.kicked = false; emit('jump', { x: p.x + W / 2, y: p.y + H }); }
  function kick(side) { const gain = p.kicked ? Math.round(p.from - p.y - H) : 0; act('wall'); p.vy = T.kickY; p.vx = -side * T.kickX; p.face = -side; p.lock = T.lock; p.glide = true; p.jumped = true; p.kicked = true; p.wallT = 99; p.from = p.y + H; p.apex = p.from; p.letgo = false; p.hang = 0; p.miss = null; emit('kick', { x: side > 0 ? p.x + W : p.x, y: p.y + H - 6, side, gain }); }
  const wallAt = side => { const x = side > 0 ? p.x + W + 2.5 : p.x - 2.5; return solid(x, p.y + 8) && solid(x, p.y + H - 9); };
  const land = y => { const fall = p.vy; p.y = y - H; p.vy = 0; p.ground = true; if (p.air > 2) { const k = Math.min(fall / 12, 1); p.sx = 1 + 0.36 * k; p.sy = 1 - 0.32 * k; emit('land', { x: p.x + W / 2, y, speed: fall, drop: Math.max(0, y - p.apex) }); const e = s.t - p.waste; if (!opt['jump-buffer'] && e > 0 && e <= T.buffer) emit('missbuffer', { frames: e, on: 'ground' }); if (p.miss) { if (y > p.miss.top + 4) emit('missledge', p.miss); p.miss = null; } } p.air = 0; p.jumped = false; p.glide = false; p.letgo = false; p.kicked = false; };

  function hurt(what, vx) { if (p.hurt > 0) return; if (!opt['variable-jump-height'] && p.release && p.release <= 8 && !p.kicked) emit('nocut', { frames: p.release, rise: Math.round(p.from - p.apex), what }); p.hurt = 30; p.vx = vx; p.vy = what === 'thorns' ? Math.max(p.vy, 0) + 1 : -5; p.hang = 0; p.glide = true; p.lock = 0; p.isCut = true; emit('hurt', { x: p.x + W / 2, y: p.y + H / 2, what }); }
  function respawn() { s.falls++; emit('fell', { x: p.x + W / 2, y: p.y }); const l = lamps[s.cp]; place(l.x, l.h); p.still = 8; emit('back', { x: l.x, y: -l.h }); }

  /** The edge beside the coyote, if its paws can reach it: the one rule used for catching and for noticing a miss. */
  function edge() {
    const dir = p.wall || (p.vx > 1 ? 1 : p.vx < -1 ? -1 : 0); if (!dir || p.vy < 0 || p.vy > 8.5) return null;
    const x = dir > 0 ? p.x + W + 3.5 : p.x - 3.5, feet = p.y + H; if (!solid(x, feet - 1)) return null;
    let top = Math.ceil(feet / 5) * 5; while (solid(x, top - 2) && feet - top <= T.reach) top -= 5;
    const short = feet - top; if (short <= 0 || short > T.reach) return null;
    const ex = dir > 0 ? Math.ceil((p.x + W - 0.01) / 5) * 5 : Math.floor((p.x + 0.01) / 5) * 5; return boxSolid(dir > 0 ? ex + 1 : ex - W - 1, top - H, W, H) ? null : { dir, top, ex, short: Math.max(1, Math.round(p.apex - top)), past: p.apex < top };
  }

  s.step = i => {
    s.t++; p.t = s.t; if (!s.won && (s.clock || i.x || i.pressed.jump)) s.clock++;
    // moving things first
    for (const l of lifts) { const up = (l.hi - l.lo) / l.v, cyc = up * 2 + 100; l.at = (l.at + 1) % cyc; const h = l.at < 50 ? l.lo : l.at < 50 + up ? l.lo + (l.at - 50) * l.v : l.at < 100 + up ? l.hi : l.hi - (l.at - 100 - up) * l.v; l.dy = -h - l.y; l.y = -h; }
    for (const b of slabs) { if (b.touch && !b.gone && ++b.touch > T.give) { b.gone = 1; b.v = 0; emit('slab', { x: b.x + b.w / 2, y: b.y }); } if (b.gone) { b.gone++; b.v += 0.5; b.y += b.v; if (b.gone > T.back) { b.y = b.home; b.gone = 0; b.touch = 0; b.born = s.t; } } }
    for (const b of bugs) { if (b.dead) { if (s.t - b.dead > 900) b.dead = 0; continue; } b.x += b.dir * 0.75; if (b.x < b.a) b.dir = 1; else if (b.x > b.b) b.dir = -1; }
    p.sx += (1 - p.sx) * 0.17; p.sy += (1 - p.sy) * 0.17; if (p.hurt) p.hurt--;
    if (s.won) { s.won++; p.vx *= 0.8; return; }
    if (p.still) { p.still--; return; }

    const press = !!i.pressed.jump, held = !!i.held.jump; if (press) { p.buf = opt['jump-buffer'] ? T.buffer + 1 : 1; p.pressT = s.t; }
    if (p.jumped && !held && !p.release) p.release = Math.max(1, s.t - p.upT);
    const want = Math.abs(i.x) > 0.25 ? Math.sign(i.x) : 0;

    if (p.climb) { const c = p.c, k = ++p.climb / 15, up = Math.min(1, k * 1.6), over = Math.max(0, k * 1.9 - 0.9); p.y = c.y + (c.top - H - c.y) * (1 - (1 - up) ** 2); p.x = c.x + (c.to - c.x) * Math.min(1, over); if (p.buf) p.buf--; if (k >= 1) { p.climb = 0; p.x = c.to; p.y = c.top - H; p.vx = want * 1.6; p.vy = 0; p.ground = true; p.air = 0; p.jumped = false; p.apex = c.top; emit('up', { x: p.x + W / 2, y: c.top }); } else return; }
    if (p.hang) {
      p.hang++; const c = p.c;
      if (p.hang > 5) {
        if (p.buf && want === -c.dir && opt['wall-jump']) { kick(c.dir); }
        else if (p.buf || want === c.dir) { p.hang = 0; p.climb = 1; p.buf = 0; p.c = { ...c, x: p.x, y: p.y, to: c.dir > 0 ? c.ex + 2 : c.ex - W - 2 }; emit('climb', c); return; }
        else if (want === -c.dir) { p.hang = 0; p.letgo = true; p.vx = -c.dir * 1.5; }
        else return;
      } else { if (p.buf > 1) p.buf--; return; }
    }

    // sideways
    let dir = p.hurt > 12 ? 0 : want; if (p.lock) { p.lock--; if (dir !== Math.sign(p.vx)) dir = 0; }
    if (dir) { p.glide = false; const turn = p.vx * dir < 0; if (turn && p.ground && Math.abs(p.vx) > 2.6 && s.t - p.turn > 20) { p.turn = s.t; emit('turn', { x: p.x + W / 2, y: p.y + H, dir }); } if (Math.abs(p.vx) <= T.run || turn) p.vx = Math.max(-T.run, Math.min(T.run, p.vx + dir * T.accel * (turn ? 1.7 : 1))); else p.vx -= Math.sign(p.vx) * 0.06; p.face = dir; }
    else if (!p.glide) { const f = p.ground ? T.friction : 0.22; p.vx = Math.abs(p.vx) < f ? 0 : p.vx - Math.sign(p.vx) * f; }

    // jump, wall kick, or a wasted press
    const near = p.vy >= 0 && boxSolid(p.x, p.y + 4, W, H + 8), ok = p.ground || (p.air <= T.coyote && !p.jumped);
    if (p.buf) { if (ok) jump(); else if (opt['wall-jump'] && !near && p.wallT <= 5 && !p.hurt) kick(p.wallS); else if (press) { p.waste = s.t; p.wasteWall = p.wall; if (!opt['wall-jump'] && p.wall && !near) emit('nokick', {}); } if (p.buf) p.buf--; }
    if (opt['variable-jump-height'] && p.jumped && !p.kicked && !p.isCut && !held && p.vy < -3 && s.t - p.upT >= 3) { p.vy *= T.cut; p.isCut = true; }
    p.vy = Math.min(p.vy + T.gravity, T.maxFall); const sliding = opt['wall-jump'] && p.wall && p.vy > 0 && want !== -p.wall && !p.hurt; if (sliding) p.vy = Math.min(p.vy, T.slide); p.sliding = sliding;

    // move, one axis at a time, in pieces smaller than a grid cell
    let n = Math.ceil(Math.abs(p.vx) / 4); for (let k = 0, d = p.vx / n; k < n; k++) { p.x += d; if (boxSolid(p.x, p.y, W, H)) { p.x = d > 0 ? Math.floor((p.x + W) / 5) * 5 - W : Math.ceil(p.x / 5) * 5; p.vx = 0; break; } }
    const old = p.y + H, was = p.on; p.ground = false; p.on = null;
    if (was && p.vy > 0 && was.dy) p.y += was.dy;
    n = Math.ceil(Math.abs(p.vy) / 4) || 1; for (let k = 0, d = p.vy / n; k < n; k++) {
      p.y += d; if (!boxSolid(p.x, p.y, W, H)) continue;
      if (d > 0) { land(Math.floor((p.y + H) / 5) * 5); break; }
      let slip = 0; for (const q of [2, -2, 4, -4, 6, -6, 8, -8]) if (!boxSolid(p.x + q, p.y, W, H)) { slip = q; break; }
      if (slip) p.x += slip; else { p.y = Math.ceil(p.y / 5) * 5; if (p.vy < -3) { p.sy = 0.82; emit('bonk', { x: p.x + W / 2, y: p.y }); } p.vy = 0; break; }
    }
    if (p.vy >= 0) for (const b of boards) { if (b.gone || (p.ground && !(b.dy < 0)) || p.x + W < b.x + 3 || p.x > b.x + b.w - 3) continue; const y = b.y, prev = y - (b.dy ?? 0); if ((old <= prev + 0.6 || was === b) && p.y + H >= y - 0.01) { land(y); p.on = b; if (b.home != null && !b.touch && !b.firm) { b.touch = 1; emit('loose', { x: b.x + b.w / 2, y }); } break; } }
    if (!p.ground) { p.air++; p.apex = Math.min(p.apex, p.y + H); } else p.apex = p.y + H;

    // rising stopped: this is where the height of the jump is known
    if (!p.ground && p.jumped && p.vy >= 0 && p.vy < 0.6 && p.release && p.release <= 8 && !p.kicked && p.toldAt !== p.upT) { p.toldAt = p.upT; emit(p.isCut && opt['variable-jump-height'] ? 'cut' : 'full', { frames: p.release, rise: Math.round(p.from - p.apex) }); }

    // walls and edges
    const before = p.wall; p.wall = p.ground ? 0 : wallAt(1) ? 1 : wallAt(-1) ? -1 : 0;
    if (p.wall) { p.wallS = p.wall; p.wallT = 0; if (!before && opt['wall-jump'] && !opt['jump-buffer']) { const e = s.t - p.waste; if (e > 0 && e <= T.buffer && !p.wasteWall) { emit('missbuffer', { frames: e, on: 'wall' }); p.waste = -99; } } } else p.wallT++;
    if (!p.ground && !p.letgo && !p.hurt) { const e = edge(); if (e && want !== -e.dir) { if (opt['ledge-grab']) { p.c = e; p.hang = 1; p.x = e.dir > 0 ? e.ex - W : e.ex; p.y = Math.max(p.y, e.top - 14); p.vx = p.vy = 0; p.face = e.dir; p.miss = null; p.wall = 0; p.glide = false; p.jumped = false; p.sx = 0.86; p.sy = 1.16; emit('grab', e); } else p.miss ??= e; } }

    // thorns, beetles
    for (const q of THORNS) if (p.x + W - 4 > q.x && p.x + 4 < q.x + q.w && p.y + 3 < q.y + q.h && p.y + H - 3 > q.y) { hurt('thorns', q.side === 'left' ? -3.6 : q.side === 'right' ? 3.6 : -p.face * 2.6); break; }
    for (const b of bugs) { if (b.dead || Math.abs(p.x + W / 2 - b.x) > 22) continue; const feet = p.y + H, top = -b.h - 20; if (feet < top || p.y > -b.h) continue; if (p.vy > 0 && !p.ground && feet < top + 14) { b.dead = s.t; p.vy = -6; p.jumped = true; p.isCut = true; p.release = 99; p.sx = 1.3; p.sy = 0.7; emit('stomp', { x: b.x, y: -b.h - 10 }); } else hurt('beetle', p.x + W / 2 < b.x ? -4.4 : 4.4); }

    p.step += Math.abs(p.vx) * 0.085; const h = -(p.y + H);
    if (p.ground) for (let k = s.cp + 1; k < lamps.length; k++) if (Math.abs(h - lamps[k].h) < 3 && Math.abs(p.x + W / 2 - lamps[k].x) < 80) { s.cp = k; for (let q = 0; q <= k; q++) lamps[q].lit = true; lamps[k].at = s.t; emit('lamp', { x: lamps[k].x, y: -h - 34 }); }
    if (h < lamps[s.cp].h - 130) respawn();
    if (p.ground && h > RIM - 3) { s.won = 1; p.vx *= 0.4; p.sx = p.sy = 1; emit('win', { x: p.x + W / 2, y: p.y }); }
  };

  // ---- the computer player. One list of moves per section; the slow list is used when a technique is missing.
  const FAST = { 0: [['go', 70], ['jump', 140, 115], ['shaft', 520, -20]], 1: [['go', 34], ['jump', 128, 595], ['jump', 10, 668], ['jump', -146, 740], ['jump', -40, 812], ['jump', 80, 885]], 2: [['go', 445], ['shaft', 1290, 330]], 3: [['go', -74], ['jump', -150, 1405], ['go', -106], ['jump', 40, 1520], ['go', 74], ['jump', 140, 1635]], 4: [['go', 120], ['shaft', 2125, -20]], 5: [['go', 16], ['jump', 138, 2198], ['jump', 8, 2270], ['jump', -101, 2342], ['jump', 8, 2414], ['jump', -95, 2530]] };
  const SLOW = { 0: [['bug', 0, -160], ['go', 20], ['lift', 0, 76], ['jump', 140, 115], ['jump', 10, 150], ['go', -70], ['jump', -122, 225], ['jump', -30, 300], ['jump', -122, 375], ['jump', -168, 445, 14], ['jump', -45, 520]], 1: FAST[1], 2: [['bug', 1, 60], ['go', 180], ['bug', 2, 232], ['go', 402], ['lift', 1, 1226], ['jump', 355, 1290]], 3: [['go', 285], ['bug', 3, 285], ['go', -20], ['lift', 2, 74 + 1290], ['jump', -140, 1405], ['go', -128], ['jump', -158, 1475, 12], ['go', -144], ['jump', 14, 1520], ['go', 20], ['lift', 3, 1520 + 74], ['jump', 140, 1635]], 4: [['go', 114], ['jump', -50, 1680], ['go', -80], ['jump', -30, 1760], ['jump', -132, 1830], ['jump', -30, 1905], ['jump', -132, 1980], ['jump', -168, 2050, 14], ['jump', -45, 2125]], 5: [...FAST[5].slice(0, 5), ['lift', 4, 2480], ['jump', 140, 2530]] };
  const bot = { sec: -1, n: 0, plan: FAST[0], phase: 0, wait: 0, hold: 0, k: 0 }; s.bot = bot;
  s.play = i => {
    if (s.won || p.still) { bot.sec = -1; return; }
    const cx = p.x + W / 2, h = -(p.y + H), all = Object.values(opt).every(Boolean), steer = (x, d = 5) => { i.x = Math.abs(x - cx) < d ? 0 : Math.sign(x - cx); };
    if (bot.sec !== s.cp || bot.falls !== s.falls) Object.assign(bot, { sec: s.cp, falls: s.falls, n: 0, phase: 0, wait: 10, hold: 0, plan: (all ? FAST : SLOW)[s.cp] });
    const press = (frames = 24) => { i.pressed.jump = true; i.held.jump = true; bot.hold = frames; };
    if (bot.hold > 0) { bot.hold--; i.held.jump = true; } if (bot.wait > 0) { bot.wait--; return; }
    const m = bot.plan[bot.n]; if (!m) return; const [kind, a, b, c] = m, done = (w = 0) => { bot.n++; bot.phase = bot.early ? 1 : 0; bot.t = 0; bot.wait = bot.early ? 0 : w; bot.early = false; }, again = () => { bot.n = 0; bot.phase = 0; bot.wait = 12; bot.plan = (all ? FAST : SLOW)[s.cp]; };
    if (kind === 'go') { steer(a, 6); const g = bugs.find(q => !q.dead && Math.abs(-q.h - (p.y + H)) < 6 && (q.x - cx) * i.x > 0 && Math.abs(q.x - cx) < 56 + (q.dir === i.x ? -14 : 16)); if (p.ground && g && all) press(4); else if (p.ground && !i.x) done(2); }
    else if (kind === 'bug') { const g = bugs[a]; if (g.dead) { if (p.ground) done(10); } else if (p.ground) { steer(b, 6); if (!i.x) { p.face = Math.sign(g.x - cx) || 1; const eta = (g.x + g.dir * 0.75 * 31) - cx; if (Math.abs(eta) < 96 && !boxSolid(p.x + Math.min(0, eta), p.y - 99, W + Math.abs(eta), 99 + H - 31) && g.dir * eta < 200) { press(30); bot.tx = g.x + g.dir * 0.75 * 31; } } } else steer(bot.tx, 4); }
    else if (kind === 'lift') { const l = lifts[a]; if (p.on === l) { bot.phase = 1; steer(l.x + 22, 8); if (-l.y >= b) done(); } else if (bot.phase) again(); else if (l.at < 44) { steer(l.x + 22, 4); if (p.ground && Math.abs(-l.y - h) < 3 && Math.abs(l.x + 22 - cx) < 30) {} } else { const side = cx < l.x + 22 ? l.x - 14 : l.x + 58; steer(side, 6); } }
    else if (kind === 'jump') {
      if (bot.phase === 0) { const next = slabs.find(q => Math.abs(-q.home - b) < 1); if (p.ground && !(next?.gone && !p.on)) { press(c ?? 30); bot.phase = 1; bot.t = 0; } return; }
      bot.t++; const late = c && bot.t < c; if (!late) steer(a, p.ground ? 6 : 5); if (p.hang || p.climb) { if (p.hang) i.x = p.c.dir; return; }
      if (!p.ground) { const nx = bot.plan[bot.n + 1]; if (all && !bot.early && nx?.[0] === 'jump' && p.vy > 0 && (cx - a) * Math.sign(nx[1] - a) > -14 && Math.abs(a - cx) < 40 && p.y + H < -b && p.y + H + p.vy * 4.7 > -b && bot.n % 2) { press(30); bot.early = true; } return; }
      if (bot.t < 3) return; if (Math.abs(h - b) < 4) { if (Math.abs(a - cx) < 14 || bot.t > 90) done(bot.n % 2 ? 0 : 3); } else if (bot.t > 6) again();
    } else if (kind === 'shaft') {
      if (h > a - 26 && !p.wall) { steer(b); if (p.ground && Math.abs(h - a) < 4) done(6); return; }
      if (p.hang || p.climb) { i.x = p.c.dir; if (p.ground) done(6); return; }
      if (p.ground) { if (Math.abs(h - a) < 4) { done(6); return; } if (++bot.phase > 8) { press(30); bot.phase = 0; } bot.dir = solid(cx + 60, p.y - 60) ? 1 : -1; i.x = 0; return; }
      if (p.kicked) { const danger = THORNS.some(q => q.side !== 'down' && (q.side === 'left') === (p.vx > 0) && Math.abs(q.x - cx) < 140 && -(q.y + q.h) < h + 100 && -q.y > h - 30); bot.danger = danger; }
      else i.x = bot.dir;
      if (p.wall) { const up = THORNS.some(q => (q.side === 'left') === (p.wall < 0) && q.side !== 'down' && Math.abs(q.x - cx) < 140 && predict(h, q)); if (!up || ++bot.k > 40) { bot.k = 0; press(30); } }
    }
  };
  /** Would a kick from height h reach the far wall inside this patch of thorns? */
  const predict = (h, q) => { const at = h + 84, lo = -(q.y + q.h), hi = -q.y; return at + H > lo - 6 && at < hi + 10; };
  s.reset(); return s;
}
