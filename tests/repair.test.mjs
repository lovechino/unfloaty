// Repair test for uxvocab (lab/repair). No test here calls a model. CI also runs the whole gate: npm run repair -- gate.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CASES } from '../lab/repair/cases.mjs';
import { CASES as SECOND } from '../lab/repair/cases-2.mjs';
import { CASES as FINAL } from '../lab/repair/cases-3.mjs';
import { CASES as MOTION } from '../lab/repair/cases-motion.mjs';
import { FINAL_SIDES, PILOT_SIDES, SENTENCE, formatFinal, formatPilot, formatRepairs, repairRequests, scoreFinal, scorePilot, scoreRepairs } from '../lab/repair/run.mjs';
import { sideEffects } from '../lab/repair/page.mjs';
import { gate } from '../lab/repair/grade.mjs';
import { main } from '../lab/repair/cli.mjs';
import { findBrowser, launchBrowser } from '../lab/harness/index.mjs';

const glossary = JSON.parse(readFileSync(new URL('../skills/uxvocab/assets/glossary.json', import.meta.url), 'utf8'));

test('cases: 16, 16 and 32, and complaints that name no term and repeat nothing from the skill', () => {
  const both = [...CASES, ...SECOND, ...FINAL];
  assert.deepEqual([CASES.length, SECOND.length, FINAL.length, new Set(CASES.map(c => c.term)).size], [16, 16, 32, 16]);
  for (const k of ['id', 'complaint']) assert.equal(new Set(both.map(c => c[k])).size, 64, k);
  assert.ok([...SECOND, ...FINAL].every(c => c.strict && Object.keys(c.overdone).length >= 2));
  const known = [...glossary.terms.flatMap(t => [t.term, t.id.replaceAll('-', ' '), ...t.triggers.en, ...t.triggers.vi])].filter(x => typeof x === 'string' && x.length > 3).map(x => x.toLowerCase());
  for (const c of both) {
    assert.ok(glossary.terms.some(t => t.id === c.term), c.term);
    assert.ok(Object.keys(c.bad).length >= 2, c.id);
    for (const k of known) assert.ok(!c.complaint.toLowerCase().includes(k), `${c.id} repeats "${k}"`);
    assert.ok(!c.page.replaceAll('letter-spacing:', '').includes(c.term) && !/problem|broken on purpose|test/i.test(c.page), `${c.id}: the page gives the answer away`);
  }
});

test('requests: both sides get the same page and complaint; only the skill differs', async () => {
  const r = await repairRequests(CASES, { model: 'm' });
  assert.equal(r.length, 96); assert.equal(new Set(r.map(x => x.custom_id)).size, 96);
  for (let i = 0; i < r.length; i += 2) {
    assert.deepEqual(r[i].params.messages, r[i + 1].params.messages);
    const [plain, full] = [r[i], r[i + 1]].map(x => x.params.system[0].text);
    assert.ok(full.startsWith(plain) && !/skill|uxvocab/i.test(plain));
    for (const t of glossary.terms) assert.ok(full.includes(`references/terms/${t.id}.md">`), t.id);
  }
});

test('score: counts cases, needs p < 5%, and says when there was no room to improve', () => {
  const run = f => scoreRepairs(CASES, Object.fromEntries(CASES.flatMap((c, i) => [1, 2, 3].flatMap(a => ['without', 'with'].map(side => { const pass = f(i, a, side); return [`${c.id}-${a}.${side}`, { pass, fixed: pass, kept: true }]; })))));
  const lead = n => run((i, a, side) => side === 'with' ? i < n : false);
  assert.deepEqual([lead(6).verdict, lead(5).verdict, run((i, a, side) => side === 'without' && i < 6).verdict], ['better', 'not shown', 'worse']);
  const easy = run(() => true); assert.deepEqual([easy.verdict, easy.tooEasy], ['not shown', true]); assert.match(formatRepairs(easy), /little room/);
  assert.throws(() => scoreRepairs(CASES, {}), /No grade/);
});

test('final test: a third side with one sentence, and question 2 only after a yes to question 1', async () => {
  const r = await repairRequests(FINAL, { model: 'm', sides: FINAL_SIDES }), [plain, one, full] = r.slice(0, 3).map(x => x.params.system[0].text);
  assert.equal(r.length, 288); assert.equal(one, `${plain}\n${SENTENCE}`); assert.ok(full.startsWith(plain) && !full.startsWith(one));
  for (let i = 0; i < r.length; i += 3) assert.ok([1, 2].every(k => JSON.stringify(r[i].params.messages) === JSON.stringify(r[i + k].params.messages)));
  const run = (none, sentence, skill) => scoreFinal(FINAL, Object.fromEntries(FINAL.flatMap((c, i) => [1, 2, 3].flatMap(a => [['without', none], ['sentence', sentence], ['with', skill]].map(([side, n]) => { const pass = i < n; return [`${c.id}-${a}.${side}`, { pass, fixed: pass, kept: true }]; })))));
  assert.deepEqual([run(5, 12, 20), run(5, 18, 20), run(5, 28, 20), run(5, 0, 8), run(20, 0, 5)].map(x => x.verdict), ['skill', 'either', 'sentence', 'not shown', 'worse']);
  assert.match(formatFinal(run(5, 18, 20)), /does not show that it does more than one sentence/);
});

test('motion pilot: 24 pages on 13 topics, and nothing in them names the technique', () => {
  assert.deepEqual([MOTION.length, new Set(MOTION.map(c => c.term)).size, new Set([...CASES, ...SECOND, ...FINAL, ...MOTION].map(c => c.id)).size], [24, 13, 88]);
  for (const c of MOTION) {
    assert.ok(c.strict && Object.keys(c.bad).length >= 2 && Object.keys(c.overdone).length >= 2, c.id);
    for (const word of [c.term, c.term.replaceAll('-', ' '), 'easing', 'stagger', 'transition', 'animation', 'duration', 'snap-', 'hijack', 'compositor']) assert.ok(!c.complaint.toLowerCase().includes(word), `${c.id}: "${word}" in the complaint`);
    assert.ok(!/problem|broken on purpose|test|slow|janky/i.test(c.page), `${c.id}: the page gives the answer away`);
    for (const repair of [c.good, ...Object.values(c.also ?? {}), ...Object.values(c.bad)]) assert.notEqual(repair(c.page), c.page, `${c.id}: a repair changes nothing`);
  }
});

test('motion pilot: two sides without any skill, and the sentence side alone decides', async () => {
  const r = await repairRequests(MOTION, { model: 'm', sides: PILOT_SIDES }); assert.equal(r.length, 144);
  for (let i = 0; i < r.length; i += 2) { assert.deepEqual(r[i].params.messages, r[i + 1].params.messages); assert.equal(r[i + 1].params.system[0].text, `${r[i].params.system[0].text}\n${SENTENCE}`); }
  assert.ok(!JSON.stringify(r).includes('<skill>'));
  const run = f => scorePilot(MOTION, Object.fromEntries(MOTION.flatMap(c => [1, 2, 3].flatMap(a => PILOT_SIDES.map(side => { const pass = f(c.term, a, side); return [`${c.id}-${a}.${side}`, { pass, fixed: pass, kept: true }]; })))));
  const hard = run((term, a, side) => side === 'without' || term !== 'easing'), some = run((term, a) => term !== 'easing' && (term !== 'stagger' || a > 1) && term !== 'auto-height');
  assert.equal(hard.room, false); assert.match(formatPilot(hard), /Do not write this skill/); assert.ok(!formatPilot(hard).includes('| yes |'));
  assert.equal(some.room, true); assert.deepEqual(some.topics.filter(t => t.keep).map(t => t.term), ['easing', 'auto-height', 'stagger']);
});

test('side effects: a lost text, a lost picture or a new look counts; what the repair must touch does not', () => {
  const text = (text, o = {}) => ({ text, color: 'red', background: 'white', font: 'a', size: 16, weight: '400', ...o });
  const before = { texts: [text('one'), text('two'), text('three')], pictures: 2 };
  assert.deepEqual(sideEffects(before, before), []);
  assert.match(sideEffects(before, { ...before, texts: before.texts.slice(1) })[0], /text is gone: "one"/);
  assert.match(sideEffects(before, { ...before, pictures: 1 })[0], /1 picture/);
  const recoloured = { ...before, texts: [text('one', { color: 'blue' }), text('two'), text('three')] };
  assert.match(sideEffects(before, recoloured)[0], /new look for 1 of 3/);
  assert.deepEqual(sideEffects(before, recoloured, [[/one/, ['color']]]), []);
});

test('side effects, strict: one new look, one new text or one new box counts; the same words split up do not', () => {
  const text = (text, o = {}) => ({ text, color: 'red', background: 'white', font: 'a', size: 16, weight: '400', align: 'left', spacing: 'normal', slant: 'normal', box: '0', ...o });
  const page = (...texts) => ({ all: texts.map(t => t.text).join(' '), texts, pictures: 0 }), many = Array.from({ length: 20 }, (_, i) => text(`line ${i}`)), before = page(text('big title'), ...many);
  const fx = (after, allow = []) => sideEffects(before, after, allow, true);
  assert.deepEqual(fx(before), []);
  for (const o of [{ color: 'blue' }, { box: '12px' }, { align: 'center' }, { size: 19 }]) assert.match(fx(page(text('big title', o), ...many))[0], /new look for 1 of 21/);
  assert.deepEqual(fx(page(text('big title', { size: 17 }), ...many)), []);
  assert.match(fx(page(text('big title'), ...many, text('a hint')))[0], /text nobody asked for: "a hint"/);
  assert.deepEqual(fx(page(text('big title'), ...many, text('a hint')), [[/hint/, ['new']]]), []);
  assert.deepEqual(fx(page(text('big'), text('title'), ...many)), []);
  assert.match(fx(page(text('big', { size: 11 }), text('title', { size: 11 }), ...many))[0], /new look for 1 of 21/);
});

test('without --run nothing is sent, and --run needs a limit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'repair-')), out = [], real = globalThis.fetch, methods = [];
  globalThis.fetch = async (u, o) => { methods.push(o?.method ?? 'GET'); throw new Error('offline'); };
  try {
    await main(['build', '--set', '2', '--out', dir], {}, t => out.push(t));
    await assert.rejects(main(['build', '--out', dir, '--run'], {}), /--max-usd/);
  } finally { globalThis.fetch = real; rmSync(dir, { recursive: true, force: true }); }
  assert.match(out[0], /^Dry run: 96 requests .*Nothing was sent/); assert.ok(!methods.includes('POST'));
});

const skip = !process.env.CI && !findBrowser() ? 'no browser' : false;
let browser; before(async () => { if (!skip) browser = await launchBrowser(); }); after(() => browser?.close());
test('checks tell a good repair from a plausible bad one, in the browser', { skip, timeout: 120000 }, async () => {
  const quick = ['swim-footer', 'nursery-hours', 'photo-heart'], all = await gate(browser, CASES.filter(c => quick.includes(c.id)), 4);
  assert.deepEqual(all.filter(r => !r.ok).map(r => `${r.id}: ${r.name}: ${r.problem}`), []);
  assert.ok(all.length >= 11);
});
