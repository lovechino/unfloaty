// Scanning and photographs: a ring of light runs over the ground, three hidden things answer, and getting near one takes its picture.
import { FINDS, PHOTO, wrap } from './rules.js';
import { U } from './ground.js';
import { clamp, smooth } from './moon.js';
const RANGE = 130, LONG = 150, HOLD = 12;

export function finds(g) {
  const { opt, sfx } = g; let ring = null, held = 0, near = 0, glow = [0, 0, 0], shots = []; const y = i => g.W.finds[i].y;
  const radius = n => { const k = Math.min(1, n / LONG); return RANGE * (opt.easing ? 1 - (1 - k) ** 2.2 : k); };
  function scan(x, s) {
    if (ring && ring.n < 40) return; ring = { x, s, n: 0 }; sfx.play('scan'); g.H.done('scan'); const open = FINDS.map((f, i) => [Math.hypot(f.x - x, f.s - s), i]).filter(([, i]) => !g.got[i]).sort((a, b) => a[0] - b[0]);
    if (open.length && g.phase === 'foot') g.foot.glance(FINDS[open[0][1]].x, FINDS[open[0][1]].s);
  }
  function step() {
    glow = glow.map(v => v * 0.985); if (ring) { const r = radius(++ring.n); FINDS.forEach((f, i) => { if (g.got[i] || ring[i]) return; if (r >= Math.min(RANGE * 0.985, Math.hypot(f.x - ring.x, f.s - ring.s))) { ring[i] = 1; glow[i] = 1; if (!g.found[i]) g.found[i] = true; sfx.play('ping'); } }); if (ring.n > LONG + 30) ring = null; }
    const who = g.phase === 'foot' ? g.foot.p : g.phase === 'drive' ? g.rover.r : null; if (!who || g.mode === 'title') return; const wide = opt.hitbox; let best = -1, d = 0, off = 0;
    FINDS.forEach((f, i) => { if (g.got[i]) return; const q = Math.hypot(f.x - who.x, f.s - who.s); if (q < PHOTO.far && Math.abs(y(i) - who.y) < 2.6) { best = i; d = q; off = Math.abs(wrap(Math.atan2(f.x - who.x, f.s - who.s) - who.yaw)) * 57.3; } });
    if (best < 0) { held = near = 0; return; } g.found[best] = true; glow[best] = Math.max(glow[best], 0.5); const inside = d < 1.2 || (wide ? off < PHOTO.wide : d < PHOTO.exactFar && off < PHOTO.exactWide); near++;
    if (!inside) { held = 0; if (near % 150 === 60 && !wide) g.speak('hitbox', d > PHOTO.exactFar ? `It is ${d.toFixed(1)} m away and the photo area ends at ${PHOTO.exactFar} m.` : `It is ${Math.round(off)} degrees off centre and the photo area ends at ${PHOTO.exactWide}.`, false); return; }
    if (++held < HOLD) return; held = near = 0; g.got[best] = true; shots.push(best); sfx.play('shutter'); if (!g.reduced()) g.H.flash(0.85); if (opt.hitstop) g.freeze(6);
    if (wide && (d > PHOTO.exactFar || off > PHOTO.exactWide)) g.speak('hitbox', `Photo from ${d.toFixed(1)} m, ${Math.round(off)} degrees off. The area is wider than it looks.`); else g.speak('hitstop', opt.hitstop ? 'The picture held for 6 frames on the shutter.' : 'The shutter fired and nothing held.');
  }
  function draw(camera) {
    const u = U.uPing.value, c = U.uPingC.value; u.w = 0; if (ring) { const r = radius(ring.n); u.set(ring.x, -ring.s, r, 1.1 * smooth(0, 5, ring.n) * smooth(LONG + 30, LONG - 30, ring.n)); c.set(0.3, 0.95, 1.15, 0.35 + r * 0.012); }
    const lamp = U.uGlow.value; lamp.w = 0; g.W.finds.forEach((f, i) => { const o = f.root.position, d = Math.hypot(o.x - camera.position.x, o.z - camera.position.z), k = g.mode === 'title' || g.got[i] || !g.found[i] ? 0 : 0.55 + glow[i]; f.root.visible = d < 190; f.root.position.y = f.y - d * d / 17374; f.glow.visible = k > 0; f.glow.scale.setScalar((1.5 + Math.sin(g.t * 0.05 + i) * 0.2) * Math.max(1, d / 17) * (0.6 + k * 0.7)); if (i === 0) { const w = clamp(0.9 + Math.sin(g.t * 0.045) * 0.12, 0, 1.1) * smooth(62, 48, d); if (w > 0) lamp.set(o.x, o.y + 0.5, o.z, w); } });
    return u.w > 0 || lamp.w > 0;
  }
  return { scan, step, draw, pinging: () => !!ring, ring: () => ring ? radius(ring.n) : 0, reset() { ring = null; held = near = 0; shots = []; glow = [0, 0, 0]; },
    /** Which picture the director still has to take, or -1. */
    take: () => shots.shift() ?? -1,
    /** The camera in the coyote's paw: from its side of the find, a step or two away. */
    frame(i, camera) { const f = FINDS[i], who = g.phase === 'drive' ? g.rover.r : g.foot.p, a = Math.atan2(who.x - f.x, who.s - f.s), d = i === 1 ? 3.1 : 2.7, x = f.x + Math.sin(a) * d, s = f.s + Math.cos(a) * d, h = Math.max(g.moon.height(x, s) + 0.75, y(i) + 1.05); camera.position.set(x, h, -s); camera.fov = 114.6 * Math.atan(0.384 * Math.max(1, 1.6 / camera.aspect)); camera.lookAt(f.x, y(i) + 0.62, -f.s); camera.clearViewOffset(); camera.updateProjectionMatrix(); } };
}
