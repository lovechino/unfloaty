// Test provider OpenRouter của eval runner bằng fetch giả: không gọi mạng, không cần key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../lab/core/db.mjs';
import { getConfig } from '../lab/core/config.mjs';
import { main } from '../lab/eval/cli.mjs';
import { createOpenRouterClient, toChatBody, toUsage, readStream } from '../lab/eval/openrouter.mjs';
import { costFromUsage, estimateUpperBound } from '../lab/eval/cost.mjs';
import { loadContractBlocks } from '../lab/eval/prompts.mjs';
import { runAB, loadRunResults } from '../lab/eval/run.mjs';

const KEY = 'fake-key-for-tests';
const MODEL = 'vendor/model:free';
const PARAMS = { model: MODEL, max_tokens: 100, output_config: { effort: 'medium' }, system: [{ type: 'text', text: 'SYS', cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: 'USER' }] };
const req = id => ({ custom_id: id, params: PARAMS });
const USAGE = { prompt_tokens: 100, completion_tokens: 20, cost: 0.002, prompt_tokens_details: { cached_tokens: 30, cache_write_tokens: 10 }, completion_tokens_details: { reasoning_tokens: 5 } };

/** Response SSE, cắt thành mẩu 7 byte để kiểm việc ghép dòng và ký tự UTF-8 bị cắt đôi. */
function sse(events, { done = true } = {}) {
  const text = ': OPENROUTER PROCESSING\n\n' + events.map(e => `data: ${JSON.stringify(e)}\n\n`).join('') + (done ? 'data: [DONE]\n\n' : '');
  const bytes = new TextEncoder().encode(text);
  return new Response(new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); } }));
}
const answer = (text, finish = 'stop') => sse([
  { model: MODEL, provider: 'FakeHost', choices: [{ delta: { role: 'assistant', content: text.slice(0, 5) } }] },
  { choices: [{ delta: { content: text.slice(5) } }] },
  { choices: [{ delta: {}, finish_reason: finish }], usage: USAGE },
]);
const fail = (status, message, headers = {}) => Response.json({ error: { code: status, message } }, { status, headers });

function setup(respond, options = {}) {
  const calls = [], sleeps = [];
  const client = createOpenRouterClient({
    apiKey: KEY, random: () => 0, now: () => 1_000_000, sleep: async ms => { sleeps.push(ms); },
    fetchImpl: async (url, init) => { calls.push({ url, init, body: init.body ? JSON.parse(init.body) : null }); return respond(calls.length, calls.at(-1)); },
    ...options,
  });
  return { client, calls, sleeps };
}
const collect = async it => { const out = []; for await (const x of it) out.push(x); return out; };

test('body: system thành message, effort sang reasoning, mặc định không cho provider thu thập dữ liệu', () => {
  const b = toChatBody(PARAMS);
  assert.deepEqual(b.messages, [{ role: 'system', content: 'SYS' }, { role: 'user', content: 'USER' }]);
  assert.deepEqual([b.model, b.max_tokens, b.reasoning.effort, b.provider.data_collection, b.stream], [MODEL, 100, 'medium', 'deny', true]);
  assert.equal(toChatBody(PARAMS, { dataCollection: 'allow' }).provider.data_collection, 'allow');
});

test('stream: ghép chữ có dấu qua các mẩu, bỏ comment, đọc usage, provider và chi phí thật', async () => {
  const s = await readStream(answer('đánh trúng có lực').body);
  assert.equal(s.text, 'đánh trúng có lực');
  assert.deepEqual([s.finish, s.provider, s.done], ['stop', 'FakeHost', true]);
  const u = toUsage(s.usage);
  assert.deepEqual([u.input_tokens, u.cache_read_input_tokens, u.cache_creation_input_tokens, u.output_tokens, u.reasoning_tokens], [60, 30, 10, 20, 5]);
  assert.equal(costFromUsage(MODEL, u), 0.002);
  assert.equal(costFromUsage(MODEL, { ...u, cost_usd: 0 }), 0, 'model miễn phí: chi phí 0, không phải null');
});

test('gọi đúng URL và header; finish_reason đổi sang stop_reason của runner', async () => {
  const finishes = ['stop', 'length', 'content_filter'];
  const { client, calls } = setup(n => answer('hello world', finishes[n - 1]), { concurrency: 1 });
  const out = await collect(client.results('x', ['1-0-1', '1-0-2', '1-0-3'].map(req)));
  assert.equal(calls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[0].init.headers.authorization, `Bearer ${KEY}`);
  assert.deepEqual(out.map(x => x.result.message.stop_reason), ['end_turn', 'max_tokens', 'refusal']);
});

test('bị giới hạn tốc độ: chờ theo Retry-After, rồi X-RateLimit-Reset, rồi lùi dần', async () => {
  const seq = [fail(429, 'slow', { 'retry-after': '7' }), fail(429, 'slow', { 'x-ratelimit-reset': '1030000' }), fail(503, 'down'), answer('hello world')];
  const { client, sleeps } = setup(n => seq[n - 1]);
  const [x] = await collect(client.results('x', [req('1-0-1')]));
  assert.equal(x.result.type, 'succeeded');
  assert.deepEqual(sleeps, [7000, 30000, 8000]);
});

test('hết hạn mức ngày, sai key, hết tiền, sai model: dừng, không gửi thêm, không lộ key, chỉ cách --resume', async () => {
  for (const res of [() => fail(429, 'free-models-per-day', { 'x-ratelimit-reset': '99000000' }), () => fail(401, `bad ${KEY}`), () => fail(402, 'credits'), () => fail(404, 'no endpoints')]) {
    const { client, calls, sleeps } = setup(res, { concurrency: 1 });
    const err = await collect(client.results('openrouter_abc', [req('1-0-1'), req('1-0-2')])).catch(e => e);
    assert.match(err.message, /--resume openrouter_abc/);
    assert.ok(!err.message.includes(KEY));
    assert.equal(calls.length, 1);
    assert.equal(sleeps.length, 0);
  }
  const { client } = setup(() => fail(404, 'no endpoints'));
  await assert.rejects(collect(client.results('x', [req('1-0-1')])), /OPENROUTER_DATA_COLLECTION=allow/);
});

test('request đang chạy khi có lỗi dừng vẫn được trả về trước khi báo lỗi', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  const { client } = setup(async n => { if (n === 1) { await gate; return answer('hello world'); } release(); return fail(402, 'credits'); }, { concurrency: 2 });
  const got = [];
  await assert.rejects(async () => { for await (const x of client.results('x', ['1-0-1', '1-0-2', '1-0-3'].map(req))) got.push(x.custom_id); }, /credits/);
  assert.deepEqual(got, ['1-0-1']);
});

test('lỗi trong body HTTP 200 và stream đứt: thử lại, hết lượt thì thành một kết quả lỗi, request khác vẫn chạy', async () => {
  const broken = setup(n => (n === 1 ? sse([{ error: { code: 502, message: 'provider died' }, choices: [{ delta: {}, finish_reason: 'error' }] }]) : n === 2 ? sse([{ choices: [{ delta: { content: 'nửa' } }] }], { done: false }) : answer('hello world')));
  assert.equal((await collect(broken.client.results('x', [req('1-0-1')])))[0].result.type, 'succeeded');
  assert.equal(broken.calls.length, 3);
  const { client, calls } = setup((n, c) => (n <= 3 ? fail(502, 'down') : answer('hello world')), { concurrency: 1, maxRetries: 2 });
  const out = await collect(client.results('x', [req('1-0-1'), req('1-0-2')]));
  assert.deepEqual(out.map(x => x.result.type), ['errored', 'succeeded']);
  assert.equal(out[0].result.error.error.type, 'openrouter_502');
  assert.equal(calls.length, 4);
});

test('không vượt quá concurrency', async () => {
  let live = 0, peak = 0;
  const { client } = setup(async () => { peak = Math.max(peak, ++live); await new Promise(r => setTimeout(r, 5)); live--; return answer('hello world'); }, { concurrency: 2 });
  assert.equal((await collect(client.results('x', [1, 2, 3, 4, 5].map(a => req(`1-0-${a}`))))).length, 5);
  assert.equal(peak, 2);
});

test('cấu hình: thiếu key, http ngoài máy local, giá trị thu thập dữ liệu sai đều bị từ chối', () => {
  assert.throws(() => createOpenRouterClient({}), /OPENROUTER_API_KEY/);
  assert.throws(() => createOpenRouterClient({ apiKey: KEY, baseUrl: 'http://example.com/v1' }), /https/);
  assert.doesNotThrow(() => createOpenRouterClient({ apiKey: KEY, baseUrl: 'http://localhost:8080/v1' }));
  assert.throws(() => createOpenRouterClient({ apiKey: KEY, dataCollection: 'maybe' }), /allow hoặc deny/);
  assert.equal(getConfig({}).evalProvider, 'anthropic', 'mặc định vẫn là Anthropic');
  assert.equal(getConfig({}).openrouter.dataCollection, 'deny');
});

test('giá model: đổi sang USD / triệu token cho trần chi phí; model lạ hoặc giá không cố định thì báo lỗi', async () => {
  const data = [{ id: MODEL, pricing: { prompt: '0.000002', completion: '0.00001' } }, { id: 'openrouter/auto', pricing: { prompt: '-1', completion: '-1' } }];
  const { client } = setup(() => Response.json({ data }));
  const price = await client.price(MODEL);
  assert.ok(Math.abs(price.input - 2) < 1e-9 && Math.abs(price.output - 10) < 1e-9);
  const full = estimateUpperBound(MODEL, [req('1-0-1')], { price, batch: false });
  assert.ok(full > 0 && Math.abs(full - 2 * estimateUpperBound(MODEL, [req('1-0-1')], { price })) < 1e-12, 'OpenRouter không có giảm giá batch');
  await assert.rejects(client.price('vendor/typo'), /không có model/);
  await assert.rejects(client.price('openrouter/auto'), /giá cố định/);
});

test('runAB: hết hạn mức giữa chừng thì giữ kết quả đã xong; --resume chỉ gọi phần còn lại; đổi model thì từ chối', async () => {
  const db = openDb(':memory:');
  const cases = ['alpha', 'beta'].map(id => ({ id, version: 1, term_ids: [], prompt_vague: `mơ hồ ${id}`, prompt_termed: `rõ ${id}`, starterHtml: '<html></html>' }));
  const grader = { async grade(c, html) { return { runs_ok: 1, tests_pass: html.includes('FIX') ? 1 : 0, failures: [] }; } };
  const good = () => answer('Xong.\n```html\n<html>FIX</html>\n```');
  const common = { db, cases, variants: ['A', 'T'], attempts: 2, model: MODEL, blocks: loadContractBlocks(), pack: null, grader, datasetVersion: 'fake', split: 'dev',
    provider: 'openrouter', price: { input: 0, output: 0 }, providerParams: { data_collection: 'deny' } };
  const first = setup(n => (n <= 3 ? good() : fail(429, 'per-day', { 'retry-after': '40000' })), { concurrency: 1 });
  const err = await runAB({ ...common, client: first.client }).catch(e => e);
  const id = /--resume (openrouter_\S+)/.exec(err.message)[1];
  const count = () => db.prepare('SELECT count(*) n FROM results').get().n;
  assert.equal(count(), 3);
  assert.equal(db.prepare('SELECT count(*) n FROM runs WHERE finished_at IS NOT NULL').get().n, 0);

  const second = setup(good, { concurrency: 1 });
  await assert.rejects(runAB({ ...common, model: 'vendor/other', client: second.client, resumeBatchId: id }), /đặt lại đúng model/);
  await assert.rejects(runAB({ ...common, provider: 'anthropic', client: second.client, resumeBatchId: id }), /đặt lại đúng model/);
  const { runs } = await runAB({ ...common, client: second.client, resumeBatchId: id });
  assert.equal(second.calls.length, 5, '8 request, 3 đã có kết quả');
  assert.equal(count(), 8);
  const row = loadRunResults(db, runs[0].id)[0];
  assert.deepEqual([row.tests_pass, row.cost_usd, row.meta.provider, row.meta.served_model], [1, 0.002, 'FakeHost', MODEL]);
  const params = JSON.parse(db.prepare('SELECT params FROM runs WHERE id = ?').get(runs[0].id).params);
  assert.deepEqual([params.provider, params.data_collection, params.api_version], ['openrouter', 'deny', undefined]);
  db.close();
});

test('CLI: --dry-run với openrouter ghi body chat completions, không cần key; không đặt model thì dùng model mặc định; provider lạ thì báo lỗi', async t => {
  t.mock.method(console, 'log', () => {});
  const file = join(mkdtempSync(join(tmpdir(), 'coyote-eval-or-')), 'req.jsonl');
  const args = ['--a', 'A', '--b', 'T', '--split', 'sample', '--include-pending', '--attempts', '1', '--dry-run', file];
  await main([...args, '--provider', 'openrouter'], { OPENROUTER_MODEL: MODEL });
  const lines = readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  assert.ok(lines.length >= 2);
  assert.equal(lines[0].body.model, MODEL);
  assert.equal(lines[0].body.messages[0].role, 'system');
  await main(args, { COYOTE_EVAL_PROVIDER: 'anthropic' });
  assert.ok(JSON.parse(readFileSync(file, 'utf8').split('\n')[0]).params.output_config, 'đường Anthropic giữ nguyên');
  await main([...args, '--provider', 'openrouter'], {});
  assert.equal(JSON.parse(readFileSync(file, 'utf8').split('\n')[0]).body.model, 'minimax/minimax-m3.1-flash');
  await assert.rejects(main([...args, '--provider', 'khac'], {}), /anthropic hoặc openrouter/);
});
