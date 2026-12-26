// Every loop on the page registers here, so it only runs in view and one button can stop them all.
const loops = new Set();
export const motion = { still: matchMedia('(prefers-reduced-motion: reduce)').matches };
const apply = l => { const v = l.seen && !motion.still && !document.hidden; if (v !== l.v) { l.v = v; l.on(v); } };
export function live(el, on, margin = '0px') {
  const l = { seen: false, v: null, on }; loops.add(l);
  new IntersectionObserver(([e]) => { l.seen = e.isIntersecting; apply(l); }, { rootMargin: margin }).observe(el);
}
export const setStill = v => { motion.still = v; loops.forEach(apply); };
document.addEventListener('visibilitychange', () => loops.forEach(apply));
/** Draw a still canvas only once it is within a screen of view, and again when it changes size. */
export function onSize(el, draw) {
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) draw(); }, { rootMargin: '100% 0px' }).observe(el);
  new ResizeObserver(() => { if (near) draw(); }).observe(el);
}
/** A canvas loop at a fixed 60 steps a second. */
export function ticker(el, tick, draw) {
  let raf = 0, last = 0, acc = 0;
  const loop = now => { raf = requestAnimationFrame(loop); acc += Math.min(now - last, 80); last = now; while (acc >= 1000 / 60) { tick(); acc -= 1000 / 60; } draw(); };
  live(el, on => { cancelAnimationFrame(raf); if (on) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); } else if (acc || last) draw(); });
  onSize(el, draw);
}
