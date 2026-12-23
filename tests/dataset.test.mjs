import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, existsSync, unlinkSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { openDb } from '../lab/core/db.mjs';
import { validate } from '../lab/dataset/json-schema.mjs';
import { scanText } from '../lab/dataset/pii.mjs';
import { normalize, findDuplicates, findLeaks, containsPhrase } from '../lab/dataset/text.mjs';
import { sealVersion, verifyManifest, readManifest } from '../lab/dataset/manifest.mjs';
import { MESSAGE_MAX, clipMessage, formatResults, runMutationGate } from '../lab/dataset/mutation.mjs';
import { checkDataset, loadGlossary, isTestSetPath, resolveDatasetDir, SCHEMA } from '../lab/dataset/check.mjs';
import { sealDataset } from '../lab/dataset/seal.mjs';
import { createCaseHarness, loadScenarios } from '../lab/dataset/case-harness.mjs';
import { harnessAvailability, launchBrowser } from '../lab/harness/index.mjs';

const ROOT = join(import.meta.dirname, '..');
const SAMPLE = join(ROOT, 'data', 'dataset', 'sample');
const glossary = loadGlossary();

/** Chép bộ mẫu ra thư mục tạm để sửa thử. */
function tempSample() {
  const dir = mkdtempSync(join(tmpdir(), 'coyote-ds-'));
  cpSync(SAMPLE, dir, { recursive: true });
  return dir;
}
const errorsOf = (r, gate) => r.issues.filter(i => i.level === 'error' && (!gate || i.gate === gate));
const readJson = f => JSON.parse(readFileSync(f, 'utf8'));
const writeJson = (f, v) => writeFileSync(f, JSON.stringify(v, null, 2) + '\n');

// ---------- mẫu ----------

test('hai case mẫu (5 phiên bản) qua kiểm tra, không lỗi, không cảnh báo, đã niêm phong', () => {
  const r = checkDataset(SAMPLE, { glossary });
  assert.equal(r.cases, 5);
  assert.deepEqual(r.issues, []);
  for (const key of ['coyote-time-ledge/v1', 'coyote-time-ledge/v2', 'coyote-time-ledge/v3', 'coyote-time-ledge/v4', 'game-feel-bland/v1']) {
    assert.deepEqual(r.gates[key], { structure: 'pass', schema: 'pass', pii: 'pass', duplicate: 'pass', leak: 'pass', manifest: 'pass' });
    assert.ok(readManifest(join(SAMPLE, ...key.split('/'))), `${key} chưa có MANIFEST`);
  }
});

test('CLI dataset:check trên mẫu thoát 0; --split test bị từ chối', () => {
  const ok = spawnSync(process.execPath, ['lab/dataset/check.mjs', '--split', 'sample'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /5 phiên bản case, 0 lỗi/);
  const bad = spawnSync(process.execPath, ['lab/dataset/check.mjs', '--split', 'test'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /test set/);
});

test('từ chối thư mục test set; --split dev đọc COYOTE_LAB_DATA', () => {
  assert.ok(isTestSetPath('/x/coyote-lab/dataset/test'));
  assert.ok(isTestSetPath('C:\\lab\\dataset\\test\\case-a'));
  assert.ok(!isTestSetPath('/x/coyote-lab/dataset/dev'));
  assert.throws(() => checkDataset(join(tmpdir(), 'dataset', 'test')), /test set/);
  const lab = mkdtempSync(join(tmpdir(), 'coyote-lab-'));
  try {
    assert.equal(resolveDatasetDir({ split: 'dev' }, { root: ROOT, labData: lab }), join(lab, 'dataset', 'dev'));
    assert.throws(() => resolveDatasetDir({ split: 'dev' }, { root: ROOT, labData: null }), /COYOTE_LAB_DATA/);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }
});

// ---------- schema ----------

test('schema: bắt thiếu trường, sai enum, trường lạ, implement thiếu spec, clarify thiếu expected_questions', () => {
  const c = readJson(join(SAMPLE, 'coyote-time-ledge', 'v1', 'case.json'));
  assert.deepEqual(validate(c, SCHEMA), []);
  const { spec, ...noSpec } = c;
  assert.ok(validate(noSpec, SCHEMA).some(e => e.message.includes('"spec"')));
  assert.ok(validate({ ...c, kind: 'fix' }, SCHEMA).some(e => e.path === '/kind'));
  assert.ok(validate({ ...c, extra: 1 }, SCHEMA).some(e => e.path === '/extra'));
  assert.ok(validate({ ...c, expected_questions: [{ id: 'Q1', ask: 'a', why: 'b' }] }, SCHEMA).length > 0, 'implement không được có expected_questions');
  const q = readJson(join(SAMPLE, 'game-feel-bland', 'v1', 'case.json'));
  const { expected_questions, ...noQ } = q;
  assert.ok(validate(noQ, SCHEMA).some(e => e.message.includes('expected_questions')));
  assert.throws(() => validate(1, { type: 'integer', format: 'x' }), /không hỗ trợ/);
});

test('schema: case implement chưa rejected bắt buộc starter = "starter/game.html"; boundary là boolean; cần ít nhất một hành vi cốt lõi', () => {
  const c = readJson(join(SAMPLE, 'coyote-time-ledge', 'v4', 'case.json'));
  assert.deepEqual(validate(c, SCHEMA), []);
  const { starter, ...noStarter } = c;
  assert.ok(validate(noStarter, SCHEMA).some(e => e.message.includes('"starter"')), 'pending thiếu starter');
  assert.ok(validate({ ...noStarter, status: 'accepted' }, SCHEMA).some(e => e.message.includes('"starter"')), 'accepted thiếu starter');
  assert.deepEqual(validate({ ...noStarter, status: 'rejected' }, SCHEMA), [], 'bản rejected (lịch sử) được miễn');
  assert.ok(validate({ ...c, starter: 'starter/main.html' }, SCHEMA).some(e => e.path === '/starter'));
  const q = readJson(join(SAMPLE, 'game-feel-bland', 'v1', 'case.json'));
  assert.deepEqual(validate(q, SCHEMA), [], 'case clarify không cần starter');
  const bad = structuredClone(c);
  bad.spec.behaviors[0].boundary = 'yes';
  assert.ok(validate(bad, SCHEMA).some(e => e.path.endsWith('/boundary')));

  const dir = tempSample();
  try {
    const f = join(dir, 'coyote-time-ledge', 'v4', 'case.json');
    const all = structuredClone(c);
    for (const b of all.spec.behaviors) b.boundary = true;
    writeJson(f, all);
    assert.ok(errorsOf(checkDataset(dir, { glossary }), 'schema').some(i => /ít nhất một hành vi cốt lõi/.test(i.message)));
    writeJson(f, noStarter);
    assert.equal(checkDataset(dir, { glossary }).gates['coyote-time-ledge/v4'].schema, 'fail');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('check: term_ids phải là mục accepted (clarify được thêm clarify-only); id/version khớp thư mục', () => {
  const dir = tempSample();
  try {
    const f = join(dir, 'coyote-time-ledge', 'v1', 'case.json');
    const c = readJson(f);
    writeJson(f, { ...c, term_ids: ['double-jump'] }); // reserve
    let r = checkDataset(dir, { glossary });
    assert.ok(errorsOf(r, 'schema').some(i => i.message.includes('double-jump')));
    writeJson(f, { ...c, term_ids: ['game-feel'] }); // clarify-only trong case implement
    r = checkDataset(dir, { glossary });
    assert.ok(errorsOf(r, 'schema').some(i => i.message.includes('game-feel')));
    writeJson(f, { ...c, term_ids: ['khong-co'], id: 'khac', version: 2 });
    r = checkDataset(dir, { glossary });
    const msgs = errorsOf(r).map(i => i.message).join('\n');
    assert.match(msgs, /không có trong glossary/);
    assert.match(msgs, /khác tên thư mục/);
    assert.match(msgs, /version 2 khác thư mục v1/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('check: cấu trúc — phiên bản phải liên tục, clarify không có test/reference, mutant phải có mô tả và trỏ đúng hành vi', () => {
  const dir = tempSample();
  try {
    cpSync(join(dir, 'game-feel-bland', 'v1'), join(dir, 'game-feel-bland', 'v3'), { recursive: true });
    const q = readJson(join(dir, 'game-feel-bland', 'v3', 'case.json'));
    writeJson(join(dir, 'game-feel-bland', 'v3', 'case.json'), { ...q, version: 3 });
    writeFileSync(join(dir, 'game-feel-bland', 'v1', 'test.mjs'), 'export default async () => {};\n');
    const m = join(dir, 'coyote-time-ledge', 'v1', 'mutants');
    writeFileSync(join(m, 'extra.html'), '<!doctype html>');
    const mj = readJson(join(m, 'mutants.json'));
    mj['no-coyote'].breaks = ['B9'];
    mj['coyote-never-expires'].description = 'set COYOTE_FRAMES = 0';
    writeJson(join(m, 'mutants.json'), mj);
    const r = checkDataset(dir, { glossary });
    const msgs = errorsOf(r).map(i => i.message).join('\n');
    assert.match(msgs, /liên tục từ v1 \(thiếu v2\)/);
    assert.match(msgs, /case clarify không có test\.mjs/);
    assert.match(msgs, /mutant chưa có mô tả/);
    assert.match(msgs, /hành vi "B9"/);
    assert.ok(r.issues.some(i => i.level === 'warning' && /chỉ là đặt hằng số/.test(i.message)));
    assert.equal(r.gates['coyote-time-ledge/v1'].structure, 'fail', 'file lạ / mutant thiếu mô tả phải làm fail cổng structure');
    assert.equal(r.gates['game-feel-bland/v1'].structure, 'fail', 'phiên bản không liên tục phải làm fail cổng structure của mọi phiên bản');
    assert.equal(r.gates['game-feel-bland/v3'].structure, 'fail');
    assert.equal(r.gates['coyote-time-ledge/v3'].structure, 'pass');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('check: status accepted đòi review.json accepted, đủ file, mọi cổng pass', () => {
  const dir = tempSample();
  try {
    const f = join(dir, 'coyote-time-ledge', 'v3', 'case.json');
    writeJson(f, { ...readJson(f), status: 'accepted' }); // đổi status: MANIFEST vẫn khớp
    const r = checkDataset(dir, { glossary });
    assert.deepEqual(errorsOf(r, 'manifest'), [], 'đổi status không được tính là sửa nội dung');
    const msgs = errorsOf(r, 'review').map(i => i.message).join('\n');
    assert.match(msgs, /decision\.verdict = accepted/);
    assert.match(msgs, /cổng mutation là "not-run"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('check: case accepted mà review.json thiếu gates (hoặc thiếu một cổng) vẫn bị báo lỗi', () => {
  const dir = tempSample();
  try {
    const v = join(dir, 'game-feel-bland', 'v1');
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), status: 'accepted' });
    writeJson(join(v, 'review.json'), { case_id: 'game-feel-bland', version: 1, decision: { verdict: 'accepted', reason: 'x' } });
    let msgs = errorsOf(checkDataset(dir, { glossary }), 'review').map(i => i.message).join('\n');
    for (const g of ['structure', 'schema', 'pii', 'duplicate', 'leak', 'manifest', 'mutation']) assert.match(msgs, new RegExp(`thiếu kết quả cổng ${g}\\b`));
    // Đủ cổng, clarify được skipped mutation: sạch.
    const gates = Object.fromEntries(['structure', 'schema', 'pii', 'duplicate', 'leak', 'manifest'].map(g => [g, { status: 'pass' }]));
    writeJson(join(v, 'review.json'), { case_id: 'game-feel-bland', version: 1, gates: { ...gates, mutation: { status: 'skipped' } }, decision: { verdict: 'accepted', reason: 'x' } });
    assert.deepEqual(errorsOf(checkDataset(dir, { glossary }), 'review'), []);
    // Case implement không được skipped mutation.
    const w = join(dir, 'coyote-time-ledge', 'v3');
    writeJson(join(w, 'case.json'), { ...readJson(join(w, 'case.json')), status: 'accepted' });
    writeJson(join(w, 'review.json'), { case_id: 'coyote-time-ledge', version: 3, gates: { ...gates, mutation: { status: 'skipped' } }, decision: { verdict: 'accepted', reason: 'x' } });
    msgs = errorsOf(checkDataset(dir, { glossary }), 'review').map(i => i.message).join('\n');
    assert.match(msgs, /cổng mutation là "skipped"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- cổng PII ----------

test('PII: bắt email, điện thoại VN/quốc tế, URL token, khoá API, đường dẫn người dùng; chỉ in bản đã che', () => {
  const fake = {
    email: 'liên hệ test@example.com nhé',
    'phone-vn': 'gọi 0912 345 678',
    'phone-intl': 'call +1 415 555 0100',
    'url-sensitive-query': 'xem https://example.com/cb?token=abc123def',
    // Ghép chuỗi để file test không chứa nguyên mẫu khoá (tránh gitleaks báo nhầm trong CI).
    'url-credentials': 'https://user:' + 'hunter2@example.com/x',
    'api-key': 'key = "' + ['sk', 'ant', 'api03', 'FAKE'.repeat(6)].join('-') + '"',
    'user-path': 'mở C:\\Users\\nguyenvana\\game\\index.html',
    'private-key': '-----BEGIN RSA ' + 'PRIVATE KEY-----',
  };
  for (const [kind, text] of Object.entries(fake)) {
    const hits = scanText(text);
    assert.equal(hits.length, 1, `${kind}: ${JSON.stringify(hits)}`);
    assert.equal(hits[0].kind, kind);
    assert.ok(hits[0].masked.includes('***'), `${kind} chưa che`);
  }
  // Không lộ giá trị gốc.
  assert.equal(scanText(fake.email)[0].masked, 't***@***');
  assert.ok(!scanText(fake['phone-vn'])[0].masked.includes('345'));
  assert.ok(!scanText(fake['user-path'])[0].masked.includes('nguyenvana'));
  assert.ok(!scanText(fake['api-key'])[0].masked.includes('FAKE'));
  assert.deepEqual(scanText('a\nb test@example.com'), [{ kind: 'email', line: 2, column: 3, masked: 't***@***' }]);
  assert.equal(scanText('/home/bob/x')[0].kind, 'user-path');
});

test('PII: không báo nhầm số thực, phép toán, phiên bản, đường dẫn chung', () => {
  const clean = [
    'const dt = 0.0166666667; const step = 1000/60; x = y+16; vx = -420;',
    '<script src="phaser.min.js"></script> phaser@3.90.0',
    'C:\\Users\\Public\\x và C:\\Users\\<tên>\\x và /home/<user>/x',
    'https://example.com/docs?page=2&lang=vi',
    'màn 1: 12 khung, 3 mạng, 2026-12-19T00:00:00Z',
  ].join('\n');
  assert.deepEqual(scanText(clean), []);
});

test('cổng PII trong checkDataset: báo vị trí và không in giá trị gốc', () => {
  const dir = tempSample();
  try {
    const f = join(dir, 'game-feel-bland', 'v1', 'case.json');
    const c = readJson(f);
    writeJson(f, { ...c, prompt_vague: `${c.prompt_vague} Mail mình là test@example.com.` });
    const r = checkDataset(dir, { glossary });
    const pii = errorsOf(r, 'pii');
    assert.equal(pii.length, 1);
    assert.match(pii[0].where, /^game-feel-bland\/v1\/case\.json:\d+:\d+$/);
    assert.ok(!JSON.stringify(r).includes('test@example.com'), 'báo cáo chép lại giá trị PII gốc');
    assert.equal(r.gates['game-feel-bland/v1'].pii, 'fail');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- cổng trùng ----------

test('trùng: chuẩn hoá bỏ dấu, chữ thường, dấu câu; bắt trùng hệt và gần trùng', () => {
  assert.equal(normalize('Nhảy  ĐƯỢC, không?!'), 'nhay duoc khong');
  const a = 'Chạy tới mép bấm nhảy mà không nhảy được, sửa giúp mình.';
  const pairs = findDuplicates([
    { key: 'a', text: a },
    { key: 'b', text: 'chay toi mep bam nhay ma khong nhay duoc sua giup minh' },
    { key: 'c', text: 'Chạy tới mép bấm nhảy mà không nhảy được, sửa giúp mình nha.' },
    { key: 'd', text: 'Nhân vật bị đánh trúng thì nên bật lùi ra sau một chút.' },
  ]);
  assert.deepEqual(pairs.find(p => p.a === 'a' && p.b === 'b'), { a: 'a', b: 'b', kind: 'exact', similarity: 1 });
  const near = pairs.find(p => p.a === 'a' && p.b === 'c');
  assert.equal(near?.kind, 'near');
  assert.ok(near.similarity >= 0.8 && near.similarity < 1);
  assert.ok(!pairs.some(p => p.b === 'd'), 'câu khác hẳn bị báo trùng');
  assert.equal(findDuplicates([{ key: 'a', text: a }, { key: 'c', text: 'Chạy tới mép bấm nhảy mà không nhảy được, sửa giúp mình nha.' }], 0.99).length, 0);
});

test('cổng trùng trong checkDataset: case mới trùng prompt_vague bị báo; case rejected không tính', () => {
  const dir = tempSample();
  try {
    cpSync(join(dir, 'game-feel-bland'), join(dir, 'game-feel-copy'), { recursive: true });
    const f = join(dir, 'game-feel-copy', 'v1', 'case.json');
    writeJson(f, { ...readJson(f), id: 'game-feel-copy' });
    unlinkSync(join(dir, 'game-feel-copy', 'v1', 'MANIFEST'));
    let r = checkDataset(dir, { glossary });
    const dup = errorsOf(r, 'duplicate');
    assert.equal(dup.length, 1);
    assert.match(dup[0].message, /trùng hệt/);
    assert.equal(r.gates['game-feel-copy/v1'].duplicate, 'fail');
    writeJson(f, { ...readJson(f), status: 'rejected' });
    r = checkDataset(dir, { glossary });
    assert.deepEqual(errorsOf(r, 'duplicate'), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- cổng lộ đáp án ----------

test('lộ đáp án: bắt term và alias, kể cả khác hoa thường, viết liền/rời, alias có ngoặc', () => {
  assert.deepEqual(findLeaks('Thêm Coyote Time cho nhân vật', ['coyote-time'], glossary), [{ term_id: 'coyote-time', phrase: 'Coyote time' }]);
  assert.equal(findLeaks('cho phép grace-jump một chút', ['coyote-time'], glossary)[0]?.phrase, 'grace jump');
  assert.equal(findLeaks('vùng đánh (hit box) to quá', ['hitbox'], glossary)[0]?.phrase, 'Hitbox');
  assert.ok(containsPhrase('bị knockback mạnh', 'knock-back'));
  assert.ok(containsPhrase('có input buffer khi nhảy', 'input buffer (jump)'));
  assert.deepEqual(findLeaks('chạy tới mép bấm nhảy mà không nhảy', ['coyote-time'], glossary), []);
  assert.deepEqual(findLeaks('hitboxes', ['hitbox'], glossary), [], 'không khớp giữa từ'); // ranh giới từ
  for (const code of ['const coyoteTime = 6;', 'let COYOTE_TIME = 6', 'coyote_time_frames: 6', 'class CoyoteTime {}', 'this.coyoteTimeFrames = 6', 'data-coyote-time="6"'])
    assert.equal(findLeaks(code, ['coyote-time'], glossary).length, 1, code);
});

test('starter: case implement pending chưa có starter/game.html chỉ cảnh báo (bước proposer); accepted, rejected hoặc starter đã niêm phong rồi mất thì lỗi', () => {
  const dir = tempSample();
  try {
    const v = join(dir, 'proposer-draft', 'v1');
    mkdirSync(v, { recursive: true });
    const base = readJson(join(dir, 'coyote-time-ledge', 'v4', 'case.json'));
    writeJson(join(v, 'case.json'), { ...base, id: 'proposer-draft', version: 1, status: 'pending', prompt_vague: 'Nhân vật hay hụt nhảy khi chạy qua mép bục nhỏ, sửa giúp mình với' });
    const starterIssue = r => r.issues.filter(i => i.gate === 'structure' && i.where === 'proposer-draft/v1/case.json' && i.message.includes('starter'));
    let r = checkDataset(dir, { glossary });
    assert.deepEqual(starterIssue(r).map(i => i.level), ['warning']);
    assert.equal(r.gates['proposer-draft/v1'].structure, 'pass');
    // Proposer niêm phong case.json: vẫn chỉ cảnh báo vì starter chưa từng được niêm phong.
    sealVersion(v);
    r = checkDataset(dir, { glossary });
    assert.deepEqual(starterIssue(r).map(i => i.level), ['warning']);
    for (const status of ['accepted', 'rejected']) {
      writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), status });
      assert.deepEqual(starterIssue(checkDataset(dir, { glossary })).map(i => i.level), ['error'], status);
    }
    // Starter đã niêm phong rồi bị xoá: lỗi dù case còn pending.
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), status: 'pending' });
    mkdirSync(join(v, 'starter'));
    writeFileSync(join(v, 'starter', 'game.html'), '<!doctype html>');
    sealVersion(v);
    unlinkSync(join(v, 'starter', 'game.html'));
    r = checkDataset(dir, { glossary });
    assert.deepEqual(starterIssue(r).map(i => i.level), ['error']);
    assert.equal(r.gates['proposer-draft/v1'].structure, 'fail');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cổng lộ đáp án trong checkDataset', () => {
  const dir = tempSample();
  try {
    const f = join(dir, 'coyote-time-ledge', 'v1', 'case.json');
    const c = readJson(f);
    writeJson(f, { ...c, prompt_vague: 'Thêm coyote jump cho nhân vật giúp mình.' });
    const r = checkDataset(dir, { glossary });
    assert.ok(errorsOf(r, 'leak').some(i => i.message.includes('coyote jump')));
    assert.equal(r.gates['coyote-time-ledge/v1'].leak, 'fail');

    // starter/ cũng được đưa cho model: không được chứa thuật ngữ.
    const v = join(dir, 'coyote-time-ledge', 'v3');
    mkdirSync(join(v, 'starter'));
    writeFileSync(join(v, 'starter', 'game.html'), '<script>const coyoteTimeFrames = 0; // TODO</script>');
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), starter: 'starter/game.html' });
    const r2 = checkDataset(dir, { glossary });
    assert.ok(errorsOf(r2, 'leak').some(i => i.where === 'coyote-time-ledge/v3/starter/game.html'));
    assert.equal(r2.gates['coyote-time-ledge/v3'].leak, 'fail');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- MANIFEST ----------

test('MANIFEST bắt sửa tại chỗ và xoá file; chỉ status và review.json được đổi', () => {
  const dir = tempSample();
  try {
    const v = join(dir, 'coyote-time-ledge', 'v1');
    // Được phép: đổi status, sửa review.json, đổi xuống dòng sang CRLF.
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), status: 'rejected' });
    writeJson(join(v, 'review.json'), { ...readJson(join(v, 'review.json')), decision: { verdict: 'rejected', reason: 'thử' } });
    const ref = join(v, 'reference', 'game.html');
    writeFileSync(ref, readFileSync(ref, 'utf8').replaceAll('\n', '\r\n'));
    assert.deepEqual(verifyManifest(v), { sealed: true, changed: [], missing: [], unsealed: [] });
    assert.deepEqual(errorsOf(checkDataset(dir, { glossary }), 'manifest'), []);

    // Không được: sửa nội dung case.json, test.mjs; xoá mutant.
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), prompt_termed: 'đổi nội dung' });
    writeFileSync(join(v, 'test.mjs'), readFileSync(join(v, 'test.mjs'), 'utf8') + '\n// sửa\n');
    unlinkSync(join(v, 'mutants', 'no-coyote.html'));
    const m = verifyManifest(v);
    assert.deepEqual(m.changed.sort(), ['case.json', 'test.mjs']);
    assert.deepEqual(m.missing, ['mutants/no-coyote.html']);
    const r = checkDataset(dir, { glossary });
    assert.equal(errorsOf(r, 'manifest').length, 3);
    assert.equal(r.gates['coyote-time-ledge/v1'].manifest, 'fail');
    assert.throws(() => sealVersion(v), /tạo phiên bản mới/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('seal chỉ nối thêm: file mới được thêm, dòng cũ giữ nguyên; case pending chưa niêm phong chỉ cảnh báo', () => {
  const dir = tempSample();
  try {
    const v = join(dir, 'game-feel-bland', 'v1');
    const before = readManifest(v);
    unlinkSync(join(v, 'MANIFEST'));
    let r = checkDataset(dir, { glossary });
    assert.deepEqual(errorsOf(r), []);
    assert.ok(r.issues.some(i => i.level === 'warning' && i.gate === 'manifest'));
    assert.deepEqual(sealDataset(dir, { caseId: 'game-feel-bland' }), { sealed: [{ key: 'game-feel-bland/v1', files: ['case.json'] }], errors: [] });
    assert.deepEqual(readManifest(v), before, 'hash phải ổn định giữa các lần niêm phong');

    mkdirSync(join(v, 'starter'));
    writeFileSync(join(v, 'starter', 'game.html'), '<!doctype html>');
    writeJson(join(v, 'case.json'), { ...readJson(join(v, 'case.json')), starter: 'starter/game.html' });
    assert.throws(() => sealVersion(v), /case\.json/, 'thêm trường vào case.json là sửa nội dung');
    assert.ok(!('starter/game.html' in readManifest(v)), 'seal lỗi thì không được ghi gì');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- cổng mutation (harness giả) ----------

/**
 * Harness giả. verdicts: tên file ("reference/game.html", "mutants/x.html") →
 * 'pass' | 'throw' | 'crash' | 'B<n>' (fail ở hành vi đó) | mảng các giá trị trên (lần chạy thứ i dùng phần tử i).
 */
/** Hai đoạn cuối của đường dẫn ("reference/game.html"): đường dẫn đầy đủ có thể chứa chữ bất kỳ (tên worktree). */
const tail = p => p.replaceAll('\\', '/').split('/').slice(-2).join('/');
const fakeHarness = verdicts => ({
  calls: [],
  async runTest({ gameFile }) {
    this.calls.push(gameFile);
    const name = gameFile.replaceAll('\\', '/').split('/').slice(-2).join('/');
    let v = verdicts[name];
    if (Array.isArray(v)) v = v[this.calls.filter(c => c === gameFile).length - 1];
    if (v === 'throw') throw new Error('trình duyệt treo');
    if (v === 'crash') return { pass: false, failures: ['B1: không bật lên'], errors: ['TypeError: this.player is undefined'] };
    if (v === 'pass') return { pass: true, failures: [] };
    return { pass: false, failures: [`${v ?? 'B1'}: assertion fail`] };
  },
});
const KILL_ALL = { 'reference/game.html': 'pass', 'starter/game.html': 'B2', 'mutants/no-coyote.html': 'B2', 'mutants/coyote-never-expires.html': 'B3', 'mutants/coyote-after-jump.html': 'B4' };

test('runMutationGate: pass khi reference pass 3/3, mọi mutant bị bắt ở đúng hành vi trong breaks, starter fail ở hành vi cốt lõi', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  const h = fakeHarness(KILL_ALL);
  const r = await runMutationGate(v, h);
  assert.equal(r.status, 'pass', r.reasons.join('; '));
  assert.equal(h.calls.length, 3 + 3 + 1, 'reference chạy 3 lần, mỗi mutant 1 lần, starter 1 lần');
  assert.equal(r.starter_fails, true);
  assert.deepEqual([r.starter.outcome, r.starter.failedBehaviors, r.starter.coreFailures], ['fails', ['B2'], ['B2']]);
  assert.deepEqual([r.reference.runs, r.reference.passes], [3, 3]);
  assert.ok(r.mutants.every(m => m.outcome === 'killed'));
});

test('runMutationGate: mutant sống sót, fail sai hành vi, crash, harness lỗi đều không tính là bị bắt', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  const r = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'mutants/no-coyote.html': 'pass', 'mutants/coyote-never-expires.html': 'B1', 'mutants/coyote-after-jump.html': 'crash' }));
  assert.equal(r.status, 'fail');
  assert.deepEqual(Object.fromEntries(r.mutants.map(m => [m.name, m.outcome])), { 'coyote-after-jump': 'invalid', 'coyote-never-expires': 'wrong-reason', 'no-coyote': 'survived' });
  const r2 = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'mutants/no-coyote.html': 'throw' }));
  assert.equal(r2.mutants.find(m => m.name === 'no-coyote').outcome, 'error');
  // failure dạng object có behavior cũng được hiểu.
  const h = { async runTest({ gameFile }) { const n = tail(gameFile); return n === 'reference/game.html' ? { pass: true } : { pass: false, failures: [{ behavior: n.includes('no-coyote') || n.startsWith('starter/') ? 'B2' : n.includes('never') ? 'B3' : 'B4', message: 'x' }] }; } };
  assert.equal((await runMutationGate(v, h)).status, 'pass');
});

test('runMutationGate: reference fail, crash hoặc chập chờn thì cổng fail', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  let r = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'reference/game.html': 'B1' }));
  assert.equal(r.status, 'fail');
  assert.ok(r.reasons.some(x => x.startsWith('reference: test FAIL')));
  r = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'reference/game.html': ['pass', 'B2', 'pass'] }));
  assert.equal(r.status, 'fail');
  assert.deepEqual([r.reference.runs, r.reference.passes], [3, 2]);
  assert.ok(r.reasons.some(x => x.includes('chập chờn')));
  r = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'reference/game.html': 'crash' }));
  assert.ok(r.reasons.some(x => x.includes('trang lỗi')));
  await assert.rejects(runMutationGate(v, fakeHarness(KILL_ALL), { referenceRuns: 0 }), /referenceRuns/);
});

test('runMutationGate: ghi thông điệp fail (đã cắt gọn, đã lọc) của từng hành vi cho reference, starter và mutant; bản in thường cũng có', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  const long = `B3: chuỗi đứng yên dài ${'9'.repeat(500)}`;
  const userPath = 'C:\\Users\\someone\\secret\\x.mjs';
  const h = {
    n: 0,
    async runTest({ gameFile }) {
      const name = tail(gameFile);
      if (name === 'reference/game.html') return ++this.n === 2 ? { pass: false, failures: [{ behavior: 'B2', message: `B2: hỏng ở ${userPath}\n  dòng 2` }] } : { pass: true };
      if (name === 'starter/game.html') return { pass: false, failures: ['B2: không nhảy được ở khung 3'] };
      if (name === 'mutants/no-coyote.html') return { pass: false, failures: [{ behavior: 'B2', message: 'B2: Expected values to be strictly equal:\n\n1 !== 0\n' }] };
      if (name === 'mutants/coyote-never-expires.html') return { pass: false, failures: [long] };
      return { pass: false, failures: [], errors: ['B4: crashed (TypeError: boom)'] };
    },
  };
  const r = await runMutationGate(v, h);
  // Reference: chỉ lần không đạt được ghi, kèm thông điệp đã lọc đường dẫn người dùng và gộp xuống dòng.
  assert.deepEqual(r.reference.failedRuns, [{ run: 2, failures: [{ behavior: 'B2', message: 'B2: hỏng ở C:\\Users\\<user>\\secret\\x.mjs dòng 2' }] }]);
  assert.ok(!JSON.stringify(r).includes('someone'), 'không lộ tên thư mục người dùng');
  assert.deepEqual(r.starter.failures, [{ behavior: 'B2', message: 'B2: không nhảy được ở khung 3' }]);
  const m = Object.fromEntries(r.mutants.map(x => [x.name, x]));
  assert.deepEqual(m['no-coyote'].failures, [{ behavior: 'B2', message: 'B2: Expected values to be strictly equal: 1 !== 0' }]);
  const cut = m['coyote-never-expires'].failures[0];
  assert.equal(cut.behavior, 'B3');
  assert.equal(cut.message.length, MESSAGE_MAX);
  assert.ok(cut.message.endsWith('…') && cut.message.startsWith('B3: chuỗi đứng yên dài 999'));
  assert.deepEqual([m['coyote-after-jump'].outcome, m['coyote-after-jump'].pageErrors, m['coyote-after-jump'].failures], ['invalid', ['B4: crashed (TypeError: boom)'], undefined]);
  // Lý do của cổng cũng dùng thông điệp đã cắt.
  assert.ok(r.reasons.every(x => x.length < 2 * MESSAGE_MAX), r.reasons.join('\n'));
  const text = formatResults({ 'coyote-time-ledge/v4': r });
  for (const line of ['    lần 2:', '      B2: hỏng ở C:\\Users\\<user>\\secret\\x.mjs dòng 2', '    B2: không nhảy được ở khung 3', '    B2: Expected values to be strictly equal: 1 !== 0', '    lỗi trang: B4: crashed (TypeError: boom)'])
    assert.ok(text.split('\n').includes(line), `thiếu dòng ${JSON.stringify(line)} trong:\n${text}`);
  // Mutant bị giết vẫn mang thông điệp (để xem nó bị giết vì sao); kết quả pass thì không có trường thừa.
  const ok = await runMutationGate(v, fakeHarness(KILL_ALL));
  assert.equal(ok.reference.failedRuns, undefined);
  assert.deepEqual(ok.mutants.find(x => x.name === 'no-coyote').failures, [{ behavior: 'B2', message: 'B2: assertion fail' }]);
});

test('clipMessage: lọc token, gộp khoảng trắng, cắt đúng độ dài', () => {
  assert.equal(clipMessage('  a\n\n b  '), 'a b');
  assert.equal(clipMessage(`key sk-${'a'.repeat(30)} end`), 'key <redacted> end');
  assert.equal(clipMessage('x'.repeat(10), 5), 'xxxx…');
  assert.equal(clipMessage(undefined), '');
});

test('runMutationGate: clarify bỏ qua; implement thiếu file thì fail; thiếu harness thì báo lỗi', async () => {
  assert.equal((await runMutationGate(join(SAMPLE, 'game-feel-bland', 'v1'), null)).status, 'skipped');
  const dir = tempSample();
  try {
    const v = join(dir, 'coyote-time-ledge', 'v4');
    await assert.rejects(runMutationGate(v, {}), /harness/);
    unlinkSync(join(v, 'mutants', 'mutants.json'));
    const noDesc = await runMutationGate(v, fakeHarness(KILL_ALL));
    assert.ok(noDesc.reasons.some(x => x.includes('mutants.json')));
    rmSync(join(v, 'mutants'), { recursive: true });
    const r = await runMutationGate(v, fakeHarness({}));
    assert.equal(r.status, 'fail');
    assert.ok(r.reasons.some(x => x.includes('mutant')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('runMutationGate: starter pass, chỉ fail ở hành vi biên, crash, harness lỗi, hoặc thiếu starter thì cổng fail', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  const cases = [
    ['pass', 'passes', /vẫn PASS trên starter/],
    ['B3', 'boundary-only', /chỉ fail ở hành vi biên \(B3\)/],
    ['crash', 'invalid', /starter phải chạy được/],
    ['throw', 'error', /starter: harness lỗi/],
  ];
  for (const [verdict, outcome, reason] of cases) {
    const r = await runMutationGate(v, fakeHarness({ ...KILL_ALL, 'starter/game.html': verdict }));
    assert.equal(r.status, 'fail', verdict);
    assert.equal(r.starter.outcome, outcome, verdict);
    assert.equal(r.starter_fails, false);
    assert.ok(r.reasons.some(x => reason.test(x)), `${verdict}: ${r.reasons.join('; ')}`);
  }
  // Fail ở cả hành vi biên lẫn cốt lõi: đạt.
  const both = { async runTest({ gameFile }) { return tail(gameFile) === 'starter/game.html' ? { pass: false, failures: ['B3: x', 'B2: y'] } : fakeHarness(KILL_ALL).runTest({ gameFile }); } };
  const r = await runMutationGate(v, both);
  assert.equal(r.status, 'pass', r.reasons.join('; '));
  assert.deepEqual(r.starter.coreFailures, ['B2']);
  // Thiếu starter: cổng fail ngay, không chạy gì.
  const dir = tempSample();
  try {
    const w = join(dir, 'coyote-time-ledge', 'v4');
    rmSync(join(w, 'starter'), { recursive: true });
    const h = fakeHarness(KILL_ALL);
    const r2 = await runMutationGate(w, h);
    assert.equal(r2.status, 'fail');
    assert.ok(r2.reasons.some(x => x.includes('thiếu file starter')));
    assert.equal(h.calls.length, 0);
    const { starter, ...noStarter } = readJson(join(w, 'case.json'));
    writeJson(join(w, 'case.json'), noStarter);
    assert.ok((await runMutationGate(w, h)).reasons.some(x => x.includes('case implement phải có case.json.starter')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- SQLite: không ghi đè bản cũ ----------

test('SQLite: trigger chặn sửa nội dung và xoá cases, cho sửa cột trạng thái', () => {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO cases (id, version, split, vague_prompt, source) VALUES ('c', '1', 'dev', 'x', 'pipeline')").run();
  db.prepare("UPDATE cases SET status = 'accepted', decision_log = 'ok', review_status = 'approved', reviewed_at = '2026-12-19' WHERE id = 'c'").run();
  const row = db.prepare("SELECT status, review_status, reviewed_at FROM cases WHERE id = 'c'").get();
  assert.deepEqual({ ...row }, { status: 'accepted', review_status: 'approved', reviewed_at: '2026-12-19' });
  for (const sql of [
    "UPDATE cases SET vague_prompt = 'y'",
    "UPDATE cases SET term_ids = '[\"coyote-time\"]'",
    "UPDATE cases SET termed_prompt = 'z'", // NULL → giá trị cũng bị chặn
    "UPDATE cases SET version = '2'",
    "UPDATE cases SET content_hash = 'abc'",
    'DELETE FROM cases',
    "INSERT OR REPLACE INTO cases (id, version, split, vague_prompt, source) VALUES ('c', '1', 'dev', 'ghi đè', 'pipeline')",
  ])
    assert.throws(() => db.exec(sql), /cases: /, sql);
  assert.equal(db.prepare("SELECT vague_prompt FROM cases WHERE id = 'c'").get().vague_prompt, 'x');
  assert.throws(() => db.exec("UPDATE cases SET review_status = 'maybe'"), /CHECK/);
  db.prepare("INSERT INTO cases (id, version, split, vague_prompt, source) VALUES ('c', '2', 'dev', 'y', 'pipeline')").run(); // sửa = version mới
  db.close();
});

test('SQLite: trigger chặn sửa nội dung và xoá prompts, cho đổi status', () => {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO prompts (id, version, body) VALUES ('p', '1', 'b')").run();
  db.prepare("UPDATE prompts SET status = 'candidate' WHERE id = 'p'").run();
  assert.equal(db.prepare("SELECT status FROM prompts").get().status, 'candidate');
  for (const sql of ["UPDATE prompts SET body = 'c'", "UPDATE prompts SET notes = 'n'", "UPDATE prompts SET parent = 'p0'", 'DELETE FROM prompts', "INSERT OR REPLACE INTO prompts (id, version, body) VALUES ('p', '1', 'z')"])
    assert.throws(() => db.exec(sql), /prompts: /, sql);
  db.close();
});

test('SQLite: DB cũ (trước cột review_status) được thêm cột và trigger khi mở', () => {
  const dir = mkdtempSync(join(tmpdir(), 'coyote-db-'));
  const file = join(dir, 'old.sqlite');
  try {
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const old = new DatabaseSync(file);
    old.exec("CREATE TABLE cases (id TEXT NOT NULL, version TEXT NOT NULL, split TEXT NOT NULL, vague_prompt TEXT NOT NULL, termed_prompt TEXT, term_ids TEXT NOT NULL DEFAULT '[]', test_path TEXT, status TEXT NOT NULL DEFAULT 'pending', source TEXT NOT NULL, decision_log TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (id, version))");
    old.exec("INSERT INTO cases (id, version, split, vague_prompt, source) VALUES ('c', '1', 'dev', 'x', 'pipeline')");
    old.close();
    const db = openDb(file);
    db.exec("UPDATE cases SET review_status = 'approved'");
    assert.throws(() => db.exec("UPDATE cases SET vague_prompt = 'y'"), /cases: /);
    db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.ok(!existsSync(file));
});

// ---------- nối với harness thật (lab/harness) ----------

test('createCaseHarness: ánh xạ status của harness (failed → failures, crashed/contract/timeout → errors, error → ném lỗi)', async () => {
  const v = join(SAMPLE, 'coyote-time-ledge', 'v4');
  const caseJson = readJson(join(v, 'case.json'));
  const statusByBehavior = { B1: 'passed', B2: 'failed', B3: 'crashed', B4: 'timeout' };
  const fakeModule = { async runScenario(_opts, _fn, { name }) { return { status: statusByBehavior[name], error: `${name} lỗi`, frames: 1 }; } };
  const h = await createCaseHarness({ harness: fakeModule });
  const r = await h.runTest({ testFile: join(v, 'test.mjs'), gameFile: join(v, 'reference', 'game.html'), caseJson });
  assert.equal(r.pass, false);
  assert.deepEqual(r.failures, [{ behavior: 'B2', message: 'B2 lỗi' }]);
  assert.deepEqual(r.errors, ['B3: crashed (B3 lỗi)', 'B4: timeout (B4 lỗi)']);
  statusByBehavior.B3 = 'error';
  await assert.rejects(h.runTest({ testFile: join(v, 'test.mjs'), gameFile: join(v, 'reference', 'game.html'), caseJson }), /B3: harness lỗi/);
  // Qua runMutationGate: mutant có kịch bản crashed thì không hợp lệ dù có failed ở đúng hành vi.
  statusByBehavior.B3 = 'crashed';
  const gate = await runMutationGate(v, { runTest: async a => (tail(a.gameFile) === 'reference/game.html' ? { pass: true } : h.runTest(a)) });
  assert.equal(gate.mutants.length, 3);
  assert.ok(gate.mutants.every(m => m.outcome === 'invalid'));
  assert.equal(gate.starter.outcome, 'invalid', 'starter crash cũng không hợp lệ');
  assert.equal(gate.starter_fails, false);
});

test('loadScenarios: khoá phải là id hành vi trong spec, test.mjs hợp đồng cũ bị báo rõ', async () => {
  const caseJson = readJson(join(SAMPLE, 'coyote-time-ledge', 'v3', 'case.json'));
  assert.deepEqual((await loadScenarios(join(SAMPLE, 'coyote-time-ledge', 'v3', 'test.mjs'), caseJson)).map(([id]) => id), ['B1', 'B2', 'B3', 'B4']);
  await assert.rejects(loadScenarios(join(SAMPLE, 'coyote-time-ledge', 'v2', 'test.mjs'), caseJson), /thiếu "export const scenarios/);
  const dir = mkdtempSync(join(tmpdir(), 'coyote-sc-'));
  try {
    writeFileSync(join(dir, 'test.mjs'), 'export const scenarios = { B9: async () => {} };\n');
    await assert.rejects(loadScenarios(join(dir, 'test.mjs'), caseJson), /"B9" không phải id hành vi/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const avail = harnessAvailability();
const harnessSkip = !avail.ok && !process.env.CI ? `cần trình duyệt + Phaser: ${avail.reason}` : false;

test('cổng mutation thật trên mẫu coyote-time-ledge v4: reference pass 3/3, mỗi mutant bị giết ở đúng hành vi, starter fail ở B2', { skip: harnessSkip, timeout: 240000 }, async () => {
  const browser = await launchBrowser();
  try {
    const r = await runMutationGate(join(SAMPLE, 'coyote-time-ledge', 'v4'), await createCaseHarness({ browser }));
    assert.equal(r.status, 'pass', r.reasons.join('\n'));
    assert.equal(r.reference.passes, 3);
    assert.equal(r.starter_fails, true);
    assert.deepEqual(r.starter.scenarios, { B1: 'passed', B2: 'failed', B3: 'passed', B4: 'passed' });
    assert.deepEqual(Object.fromEntries(r.mutants.map(m => [m.name, [m.outcome, m.failedBehaviors]])), {
      'coyote-after-jump': ['killed', ['B4']],
      'coyote-never-expires': ['killed', ['B3']],
      'no-coyote': ['killed', ['B2']],
    });
  } finally {
    await browser.close();
  }
});

// Game tối giản theo hợp đồng: người chơi đi 60 px/s theo `update` (delta hoặc cộng cố định mỗi khung).
const movingGame = update => `<!DOCTYPE html><html><body><script src="phaser.min.js"></script><script>
class Main extends Phaser.Scene {
  constructor() { super('main'); }
  create() {
    const g = this.add.graphics(); g.fillStyle(0xffffff).fillRect(0, 0, 16, 16); g.generateTexture('p', 16, 16); g.destroy();
    this.player = this.physics.add.sprite(40, 100, 'p'); this.player.body.moves = false;
  }
  update(time, delta) { ${update} }
}
window.__game = new Phaser.Game({ type: Phaser.AUTO, width: 320, height: 240, physics: { default: 'arcade', arcade: { gravity: { y: 0 } } }, scene: Main });
</script></body></html>`;

test('createCaseHarness: openAt mở phiên phụ của cùng game ở tốc độ khung khác; game dùng delta pass, game cộng theo khung fail; phiên phụ luôn được đóng', { skip: harnessSkip, timeout: 120000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'coyote-openat-'));
  const browser = await launchBrowser();
  try {
    writeFileSync(join(dir, 'delta.html'), movingGame('this.player.x += 60 * delta / 1000;'));
    writeFileSync(join(dir, 'fixed.html'), movingGame('this.player.x += 1;'));
    // B1: quãng đường trong 1 giây ảo phải như nhau ở 30 và 144 Hz. B2: lỗi sau khi đã mở phiên phụ. B3: tuỳ chọn không cho đổi.
    writeFileSync(join(dir, 'test.mjs'), `
export const opened = [];
const oneSecond = async (openAt, hz) => {
  const s = await openAt({ frameMs: 1000 / hz });
  opened.push(s);
  await s.waitDeltaSettled();
  const a = s.state();
  const b = await s.step(hz);
  return b.x - a.x;
};
export const scenarios = {
  async B1(s, { assert, openAt }) {
    const d30 = await oneSecond(openAt, 30), d144 = await oneSecond(openAt, 144);
    assert.ok(Math.abs(d30 - d144) <= 1, \`B1: 1 giây ở 30 Hz đi \${d30} px, ở 144 Hz đi \${d144} px\`);
  },
  async B2(s, { openAt }) { await oneSecond(openAt, 30); throw new Error('B2: lỗi giữa chừng'); },
  async B3(s, { openAt }) { try { await openAt({ html: '<p>khác</p>' }); } catch (e) { throw new Error(\`B3: \${e.code} \${e.message}\`); } },
};
`);
    const caseJson = { spec: { behaviors: [{ id: 'B1' }, { id: 'B2' }, { id: 'B3' }] } };
    const h = await createCaseHarness({ browser });
    const testFile = join(dir, 'test.mjs');
    const mod = await import(`${pathToFileURL(testFile).href}?v=${statSync(testFile).mtimeMs}`);
    const run = async game => { mod.opened.length = 0; return h.runTest({ testFile, gameFile: join(dir, game), caseJson }); };
    // createCaseHarness nạp test.mjs với cùng URL (mtime) nên dùng chung mảng opened với mod.
    const ok = await run('delta.html');
    assert.deepEqual(Object.fromEntries(ok.scenarios.map(x => [x.behavior, x.status])), { B1: 'passed', B2: 'failed', B3: 'failed' });
    assert.ok(ok.scenarios.find(x => x.behavior === 'B3').error.includes('usage openAt: không đổi được html'), 'dùng sai openAt là lỗi usage');
    const bad = await run('fixed.html');
    assert.equal(bad.scenarios.find(x => x.behavior === 'B1').status, 'failed');
    assert.match(bad.failures.find(f => f.behavior === 'B1').message, /30 px.*144 px/);
    assert.ok(mod.opened.length === 3 && mod.opened.every(x => x.closed), 'mọi phiên phụ đã đóng, kể cả khi kịch bản lỗi');
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
