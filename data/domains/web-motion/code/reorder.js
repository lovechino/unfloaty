// Items slide to their new place when a list or grid is sorted, filtered or shortened. Term: layout-animation.
// reorder(list.children, () => list.append(...sorted));

const running = new WeakMap(); // item -> its slide, so that a second change starts from where the item is now

/** `change` changes the page at once and exactly as before. Only the way there is new. */
export function reorder(items, change, { duration = 300, easing = 'ease' } = {}) {
  const from = new Map([...items].map(el => [el, el.getBoundingClientRect()])); // on screen now, also halfway through a slide
  change();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const el of from.keys()) running.get(el)?.cancel(); // before measuring: a slide hides the real new place
  if (still) return;
  const moves = [];
  for (const [el, old] of from) {
    const now = el.getBoundingClientRect(), x = old.left - now.left, y = old.top - now.top;
    if (el.checkVisibility() && old.width && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5)) moves.push([el, x, y]);
  }
  // `translate` with `add` leaves the item's own transform and translate alone.
  for (const [el, x, y] of moves) running.set(el, el.animate({ translate: [`${x}px ${y}px`, '0px 0px'] }, { duration, easing, composite: 'add' }));
}
