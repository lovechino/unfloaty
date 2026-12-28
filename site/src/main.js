import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';
import { startHero } from './hero.js';
import { SCENES, drawScene } from './compare.js';
import { coyote, backdrop, fit } from './draw.js';
import { live, onSize, motion, setStill } from './motion.js';
import { bigLeap } from './leap.js';
import { agentWindows } from './agent.js';
import { stompGame } from './stomp.js';
import { WORDS, rowsHtml } from './words.js';
import { night } from './night.js';
import { W, H } from './engine.js';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
CustomEase.create('land', 'M0,0 C0.3,0 0.42,0.9 0.5,1 0.6,0.86 0.7,0.86 0.76,1 0.84,0.96 0.9,1 1,1');

// ---------- smooth scroll
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.12, anchors: { offset: -90 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

// ---------- hero
const opt = { coyote: true, buffer: true, variable: true, hitstop: true };
const bubble = $('#bubble'); let bubbleT;
const s = n => `${n} frame${n === 1 ? '' : 's'}`;
function say(text, bad) {
  clearTimeout(bubbleT); bubble.textContent = text; bubble.classList.toggle('bad', !!bad); bubble.hidden = false;
  if (!reduced) gsap.fromTo(bubble, { scale: 0.6, y: 24 }, { scale: 1, y: 0, duration: 0.5, ease: 'back.out(2.4)', overwrite: true });
  bubbleT = setTimeout(() => { bubble.hidden = true; }, 2600);
}
const nudge = id => { if (!reduced) gsap.fromTo(`[data-opt=${id}]`, { rotation: -5 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1.4,.3)', overwrite: true }); };
let hero; hero = startHero({
  canvas: $('#game'), stage: $('#stage'), opt, reduced,
  onEvent(e, playing) {
    const who = playing ? 'You' : 'The coyote';
    if (e.type === 'missed-coyote') { say(`${who} pressed jump ${s(e.frames)} after the edge. Coyote time would have saved that.`, true); nudge('coyote'); }
    else if (e.type === 'missed-buffer') { say(`${who} pressed jump ${s(e.frames)} before landing. Without a buffer it was ignored.`, true); nudge('buffer'); }
    else if (e.type === 'coyote') say(`Coyote time saved that jump, ${s(e.frames)} late.`);
    else if (e.type === 'buffer') say(`Jump buffer kept that press for ${s(e.frames)}.`);
    else if (e.type === 'stomp') say(opt.hitstop ? 'Hitstop: the game froze for 7 frames.' : 'Hitstop is off. Did you feel the hit?', !opt.hitstop);
  },
  onFrame(x, y, w) { // the bubble follows the coyote, but stays clear of the copy and the edges
    if (bubble.hidden) return;
    const half = bubble.offsetWidth / 2 + 12, copy = $('.hero-copy'), floor = hero?.state.playing ? 90 : copy.offsetTop + copy.offsetHeight + 10;
    const top = y - bubble.offsetHeight - 16, beside = top < floor, room = x + 40 + half * 2 < w; // no space above: sit beside the coyote
    const cx = beside && w > 700 ? (room ? x + 40 + half : x - 40 - half) : Math.max(half, Math.min(w - half, x));
    bubble.style.left = `${cx}px`; bubble.style.top = `${beside ? (w > 700 ? Math.max(floor, y - bubble.offsetHeight / 2 + 10) : floor) : top}px`;
    bubble.classList.toggle('beside', beside);
    bubble.style.setProperty('--tip', `${Math.max(-half + 34, Math.min(half - 34, x - cx))}px`);
  },
  onMode(on) {
    $('.hero').classList.toggle('playing', on);
    $('#play').textContent = on ? 'Stop playing' : 'Play this level';
    const touch = matchMedia('(pointer: coarse)').matches;
    $('#play-hint').textContent = on ? (touch ? 'Run and jump with the buttons.' : 'Arrow keys to run, space to jump, Esc to stop.') : 'Or watch the coyote, and switch something off.';
    $('#pad').hidden = !(on && touch);
  },
});
$('#play').addEventListener('click', () => {
  if (hero.state.playing) return hero.stop();
  lenis ? lenis.scrollTo(0, { duration: 0.5 }) : scrollTo(0, 0);
  hero.play();
});
$$('.switch').forEach(b => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-checked') !== 'true';
  b.setAttribute('aria-checked', on); opt[b.dataset.opt] = on;
  if (hero.state.playing) $('#stage').focus({ preventScroll: true });
}));
$$('#pad button').forEach(b => {
  const set = v => e => { e.preventDefault(); hero.press(b.dataset.key, v); };
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); set(true)(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, set(false)));
});

// ---------- replays
let scene = 'coyote', pausedByUser = reduced;
const cOff = $('#cmp-off'), cOn = $('#cmp-on'), scrub = $('#scrub'), head = { f: 0 };
let replay;
const paint = () => {
  if (cmpNear) { drawScene(cOff, scene, 0, head.f); drawScene(cOn, scene, 1, head.f); }
  scrub.value = Math.floor(head.f); $('#frame').textContent = `Frame ${Math.floor(head.f)}`;
};
const setPaused = p => { $('#cmp-play').classList.toggle('paused', p); $('#cmp-play').setAttribute('aria-label', p ? 'Play' : 'Pause'); };
function loadScene(id) {
  scene = id; const d = SCENES[id], n = d.frames - 1, pc = f => `${f / n * 100}%`;
  scrub.max = n; $('#cap-off').textContent = d.off; $('#cap-on').textContent = d.on; $('#note').textContent = `${d.note} Both sides get the same presses.`;
  $('#presses').innerHTML = d.jump.map(([a, b]) => `<i style="left:${pc(a)};width:${pc(b - a)}">${b - a > 9 ? 'jump' : ''}</i>`).join('');
  $('#mark').style.left = pc(d.mark); $('#mark span').textContent = d.markText;
  $$('[data-scene]').forEach(b => { const on = b.dataset.scene === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('#replay').setAttribute('aria-labelledby', `t-${id}`);
  replay?.kill(); head.f = 0;
  replay = gsap.to(head, { f: n, duration: n / 34, ease: 'none', repeat: -1, repeatDelay: 1.3, onUpdate: paint, paused: true });
  if (reduced) { head.f = Math.min(n, d.mark + 14); replay.progress(head.f / n); }
  paint(); if (inView && !pausedByUser) replay.play();
}
let inView = false, cmpNear = false;
new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView && !pausedByUser) replay.play(); else replay.pause(); }, { threshold: 0.2 }).observe($('#replay'));
$('#cmp-play').addEventListener('click', () => { pausedByUser = !pausedByUser; setPaused(pausedByUser); pausedByUser ? replay.pause() : replay.play(); });
scrub.addEventListener('input', () => { pausedByUser = true; setPaused(true); replay.pause(); replay.time(scrub.value / scrub.max * replay.duration()); head.f = +scrub.value; paint(); });
onSize(cOff, () => { cmpNear = true; paint(); });
setPaused(pausedByUser);
tabs($$('[data-scene]'), b => loadScene(b.dataset.scene));
loadScene('coyote');

function tabs(list, pick) {
  list.forEach((b, i) => {
    b.addEventListener('click', () => pick(b));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const n = list[(i + d + list.length) % list.length]; n.focus(); pick(n);
    });
  });
}

// ---------- interface fixer
const FIX = [
  ['type', 'Font sizes are all over the place', 'type scale', 'Type scale: three sizes with clear jobs, and one typeface.'],
  ['space', 'Everything is crammed together', 'white space', 'White space: every gap now comes from one spacing scale.'],
  ['color', 'Too many colors', 'color scheme', 'Color scheme: neutrals plus one accent, used for the action.'],
  ['contrast', 'The grey text is hard to read', 'contrast ratio', 'Contrast ratio: the text now passes 4.5 to 1.'],
  ['touch', 'The buttons are too small to tap', 'touch target', 'Touch target: buttons are now 46 pixels tall.'],
  ['grid', 'Things don’t line up', 'grid', 'Grid: everything shares the same edges again.'],
];
const mock = $('#mock'), fixSay = $('#fix-say');
$('#complaints').innerHTML = FIX.map(([id, q, term]) => `<button aria-pressed="false" data-fix="${id}"><span>“${q}”</span><em>${term}</em></button>`).join('');
$$('[data-fix]').forEach((b, i) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true', parts = $$('[data-f]', mock);
  const state = reduced ? null : Flip.getState(parts, { props: 'fontSize,color,backgroundColor,borderRadius' });
  b.setAttribute('aria-pressed', on); mock.classList.toggle(`f-${b.dataset.fix}`, on);
  const left = FIX.length - $$('[data-fix][aria-pressed=true]').length;
  fixSay.textContent = left === 0 ? 'All six fixed. Your agent does this from the same six sentences.' : on ? FIX[i][3] : `Undone. ${left} of 6 to go.`;
  if (state) {
    Flip.from(state, { duration: 0.75, ease: 'back.out(1.5)', nested: true, stagger: 0.025, simple: true });
    if (left === 0) gsap.fromTo(mock, { rotation: -2.5, scale: 0.95 }, { rotation: 0, scale: 1, duration: 1.1, ease: 'elastic.out(1.2,.35)' });
  }
}));
const mc = $('#mock-canvas');
onSize(mc, () => { const { g, w, h } = fit(mc); backdrop(g, w, h, 330, h * 0.9, 0); });

// ---------- vocabulary
if (!$('#rows').children.length) $('#rows').innerHTML = rowsHtml();
const loops = $$('#rows > .row').map((row, i) => gsap.fromTo(row, { xPercent: i % 2 ? -33.333 : 0 }, { xPercent: i % 2 ? 0 : -33.333, duration: 46 + i * 7, ease: 'none', repeat: -1, paused: true }));
let rolling = false;
live($('#rows'), on => { rolling = on; loops.forEach(l => l.paused(!on)); });
let hits = 0;
stompGame($('#stomp'), WORDS, () => { $('#hits').textContent = ++hits; if (!motion.still) gsap.fromTo('#hits', { scale: 1.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', overwrite: true }); });
agentWindows($('#agent'));
night($('#night'));

// one button stops everything that moves by itself
const stillBtn = $('#still');
const showStill = () => { stillBtn.classList.toggle('paused', motion.still); stillBtn.setAttribute('aria-label', motion.still ? 'Play motion' : 'Pause all motion'); };
stillBtn.addEventListener('click', () => { setStill(!motion.still); showStill(); hero.sync(); motion.still ? replay.pause() : inView && !pausedByUser && replay.play(); }); showStill();
if (lenis) lenis.on('scroll', ({ velocity }) => { if (rolling) { const v = 1 + Math.min(Math.abs(velocity) * 0.18, 7); loops.forEach(l => gsap.to(l, { timeScale: v, duration: 0.2, overwrite: true, onComplete: () => gsap.to(l, { timeScale: 1, duration: 1.2 }) })); } });

// ---------- results: the coyote jumps from one bar to the other
const cliff = $('#cliff-cv'), leap = { k: reduced ? 1 : 0, t: 0 };
function drawLeap() {
  const { g, w, h } = fit(cliff); if (!w) return;
  const box = $$('.cliff').map(c => ({ x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth })), z = w < 420 ? 1.5 : 2.1, k = leap.k;
  g.clearRect(0, 0, w, h);
  const run = Math.min(k / 0.35, 1), air = Math.max(0, Math.min((k - 0.35) / 0.4, 1)), out = Math.max(0, (k - 0.75) / 0.25);
  const x0 = box[0].x + 10, xe = box[0].x + box[0].w - 30, x1 = box[1].x + 24, x2 = box[1].x + box[1].w * 0.42;
  const x = air <= 0 ? x0 + (xe - x0) * run : out <= 0 ? xe + (x1 - xe) * air : x1 + (x2 - x1) * out;
  const base = box[0].y + (box[1].y - box[0].y) * air, y = base - Math.sin(air * Math.PI) * h * 0.15;
  const moving = k > 0 && k < 1, inAir = air > 0 && air < 1;
  if (moving) for (let i = 1; i < 16; i++) { const a = air - i * 0.05; if (a < 0 || out > 0.4) continue; g.globalAlpha = 0.4 * (1 - i / 16); g.fillStyle = '#2a1220'; g.beginPath(); g.arc(xe + (x1 - xe) * a + 20, box[0].y + (box[1].y - box[0].y) * a - Math.sin(a * Math.PI) * h * 0.15 - 28, 3.4, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.save(); g.translate(x, y); g.scale(z, z);
  const land = out > 0 && out < 0.4 ? 1 - out / 0.4 : 0;
  coyote(g, { x: 0, y: -H, vx: moving && !inAir ? 4 : 0, vy: inAir ? (air - 0.5) * 16 : 0, face: 1, ground: !inAir, sx: 1 + land * 0.3, sy: 1 - land * 0.28, step: k * 26, t: leap.t });
  g.restore();
}
onSize(cliff, drawLeap);
if (!reduced) {
  let idle = false;
  gsap.ticker.add(() => { if (idle) { leap.t++; drawLeap(); } });
  ScrollTrigger.create({ trigger: cliff, start: 'top bottom', end: 'bottom top', onToggle: t => { idle = t.isActive && !motion.still; } });
  // the cliffs push up out of the ground, counting, then the coyote runs and jumps
  const grow = gsap.timeline({ scrollTrigger: { trigger: '.cliffs', start: 'top 55%', toggleActions: 'play none none reset' } });
  $$('.cliff').forEach((c, i) => { const n = parseInt(c.style.getPropertyValue('--v'), 10), o = { v: 0 }; grow.fromTo(o, { v: 0 }, { v: n, duration: 1.1, ease: 'back.out(1.3)', onUpdate: () => { c.style.setProperty('--v', `${o.v}%`); $('b', c).textContent = `${Math.round(Math.min(o.v, n))}%`; } }, i * 0.25); });
  grow.to(leap, { k: 1, duration: 2.1, ease: 'none' }, '>-0.1');
}

// ---------- install
// Per tab: the command, a note for every skill, and a tip shown only for the game skill.
const INST = {
  'Skills CLI': [k => `npx skills add lovechino/unfloaty --skill ${k}${k === 'unfloaty' ? ' --skill unfloaty-2d' : ''}`, 'Works with most coding agents.', 'For a 3D game, use unfloaty-3d instead of unfloaty-2d.'],
  'Claude Code': [k => `/plugin marketplace add lovechino/unfloaty\n/plugin install unfloaty@unfloaty`, 'Type these inside Claude Code. This plugin includes every skill.'],
  'GitHub CLI': [k => (k === 'unfloaty' ? [k, 'unfloaty-2d'] : [k]).map(s => `gh skill install lovechino/unfloaty ${s} --agent codex`).join('\n'), 'gh skill is in preview. Swap codex for cursor, gemini-cli, opencode or claude-code.', 'For a 3D game, use unfloaty-3d instead of unfloaty-2d.'],
  npm: [k => `npx unfloaty init --${k === 'unfloaty' ? 'target game --dim 2d' : `skill ${k}`}`, 'Needs Node 24.2 or newer. Add -g to install for all your projects. Can also update, uninstall and add the MCP server.', 'For a 3D game, use --dim 3d.'],
  MCP: [k => 'claude mcp add unfloaty -- npx -y unfloaty mcp', 'For Claude Code. Covers every skill. For Cursor or Codex, run npx unfloaty init --with-mcp instead.'],
};
$('#inst-tabs').innerHTML = Object.keys(INST).map((n, i) => `<button role="tab" id="i-${i}" aria-controls="inst-panel" data-inst="${n}">${n}</button>`).join('');
let method = 'Skills CLI';
const skill = () => $('[name=skill]:checked').value;
const cmd = () => INST[method][0](skill());
function showInst() {
  $('#cmd').textContent = cmd(); $('#inst-note').textContent = [INST[method][1], skill() === 'unfloaty' && INST[method][2]].filter(Boolean).join(' '); $('#copy').textContent = 'Copy';
  $$('[data-inst]').forEach(b => { const on = b.dataset.inst === method; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) $('#inst-panel').setAttribute('aria-labelledby', b.id); });
}
tabs($$('[data-inst]'), b => { method = b.dataset.inst; showInst(); });
$$('[name=skill]').forEach(r => r.addEventListener('change', showInst)); showInst();
// copy buttons for agents: the install prompt, and this whole page as Markdown
const copier = (btn, get, source) => { const label = btn.textContent; btn.addEventListener('click', async () => {
  try { const text = await get(); await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { if (source) { getSelection().selectAllChildren(source); btn.textContent = 'Press Ctrl+C'; } else location.href = './index.md'; }
  setTimeout(() => { btn.textContent = label; }, 1800);
}); };
copier($('#copy-prompt'), () => $('#agent-prompt').textContent, $('#agent-prompt'));
copier($('#copy-md'), async () => { const r = await fetch('./index.md'); if (!r.ok) throw Error(); return r.text(); });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(cmd()); $('#copy').textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('#cmd')); $('#copy').textContent = 'Press Ctrl+C'; }
  setTimeout(() => { $('#copy').textContent = 'Copy'; }, 1800);
});

// ---------- lettering and scroll scenes, once the fonts are in
document.fonts.ready.then(() => {
  const early = document.documentElement.classList.contains('wait'); // false when a slow load already showed the text
  document.documentElement.classList.remove('wait');
  if (reduced) { $('#leap').classList.add('rest'); bigLeap({ section: $('#leap'), canvas: $('#leap-cv'), still: true }); return; }
  // the level builds itself, then the words drop onto it
  if (early) {
  const h1 = SplitText.create('#headline', { type: 'words,chars' });
  gsap.from(h1.chars, { y: -260, scaleY: 1.7, scaleX: 0.7, opacity: 0, transformOrigin: '50% 100%', duration: 0.95, ease: 'land', stagger: 0.026, delay: 0.25 });
  gsap.from('.nav', { y: -130, duration: 0.9, ease: 'back.out(1.5)', delay: 0.5 });
  gsap.from('.dock-play, .switch', { y: 150, duration: 0.8, ease: 'back.out(1.7)', stagger: 0.07, delay: 1 });
  }
  // Everything below the first screen is set up in small steps while the browser is idle, or at once if the visitor moves first.
  const steps = [], later = fn => steps.push(fn);
  later(() => bigLeap({ section: $('#leap'), canvas: $('#leap-cv'), still: false }));
  later(() => $$('.show').forEach(x => gsap.from($('.win', x), { y: 90, rotation: x.classList.contains('flip') ? 3 : -3, duration: 0.9, ease: 'back.out(1.5)', scrollTrigger: { trigger: x, start: 'top 78%', once: true } })));
  $$('[data-land]').forEach(el => later(() => {
    const t = SplitText.create(el, { type: 'words,chars' });
    gsap.from(t.chars, { y: -46, scaleY: 1.35, transformOrigin: '50% 100%', duration: 0.8, ease: 'land', stagger: 0.014, scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  }));

  // footer letters: fall in, then hop under the pointer
  later(() => {
  const big = SplitText.create('#big', { type: 'chars' }).chars;
  gsap.from(big, { yPercent: -115, rotation: () => gsap.utils.random(-24, 24), duration: 1.3, ease: 'bounce.out', stagger: 0.07, scrollTrigger: { trigger: '.foot', start: 'top 75%', once: true } });
  big.forEach(c => c.addEventListener('pointerenter', () => gsap.timeline({ overwrite: true }).to(c, { scaleY: 0.72, scaleX: 1.14, transformOrigin: '50% 100%', duration: 0.09 }).to(c, { y: -56, scaleY: 1.12, scaleX: 0.94, duration: 0.22, ease: 'power2.out' }).to(c, { y: 0, scale: 1, duration: 0.5, ease: 'bounce.out' })));

  });

  later(() => {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 640px)', () => {
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.look-pin', start: 'top top', end: '+=2600', pin: true, scrub: 0.6 } });
    const keysEl = $('#say span');
    // as large as fits, so the sentence never runs off the screen
    const grow = () => { const r = document.createRange(); r.selectNodeContents($('#say')); const w = Math.max(...[...r.getClientRects()].map(x => x.right)) - $('#say').getBoundingClientRect().left; return Math.min(1.32, $('#say').offsetWidth / w); };
    gsap.set(keysEl, { '--fill': '0%', '--k': '#2a1220' });
    tl.from('#say', { y: () => innerHeight * 0.2, scale: grow, transformOrigin: '0 50%', duration: 1.1, ease: 'power2.inOut' }, 0.7)
      .to(keysEl, { '--fill': '100%', '--k': '#ffd139', duration: 0.35, stagger: 0.22 }, 0.1)
      .from('#term .score', { opacity: 0, duration: 0.2 }, 2.1)
      .from(SplitText.create('#term h3', { type: 'words,chars' }).chars, { y: -240, opacity: 0, scaleY: 1.6, transformOrigin: '50% 100%', stagger: 0.05, duration: 0.7, ease: 'land' }, 2.1)
      .from('#term p', { opacity: 0, y: 20, duration: 0.4 }, 2.9)
      .from('#code', { y: 90, opacity: 0, duration: 0.6, ease: 'power2.out' }, 3.1)
      .from('#code span', { clipPath: 'inset(0 100% 0 0)', stagger: 0.16, duration: 0.3 }, 3.3)
      .from('#proof > p', { opacity: 0, duration: 0.3 }, 4.4)
      .from('#proof li', { y: 70, opacity: 0, scale: 0.7, stagger: 0.13, duration: 0.4, ease: 'back.out(2)' }, 4.5)
      .to({}, { duration: 0.6 });
  });

  });

  later(() => {
  // a tiny coyote runs along the bottom as you scroll, and hops at each section
  const rc = $('#runner'), rp = { x: 0, y: -H, vx: 0, vy: 0, face: 1, ground: true, sx: 1, sy: 1, step: 0, t: 0 }; let hop = 0, px = 0;
  ScrollTrigger.create({ start: () => innerHeight * 0.9, end: () => ScrollTrigger.maxScroll(window) - innerHeight * 0.5, onToggle: t => document.body.classList.toggle('running', t.isActive) });
  $$('main > section').slice(2).forEach(x => ScrollTrigger.create({ trigger: x, start: 'top 60%', onEnter: () => { hop = 1; }, onLeaveBack: () => { hop = 1; } }));
  gsap.ticker.add(() => {
    if (!document.body.classList.contains('running')) return;
    const { g, w, h } = fit(rc); g.clearRect(0, 0, w, h);
    const want = 24 + (w - 72) * scrollY / Math.max(1, ScrollTrigger.maxScroll(window)), d = want - px; px += d * 0.2;
    rp.t++; rp.vx = Math.abs(d) > 0.4 ? 3 : 0; if (Math.abs(d) > 0.4) rp.face = Math.sign(d); rp.step += Math.min(Math.abs(d), 6) * 0.09;
    hop = Math.max(0, hop - 0.035); const a = Math.sin(hop * Math.PI); rp.ground = hop <= 0; rp.vy = hop > 0 ? (0.5 - hop) * 14 : 0;
    g.save(); g.translate(px, h + 1 - a * 8); g.scale(0.78, 0.78); coyote(g, rp); g.restore();
  });
  });
  later(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }); // page order, so pinned scenes push the later ones down
  const all = () => { document.documentElement.classList.remove('first'); while (steps.length) steps.shift()(); };
  const next = () => { document.documentElement.classList.remove('first'); steps.shift()?.(); if (steps.length) setTimeout(next, 30); };
  if (scrollY > 0 || location.hash) all();
  else { for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown', 'scroll']) addEventListener(e, all, { once: true, passive: true, capture: true }); setTimeout(next, 2200); }
});
if (import.meta.env.DEV) window.__site = { hero, opt, SCENES, replay: () => replay };
