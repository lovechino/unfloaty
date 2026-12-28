# Web motion snippets v0

One before/after example per term, read by `npm run build:pack`. Same rules as `data/domains/ui-ux/snippets_v0.md`: two blocks in one language, 15 lines together at most, no line of code that starts with `#`. `tests/uxmotion-code.test.mjs` runs each one in a browser: the first must show the problem, the second must not.

## layout-animation
```js before
sortButton.onclick = () => list.append(...sorted(list.children));
```
```js after
sortButton.onclick = () => {
  const rows = [...list.children], old = rows.map(r => r.getBoundingClientRect().top);
  list.append(...sorted(rows));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  rows.forEach((r, i) => {
    r.slide?.cancel(); // a second click may come halfway
    const y = old[i] - r.getBoundingClientRect().top;
    if (y) r.slide = r.animate({ translate: [`0 ${y}px`, '0 0'] }, { duration: 300, easing: 'ease' });
  });
};
```

## pause-control
```js before
setInterval(() => show(++i), 4000);
```
```js after
const next = () => show(++i);
let timer = setInterval(next, 4000);
pauseButton.onclick = () => { // a real button next to the slides
  if (timer) { clearInterval(timer); timer = null; }
  else timer = setInterval(next, 4000);
  pauseButton.textContent = timer ? 'Pause' : 'Play';
};
```

## stagger
```css before
li { animation: rise .35s ease both; animation-delay: calc(var(--i) * .25s); }
```
```css after
li { animation: rise .35s ease both; animation-delay: min(var(--i) * 30ms, 150ms); }
```

## view-transition
```js before
tab.onclick = () => {
  panel.style.opacity = 0;
  setTimeout(() => { panel.textContent = nextText(); panel.style.opacity = 1; }, 300);
};
```
```js after
tab.onclick = () => {
  const change = () => { panel.textContent = nextText(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
};
```

## scroll-hijacking
```js before
addEventListener('wheel', e => {
  e.preventDefault();
  current = Math.max(0, Math.min(3, current + Math.sign(e.deltaY)));
  sections[current].scrollIntoView({ behavior: 'smooth' });
  highlight(current);
}, { passive: false });
```
```js after
addEventListener('scroll', () => { // the browser scrolls, this only watches
  current = Math.round(scrollY / innerHeight);
  highlight(current);
}, { passive: true });
```
