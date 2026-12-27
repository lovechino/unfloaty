// Blind side-by-side page: pairs in random order, random sides, no hint of which result used the skill.
// The key stays in the run folder, outside the folder the page is served from. Result pages are untrusted: sandboxed, no network.
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SIDES } from './requests.mjs';

const CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data: blob:; worker-src blob:";
// A sandboxed page has no localStorage: reading it throws. Give both sides an empty one so a saved high score is not a crash.
const STORAGE = `<script>for(const k of['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,k,{value:{getItem:i=>m.get(String(i))??null,setItem:(i,v)=>{m.set(String(i),String(v))},removeItem:i=>{m.delete(String(i))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}</script>`;

export function isolate(html, phaser = null) {
  let out = html;
  if (phaser) {
    const code = phaser.replace(/<\/script/gi, '<\\/script');
    let first = true;
    out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["']?[^"'>]*phaser[^>]*>\s*<\/script>/gi, () => { const s = first ? `<script>${code}</script>` : ''; first = false; return s; });
  }
  const fit = phaser ? '<style>html{scrollbar-width:none}body{margin:0}canvas{display:block}</style>' : ''; // a 960 by 600 game fills its frame
  const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">${STORAGE}${fit}`;
  return /^\s*<!doctype[^>]*>/i.test(out) ? out.replace(/^\s*<!doctype[^>]*>/i, m => m + head) : '<!doctype html>' + head + out;
}

export const outputFile = (run, id, side) => join(run, 'outputs', `${id}.${side}.html`);
export const failedFile = (run, id, side) => join(run, 'outputs', `${id}.${side}.failed`);

/** ready: both sides usable. forfeits: one side produced nothing usable. missing: not generated yet. */
export function pairStates(run, builds) {
  const s = { ready: [], forfeits: [], bothFailed: [], missing: [] };
  for (const b of builds) {
    const ok = SIDES.filter(x => existsSync(outputFile(run, b.id, x))), bad = SIDES.filter(x => !ok.includes(x) && existsSync(failedFile(run, b.id, x)));
    if (ok.length + bad.length < 2) s.missing.push(b.id);
    else if (ok.length === 2) s.ready.push(b);
    else if (ok.length === 1) s.forfeits.push({ id: b.id, kind: b.kind, winner: ok[0] });
    else s.bothFailed.push(b.id);
  }
  return s;
}

export function writeSheet(run, builds, { phaser, random = randomInt } = {}) {
  const st = pairStates(run, builds);
  if (st.missing.length) throw new Error(`Not generated yet: ${st.missing.join(', ')}. Run "build --run" again, or put the files in ${join(run, 'outputs')}.`);
  if (!st.ready.length) throw new Error('No pair has two usable results.');
  if (existsSync(join(run, 'key.json'))) throw new Error('This run already has a sheet. Making a new one would shuffle the sides again and make saved answers wrong; use a new run folder.');
  const order = [...st.ready];
  for (let i = order.length - 1; i > 0; i--) { const j = random(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const dir = join(run, 'sheet');
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  // The skill is on the left in half of the pairs, so a habit of picking one side cannot decide the result. An odd pair is a coin toss.
  const flips = order.map((_, i) => i < Math.floor(order.length / 2) || (i === order.length - 1 && order.length % 2 === 1 && random(2) === 1));
  for (let i = flips.length - 1; i > 0; i--) { const j = random(i + 1); [flips[i], flips[j]] = [flips[j], flips[i]]; }
  const key = {}, pairs = [];
  order.forEach((b, i) => {
    const n = `p${String(i + 1).padStart(2, '0')}`, flip = flips[i];
    key[n] = { id: b.id, kind: b.kind, left: flip ? 'with' : 'without', right: flip ? 'without' : 'with' };
    for (const pos of ['left', 'right']) writeFileSync(join(dir, `${n}-${pos}.html`), isolate(readFileSync(outputFile(run, b.id, key[n][pos]), 'utf8'), b.kind === 'game' ? phaser : null));
    pairs.push({ n, kind: b.kind, prompt: b.prompt });
  });
  writeFileSync(join(run, 'key.json'), JSON.stringify(key, null, 2) + '\n');
  writeFileSync(join(dir, 'index.html'), page(pairs));
  return { file: join(dir, 'index.html'), pairs: pairs.length, ...st };
}

const page = pairs => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Which one is better?</title><style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,"Segoe UI",sans-serif;background:#e9ece6;color:#1d2620}header,footer{padding:16px 24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
h1{font-size:20px;margin:0}#prompt{flex:1 1 400px;margin:0;max-width:80ch}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:0 24px}
.frame{position:relative;overflow:hidden;background:#fff;border:1px solid #9aa79c;aspect-ratio:var(--w)/var(--h)}iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;width:calc(var(--w)*1px);height:calc(var(--h)*1px)}
.side{display:flex;justify-content:space-between;align-items:center;padding:8px 0}button{font:inherit;padding:10px 18px;border:1px solid #1d2620;background:#fff;color:#1d2620;border-radius:4px;cursor:pointer}
button:hover{background:#d8dfd6}button:focus-visible,textarea:focus-visible{outline:3px solid #b4531a;outline-offset:2px}button[aria-pressed=true]{background:#1d2620;color:#fff}section{padding:0 24px 32px}#copy{font:inherit;width:100%;padding:10px;margin-top:8px}textarea{font:inherit;flex:1 1 300px;min-height:48px;padding:8px}
</style></head><body><header><h1 id="where"></h1><p id="prompt"></p></header>
<div class="pair"><div><div class="side"><b>Left</b><button data-again="left">Restart left</button></div><div class="frame"><iframe id="left" title="Left result" sandbox="allow-scripts"></iframe></div></div>
<div><div class="side"><b>Right</b><button data-again="right">Restart right</button></div><div class="frame"><iframe id="right" title="Right result" sandbox="allow-scripts"></iframe></div></div></div>
<footer><button data-pick="left">Left is better</button><button data-pick="same">About the same</button><button data-pick="right">Right is better</button><textarea id="why" aria-label="Why (optional)" placeholder="Why? (optional)"></textarea>
<button id="back">Previous</button><button id="next">Next</button><button id="save">Save answers</button><span id="status" role="status"></span></footer>
<section><label for="copy"><b>Your picks as text.</b> If "Save answers" does nothing, copy this line instead.</label><input id="copy" readonly></section>
<script>
const pairs=${JSON.stringify(pairs).replaceAll('<', '\\u003c')},store='compare-answers-'+pairs.map(p=>p.prompt.length).join('-');
let answers={},i=0;try{answers=JSON.parse(localStorage.getItem(store))||{}}catch{}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const keep=()=>{try{localStorage.setItem(store,JSON.stringify(answers))}catch{}marks()};
const load=side=>{$('#'+side).src=pairs[i].n+'-'+side+'.html'};
function marks(){$('#copy').value=pairs.map((p,n)=>(n+1)+' '+((answers[p.n]||{}).pick||'none')).join(', ');const a=answers[pairs[i].n]||{};all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pick===a.pick));const done=pairs.filter(p=>answers[p.n]&&answers[p.n].pick).length;$('#status').textContent=done+' of '+pairs.length+' answered'}
function fit(){all('.frame').forEach(f=>{f.firstElementChild.style.transform='scale('+f.clientWidth/getComputedStyle(f).getPropertyValue('--w')+')'})}
function show(){const p=pairs[i];$('#where').textContent='Pair '+(i+1)+' of '+pairs.length;$('#prompt').textContent='Asked for: '+p.prompt+(p.kind==='game'?' (Click a game to play it: arrows move, Up or Space jumps, X acts.)':'');
document.body.style.setProperty('--w',p.kind==='game'?960:1280);document.body.style.setProperty('--h',p.kind==='game'?600:900);$('#why').value=(answers[p.n]||{}).why||'';load('left');load('right');fit();marks();$('#back').disabled=i===0;$('#next').disabled=i===pairs.length-1}
all('[data-again]').forEach(b=>b.onclick=()=>{load(b.dataset.again);$('#'+b.dataset.again).focus()});
all('[data-pick]').forEach(b=>b.onclick=()=>{answers[pairs[i].n]={...answers[pairs[i].n],pick:b.dataset.pick};keep()});
$('#why').oninput=e=>{answers[pairs[i].n]={...answers[pairs[i].n],why:e.target.value};keep()};
$('#back').onclick=()=>{i--;show()};$('#next').onclick=()=>{i++;show()};$('#copy').onclick=e=>e.target.select();addEventListener('resize',fit);
$('#save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(answers,null,2)],{type:'application/json'}));a.download='answers.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
show();
</script></body></html>
`;
