// The code and the examples of the draft skill uxmotion, in a real browser. Animations are paused and set to a time by hand where possible, so a slow computer does not decide.
// Every check must also fail on a version that is broken on purpose.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findBrowser, launchBrowser } from '../lab/harness/index.mjs';
import { parseSnippets } from '../lab/pack/build-pack.mjs';
import { openPage } from '../lab/repair/page.mjs';

const read = f => readFileSync(new URL(`../data/domains/web-motion/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const plain = f => read(`code/${f}`).replace(/^export /gm, ''), snippets = parseSnippets(read('snippets_v0.md'));
const skip = !process.env.CI && !findBrowser() ? 'no browser' : false;
let browser; before(async () => { if (!skip) browser = await launchBrowser(); }); after(() => browser?.close());

const html = (css, body, js) => `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:16px/1.5 sans-serif}${css}</style>${body}<script>${js}</script>`;
/** Runs the steps on one page and returns what is wrong, or null. */
const on = async (page, options, steps) => { const t = await openPage(browser, page, options); try { const wrong = await steps(t); return wrong || (t.errors.length ? `error: ${t.errors[0]}` : null); } finally { await t.close(); } };
const first = async list => { for (const f of list) { const wrong = await f(); if (wrong) return wrong; } return null; };
const broken = (code, from, to) => { assert.equal(code.split(from).length, 2, `not found once: ${from}`); return code.replace(from, () => to); };
/** The right version passes, every broken one fails. */
const judge = async (check, good, bad) => {
  assert.equal(await check(good), null);
  for (const [name, code] of Object.entries(bad)) assert.ok(await check(code), `not noticed: ${name}`);
};

const LIST = '<ul id="list" style="list-style:none;margin:0;padding:0"><li>pear</li><li>fig</li><li style="translate:12px 0;transform:rotate(180deg)">apple</li><li>kiwi</li></ul>';
const HELP = `const list=document.getElementById('list'),y=()=>Object.fromEntries([...list.children].map(e=>[e.textContent,Math.round(e.getBoundingClientRect().top)])),x=n=>Math.round([...list.children].find(e=>e.textContent===n).getBoundingClientRect().left);
const at=p=>{for(const a of document.getAnimations()){a.pause();a.currentTime=a.effect.getComputedTiming().duration*p}};`;

const checkReorder = code => {
  const page = html('li{height:40px}', LIST, `${HELP}${code}
const put=(...names)=>reorder(list.children,()=>list.append(...names.map(n=>[...list.children].find(e=>e.textContent===n))));`);
  return first([
    () => on(page, {}, t => t.eval(() => {
      const old = y(), left = x('apple'); put('apple', 'fig', 'kiwi', 'pear');
      if ([...list.children].map(e => e.textContent).join() !== 'apple,fig,kiwi,pear') return 'the order is wrong';
      at(0); if (JSON.stringify(Object.entries(y()).sort()) !== JSON.stringify(Object.entries(old).sort())) return 'an item does not start where it was';
      if (x('apple') !== left) return 'the place of an item with its own translate is lost at the start';
      at(0.5); const half = y(); if (!(half.pear > 5 && half.pear < 115)) return 'an item jumps';
      put('pear', 'kiwi', 'fig', 'apple'); at(0); if (Object.entries(half).some(([n, v]) => Math.abs(y()[n] - v) > 1)) return 'a second change makes an item jump';
      at(0.999); document.getAnimations().forEach(a => a.finish()); return x('apple') !== left ? 'its own translate is lost' : y().pear !== 0 || y().apple !== 120 ? 'it ends in the wrong place' : null;
    })),
    () => on(page, {}, t => t.eval(() => { const fig = list.children[1]; reorder([...list.children], () => fig.remove()); at(0); return y().kiwi !== 120 ? 'the rest snaps up when one is removed' : null; })),
    () => on(page, { reduced: true }, t => t.eval(() => { put('kiwi', 'pear', 'fig', 'apple'); return document.getAnimations().length ? 'it moves although the user asked for less motion' : y().kiwi !== 0 ? 'the order is wrong' : null; })),
  ]);
};
test('reorder.js: starts where an item is, survives a second click, keeps the order and reduced motion', { skip, timeout: 60000 }, async () => {
  const good = plain('reorder.js');
  await judge(checkReorder, good, {
    'only the change': 'const reorder=(items,change)=>change();',
    'no cancel': broken(good, 'running.get(el)?.cancel()', 'void 0'),
    'reduced motion ignored': broken(good, 'if (still) return;', ''),
    'overwrites the own translate': broken(good, "composite: 'add'", "composite: 'replace'"),
    'the change comes too early': broken(good.replace('  change();\n', ''), '  const from', '  change();\n  const from'),
  });
});

const PANEL = '<div id="panel">old words</div><button id="b" style="position:absolute;top:200px;left:20px;width:120px;height:40px">go</button>';
const FADE = [':root { view-transition-name: none; }', '#panel { view-transition-name: view; }', '::view-transition { pointer-events: none; }']; // as written in the file
const checkView = (code, css = FADE.join('')) => {
  const page = js => html(css, PANEL, `const panel=document.getElementById('panel'),wait=(ms,v)=>new Promise(r=>setTimeout(()=>r(v),ms)),show=v=>{panel.textContent=v};${code}\n${js}`);
  const text = t => t.eval(() => panel.textContent), none = "()=>{delete Document.prototype.startViewTransition}";
  return first([
    () => on(page(''), {}, t => t.eval(async () => { changeView(() => show('new words')); await wait(60); const n = document.getAnimations().filter(a => a.effect.pseudoElement?.startsWith('::view-transition')).length; return !n ? 'there is no cross-fade' : panel.textContent !== 'new words' ? 'the new view is missing' : null; })),
    () => on(page(''), { watch: none }, t => t.eval(() => { changeView(() => show('new words')); return panel.textContent !== 'new words' ? 'it needs view transitions' : null; })),
    () => on(page(''), { reduced: true }, t => t.eval(async () => { changeView(() => show('new words')); const now = panel.textContent; await wait(60); return document.getAnimations().length ? 'it moves although the user asked for less motion' : now !== 'new words' ? 'the new view is missing' : null; })),
    () => on(page(''), {}, t => t.eval(async () => { changeView(show, () => wait(500, 'first')); changeView(show, () => wait(80, 'second')); await wait(20); if (panel.textContent !== 'old words') return 'the old view goes before the new one is here'; await wait(900); return panel.textContent !== 'second' ? 'an older answer wins' : null; })),
    () => on(page(''), {}, t => t.eval(async () => { let told = 0; const fail = () => Promise.reject(new Error('offline')); await changeView(show, fail).catch(() => told++); return !told ? 'a failure is hidden' : panel.textContent !== 'old words' ? 'a failure empties the view' : null; })),
    () => on(page("let n=0;document.getElementById('b').onclick=()=>changeView(()=>show('view '+ ++n));"), {}, async t => { await t.clickAt(60, 220); await t.sleep(80); await t.clickAt(60, 220); await t.sleep(700); const v = await text(t); return v !== 'view 2' ? `a click during the cross-fade is lost: ${v}` : null; }),
  ]);
};
test('change-view.js: never blank, last click wins, works without view transitions', { skip, timeout: 60000 }, async () => {
  const good = plain('change-view.js');
  for (const rule of FADE) assert.ok(good.includes(rule), `the file names the CSS it needs: ${rule}`);
  await judge(checkView, good, {
    'no fallback': broken(good, 'still || !document.startViewTransition', 'still'),
    'reduced motion ignored': broken(good, 'still || !', '!'),
    'an older answer may win': broken(good, 'if (mine !== latest) return;', ''),
    'failures are hidden': broken(good, 'if (mine === latest) throw e;', ''),
    'no cross-fade': broken(good, 'still || !document.startViewTransition', 'true'),
  });
  for (const rule of FADE) assert.match(await checkView(good, FADE.filter(r => r !== rule).join('')) ?? 'nothing wrong', /click during the cross-fade is lost|no cross-fade/, `needed: ${rule}`);
});

/** The part of the page that an example takes for granted, and what must be true after it. */
const EXAMPLES = {
  'layout-animation': code => on(html('li{height:40px}', `${LIST}<button id="b">sort</button>`, `${HELP}const sortButton=document.getElementById('b'),sorted=a=>[...a].sort((p,q)=>p.textContent.localeCompare(q.textContent));${code}`), {}, t => t.eval(() => {
    const old = y(); sortButton.click(); if ([...list.children].map(e => e.textContent).join() !== 'apple,fig,kiwi,pear') return 'the order is wrong';
    at(0); return ['pear', 'kiwi', 'apple'].some(n => y()[n] !== old[n]) ? 'the rows jump' : null;
  })),
  'pause-control': code => on(html('', '<p id="s">0</p><button id="b">Pause</button>', `const real=setInterval;setInterval=(f,ms)=>real(f,ms/40);const pauseButton=document.getElementById('b'),s=document.getElementById('s'),show=n=>{s.textContent=n},wait=ms=>new Promise(r=>setTimeout(r,ms));let i=0;${code}`), {}, t => t.eval(async () => {
    await wait(350); if (s.textContent === '0') return 'the slides never change'; pauseButton.click(); const held = s.textContent; await wait(350); if (s.textContent !== held) return 'it cannot be stopped';
    if (pauseButton.textContent !== 'Play') return 'the button does not say what it does next'; pauseButton.click(); await wait(350); return s.textContent === held ? 'it does not start again' : null;
  })),
  stagger: code => on(html(`${code}@keyframes rise{from{opacity:0;translate:0 10px}}`, `<ul>${Array.from({ length: 24 }, (_, i) => `<li style="--i:${i}">${i}</li>`).join('')}</ul>`, ''), {}, t => t.eval(() => {
    const end = document.getAnimations().map(a => a.effect.getComputedTiming().endTime); return end.length !== 24 ? 'the effect is gone' : Math.max(...end) > 600 ? `the last one is done after ${Math.max(...end)} ms` : new Set(end).size < 3 ? 'they all come at once' : null;
  })),
  'view-transition': code => on(html('#panel{transition:opacity .2s}', '<div id="panel">old</div><button id="b">tab</button>', `const panel=document.getElementById('panel'),tab=document.getElementById('b'),nextText=()=>'new';${code}`), {}, t => t.eval(async () => {
    tab.click(); let blank = 0; const t0 = performance.now(); while (performance.now() - t0 < 900) { await new Promise(requestAnimationFrame); if (+getComputedStyle(panel).opacity < 0.3) blank++; } return panel.textContent !== 'new' ? 'the new view is missing' : blank ? `blank for ${blank} frames` : null;
  })),
  'scroll-hijacking': code => on(html('section{height:100vh}', '<section>a</section><section>b</section><section>c</section><section>d</section>', `let current=0,lit=0;const sections=document.querySelectorAll('section'),highlight=n=>{lit=n};${code}`), {}, async t => {
    await t.wheel(600, 400, 120); await t.sleep(500); const y = await t.eval(() => scrollY); if (y < 60 || y > 240) return `one turn of the wheel moves ${y} px`;
    await t.wheel(600, 400, 700); await t.sleep(300); return await t.eval(() => lit) !== 1 ? 'the current section is no longer marked' : null;
  }),
};
test('examples: the first version shows the problem, the second does not', { skip, timeout: 60000 }, async () => {
  assert.deepEqual(Object.keys(snippets).sort(), Object.keys(EXAMPLES).sort());
  await Promise.all(Object.entries(EXAMPLES).map(async ([id, check]) => { assert.ok(await check(snippets[id].before), `${id}: the problem does not show`); assert.equal(await check(snippets[id].after), null, id); }));
});
