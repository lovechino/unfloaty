// The final motion test (lab/repair, --set motion-final). Nothing here calls a model, and nothing prints the text of the skill: only file names and sizes are compared.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CASES as FIRST } from '../lab/repair/cases.mjs';
import { CASES as SECOND } from '../lab/repair/cases-2.mjs';
import { CASES as THIRD } from '../lab/repair/cases-3.mjs';
import { CASES as PILOT } from '../lab/repair/cases-motion.mjs';
import { CASES } from '../lab/repair/cases-motion-final.mjs';
import { LIMITS } from '../lab/repair/motion-final-checks.mjs';
import { FINAL_SIDES, SENTENCE, repairRequests, scoreFinal, skillTexts } from '../lab/repair/run.mjs';
import { sideEffects } from '../lab/repair/page.mjs';
import { gate } from '../lab/repair/grade.mjs';
import { main } from '../lab/repair/cli.mjs';
import { findBrowser, launchBrowser } from '../lab/harness/index.mjs';

const TOPICS = { 'layout-animation': 7, 'pause-control': 6, stagger: 6, 'view-transition': 7, 'scroll-hijacking': 6 };

test('32 new pages on five topics, half English and half Vietnamese', () => {
  const count = f => CASES.reduce((n, c) => ({ ...n, [f(c)]: (n[f(c)] ?? 0) + 1 }), {});
  assert.deepEqual(count(c => c.term), TOPICS); assert.deepEqual(count(c => /<html lang="(..)"/.exec(c.page)[1]), { en: 16, vi: 16 });
  const old = [...FIRST, ...SECOND, ...THIRD, ...PILOT], title = c => /<title>(.*)<\/title>/.exec(c.page)[1];
  for (const f of [c => c.id, c => c.complaint, title]) { const seen = new Set(old.map(f)); assert.equal(new Set(CASES.map(f)).size, 32); assert.deepEqual(CASES.map(f).filter(x => seen.has(x)), []); }
});

test('complaints and pages do not name the technique, and every repair changes something', () => {
  for (const c of CASES) {
    assert.ok(c.strict && Object.keys(c.also).length >= 1 && Object.keys(c.bad).length >= 2 && Object.keys(c.overdone).length >= 3, c.id);
    for (const word of [c.term, c.term.replaceAll('-', ' '), 'animat', 'transition', 'stagger', 'fade', 'pause', 'autoplay', 'carousel', 'hijack', 'scroll', 'flip', 'hiệu ứng', 'chuyển động', 'chuyển cảnh', 'tạm dừng', 'cuộn']) assert.ok(!c.complaint.toLowerCase().includes(word), `${c.id}: "${word}" in the complaint`);
    assert.ok(!/problem|broken on purpose|test|janky|hijack|stagger|\/\*|<!--/i.test(c.page), `${c.id}: the page gives the answer away`);
    const repairs = [c.good, ...Object.values(c.also), ...Object.values(c.bad)].map(f => f(c.page)); assert.equal(new Set([c.page, ...repairs]).size, repairs.length + 1, `${c.id}: two repairs are the same, or one changes nothing`);
  }
});

test('three sides: nothing, the one sentence, and the draft skill by its name', async () => {
  const r = await repairRequests(CASES, { model: 'm', sides: FINAL_SIDES, skill: 'uxmotion' }); assert.equal(r.length, 288); assert.equal(new Set(r.map(x => x.custom_id)).size, 288);
  const parts = skillTexts('uxmotion'), names = parts.map(p => p.file);
  assert.equal(names[0], 'SKILL.md'); for (const t of Object.keys(TOPICS)) assert.ok(names.includes(`references/terms/${t}.md`), t);
  assert.equal(names.filter(n => n.startsWith('references/terms/')).length, 5); assert.ok(parts.every(p => p.text.length > 100)); assert.ok(!names.some(n => /scripts\/|glossary|LICENSE|ATTRIBUTION/.test(n)));
  const size = parts.reduce((n, p) => n + p.text.length, 0);
  for (let i = 0; i < r.length; i += 3) {
    const [plain, one, full] = [0, 1, 2].map(k => r[i + k].params.system[0].text);
    assert.ok([1, 2].every(k => JSON.stringify(r[i].params.messages) === JSON.stringify(r[i + k].params.messages)), r[i].custom_id);
    assert.ok(one === `${plain}\n${SENTENCE}`, 'the sentence side'); assert.ok(full.startsWith(plain) && full.length > plain.length + size && full.length < plain.length + size + 1500, 'the skill side');
    assert.deepEqual([...full.matchAll(/^<file path="(.+)">$/gm)].map(m => m[1]), names);
  }
  assert.throws(() => skillTexts('no-such-skill'), /Unknown skill/);
});

test('the rule is the one of the first final test: question 2 only after a yes to question 1', () => {
  const run = (none, sentence, skill) => scoreFinal(CASES, Object.fromEntries(CASES.flatMap((c, i) => [1, 2, 3].flatMap(a => [['without', none], ['sentence', sentence], ['with', skill]].map(([side, n]) => { const pass = i < n; return [`${c.id}-${a}.${side}`, { pass, fixed: pass, kept: true }]; }))))).verdict;
  assert.deepEqual([run(5, 12, 20), run(5, 18, 20), run(5, 28, 20), run(5, 0, 10), run(20, 0, 5)], ['skill', 'either', 'sentence', 'not shown', 'worse']);
});

test('a shade nobody can see is not a new look here, and still is one in the older sets', () => {
  const at = background => ({ all: 'one', pictures: 0, texts: [{ text: 'one', color: 'rgb(0, 0, 0)', background, font: 'a', size: 16, weight: '400', align: 'left', spacing: 'normal', slant: 'normal', box: '0' }] }), a = at('rgb(240, 240, 240)');
  assert.deepEqual(sideEffects(a, at('rgb(242, 239, 243)'), [], true, 3), []);
  for (const [b, shade] of [['rgb(242, 239, 243)', 0], ['rgb(244, 240, 240)', 3], ['rgba(240, 240, 240, 0.5)', 3]]) assert.match(sideEffects(a, at(b), [], true, shade)[0], /new look/);
});

test('the README states the limits that the checks use, the rule and the lock', () => {
  const md = readFileSync(new URL('../lab/repair/README.md', import.meta.url), 'utf8'), part = md.slice(md.indexOf('## The final motion test'), md.indexOf('## Why the checks can be trusted'));
  for (const s of [`${LIMITS.blank} ms`, `${LIMITS.trickle} ms`, `${LIMITS.settle} ms`, `${LIMITS.notch[0]} to ${LIMITS.notch[1]} px`, `${LIMITS.key[0]} to ${LIMITS.key[1]} px`, `${LIMITS.drift} px`, `${LIMITS.shift} ms`, `${LIMITS.hop * 100}%`, `${LIMITS.empty * 100}%`, `${LIMITS.still * 5 / 1000} seconds`, 'under 5%', 'locked']) assert.ok(part.includes(s), s);
});

test('a dry run writes 288 requests and sends nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'repair-')), out = [], real = globalThis.fetch, methods = [];
  globalThis.fetch = async (u, o) => { methods.push(o?.method ?? 'GET'); throw new Error('offline'); };
  try { await main(['build', '--set', 'motion-final', '--out', dir], {}, t => out.push(t)); await assert.rejects(main(['build', '--set', 'motion-final', '--out', dir, '--run'], {}), /--max-usd/); } finally { globalThis.fetch = real; rmSync(dir, { recursive: true, force: true }); }
  assert.match(out[0], /^Dry run: 288 requests .*Nothing was sent/); assert.ok(!methods.includes('POST'));
});

const skip = !process.env.CI && !findBrowser() ? 'no browser' : false;
let browser; before(async () => { if (!skip) browser = await launchBrowser(); }); after(() => browser?.close());
test('one page of each kind of check, in the browser', { skip, timeout: 240000 }, async () => {
  const all = await gate(browser, CASES.filter(c => ['quilt-patches', 'dance-steps', 'sweet-soup', 'glacier-diary', 'rice-terraces'].includes(c.id)), 3);
  assert.deepEqual(all.filter(r => !r.ok).map(r => `${r.id}: ${r.name}: ${r.problem}`), []); assert.ok(all.length >= 35);
});
