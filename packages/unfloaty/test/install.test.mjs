// unfloaty init / update / uninstall: chạy CLI thật trên dự án tạm, không đụng file của người dùng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { editBlock, MANIFEST } from '../src/install.mjs';

const BIN = join(import.meta.dirname, '..', 'bin', 'unfloaty.mjs');
const run = (dir, ...args) => { const r = spawnSync(process.execPath, [BIN, ...args], { cwd: dir, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
function project(t, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'unfloaty-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [p, s] of Object.entries(files)) { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), s); }
  return dir;
}
const snapshot = dir => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => join(e.parentPath, e.name)).sort().map(f => [f.slice(dir.length), readFileSync(f, 'utf8')]));

const USER = {
  'AGENTS.md': '# Mine\r\n\r\nKeep tabs.\r\n',
  'CLAUDE.md': '# Claude rules\n\nNo emojis.\n',
  '.mcp.json': '{\n    "mcpServers": {\n        "db": {\n            "command": "db-mcp"\n        }\n    }\n}\n',
  '.codex/config.toml': 'model = "x"\n',
  '.agents/skills/other/SKILL.md': 'mine',
};

for (const agent of ['claude', 'codex', 'cursor', 'gemini', 'opencode', 'other', 'all']) {
  test(`init rồi uninstall --agent ${agent}: dự án về đúng từng byte, cả khi trống`, t => {
    for (const files of [USER, {}]) {
      const dir = project(t, files), before = snapshot(dir);
      const r = run(dir, 'init', '--agent', agent, '--with-mcp');
      assert.equal(r.code, 0, r.out);
      const skill = agent === 'claude' ? '.claude/skills/uxvocab/SKILL.md' : agent === 'other' ? 'docs/uxvocab/glossary.md' : '.agents/skills/uxvocab/SKILL.md';
      assert.ok(existsSync(join(dir, skill)));
      const once = snapshot(dir);
      assert.match(run(dir, 'init', '--agent', agent, '--with-mcp').out, /Nothing to change/);
      assert.deepEqual(snapshot(dir), once, 'chạy lại không đổi gì');
      assert.equal(run(dir, 'uninstall').code, 0);
      assert.deepEqual(snapshot(dir), before);
    }
  });
}

test('khối hướng dẫn vào đúng file agent đọc', t => {
  const a = project(t, { 'CLAUDE.md': 'x\n' }); run(a, 'init', '--agent', 'claude');
  assert.match(readFileSync(join(a, 'CLAUDE.md'), 'utf8'), /^x\n\n<!-- unfloaty:start -->/);
  assert.ok(!existsSync(join(a, 'AGENTS.md')));
  const b = project(t, { 'CLAUDE.md': '@AGENTS.md\n' }); run(b, 'init', '--agent', 'claude');
  assert.equal(readFileSync(join(b, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  assert.ok(existsSync(join(b, 'AGENTS.md')));
});

test('xung đột: dừng, không ghi gì', t => {
  const cases = [
    { '.agents/skills/uxvocab/SKILL.md': 'my own skill' },
    { 'AGENTS.md': '<!-- unfloaty:start -->\nno end\n' },
    { '.mcp.json': '{ // comment\n}' },
  ];
  for (const files of cases) {
    const dir = project(t, files), before = snapshot(dir);
    const r = run(dir, 'init', '--with-mcp');
    assert.equal(r.code, 1, r.out);
    assert.deepEqual(snapshot(dir), before);
  }
});

test('file skill người dùng đã sửa: update từ chối, --force thay, uninstall giữ lại', t => {
  const dir = project(t); run(dir, 'init', '--agent', 'codex', '--skill', 'uxvocab');
  const f = join(dir, '.agents/skills/uxvocab/SKILL.md'), original = readFileSync(f, 'utf8');
  assert.ok(!existsSync(join(dir, '.agents/skills/unfloaty')));
  writeFileSync(f, 'edited');
  assert.equal(run(dir, 'update').code, 1);
  assert.equal(readFileSync(f, 'utf8'), 'edited');
  assert.equal(run(dir, 'update', '--force').code, 0);
  assert.equal(readFileSync(f, 'utf8'), original);
  writeFileSync(f, 'edited');
  assert.match(run(dir, 'uninstall').out, /kept files you changed: SKILL\.md/);
  assert.deepEqual(Object.values(snapshot(dir)), ['edited']);
});

test('update xoá file cũ không còn trong bản mới, giữ file riêng của người dùng', t => {
  const dir = project(t); run(dir, 'init', '--agent', 'codex', '--skill', 'uxvocab');
  const base = join(dir, '.agents/skills/uxvocab'), mf = join(base, MANIFEST), m = JSON.parse(readFileSync(mf, 'utf8'));
  writeFileSync(join(base, 'old.md'), ''); m.files['old.md'] = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'; writeFileSync(mf, JSON.stringify(m));
  writeFileSync(join(base, 'notes.md'), 'mine');
  assert.equal(run(dir, 'update').code, 0);
  assert.ok(!existsSync(join(base, 'old.md')) && existsSync(join(base, 'notes.md')));
});

test('server MCP "unfloaty" riêng của người dùng được giữ nguyên', t => {
  const own = '{"mcpServers":{"unfloaty":{"command":"node","args":["local.mjs"]}}}';
  const dir = project(t, { '.mcp.json': own });
  run(dir, 'init', '--agent', 'claude', '--with-mcp'); run(dir, 'uninstall');
  assert.equal(readFileSync(join(dir, '.mcp.json'), 'utf8'), own);
});

test('không có --with-mcp thì không tạo cấu hình MCP; --dry-run không ghi; tham số sai → 2', t => {
  const dir = project(t);
  assert.match(run(dir, 'init', '--dry-run').out, /\[dry run\] write/);
  assert.deepEqual(snapshot(dir), {});
  assert.equal(run(dir, 'init', '--agent', 'nope').code, 2);
  run(dir, 'init');
  for (const f of ['.mcp.json', '.cursor/mcp.json', '.codex/config.toml']) assert.ok(!existsSync(join(dir, f)), f);
});

test('manifest trỏ ra ngoài thư mục, hoặc thư mục là liên kết: từ chối', t => {
  const dir = project(t, { 'keep.txt': '', [`.agents/skills/uxvocab/${MANIFEST}`]: JSON.stringify({ by: 'unfloaty', files: { '../../../keep.txt': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' } }) });
  assert.equal(run(dir, 'uninstall').code, 1);
  assert.ok(existsSync(join(dir, 'keep.txt')));
  const outside = project(t), linked = project(t);
  symlinkSync(outside, join(linked, '.agents'), 'junction');
  assert.equal(run(linked, 'init', '--agent', 'codex').code, 1);
  assert.deepEqual(snapshot(outside), {});
});

test('editBlock: thay đúng khối, giữ phần trước và sau', () => {
  assert.equal(editBlock('a\n<!-- unfloaty:start -->\nold\n<!-- unfloaty:end -->\nb\n', '<!-- unfloaty:start -->\nnew\n<!-- unfloaty:end -->'), 'a\n<!-- unfloaty:start -->\nnew\n<!-- unfloaty:end -->\nb\n');
});
