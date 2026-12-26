// Three product windows that act out what the skill does. Phrases, scores and options are its real output.
import gsap from 'gsap';
import { live, onSize } from './motion.js';
import { drawScene, SCENES } from './compare.js';
const $ = (s, el) => el.querySelector(s), $$ = (s, el) => [...el.querySelectorAll(s)];
const typed = (el, text) => { el.innerHTML = '<span></span><i class="caret"></i><span class="ghost"></span>'; const [a, , b] = el.children; const o = { n: 0 }; b.textContent = text; return n => gsap.fromTo(o, { n: 0 }, { n: text.length, duration: text.length * 0.045, ease: `steps(${text.length})`, onUpdate: () => { const i = Math.round(o.n); a.textContent = text.slice(0, i); b.textContent = text.slice(i); } }); };

function find(win) {
  const CASES = [['hits feel weak', 'Hitstop', 'hitstop', '1.00'], ['the text jumps while I’m reading', 'Layout shift', 'layout-shift', '1.00'], ['there’s no way to go back a step', 'Undo', 'undo', '1.00']];
  const tl = gsap.timeline({ paused: true, repeat: -1 }), body = $('.w-body', win);
  CASES.forEach(([q, term, id, score], i) => {
    tl.add(() => { $('.w-term', win).textContent = term; $('.w-file', win).textContent = `references/terms/${id}.md`; $('.w-score', win).textContent = score; })
      .set($$('.w-step', win), { opacity: 0, y: 14 }).set($('.w-fill', win), { scaleX: 0 }).add(() => typed($('.w-say', win), q)()).to({}, { duration: q.length * 0.045 + 0.35 })
      .to($$('.w-step', win)[0], { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }).to($('.w-fill', win), { scaleX: 1, duration: 0.7, ease: 'power4.inOut' }, '<0.1')
      .to($$('.w-step', win)[1], { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(2.2)' }, '>-0.1');
    // each fix shows itself on the window
    if (id === 'hitstop') tl.to(win, { x: 13, rotation: 1.2, duration: 0.05 }, '>0.15').to(win, { x: 13, duration: 0.117 }).to(win, { x: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1.3,.22)' });
    if (id === 'layout-shift') tl.to(body, { y: 26, duration: 0.01 }, '>0.4').to(body, { y: 0, duration: 0.6, ease: 'power4.out' }, '>0.35');
    if (id === 'undo') tl.to($$('.w-step', win)[1], { x: 420, opacity: 0, duration: 0.35, ease: 'power3.in' }, '>0.5').to($$('.w-step', win)[1], { x: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' }, '>0.35');
    tl.to({}, { duration: 1.7 });
  });
  return tl;
}

function ask(win) {
  const cur = $('.cursor', win), chips = $$('.a1 span', win), more = $$('.a2 span', win), say = $('.w-say', win);
  const to = el => { const a = win.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left + b.width * 0.6, y: b.top - a.top + b.height * 0.55 }; };
  const tap = (tl, el) => tl.to(cur, { x: () => to(el).x, y: () => to(el).y, duration: 0.65, ease: 'power3.inOut' }).to(cur, { scale: 0.8, duration: 0.09 }).to(el, { scale: 0.92, duration: 0.09 }, '<').add(() => el.classList.add('hit')).to([cur, el], { scale: 1, duration: 0.35, ease: 'back.out(3)' });
  const tl = gsap.timeline({ paused: true, repeat: -1, onRepeat: () => tl.invalidate() });
  tl.add(() => { [...chips, ...more].forEach(c => c.classList.remove('hit')); typed(say, 'make it feel better')(); })
    .set([$('.w-flag', win), $('.w-q', win), chips, more, $('.w-done', win)], { opacity: 0, y: 12 }, 0).set(cur, { x: 300, y: 330, opacity: 0 }, 0)
    .to($('.w-flag', win), { opacity: 1, y: 0, duration: 0.3 }, 1.3).to($('.w-q', win), { opacity: 1, y: 0, duration: 0.4 }, 1.8)
    .to(chips, { opacity: 1, y: 0, stagger: 0.07, duration: 0.4, ease: 'back.out(2)' }, 2.1).to(cur, { opacity: 1, duration: 0.2 }, 2.4);
  tap(tl, chips[0]);
  tl.to(more, { opacity: 1, y: 0, stagger: 0.06, duration: 0.4, ease: 'back.out(2)' }); tap(tl, more[1]);
  tl.to($('.w-done', win), { opacity: 1, y: 0, duration: 0.4 }, '>0.1').to({}, { duration: 2 });
  return tl;
}

function test(win) {
  const cv = $('canvas', win), o = { f: 0, side: 0 }, n = SCENES.coyote.frames - 1, rows = $$('.w-check', win), tag = $('.w-tag', win);
  const paint = () => drawScene(cv, 'coyote', o.side, o.f); onSize(cv, paint);
  const tl = gsap.timeline({ paused: true, repeat: -1 });
  tl.add(() => rows.forEach(r => r.classList.remove('done')), 0);
  [0, 1].forEach(side => {
    tl.add(() => { o.side = side; tag.textContent = side ? 'fixed game' : 'broken copy'; tag.classList.toggle('ok', !!side); }).fromTo(o, { f: 0 }, { f: n, duration: 2.5, ease: 'none', onUpdate: paint })
      .add(() => rows[side].classList.add('done')).fromTo($('b', rows[side]), { scale: 2.2, rotation: -16 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2)' }).to({}, { duration: 0.7 });
  });
  tl.to({}, { duration: 1.4 }); o.side = 1; o.f = 86;
  return tl;
}
export function agentWindows(root) {
  const make = { find, ask, test };
  $$('[data-win]', root).forEach(win => { let tl; live(win, on => { if (on) { tl ??= make[win.dataset.win](win); tl.play(); } else tl?.pause(); }, '-10% 0px'); if (win.dataset.win === 'test') tl = test(win); });
}
