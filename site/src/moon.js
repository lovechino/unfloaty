// The game at the top of the page. A picture stands in for it until the page is up; then the real one loads and fades in over the same view.
const $ = s => document.querySelector(s);

export function moonHero({ lenis, reduced }) {
  const box = $('#game'), play = $('#play'), feel = [...box.querySelectorAll('[data-feel]')]; let asked = null, live = false, want = false, still = false, floaty = false;
  window.__demo ??= { state: () => ({ ready: 0 }) }; // until the game takes over
  // Phones, data savers and people who asked for less motion get the picture until they press Play.
  const wait = reduced || matchMedia('(pointer: coarse)').matches || navigator.connection?.saveData;
  const load = () => { asked ??= import('../demos/moonhop/game.js').catch(failed); };
  const start = () => { want = false; play.textContent = 'Play'; lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0); window.__demo.play(); };

  function failed() { live = false; want = false; play.textContent = 'Play the other demos'; box.classList.remove('is-live'); box.classList.add('is-off'); }
  play.addEventListener('click', e => {
    if (box.classList.contains('is-off')) { e.stopImmediatePropagation(); location.href = './demos/'; return; }
    e.stopImmediatePropagation(); if (live) return start(); want = true; play.textContent = 'Loading'; load();
  });
  const early = e => { if (live) return; floaty = e.currentTarget.dataset.feel === 'floaty'; feel.forEach(b => b.setAttribute('aria-checked', (b.dataset.feel === 'floaty') === floaty)); }; feel.forEach(b => b.addEventListener('click', early));
  box.addEventListener('moon', e => {
    if (e.detail === 'failed') return failed(); live = true; if (floaty) window.__demo.feel('floaty'); box.dispatchEvent(new CustomEvent('still', { detail: still }));
    requestAnimationFrame(() => requestAnimationFrame(() => { box.classList.add('is-live'); if (want) start(); }));
  });
  // On a small screen the game takes the whole screen, so the page behind it must not move.
  new MutationObserver(() => { const on = box.classList.contains('is-playing') && matchMedia('(max-width: 760px), (max-height: 480px)').matches; if (document.documentElement.classList.toggle('game-on', on)) lenis?.stop(); else lenis?.start(); }).observe(box, { attributes: true, attributeFilter: ['class'] });

  if (!wait) { // in view, page loaded, nothing else to do
    const idle = window.requestIdleCallback ?? (f => setTimeout(f, 300)), go = () => idle(() => { const see = new IntersectionObserver(([e]) => { if (e.isIntersecting) { see.disconnect(); load(); } }); see.observe(box); }, { timeout: 2500 });
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  }
  return { still(v) { still = v; box.dispatchEvent(new CustomEvent('still', { detail: v })); } };
}
