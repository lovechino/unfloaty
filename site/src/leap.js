// The big moment: scrolling moves game time. One jump, three late frames, two outcomes.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCENES } from './compare.js';
import { coyote, rock, cactus, backdrop, fit, C } from './draw.js';
import { onSize } from './motion.js';
import { W, H } from './engine.js';
const S = SCENES.coyote, EDGE = S.mark, PRESS = S.jump[0][0];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k), span = (t, a, b) => clamp((t - a) / (b - a));
const at = (rec, f) => { // a state between two recorded frames
  const i = Math.floor(clamp(f, 0, rec.length - 1)), a = rec[i].p, b = rec[Math.min(i + 1, rec.length - 1)].p, k = f - i, o = { ...a };
  for (const n of ['x', 'y', 'vy', 'sx', 'sy', 'step', 't']) o[n] = mix(a[n], b[n], k);
  return o;
};
const solids = S.solids.map((s, i) => i ? { ...s, w: s.w + 900 } : { ...s, x: s.x - 900, w: s.w + 900 });

export function bigLeap({ section, canvas, still }) {
  const q = n => section.querySelector(n), num = q('.lp-num'), parts = { open: q('.lp-open'), edge: q('.lp-edge'), press: q('.lp-press'), off: q('.lp-off'), on: q('.lp-on') };
  const st = { t: 0 };
  let T = still ? 0.86 : 0, shown = '';
  const frameAt = t => t < 0.24 ? mix(16, EDGE - 1, span(t, 0, 0.24)) : t < 0.34 ? mix(EDGE - 1, EDGE, span(t, 0.24, 0.34)) : t < 0.58 ? mix(EDGE, PRESS, span(t, 0.34, 0.58)) : t < 0.67 ? mix(PRESS, PRESS + 2, span(t, 0.58, 0.67)) : mix(PRESS + 2, S.frames - 2, span(t, 0.67, 0.9));

  function view(g, w, h, rec, f, mid, u, near, ghosts) {
    const p = at(rec, f), wide = w / u > 480 ? 270 : clamp(p.x + 40, w / u / 2 - 60, 900);
    const cx = mix(wide, p.x + 16, near), cy = mix(-46, p.y + 22, near), ground = mid - cy * u;
    g.fillStyle = C.sky; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(0, ground, w, h);
    const hz = Math.round(h * 0.62), k = 1 + near * 0.22;
    g.save(); g.translate(w / 2, ground); g.scale(k, k); g.translate(-w / 2, -hz); backdrop(g, w, h, 300 + cx * 1.4, hz, 0, hz - 8); g.restore();
    g.save(); g.translate(w / 2 - cx * u, mid - cy * u); g.scale(u, u);
    S.plants.forEach(a => cactus(g, ...a)); solids.forEach(r => rock(g, r));
    if (ghosts > 0) for (let i = EDGE - 6; i < f - 0.6; i += 1) coyote(g, rec[i].p, { flat: '#fff', alpha: 0.13 * ghosts });
    if (near < 0.5) for (let i = 4; i < f; i += 2) { const d = rec[i].p; g.globalAlpha = 0.4 * (1 - near * 2); g.fillStyle = C.ink; g.beginPath(); g.arc(d.x + W / 2, d.y + H / 2, 2.4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (f >= PRESS - 0.1) { const d = rec[PRESS].p, r = span(f, PRESS - 0.1, PRESS + 7); g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - r) + 1.4; for (const e of [22, 38]) { g.globalAlpha = 1 - r * 0.45; g.beginPath(); g.arc(d.x + W / 2, d.y + H / 2, 6 + e * (1 - (1 - r) ** 3), 0, 7); g.stroke(); } g.globalAlpha = 1; }
    if (p.y < 500) coyote(g, p);
    g.restore();
    return { x: w / 2 + (p.x + W / 2 - cx) * u, y: mid + (p.y + H / 2 - cy) * u };
  }

  function draw() {
    const { g, w, h } = fit(canvas, 1.5); if (!w) return;
    const f = frameAt(T), near = ease(span(T, 0.24, 0.34)) * (1 - ease(span(T, 0.58, 0.68))), split = ease(span(T, 0.6, 0.7));
    const u1 = Math.max(w / 540, h / 380), u2 = Math.max(Math.min(w / 540, h / 2 / 215), h / 2 / 300), u = mix(mix(u1, u1 * 2.5, near), u2, split);
    let eye;
    if (split <= 0) eye = view(g, w, h, S.recs[1], f, h / 2, u, near, near);
    else for (const i of [0, 1]) {
      g.save(); g.beginPath(); g.rect(0, i * h / 2, w, h / 2); g.clip();
      eye = view(g, w, h, S.recs[i], f, mix(h / 2, i ? h * 0.77 : h * 0.3, split), u, near, near); g.restore();
    }
    if (split > 0) { const b = 10 * split; g.fillStyle = C.cream; g.fillRect(0, h / 2 - b / 2, w * split, b); }
    const bar = h * 0.085 * near; g.fillStyle = C.ink; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
    // cartoon iris: opens on the coyote, closes on the one that made it
    const open = still ? 1 : ease(span(T, 0, 0.1)), shut = still ? 0 : ease(span(T, 0.925, 1)), full = Math.hypot(w, h), r = shut > 0 ? full * (1 - shut) ** 2.2 : mix(Math.min(w, h) * 0.13, full, open ** 1.8);
    if (r < full) { g.fillStyle = C.ink; g.beginPath(); g.rect(0, 0, w, h); g.moveTo(eye.x + Math.max(0, r), eye.y); g.arc(eye.x, eye.y, Math.max(0, r), 0, Math.PI * 2, true); g.fill(); }
    const on = { open: T < 0.22, edge: T > 0.33 && T < 0.55, press: T >= 0.55 && T < 0.62, off: T > 0.67 && T < 0.93, on: T > 0.67 && T < 0.93 };
    for (const n in parts) parts[n].classList.toggle('in', still ? n !== 'edge' && n !== 'press' : on[n]);
    const label = T > 0.34 && T < 0.62 ? String(clamp(Math.floor(f - EDGE + 0.35), 0, 3)) : '';
    if (label !== shown) { shown = label; num.textContent = label; if (label) gsap.fromTo(num, { scale: 1.7, rotation: -9 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2.6)', overwrite: true }); }
  }
  onSize(canvas, draw);
  if (!still) ScrollTrigger.create({ trigger: section, start: 'top top', end: () => `+=${innerHeight * 4.2}`, pin: true, anticipatePin: 1, invalidateOnRefresh: true, onUpdate: s => gsap.to(st, { t: s.progress, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate: () => { T = st.t; draw(); } }) });
}
