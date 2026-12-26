// One platformer physics step, shared by the playable hero and the replays.
// Fixed step, 60 per second. Units are world pixels, y grows downwards.
export const TUNE = { gravity: 0.56, jump: -10.8, run: 4.2, accel: 0.62, friction: 0.7, maxFall: 13, coyote: 6, buffer: 7, cut: 0.42, hitstop: 7 };
export const W = 24, H = 30;

export const makePlayer = (x, y) => ({ x, y, vx: 0, vy: 0, face: 1, ground: false, air: 99, buf: 0, jumped: false, cut: false, held: false, freeze: 0, sx: 1, sy: 1, step: 0, hurt: 0, lastPress: -999, t: 0 });

/** solids: [{x,y,w,h}], foes: [{x,y,r,dead}]. Returns the events of this frame. */
export function step(p, input, solids, foes, opt) {
  const ev = [];
  p.t++;
  const press = input.jump && !p.held;
  if (press) { p.buf = opt.buffer ? TUNE.buffer + 1 : 1; p.lastPress = p.t; }
  if (p.freeze > 0) { p.freeze--; p.held = input.jump; return ev; }

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir && !p.hurt) { p.vx += dir * TUNE.accel; p.face = dir; if (Math.abs(p.vx) > TUNE.run) p.vx = Math.sign(p.vx) * TUNE.run; }
  else if (p.ground) p.vx = Math.abs(p.vx) < TUNE.friction ? 0 : p.vx - Math.sign(p.vx) * TUNE.friction;
  if (p.hurt) p.hurt--;

  const late = !p.ground && !p.jumped && p.air > 0 && p.air <= TUNE.coyote;
  if (press && late && !opt.coyote) ev.push({ type: 'missed-coyote', frames: p.air });
  if (p.buf > 0 && (p.ground || (late && opt.coyote))) {
    if (late) ev.push({ type: 'coyote', frames: p.air });
    else if (p.t - p.lastPress > 0) ev.push({ type: 'buffer', frames: p.t - p.lastPress });
    p.vy = TUNE.jump; p.jumped = true; p.cut = false; p.ground = false; p.buf = 0; p.sx = 0.72; p.sy = 1.3;
    ev.push({ type: 'jump' });
  } else if (p.buf > 0) p.buf--;

  if (opt.variable && p.jumped && !p.cut && !input.jump && p.vy < -3) { p.vy *= TUNE.cut; p.cut = true; ev.push({ type: 'cut' }); }
  p.held = input.jump;

  p.vy = Math.min(p.vy + TUNE.gravity, TUNE.maxFall);
  p.x += p.vx;
  for (const s of solids) if (hit(p, s)) { if (p.vx > 0) p.x = s.x - W; else if (p.vx < 0) p.x = s.x + s.w; p.vx = 0; }
  const wasAir = !p.ground, fall = p.vy;
  p.y += p.vy; p.ground = false;
  for (const s of solids) if (hit(p, s)) {
    if (p.vy > 0) { p.y = s.y - H; p.ground = true; } else p.y = s.y + s.h;
    p.vy = 0;
  }
  if (p.ground) {
    if (wasAir && fall > 2) {
      const k = Math.min(fall / 13, 1);
      p.sx = 1 + 0.38 * k; p.sy = 1 - 0.34 * k;
      ev.push({ type: 'land', speed: fall });
      const early = p.t - p.lastPress;
      if (!opt.buffer && early > 0 && early <= TUNE.buffer) ev.push({ type: 'missed-buffer', frames: early });
    }
    p.air = 0; p.jumped = false;
  } else p.air++;

  for (const f of foes) {
    if (f.dead || Math.abs(p.x + W / 2 - f.x) > W / 2 + f.r - 3 || p.y + H < f.y - f.r || p.y > f.y + f.r) continue;
    if (p.vy > 0 && p.y + H < f.y + 6) {
      f.dead = p.t; p.vy = -8.4; p.jumped = true; p.cut = true; p.sx = 1.35; p.sy = 0.68;
      if (opt.hitstop) p.freeze = TUNE.hitstop;
      ev.push({ type: 'stomp', x: f.x, y: f.y });
    } else if (!p.hurt) { p.hurt = 26; p.vx = p.x + W / 2 < f.x ? -5 : 5; p.vy = -5; ev.push({ type: 'hurt' }); }
  }
  p.sx += (1 - p.sx) * 0.16; p.sy += (1 - p.sy) * 0.16;
  p.step += Math.abs(p.vx) * 0.085;
  return ev;
}
const hit = (p, s) => p.x < s.x + s.w && p.x + W > s.x && p.y < s.y + s.h && p.y + H > s.y;
