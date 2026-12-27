// Test of the page checker (lab/checker). No test here calls a model. CI also runs the whole gate: npm run checker -- gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASES, DECOYS, texts } from '../lab/checker/cases.mjs';
import * as second from '../lab/checker/cases-2.mjs';
import { HINT, SIDES, checkerRequests, formatChecker, formatModel, runChecker, scoreChecker, scoreModel } from '../lab/checker/run.mjs';
import { SCREENS, unreadable } from '../lab/checker/see.mjs';
import { openPage } from '../lab/repair/page.mjs';
import { launchBrowser } from '../lab/harness/index.mjs';

test('pages: two sets with 8 of each fault, decoys, and the only difference from the clean twin is the fault', () => {
  for (const set of [CASES, second.CASES]) assert.deepEqual(['cut', 'covered', 'pale'].map(k => set.filter(c => c.kind === k).length), [8, 8, 8]);
  assert.deepEqual([DECOYS.length, second.DECOYS.length], [12, 16]);
  assert.equal(new Set([CASES, DECOYS, second.CASES, second.DECOYS].flat().map(c => c.id)).size, 76);
  for (const c of [...CASES, ...second.CASES]) {
    assert.notEqual(c.page, c.clean); assert.deepEqual(texts(c.page), texts(c.clean), c.id); assert.ok(texts(c.clean).some(t => t.includes(c.target)), c.id);
    assert.ok(![c.page, c.clean].some(h => /\[\[|\|\||\]\]|fault|broken|test/i.test(h)), `${c.id}: the page gives the answer away`);
  }
});

test('requests: the sides get the same page; one adds a sentence, one adds the report', () => {
  const reports = Object.fromEntries(CASES.map(c => [c.id, `report on ${c.id}`])), r = checkerRequests(CASES, reports, { model: 'm' });
  assert.equal(r.length, 24 * 3 * 3); assert.equal(new Set(r.map(x => x.custom_id)).size, r.length);
  for (let i = 0; i < r.length; i += 3) {
    const [plain, hint, report] = r.slice(i, i + 3).map(x => ({ system: x.params.system[0].text, user: x.params.messages[0].content }));
    assert.equal(hint.system, `${plain.system}\n${HINT}`); assert.equal(hint.user, plain.user); assert.equal(report.system, plain.system);
    assert.ok(report.user.startsWith(plain.user) && report.user.includes('report on ')); assert.ok(!/cut off|covered|report/.test(plain.system + plain.user.split('```')[0]));
  }
  assert.throws(() => checkerRequests(CASES, {}, { model: 'm' }), /No report/);
});

test('score of the checker: an alarm that the clean twin also has does not count, and a decoy with an alarm is a false one', () => {
  const none = { faults: {}, found: {} }, cut = { faults: { 'text-cut-off': {} }, found: {} }, pale = { faults: {}, found: { 'low-contrast-text': {}, 'off-scale-spacing': {} } };
  const right = c => c.kind === 'pale' ? pale : cut, all = Object.fromEntries([...CASES.flatMap(c => [[c.id, right(c)], [`${c.id} clean`, none]]), ...DECOYS.map(d => [d.id, none])]);
  assert.match(formatChecker(scoreChecker(CASES, DECOYS, all)), /24 of 24 hidden faults found\. False alarm on 0 of 36/);
  const some = scoreChecker(CASES, DECOYS, { ...all, 'card-floor clean': cut, 'pale-note': cut, dots: pale });
  assert.deepEqual(some.rows.filter(r => !r.found).map(r => r.id), ['card-floor', 'pale-note']); assert.deepEqual(some.quiet.filter(q => q.alarms.length).map(q => q.id), ['card-floor clean', 'dots']);
  assert.throws(() => scoreChecker(CASES, DECOYS, {}), /No result/);
});

test('score with a model: question 2 only after a yes to question 1', () => {
  const run = (...n) => scoreModel(CASES, Object.fromEntries(CASES.flatMap((c, i) => [1, 2, 3].flatMap(a => SIDES.map((side, k) => { const pass = i < n[k]; return [`${c.id}-${a}.${side}`, { pass, fixed: pass, kept: true }]; })))));
  assert.deepEqual([run(4, 10, 20), run(4, 17, 20), run(4, 24, 12), run(4, 0, 6), run(12, 0, 4)].map(s => s.verdict), ['report', 'either', 'hint', 'not shown', 'worse']);
  assert.match(formatModel(run(4, 17, 20)), /does not show that it does more/);
});

test('reading from pictures: finds each kind of fault, and nothing on the clean twin', { timeout: 60000 }, async () => {
  const b = await launchBrowser();
  try {
    for (const [id, why] of [['card-floor', /% shows/], ['long-title', /off the screen/], ['two-captions', /lies on/], ['pale-note', /is pale, 2/]]) {
      const c = CASES.find(x => x.id === id);
      for (const html of [c.page, c.clean]) { const t = await openPage(b, html, SCREENS[0]); try { const r = await unreadable(t, texts(c.clean)); if (html === c.page) assert.match(r, why, id); else assert.equal(r, null, id); } finally { await t.close(); } }
    }
  } finally { await b.close(); }
});

test('the shipped script runs on a page, and its text names no folder of this computer', { timeout: 60000 }, async () => {
  const { a } = await runChecker({ a: CASES[0].page }, { json: false });
  assert.match(a, /Checked page\.html/); assert.doesNotMatch(a, /file:|Users|tmp/i);
});
