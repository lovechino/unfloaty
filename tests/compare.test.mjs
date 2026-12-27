// Blind before/after comparison (lab/compare). No test here calls a model.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRequests, loadPrompts, parseChoice, routingRequests, skillDescriptions } from '../lab/compare/requests.mjs';
import { isolate, writeSheet } from '../lab/compare/sheet.mjs';
import { formatRouting, formatScore, scoreBuilds, scoreRouting, signTest } from '../lab/compare/score.mjs';
import { main, measure, runRequests, saveBuild } from '../lab/compare/cli.mjs';
import { harnessAvailability } from '../lab/harness/index.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'compare-')); after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0; const folder = () => { const d = join(tmp, String(++n)); mkdirSync(join(d, 'outputs'), { recursive: true }); return d; };
const prompts = loadPrompts();
const put = (d, id, side, html = `<!doctype html><p>${id}`) => writeFileSync(join(d, 'outputs', `${id}.${side}.html`), html);

test('prompts: unique, both kinds, and fresh (no wording taken from the skills)', () => {
  const list = [...prompts.builds, ...prompts.routing];
  assert.equal(new Set(list.map(p => p.id)).size, list.length);
  assert.equal(new Set(list.map(p => p.prompt)).size, list.length);
  assert.deepEqual(['game', 'page'].map(k => prompts.builds.filter(b => b.kind === k).length), [8, 8]);
  assert.deepEqual([...new Set(prompts.routing.map(r => r.expect))].sort(), ['none', 'unfloaty', 'uxvocab']);
  const quotes = Object.values(skillDescriptions()).flatMap(d => [...d.matchAll(/"([^"]+)"/g)].map(m => m[1].toLowerCase()));
  for (const s of ['unfloaty', 'uxvocab']) for (const t of JSON.parse(readFileSync(new URL(`../skills/${s}/assets/glossary.json`, import.meta.url), 'utf8')).terms) quotes.push(...[...t.triggers.vi, ...t.triggers.en].map(x => x.toLowerCase()).filter(x => x.split(' ').length > 3));
  for (const p of prompts.routing) for (const q of quotes) assert.ok(!p.prompt.toLowerCase().includes(q), `${p.id} repeats "${q}" from the skill`);
});

test('prompt set 2: eight new pages, not used to change a skill, no subject the skill shows as an example', () => {
  const two = loadPrompts('2'), dir = new URL('../skills/uxvocab/', import.meta.url);
  assert.equal(two.used_to_tune, false); assert.equal(two.builds.length, 8);
  assert.ok(two.builds.every(b => b.kind === 'page' && !prompts.builds.some(x => x.id === b.id || x.prompt === b.prompt)));
  const shown = readdirSync(new URL('references/terms/', dir)).map(f => readFileSync(new URL(`references/terms/${f}`, dir), 'utf8')).join('\n') + readFileSync(new URL('SKILL.md', dir), 'utf8');
  assert.doesNotMatch(shown, /\b(kite|choir|bird|laundry|washing machine|nurse|homestay|milk tea|trà sữa)s?\b/i);
  assert.throws(() => loadPrompts('3'), /Unknown prompt set/);
});

test('sides are balanced for any number of pairs', () => {
  for (const n of [1, 2, 7, 8]) { const d = folder(), builds = prompts.builds.slice(0, n); for (const b of builds) for (const s of ['without', 'with']) put(d, b.id, s); writeSheet(d, builds); const left = Object.values(JSON.parse(readFileSync(join(d, 'key.json'), 'utf8'))).filter(v => v.left === 'with').length; assert.ok(left === Math.floor(n / 2) || left === Math.ceil(n / 2), `${n}: ${left}`); }
});

test('the two requests of a pair differ only in the skill', async () => {
  const reqs = await buildRequests(prompts, { model: 'm' });
  assert.equal(reqs.length, prompts.builds.length * 2);
  for (let i = 0; i < reqs.length; i += 2) {
    const [a, b] = [reqs[i], reqs[i + 1]].map(r => structuredClone(r));
    assert.deepEqual([a.custom_id.split('.')[1], b.custom_id.split('.')[1]], ['without', 'with']);
    const plain = a.params.system[0].text, full = b.params.system[0].text;
    assert.ok(full.startsWith(plain) && /<file path="SKILL\.md">/.test(full) && !/skill|unfloaty|uxvocab/i.test(plain));
    a.params.system = b.params.system = null;
    assert.deepEqual(a.params, b.params);
  }
});

test('sheet: hides which side used the skill, and cannot be reshuffled afterwards', () => {
  const d = folder(), builds = prompts.builds.slice(6, 10);
  for (const b of builds) for (const s of ['without', 'with']) put(d, b.id, s, `<!doctype html><p>${s === 'with' ? 'AAA' : 'BBB'}`);
  writeSheet(d, builds, { phaser: 'x' });
  const key = JSON.parse(readFileSync(join(d, 'key.json'), 'utf8')), served = readdirSync(join(d, 'sheet'));
  assert.equal(served.length, 9);
  assert.ok(!served.some(f => /with|key/.test(f)));
  for (const f of ['index.html']) assert.ok(!/without|"with"|"id"/.test(readFileSync(join(d, 'sheet', f), 'utf8')));
  for (const [p, v] of Object.entries(key)) for (const side of ['left', 'right']) assert.match(readFileSync(join(d, 'sheet', `${p}-${side}.html`), 'utf8'), v[side] === 'with' ? /AAA/ : /BBB/);
  assert.equal(Object.values(key).filter(v => v.left === 'with').length, 2, 'half of the pairs on each side');
  assert.throws(() => writeSheet(d, builds), /already has a sheet/);
});

test('sheet: unfinished runs are refused, an unusable side loses, two unusable sides are left out', () => {
  const d = folder(), [a, b, c] = prompts.builds;
  for (const s of ['without', 'with']) put(d, a.id, s);
  put(d, b.id, 'with');
  assert.throws(() => writeSheet(d, [a, b]), new RegExp(`Not generated yet: ${b.id}`));
  saveBuild(d, `${b.id}.without`, { html: null, status: 'truncated' });
  for (const s of ['without', 'with']) saveBuild(d, `${c.id}.${s}`, { html: null, status: 'refusal' });
  const s = writeSheet(d, [a, b, c]);
  assert.deepEqual([s.pairs, s.forfeits, s.bothFailed], [1, [{ id: b.id, kind: b.kind, winner: 'with' }], [c.id]]);
});

test('results are isolated: no network, engine built in, anything the engine contains stays intact', () => {
  const html = isolate('<!DOCTYPE html><html><head><script src="https://cdn.x/phaser.min.js"></script></head><body>hi</body></html>', "a='$&';b='</script>'");
  assert.match(html, /^<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'/);
  assert.ok(html.includes("<script>a='$&';b='<\\/script>'</script>") && !html.includes('cdn.x'));
});

test('score: the reader decides, by a rule that a small lead does not pass', () => {
  const make = (wins, losses, same = 0) => {
    const key = {}, answers = {}; let i = 0;
    for (const [r, m] of [['with', wins], ['without', losses], ['same', same]]) for (let j = 0; j < m; j++) { const p = `p${++i}`; key[p] = { id: p, kind: i % 2 ? 'game' : 'page', left: i % 3 ? 'with' : 'without', right: i % 3 ? 'without' : 'with' }; answers[p] = { pick: r === 'same' ? r : key[p].left === r ? 'left' : 'right' }; }
    return scoreBuilds(key, answers);
  };
  assert.deepEqual([make(8, 0), make(7, 0, 1), make(6, 0, 2), make(7, 1), make(5, 0, 3)].map(s => s.verdict), ['better', 'better', 'better', 'not shown', 'not shown'], 'eight pairs');
  assert.ok(Math.abs(signTest(13, 3) - 0.0213) < 1e-3 && Math.abs(signTest(12, 4) - 0.0768) < 1e-3 && signTest(0, 0) === 1 && signTest(8, 8) === 1);
  assert.deepEqual([make(13, 3), make(12, 4), make(3, 13), make(0, 0, 16)].map(s => s.verdict), ['better', 'not shown', 'worse', 'not shown']);
  const s = make(13, 3); assert.deepEqual(s.total, { with: 13, without: 3, same: 0, unanswered: 0 });
  // Games lose while pages win big: not a win overall.
  const key = {}, answers = {}; for (let i = 0; i < 24; i++) { key[i] = { id: `${i}`, kind: i < 3 ? 'game' : 'page', left: 'with', right: 'without' }; answers[i] = { pick: i < 2 ? 'right' : 'left' }; }
  assert.equal(scoreBuilds(key, answers).verdict, 'not shown');
  assert.equal(scoreBuilds(key, {}).verdict, 'incomplete');
  assert.throws(() => scoreBuilds(key, { 0: { pick: 'with' } }), /unknown answer/);
  const text = formatScore(s, { x: { without: '9 design signs', with: '0 design signs' } });
  assert.ok(text.indexOf('Is the result better?') < text.indexOf('Was the skill followed'));
});

test('skill selection: misses, wrong skill and unwanted loads are counted apart', () => {
  const list = [['a', 'unfloaty'], ['b', 'unfloaty'], ['c', 'uxvocab'], ['d', 'none'], ['e', 'none'], ['f', 'uxvocab'], ['g', 'none'], ['h', 'none']].map(([id, expect]) => ({ id, expect, prompt: `ask ${id}` }));
  const c = scoreRouting(list, { a: ['unfloaty'], b: [], c: ['unfloaty'], d: ['uxvocab'], e: ['code-review'], f: ['uxvocab', 'unfloaty'], g: null });
  assert.deepEqual(c, { right: ['a', 'e'], missed: ['b'], wrong: ['c'], extra: ['f'], unwanted: ['d'], unusable: ['g'], pending: ['h'] });
  assert.match(formatRouting(list, c), /not loaded when it should be: 1 of 8\n {4}- ask b/);
  assert.deepEqual(['x {"skills": ["a"]} y', '{"skills":[]}', 'none', '{"skills":[1]}', undefined].map(parseChoice), [['a'], [], null, null, null]);
  const r = routingRequests(prompts, { model: 'm' });
  assert.ok(r.every(x => x.params.system[0].text === r[0].params.system[0].text && /- pdf-tools:/.test(x.params.system[0].text)));
});

test('running: stops before spending too much, saves as it goes, continues, and refuses to mix versions', async () => {
  const dir = folder(), sent = [], price = { input: 1, output: 1 };
  const reply = text => ({ type: 'succeeded', message: { content: [{ type: 'text', text }], stop_reason: 'end_turn', usage: { cost_usd: 0.01 } } });
  const client = broken => ({ async *results(_, todo) { for (const r of todo) { sent.push(r.custom_id); yield { custom_id: r.custom_id, result: r.custom_id === broken ? { type: 'errored', error: { error: { type: 'x', message: 'down' } } } : reply('```html\n<p>ok\n```') }; } } });
  const requests = ['a.without', 'a.with'].map(id => ({ custom_id: id, params: { model: 'm', max_tokens: 1000, system: [{ text: 's' }], messages: [] } }));
  const go = (o = {}) => runRequests({ name: 'build', requests, dir, client: client(), price, maxUsd: 1, onResult: (id, x) => saveBuild(dir, id, x), ...o });
  await assert.rejects(go({ maxUsd: 0.001 }), /Nothing was sent/); assert.equal(sent.length, 0);
  assert.deepEqual(await go({ client: client('a.with') }), { sent: 2, failed: 1, cost: 0.01 });
  assert.deepEqual([existsSync(join(dir, 'outputs/a.without.html')), readdirSync(join(dir, 'outputs')).length], [true, 1], 'an API error is not a result');
  assert.deepEqual(await go(), { sent: 1, failed: 0, cost: 0.02 });
  await assert.rejects(go({ requests: [...requests, { ...requests[0], custom_id: 'b.with' }] }), /use a new folder/);
});

test('without --run the command sends nothing and needs no key', async () => {
  const out = [], real = globalThis.fetch, called = [];
  globalThis.fetch = async (u, o) => { called.push(o?.method ?? 'GET'); throw new Error('offline'); };
  try { await main(['build', '--out', folder(), '--only', 'g-mole'], {}, t => out.push(t)); } finally { globalThis.fetch = real; }
  assert.match(out[0], /^Dry run: 2 requests .*Nothing was sent.*unknown/); assert.ok(!called.includes('POST'));
  await assert.rejects(main(['build', '--out', folder(), '--only', 'nope'], {}), /Unknown prompt: nope/);
});

const avail = harnessAvailability();
test('measuring: counts design signs and tells a running game from a broken one', { skip: !avail.ok && !process.env.CI && avail.reason }, async () => {
  const d = folder(), game = body => `<!doctype html><body><script src="phaser.min.js"></script><script>class M extends Phaser.Scene{constructor(){super('main')}create(){this.player=this.physics.add.sprite(9,9,'__DEFAULT')}update(){${body}}}window.__game=new Phaser.Game({type:Phaser.AUTO,width:960,height:600,physics:{default:'arcade'},scene:M})</script>`;
  put(d, 'g-mole', 'without', game('this.nope.x()')); put(d, 'g-mole', 'with', game(''));
  const page = f => readFileSync(new URL(`fixtures/checker/${f}.html`, import.meta.url), 'utf8');
  put(d, 'p-pho', 'without', page('generic')); put(d, 'p-pho', 'with', page('considered'));
  assert.deepEqual(await measure(d, prompts.builds.filter(b => ['g-mole', 'p-pho'].includes(b.id)), 1), { 'g-mole': { without: 'script error', with: 'runs' }, 'p-pho': { without: '19 design signs', with: '0 design signs' } });
});
