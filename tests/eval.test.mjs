// Test khung eval runner M3 bằng dữ liệu giả: không gọi API thật, không mở trình duyệt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../lab/core/db.mjs';
import { loadEvalCases } from '../lab/eval/dataset.mjs';
import { loadContractBlocks, loadPack, buildParams, promptVersion, assertVariant } from '../lab/eval/prompts.mjs';
import { createBatchClient, waitForBatch, API_VERSION } from '../lab/eval/batch.mjs';
import { extractResult, firstHtmlBlock } from '../lab/eval/extract.mjs';
import { createHarnessGrader, summarize } from '../lab/eval/grade.mjs';
import { perCaseRates, pairedBootstrap, byGroup, verdict } from '../lab/eval/stats.mjs';
import { runAB, loadRunResults } from '../lab/eval/run.mjs';
import { analyze, formatReport } from '../lab/eval/report.mjs';
import { main as evalMain, assertFinalTestOnce } from '../lab/eval/cli.mjs';
import { costFromUsage } from '../lab/eval/cost.mjs';

const MODEL = 'claude-sonnet-5-5';

/** Dataset giả: case implement accepted (2 case), một case clarify, một case chỉ có bản rejected. */
function fakeDataset() {
  const root = mkdtempSync(join(tmpdir(), 'coyote-eval-ds-'));
  const write = (id, v, json, files = true) => {
    const dir = join(root, id, `v${v}`);
    mkdirSync(join(dir, 'starter'), { recursive: true });
    writeFileSync(join(dir, 'case.json'), JSON.stringify({ id, version: v, ...json }));
    if (files) {
      writeFileSync(join(dir, 'starter', 'game.html'), `<html>starter ${id}</html>`);
      writeFileSync(join(dir, 'test.mjs'), 'export const scenarios = {};');
    }
  };
  write('alpha-jump', 1, { kind: 'implement', status: 'rejected', term_ids: ['coyote-time'], prompt_vague: 'cũ', prompt_termed: 'cũ' });
  write('alpha-jump', 2, { kind: 'implement', status: 'accepted', term_ids: ['coyote-time'], prompt_vague: 'rơi khỏi mép bấm nhảy không ăn', prompt_termed: 'thêm coyote time 6 khung' });
  write('beta-hit', 1, { kind: 'implement', status: 'accepted', term_ids: ['hitstop'], prompt_vague: 'đánh trúng mà không thấy lực', prompt_termed: 'thêm hitstop 4 khung' });
  write('gamma-feel', 1, { kind: 'clarify', status: 'accepted', term_ids: ['game-feel'], prompt_vague: 'chơi chán', prompt_termed: 'x' }, false);
  write('delta-old', 1, { kind: 'implement', status: 'rejected', term_ids: ['knockback'], prompt_vague: 'x', prompt_termed: 'y' });
  return root;
}

const okMessage = (html, usage = { input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 2000, cache_creation_input_tokens: 0 }) => ({
  type: 'succeeded',
  message: { stop_reason: 'end_turn', usage, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: `Done.\n\`\`\`html\n${html}\n\`\`\`` }] },
});

/** Client batch giả: ghi lại request, trả trạng thái in_progress một lần rồi ended, kết quả do `respond` quyết. */
function fakeClient(respond) {
  const calls = { created: [], polls: 0 };
  return {
    calls,
    async create(requests) { calls.created.push(requests); return { id: 'msgbatch_fake1', processing_status: 'in_progress' }; },
    async retrieve() { calls.polls++; return { processing_status: calls.polls > 1 ? 'ended' : 'in_progress' }; },
    async *results() { for (const r of calls.created.at(-1)) yield { custom_id: r.custom_id, result: respond(r) }; },
  };
}

/** Grader giả: game "pass" khi html chứa chữ FIX. */
const fakeGrader = { async grade(c, html) { return html.includes('FIX') ? { runs_ok: 1, tests_pass: 1, failures: [] } : { runs_ok: 1, tests_pass: 0, failures: [{ behavior: 'B2', message: 'không nhảy' }] }; } };

test('loadEvalCases: lấy phiên bản accepted mới nhất, bỏ clarify và case không có bản accepted, từ chối test set', () => {
  const root = fakeDataset();
  const { cases, skipped } = loadEvalCases(root);
  assert.deepEqual(cases.map(c => `${c.id}@${c.version}`), ['alpha-jump@2', 'beta-hit@1']);
  assert.equal(cases[0].starterHtml, '<html>starter alpha-jump</html>');
  assert.deepEqual(skipped.map(s => s.id), ['delta-old', 'gamma-feel']);
  assert.throws(() => loadEvalCases(join(root, 'dataset', 'test')), /test set khoá/);
});

test('final-test: mở test set tường minh, không trộn với cờ khác, chỉ một lần', async () => {
  const lab = mkdtempSync(join(tmpdir(), 'final-'));
  mkdirSync(join(lab, 'dataset', 'test'), { recursive: true });
  assert.throws(() => loadEvalCases(join(lab, 'dataset', 'test')), /test set khoá/);
  assert.deepEqual(loadEvalCases(join(lab, 'dataset', 'test'), { finalTest: true }).cases, []);
  for (const extra of [['--split', 'dev'], ['--dir', lab], ['--include-pending'], ['--dry-run', 'x.jsonl'], ['--db', 'x.sqlite']])
    await assert.rejects(evalMain(['--a', 'A', '--b', 'D', '--final-test', ...extra], { COYOTE_LAB_DATA: lab }), /--final-test không dùng chung/);
  const db = openDb(join(lab, 't.sqlite'));
  db.prepare("INSERT INTO prompts (id, version, body) VALUES ('p', 'x', 'x')").run();
  const add = (split, batch) => db.prepare("INSERT INTO runs (prompt_id, prompt_version, dataset_version, split, model, with_pack, params, batch_id) VALUES ('p', 'x', 'x', ?, 'm', 0, '{}', ?)").run(split, batch);
  add('dev', 'b0');
  add('test', null); // bị chặn trước khi gửi: chưa dùng test set
  assertFinalTestOnce(db);
  add('test', 'b1');
  assert.throws(() => assertFinalTestOnce(db), /không chạy lại/);
  assert.throws(() => assertFinalTestOnce(db, 'b2'), /không chạy lại/);
  assertFinalTestOnce(db, 'b1');
  db.close();
});

test('prompt: hợp đồng lấy nguyên văn từ game-contract.md; system có cache 1h; effort medium; không có temperature; model không thấy spec', async () => {
  const blocks = loadContractBlocks();
  assert.match(blocks.contract, /^Technical contract/);
  assert.match(blocks.starterRules, /^You are given the user's current game/);
  const [c] = loadEvalCases(fakeDataset()).cases;
  c.caseJson.spec = { summary: 'BÍ MẬT-SPEC' };
  const { params } = buildParams('A', c, { blocks, pack: null, model: MODEL });
  assert.deepEqual(params.system[0].cache_control, { type: 'ephemeral', ttl: '1h' });
  assert.equal(params.output_config.effort, 'medium');
  for (const k of ['temperature', 'top_p', 'top_k', 'fallbacks', 'stream']) assert.ok(!(k in params), k);
  const all = JSON.stringify(params);
  assert.ok(all.includes(c.prompt_vague) && all.includes(c.starterHtml));
  assert.ok(!all.includes('BÍ MẬT-SPEC') && !all.includes(c.prompt_termed), 'A chỉ thấy prompt_vague và starter');
  const t = buildParams('T', c, { blocks, pack: null, model: MODEL }).params;
  assert.ok(JSON.stringify(t).includes(c.prompt_termed));
  assert.equal(promptVersion('A', blocks, null), promptVersion('A', blocks, null));
  assert.notEqual(promptVersion('A', blocks, null), promptVersion('T', blocks, null));
  assert.throws(() => assertVariant('B'), /nhiều lượt/);
  assert.throws(() => assertVariant('Z'), /không có/);
});

test('prompt C/D: đọc pack; D truy xuất bằng lookup và ghi retrieval_hits', async () => {
  const blocks = loadContractBlocks();
  const pack = await loadPack();
  const [c] = loadEvalCases(fakeDataset()).cases;
  const C = buildParams('C', c, { blocks, pack, model: MODEL }).params;
  assert.match(C.system[0].text, /<glossary>[\s\S]*Coyote time/);
  const D = buildParams('D', c, { blocks, pack, model: MODEL });
  assert.ok(D.meta.retrieval_hits >= 1);
  assert.ok(D.meta.retrieved.includes('coyote-time'));
  assert.match(D.params.messages[0].content, /^<relevant_terms>/);
  assert.equal(C.system[0].text.includes('<glossary>'), true);
  assert.equal(D.params.system[0].text.includes('<glossary>'), false, 'D không nhồi cả glossary');
});

test('extract: khối html đầu tiên; refusal, không có khối, bị cắt, lỗi API được tách riêng', () => {
  assert.equal(firstHtmlBlock('a\n```html\n<p>1</p>\n```\n```html\n<p>2</p>\n```'), '<p>1</p>');
  assert.equal(extractResult({ result: okMessage('<p>x</p>') }).html, '<p>x</p>');
  assert.equal(extractResult({ result: { type: 'succeeded', message: { stop_reason: 'refusal', content: [] } } }).status, 'refusal');
  assert.equal(extractResult({ result: { type: 'succeeded', message: { stop_reason: 'end_turn', content: [{ type: 'text', text: 'không có code' }] } } }).status, 'no_html_block');
  assert.equal(extractResult({ result: { type: 'succeeded', message: { stop_reason: 'max_tokens', content: [{ type: 'text', text: '```html\n<p>dở dang' }] } } }).status, 'truncated');
  const e = extractResult({ result: { type: 'errored', error: { error: { type: 'overloaded_error', message: 'busy' } } } });
  assert.equal(e.status, 'errored');
  assert.match(e.error, /overloaded_error/);
  assert.equal(extractResult({ result: { type: 'expired' } }).status, 'expired');
});

test('grade.summarize: crashed/contract/timeout → runs_ok 0; chỉ pass khi mọi kịch bản pass', () => {
  assert.deepEqual(summarize({ pass: true, failures: [], errors: [], scenarios: [{ status: 'passed' }] }).runs_ok, 1);
  const s = summarize({ pass: false, failures: [], errors: ['B1: crashed (x)'], scenarios: [{ status: 'crashed' }, { status: 'passed' }] });
  assert.equal(s.runs_ok, 0);
  assert.equal(s.tests_pass, 0);
  const f = summarize({ pass: false, failures: [{ behavior: 'B2', message: 'sai' }], errors: [], scenarios: [{ status: 'failed' }] });
  assert.deepEqual([f.runs_ok, f.tests_pass, f.failures[0].behavior], [1, 0, 'B2']);
});

test('stats: bootstrap cặp tất định theo seed; B luôn hơn → cận dưới > 0; theo nhóm; điều kiện dừng', () => {
  const mk = (rates, groups) => perCaseRates(rates.flatMap((r, i) => [1, 2].map(a => ({ case_id: `c${i}`, case_version: '1', attempt: a, tests_pass: a === 1 ? r[0] : r[1], groups: [groups[i]] }))));
  const A = mk([[0, 0], [0, 0], [1, 0], [0, 0], [1, 1]], ['x', 'x', 'y', 'y', 'y']);
  const B = mk([[1, 1], [1, 0], [1, 1], [1, 1], [1, 1]], ['x', 'x', 'y', 'y', 'y']);
  const b1 = pairedBootstrap(A, B, { seed: 7, iterations: 2000 });
  const b2 = pairedBootstrap(A, B, { seed: 7, iterations: 2000 });
  assert.deepEqual(b1.ci, b2.ci);
  assert.equal(b1.n, 5);
  assert.equal(Math.round(b1.diff), 60);
  assert.ok(b1.ci[0] > 0 && b1.ci[1] <= 100);
  assert.deepEqual([b1.better, b1.worse, b1.same], [4, 0, 1]);
  assert.equal(A.get('c2@1').consistent, false);
  const g = byGroup(A, B);
  assert.deepEqual(g.map(x => [x.group, x.n, Math.round(x.diff)]), [['x', 2, 75], ['y', 3, 50]]);
  assert.equal(verdict(b1, g).status, 'win');
  assert.equal(verdict({ ...b1, diff: 1, ci: [-3, 5] }, g).status, 'flat');
  assert.equal(verdict(b1, [...g, { group: 'z', n: 1, diff: -20 }]).status, 'not_yet');
  assert.equal(verdict(pairedBootstrap(new Map(), new Map()), []).status, 'no_data');
  const skip = perCaseRates([{ case_id: 'r', case_version: '1', attempt: 1, tests_pass: null }]);
  assert.equal(skip.size, 0, 'refusal không vào mẫu số');
});

test('batch client: đúng đường dẫn, header, kiểm custom_id, đọc JSONL; waitForBatch chờ tới ended', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    if (url.endsWith('/results')) return new Response('{"custom_id":"1-0-1","result":{"type":"expired"}}\n\n{"custom_id":"1-0-2","result":{"type":"canceled"}}\n');
    if (init.method === 'POST') return Response.json({ id: 'msgbatch_x', processing_status: 'in_progress' });
    return Response.json({ id: 'msgbatch_x', processing_status: seen.length > 2 ? 'ended' : 'in_progress' });
  };
  assert.throws(() => createBatchClient({}), /ANTHROPIC_API_KEY/);
  const client = createBatchClient({ apiKey: 'test-key', fetchImpl });
  await assert.rejects(client.create([{ custom_id: 'có dấu cách', params: {} }]), /custom_id/);
  const b = await client.create([{ custom_id: '1-0-1', params: { model: MODEL } }]);
  assert.equal(b.id, 'msgbatch_x');
  assert.equal(seen[0].url, 'https://api.anthropic.com/v1/messages/batches');
  assert.equal(seen[0].init.headers['anthropic-version'], API_VERSION);
  assert.equal(seen[0].init.headers['x-api-key'], 'test-key');
  const sleeps = [];
  const done = await waitForBatch(client, 'msgbatch_x', { intervalMs: 5, sleep: async ms => sleeps.push(ms) });
  assert.equal(done.processing_status, 'ended');
  assert.deepEqual(sleeps, [5]);
  const lines = [];
  for await (const l of client.results('msgbatch_x')) lines.push(l.result.type);
  assert.deepEqual(lines, ['expired', 'canceled']);
  const bad = createBatchClient({ apiKey: 'k', fetchImpl: async () => new Response('nope', { status: 429 }) });
  await assert.rejects(bad.retrieve('x'), /HTTP 429/);
});

test('runAB: một batch cho cả hai biến thể × case × lần thử; lưu SQLite; tiếp tục batch không ghi trùng; báo cáo có case minh hoạ', async () => {
  const db = openDb(':memory:');
  const { cases, skipped } = loadEvalCases(fakeDataset());
  const blocks = loadContractBlocks();
  // A: không bao giờ sửa được. T: sửa được, trừ beta-hit lần 2 bị refusal.
  const client = fakeClient(r => {
    const [runId, ci, attempt] = r.custom_id.split('-').map(Number);
    const isT = runId === 2;
    if (isT && ci === 1 && attempt === 2) return { type: 'succeeded', message: { stop_reason: 'refusal', content: [] } };
    return okMessage(isT ? '<html>FIX</html>' : '<html>giữ nguyên</html>');
  });
  const { batchId, runs } = await runAB({ db, cases, variants: ['A', 'T'], attempts: 2, model: MODEL, blocks, pack: null, client, grader: fakeGrader,
    datasetVersion: 'fake', split: 'dev', waitOptions: { intervalMs: 1, sleep: async () => {} } });
  assert.equal(batchId, 'msgbatch_fake1');
  assert.equal(client.calls.created.length, 1);
  assert.equal(client.calls.created[0].length, 2 * 2 * 2);
  assert.equal(new Set(client.calls.created[0].map(r => r.custom_id)).size, 8);
  const rowA = db.prepare('SELECT * FROM runs WHERE id = ?').get(runs[0].id);
  assert.equal(rowA.batch_id, batchId);
  assert.equal(JSON.parse(rowA.params).temperature, undefined);
  assert.equal(db.prepare("SELECT count(*) n FROM prompts WHERE id IN ('gen-A','gen-T')").get().n, 2);
  const ra = loadRunResults(db, runs[0].id);
  const rt = loadRunResults(db, runs[1].id);
  assert.equal(ra.length, 4);
  assert.equal(rt.filter(r => r.meta.status === 'refusal').length, 1);
  assert.equal(rt.find(r => r.meta.status === 'refusal').tests_pass, null);
  assert.ok(ra[0].cost_usd > 0);
  assert.ok(Math.abs(ra[0].cost_usd - costFromUsage(MODEL, okMessage('').message.usage)) < 1e-12);

  // Tiếp tục cùng batch: không thêm dòng.
  const again = await runAB({ db, cases, variants: ['A', 'T'], model: MODEL, blocks, pack: null, client, grader: fakeGrader,
    datasetVersion: 'fake', split: 'dev', resumeBatchId: batchId, waitOptions: { sleep: async () => {} } });
  assert.deepEqual(again.runs.map(r => r.id), runs.map(r => r.id));
  assert.equal(db.prepare('SELECT count(*) n FROM results').get().n, 8);
  await assert.rejects(runAB({ db, cases: cases.slice(1), variants: ['A', 'T'], model: MODEL, blocks, pack: null, client, grader: fakeGrader,
    datasetVersion: 'fake', split: 'dev', resumeBatchId: batchId }), /Dataset khác/);

  const analysis = analyze({ rowsA: ra, rowsB: rt, cases, bootstrap: { seed: 1, iterations: 500 } });
  assert.equal(analysis.boot.n, 2);
  assert.equal(analysis.boot.diff, 100);
  assert.equal(analysis.b.status.refusal, 1);
  const text = formatReport({ variants: ['A', 'T'], model: MODEL, batchId, analysis, skipped });
  assert.match(text, /# Eval A\/B: A → T/);
  assert.match(text, /alpha-jump@2/);
  assert.match(text, /Hành vi fail ở A: B2/);
  assert.match(text, /gamma-feel/);
  assert.ok(!text.includes('giữ nguyên'), 'báo cáo không in output thô');
  assert.match(text, /Yêu cầu: "/);
  assert.doesNotMatch(formatReport({ variants: ['A', 'T'], model: MODEL, batchId, analysis, skipped, hidePrompts: true }), /Yêu cầu/);
  db.close();
});

test('runAB: dry run chỉ ghi file request, không gọi API; trần chi phí chặn trước khi gửi', async () => {
  const { cases } = loadEvalCases(fakeDataset());
  const blocks = loadContractBlocks();
  const file = join(mkdtempSync(join(tmpdir(), 'coyote-eval-dry-')), 'req.jsonl');
  const r = await runAB({ db: null, cases, variants: ['A', 'T'], attempts: 1, model: MODEL, blocks, pack: null, dryRunFile: file, datasetVersion: 'x', split: 'dev' });
  assert.equal(r.requests, 4);
  assert.equal(readFileSync(file, 'utf8').trim().split('\n').length, 4);
  const db = openDb(':memory:');
  const client = fakeClient(() => okMessage('x'));
  await assert.rejects(runAB({ db, cases, variants: ['A', 'T'], attempts: 1, model: MODEL, blocks, pack: null, client, grader: fakeGrader,
    datasetVersion: 'x', split: 'dev', maxUsd: 0.0001 }), /vượt trần/);
  assert.equal(client.calls.created.length, 0);
  await assert.rejects(runAB({ db, cases, variants: ['A', 'A'], model: MODEL, blocks, pack: null, client, grader: fakeGrader }), /khác nhau/);
  db.close();
});

test('runAB: A và D gửi xen kẽ; báo cáo tách case có prompt giống hệt nhau; pack đổi thì không tiếp tục batch', async () => {
  const db = openDb(':memory:');
  const { cases } = loadEvalCases(fakeDataset());
  const blocks = loadContractBlocks();
  // D chỉ tra được mục cho case đầu; ở case thứ hai prompt của D giống hệt A.
  const pack = { hashes: { g: '1' }, retrieve: t => (t === cases[0].prompt_vague ? [{ id: 'coyote-time', md: '# Coyote time' }] : []) };
  const client = fakeClient(() => okMessage('<html>FIX</html>'));
  const common = { db, cases, variants: ['A', 'D'], attempts: 2, model: MODEL, blocks, client, grader: fakeGrader, datasetVersion: 'fake', split: 'dev', waitOptions: { intervalMs: 1, sleep: async () => {} } };
  const { batchId, runs } = await runAB({ ...common, pack });
  const order = client.calls.created[0].map(r => r.custom_id.split('-').map(Number));
  for (let i = 0; i < order.length; i += 2) {
    assert.deepEqual(order[i].slice(1), order[i + 1].slice(1), 'hai biến thể của cùng case và lần thử đi liền nhau');
    assert.notEqual(order[i][0], order[i + 1][0]);
  }
  const first = order.filter((_, i) => i % 2 === 0).map(x => x[0]);
  assert.equal(first.filter(x => x === runs[0].id).length, first.length / 2, 'mỗi bên đi trước một nửa');
  const analysis = analyze({ rowsA: loadRunResults(db, runs[0].id), rowsB: loadRunResults(db, runs[1].id), cases, bootstrap: { iterations: 200 } });
  assert.deepEqual([analysis.byPrompt.same.n, analysis.byPrompt.different.n], [1, 1]);
  assert.match(formatReport({ variants: ['A', 'D'], model: MODEL, batchId, analysis }), /Ở 1 case, A và D gửi prompt giống hệt nhau/);
  await assert.rejects(runAB({ ...common, pack: { ...pack, hashes: { g: '2' } }, resumeBatchId: batchId }), /đã đổi/);
  db.close();
});

test('grader: harness hỏng một lần thì chấm lại; hỏng hai lần liền thì báo lỗi', async () => {
  const c = { testFile: 'test.mjs', caseJson: {} };
  const graderFailing = async n => {
    let calls = 0;
    const runTest = async () => { if (++calls <= n) throw new Error('trình duyệt đã thoát'); return { pass: true, scenarios: [], failures: [], errors: [] }; };
    return { grader: await createHarnessGrader({ createHarness: async () => ({ runTest }) }), calls: () => calls };
  };
  const once = await graderFailing(1);
  assert.equal((await once.grader.grade(c, '<html>')).tests_pass, 1);
  assert.equal(once.calls(), 2);
  const twice = await graderFailing(2);
  await assert.rejects(twice.grader.grade(c, '<html>'), /đã thoát/);
});

test('openDb: chờ khi DB đang bị khoá thay vì lỗi ngay', () => {
  const db = openDb(':memory:');
  assert.equal(db.prepare('PRAGMA busy_timeout').get().timeout, 15000);
  db.close();
});
