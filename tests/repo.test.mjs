import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { openDb } from '../lab/core/db.mjs';
import { getConfig, loadDotEnv } from '../lab/core/config.mjs';
import { PRIVATE_SAMPLES, PRIVATE_SAMPLES_UPPERCASE, PUBLIC_SAMPLES, isPrivatePath, findPrivateFiles } from '../lab/core/private-paths.mjs';
import { isMainModule } from '../lab/core/node-version.mjs';

const ROOT = join(import.meta.dirname, '..');

/** true nếu .gitignore chặn đường dẫn (kiểm hành vi bằng git, không so chữ). */
function gitIgnores(path) {
  const r = spawnSync('git', ['check-ignore', '-q', '--no-index', path], { cwd: ROOT });
  if (r.status !== 0 && r.status !== 1) throw new Error(`git check-ignore lỗi (${r.status}): ${r.stderr}`);
  return r.status === 0;
}

test('.gitignore chặn mọi đường dẫn private mẫu và không chặn .env.example', () => {
  for (const p of PRIVATE_SAMPLES) assert.ok(gitIgnores(p), `.gitignore không chặn ${p}`);
  for (const p of PUBLIC_SAMPLES) assert.ok(!gitIgnores(p), `.gitignore chặn nhầm ${p}`);
});

test('CI private-data-guard dùng cùng danh sách mẫu, không phân biệt hoa thường', () => {
  for (const p of [...PRIVATE_SAMPLES, ...PRIVATE_SAMPLES_UPPERCASE]) assert.ok(isPrivatePath(p), `CI để lọt ${p}`);
  for (const p of PUBLIC_SAMPLES) assert.ok(!isPrivatePath(p), `CI chặn nhầm ${p}`);
  assert.deepEqual(findPrivateFiles(), [], 'repo đang chứa file private');
});

test('schema SQLite tạo đủ bảng', () => {
  const db = openDb(':memory:');
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r => r.name);
  for (const t of ['annotations', 'cases', 'glossary_terms', 'prompts', 'results', 'runs']) assert.ok(names.includes(t), `thiếu bảng ${t}`);
  db.close();
});

test('schema chặn split và status không hợp lệ cho case', () => {
  const db = openDb(':memory:');
  const ins = db.prepare('INSERT INTO cases (id, version, split, status, vague_prompt, source) VALUES (?, ?, ?, ?, ?, ?)');
  assert.throws(() => ins.run('x', '1', 'prod', 'pending', 'p', 'human'), /CHECK/);
  assert.throws(() => ins.run('y', '1', 'dev', 'bogus', 'p', 'human'), /CHECK/);
  ins.run('z', '1', 'dev', 'accepted', 'p', 'human');
  db.close();
});

function insertRun(db) {
  return db.prepare("INSERT INTO runs (prompt_id, prompt_version, dataset_version, split, model, params) VALUES ('p','1','v0','dev','m','{}')").run().lastInsertRowid;
}

test('khoá ngoại đang bật: results.run_id phải trỏ tới run có thật', () => {
  const db = openDb(':memory:');
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
  assert.throws(
    () => db.prepare("INSERT INTO results (run_id, case_id, case_version, output) VALUES (999, 'c', '1', 'o')").run(),
    /FOREIGN KEY/,
  );
  db.close();
});

test('results ghi phiên bản case và không cho trùng (run_id, case_id, case_version, attempt)', () => {
  const db = openDb(':memory:');
  const run = insertRun(db);
  const ins = db.prepare('INSERT INTO results (run_id, case_id, case_version, attempt, output) VALUES (?, ?, ?, ?, ?)');
  ins.run(run, 'c', '1', 1, 'o');
  assert.throws(() => ins.run(run, 'c', '1', 1, 'o lần 2'), /UNIQUE/);
  ins.run(run, 'c', '1', 2, 'o'); // lần thử khác
  ins.run(run, 'c', '2', 1, 'o'); // phiên bản case khác
  assert.throws(() => db.prepare("INSERT INTO results (run_id, case_id, output) VALUES (?, 'c', 'o')").run(run), /NOT NULL/);
  db.close();
});

test('config đọc COYOTE_LAB_DATA từ env, không có key thì hasApiKey=false', () => {
  const c = getConfig({ COYOTE_LAB_DATA: '../coyote-lab' });
  assert.ok(c.labData.endsWith('coyote-lab'));
  assert.ok(c.dbPath.endsWith(join('db', 'lab.sqlite')));
  assert.equal(c.hasApiKey, false);
  assert.equal(getConfig({}).labData, null);
});

test('loadDotEnv bỏ nháy, comment cuối dòng, tiền tố export và không ghi đè biến đã có', () => {
  const dir = mkdtempSync(join(tmpdir(), 'coyote-env-'));
  try {
    const file = join(dir, '.env');
    writeFileSync(file, [
      '# comment',
      "COYOTE_LAB_DATA='../coyote-lab'",
      'export COYOTE_GEN_MODEL="model-a" # model sinh',
      'COYOTE_JUDGE_MODEL=model-b   # judge',
      'ANTHROPIC_API_KEY=từ-file',
      '',
    ].join('\r\n'));
    const env = { ANTHROPIC_API_KEY: 'từ-môi-trường' };
    loadDotEnv(file, env);
    assert.equal(env.COYOTE_LAB_DATA, '../coyote-lab');
    assert.equal(env.COYOTE_GEN_MODEL, 'model-a');
    assert.equal(env.COYOTE_JUDGE_MODEL, 'model-b');
    assert.equal(env.ANTHROPIC_API_KEY, 'từ-môi-trường');
    assert.ok(getConfig(env).labData.endsWith('coyote-lab'));
    loadDotEnv(join(dir, 'không-có.env'), env); // file không tồn tại thì bỏ qua
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDotEnv đọc được .env có BOM UTF-8 (PowerShell 5.1, Notepad cũ)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'coyote-env-'));
  try {
    const file = join(dir, '.env');
    writeFileSync(file, '\uFEFFCOYOTE_LAB_DATA=../coyote-lab\r\nCOYOTE_GEN_MODEL=m\r\n', 'utf8');
    assert.equal(readFileSync(file)[0], 0xef, 'file mẫu phải bắt đầu bằng BOM');
    const env = {};
    loadDotEnv(file, env);
    assert.equal(env.COYOTE_LAB_DATA, '../coyote-lab');
    assert.equal(env.COYOTE_GEN_MODEL, 'm');
    assert.ok(!Object.keys(env).some(k => k.startsWith('\uFEFF')), 'khoá không được dính BOM');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('guard private-data chạy được như script từ thư mục khác gốc repo', () => {
  const script = join(ROOT, 'lab', 'core', 'private-paths.mjs');
  const r = spawnSync(process.execPath, [script], { cwd: tmpdir(), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Không có file private nào bị commit/);
  assert.deepEqual(findPrivateFiles(), []);
});

test('isMainModule: không có import.meta.main (Node < 24.2) thì so argv[1] với file module', () => {
  const file = join(ROOT, 'lab', 'core', 'private-paths.mjs');
  const url = pathToFileURL(file).href;
  assert.equal(isMainModule({ url, main: true }), true);
  assert.equal(isMainModule({ url, main: false }, file), false);
  assert.equal(isMainModule({ url }, file), true, 'Node cũ chạy trực tiếp: không được bỏ qua im lặng');
  assert.equal(isMainModule({ url }, join(ROOT, 'tests', 'repo.test.mjs')), false);
  assert.equal(isMainModule({ url }, undefined), false);
});
