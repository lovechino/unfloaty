// Phạm vi (dự án, mọi dự án), chọn phần, câu hỏi trong terminal, và nâng cấp từ 0.3.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { createHash } from 'node:crypto';
import { MANIFEST, SKILLS, runInstall } from '../src/install.mjs';
import { project, run, runAt, snapshot, USER } from './helpers.mjs';

// ---------- phạm vi và phần

const at = (dir, root = '.agents/skills') => existsSync(join(dir, root)) ? readdirSync(join(dir, root)).sort() : [];
const both = dir => { assert.deepEqual(at(dir, '.claude/skills'), at(dir)); return at(dir); };
const manifest = (dir, skill, root = '.agents/skills') => JSON.parse(readFileSync(join(dir, root, skill, MANIFEST), 'utf8'));
const ALL = ['unfloaty', 'unfloaty-2d', 'unfloaty-3d', 'uxmotion', 'uxvocab'];

test('không TTY, không cờ: cài mọi phần vào dự án, không hỏi, không đụng home', t => {
  const dir = project(t), home = project(t), r = runAt(home, dir, 'init');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(both(dir), ALL);
  assert.match(r.out, /Installed every part\. Use --target and --dim to choose\./);
  assert.ok(readFileSync(join(dir, 'AGENTS.md'), 'utf8').includes('unfloaty:start'));
  assert.deepEqual(snapshot(home), {});
});

for (const [args, want] of [
  ['--target game --dim 3d', ['unfloaty', 'unfloaty-3d']],
  ['--target game --dim 2d', ['unfloaty', 'unfloaty-2d']],
  ['--target=game --dim=both', ['unfloaty', 'unfloaty-2d', 'unfloaty-3d']],
  ['--target game', ['unfloaty', 'unfloaty-2d', 'unfloaty-3d']],
  ['--dim 3d', ['unfloaty', 'unfloaty-3d', 'uxvocab']],
  ['--target web --dim 2d', ['uxmotion', 'uxvocab']],
  ['--target web --dim 3d', ['uxvocab']],
  ['--target web', ['uxmotion', 'uxvocab']],
  ['--skill uxmotion', ['uxmotion']],
  ['--skill uxvocab', ['uxvocab']],
  ['--parts game-3d,web-2d', ['unfloaty', 'unfloaty-3d', 'uxmotion', 'uxvocab']],
  ['--skill unfloaty-3d', ['unfloaty', 'unfloaty-3d']],
  ['--skill unfloaty', ['unfloaty']],
  ['--all', ALL], ['-y', ALL], ['--target all --dim all', ALL], ['--parts all', ALL],
]) test(`init ${args} → ${want.join(', ')}`, t => {
  const dir = project(t), r = run(dir, 'init', ...args.split(' '));
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(both(dir), want);
  assert.equal(/coming soon: /.test(r.out), /web$|web.*3d|^--dim|--(target|parts) all/.test(args), r.out); // chỉ nhắc khi người dùng chọn đích danh phần web chưa có
  assert.equal(/unfloaty alone/.test(r.out), args === '--skill unfloaty');
});

test('tổ hợp sai → mã 2, không ghi gì', t => {
  const dir = project(t), home = project(t);
  for (const a of ['--parts game-2d --target game', '--parts game-2d --dim 2d', '--all --skill uxvocab', '--target', '--target nope', '--dim 4d', '--parts game', '--scope', '--scope moon', '-g -p', '-g --dir .', '-g --agent other', '--target --dim 2d', '-g=1'])
    assert.equal(runAt(home, dir, 'init', ...a.split(' ')).code, 2, a);
  assert.equal(runAt(home, dir, 'update', '--parts', 'game-3d').code, 2);
  assert.deepEqual([snapshot(dir), snapshot(home)], [{}, {}]);
});

test('-g: chỉ ghi hai thư mục skill trong home; dự án và file hướng dẫn chung giữ nguyên; gỡ xong về như cũ', t => {
  const theirs = { '.claude/CLAUDE.md': 'mine\n', '.claude/skills/other/SKILL.md': 'x', '.claude.json': '{}', 'AGENTS.md': 'mine\n' };
  const home = project(t, theirs), dir = project(t, USER), before = [snapshot(home), snapshot(dir)];
  const r = runAt(home, dir, 'init', '-g', '--target', 'game', '--dim', '3d', '--with-mcp');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(at(home), ['unfloaty', 'unfloaty-3d']);
  assert.deepEqual(at(home, '.claude/skills'), ['other', 'unfloaty', 'unfloaty-3d']);
  assert.deepEqual(snapshot(dir), before[1]);
  for (const f of Object.keys(theirs)) assert.equal(readFileSync(join(home, f), 'utf8'), theirs[f], f);
  assert.ok(!existsSync(join(home, '.mcp.json')) && !existsSync(join(home, '.cursor')) && !existsSync(join(home, '.codex')));
  assert.match(r.out, /claude mcp add --scope user unfloaty -- npx -y unfloaty mcp/);
  assert.equal(manifest(home, 'unfloaty-3d').scope, 'global');
  assert.match(runAt(home, dir, 'update').out, /No installed skills found here/);
  assert.match(runAt(home, dir, 'update', '--scope', 'global').out, /Nothing to change/);
  assert.equal(runAt(home, dir, 'uninstall', '-g').code, 0);
  assert.deepEqual([snapshot(home), snapshot(dir)], before);
  assert.ok(existsSync(join(home, '.agents/skills')), 'thư mục skill chung không bị xoá');
});

test('-g: thư mục trùng tên của người khác → dừng, không ghi gì', t => {
  const home = project(t, { '.claude/skills/unfloaty-3d/SKILL.md': 'theirs' }), before = snapshot(home);
  const r = runAt(home, project(t), 'init', '-g', '--dim', '3d');
  assert.equal(r.code, 1);
  assert.match(r.out, /~\/\.claude\/skills\/unfloaty-3d: already exists/);
  assert.deepEqual(snapshot(home), before);
});

test('skill có ở cả hai phạm vi: báo có hai bản, cả hai chiều', t => {
  const home = project(t), dir = project(t);
  assert.doesNotMatch(runAt(home, dir, 'init', '--skill', 'uxvocab').out, /two copies/);
  assert.match(runAt(home, dir, 'init', '-g', '--skill', 'uxvocab').out, /uxvocab is also installed in this project/);
  assert.match(runAt(home, dir, 'init').out, /uxvocab is also installed for all your projects/);
});

test('init lần hai: giống thì không đổi gì; thêm phần thì chỉ thêm thư mục còn thiếu', t => {
  const dir = project(t); run(dir, 'init', '--target', 'game', '--dim', '2d');
  const before = snapshot(dir);
  assert.match(run(dir, 'init', '--target', 'game', '--dim', '2d').out, /Nothing to change/);
  run(dir, 'init', '--target', 'game', '--dim', '3d');
  assert.deepEqual(both(dir), ['unfloaty', 'unfloaty-2d', 'unfloaty-3d']);
  const now = snapshot(dir);
  for (const f of Object.keys(now)) if (!f.includes('unfloaty-3d')) assert.equal(now[f], before[f], f);
  assert.match(run(dir, 'update').out, /Nothing to change/);
});

test('uninstall một phần: lõi ở lại khi còn phần cần nó, đi theo phần cuối; khối hướng dẫn và MCP đi sau cùng', t => {
  const dir = project(t); run(dir, 'init', '--with-mcp');
  run(dir, 'uninstall', '--parts', 'game-3d');
  assert.deepEqual(both(dir), ['unfloaty', 'unfloaty-2d', 'uxmotion', 'uxvocab']);
  assert.match(run(dir, 'uninstall', '--parts', 'game-3d').out, /not installed here/);
  assert.deepEqual(both(dir), ['unfloaty', 'unfloaty-2d', 'uxmotion', 'uxvocab']);
  run(dir, 'uninstall', '--target', 'game', '--dim', '2d');
  assert.deepEqual(both(dir), ['uxmotion', 'uxvocab']);
  assert.ok(existsSync(join(dir, 'AGENTS.md')) && existsSync(join(dir, '.mcp.json')));
  run(dir, 'uninstall', '--target', 'web');
  assert.deepEqual(snapshot(dir), {});
});

test('web: hai skill không cần nhau; gỡ cái này không kéo theo cái kia; khối hướng dẫn đi sau cùng', t => {
  for (const [args, left] of [[['--skill', 'uxmotion'], ['uxvocab']], [['--parts', 'web-2d'], ['uxvocab']], [['--skill', 'uxvocab'], ['uxmotion']]]) {
    const dir = project(t); run(dir, 'init', '--target', 'web');
    run(dir, 'uninstall', ...args); assert.deepEqual(both(dir), left, args.join(' ')); assert.ok(existsSync(join(dir, 'AGENTS.md')));
    const before = snapshot(dir); assert.match(run(dir, 'uninstall', ...args).out, /not installed here/); assert.deepEqual(snapshot(dir), before);
    run(dir, 'uninstall', '--target', 'web'); assert.deepEqual(snapshot(dir), {});
  }
  const dir = project(t); run(dir, 'init', '--skill', 'uxvocab'); assert.match(run(dir, 'update').out, /Nothing to change/); assert.deepEqual(both(dir), ['uxvocab'], 'update không tự thêm skill');
  const other = project(t); run(other, 'init', '--agent', 'other', '--skill', 'uxmotion'); assert.match(readFileSync(join(other, 'docs/uxmotion/glossary.md'), 'utf8'), /^# Web motion vocabulary/);
});

const GAME_AND_UX = ALL.filter(s => s !== 'uxmotion');
/** Dựng lại bản cài của 0.3.1: một skill unfloaty có cả code, manifest không có part. */
function old031(t) {
  const dir = project(t); run(dir, 'init', '--skill', 'unfloaty,uxvocab');
  for (const r of ['.agents/skills', '.claude/skills']) for (const s of ['unfloaty', 'uxvocab']) {
    const base = join(dir, r, s), f = join(base, MANIFEST), m = JSON.parse(readFileSync(f, 'utf8'));
    if (s === 'unfloaty') { mkdirSync(join(base, 'assets/code/godot'), { recursive: true }); writeFileSync(join(base, 'assets/code/godot/old.gd'), 'x'); m.files['assets/code/godot/old.gd'] = createHash('sha256').update('x').digest('hex'); }
    writeFileSync(f, JSON.stringify({ by: 'unfloaty', files: m.files }, null, 2) + '\n');
  }
  return dir;
}

test('nâng từ 0.3.1: update tách skill game làm ba và nói rõ; uxvocab giữ nguyên', t => {
  const dir = old031(t), r = run(dir, 'update');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /now split into unfloaty, unfloaty-2d, unfloaty-3d/);
  assert.doesNotMatch(r.out, /uxvocab: the older version/);
  assert.deepEqual(both(dir), GAME_AND_UX, 'uxmotion không tự chui vào');
  assert.ok(!existsSync(join(dir, '.agents/skills/unfloaty/assets/code')), 'code cũ trong lõi được dọn');
  assert.deepEqual(GAME_AND_UX.map(s => manifest(dir, s).part), ['game', 'game-2d', 'game-3d', 'web']);
  assert.match(run(dir, 'update').out, /Nothing to change/);
});

test('nâng từ 0.3.1: init một phần không làm mất phần kia; gỡ một phần thì yêu cầu update trước; file đã sửa thì dừng', t => {
  const a = old031(t); run(a, 'init', '--target', 'game', '--dim', '3d');
  assert.deepEqual(both(a), GAME_AND_UX);
  const b = old031(t), before = snapshot(b), r = run(b, 'uninstall', '--parts', 'game-3d');
  assert.equal(r.code, 1); assert.match(r.out, /run update first/); assert.deepEqual(snapshot(b), before);
  const c = old031(t); writeFileSync(join(c, '.agents/skills/unfloaty/SKILL.md'), 'edited'); const edited = snapshot(c);
  assert.equal(run(c, 'update').code, 1); assert.deepEqual(snapshot(c), edited);
  const d = old031(t); run(d, 'uninstall'); assert.deepEqual(snapshot(d), {});
});

test('skill do trình cài khác liên kết vào: chỉ là xung đột khi mình cần đúng tên đó', t => {
  const outside = project(t, { 'SKILL.md': 'theirs' }), dir = project(t, { '.claude/skills/x/SKILL.md': '' });
  symlinkSync(outside, join(dir, '.claude/skills/unfloaty'), 'junction');
  assert.equal(run(dir, 'init', '--target', 'web').code, 0);
  assert.equal(run(dir, 'init', '--target', 'game').code, 1);
  assert.equal(run(dir, 'uninstall').code, 0);
  assert.equal(readFileSync(join(outside, 'SKILL.md'), 'utf8'), 'theirs');
});

test('list và --list: phần, phiên bản, file đã sửa; không ghi gì', t => {
  const home = project(t), dir = project(t); runAt(home, dir, 'init', '--target', 'game', '--dim', '3d');
  writeFileSync(join(dir, '.agents/skills/unfloaty-3d/SKILL.md'), 'edited');
  const before = snapshot(dir);
  for (const a of [['list'], ['--list'], ['init', '--list']]) {
    const { code, out } = runAt(home, dir, ...a);
    assert.equal(code, 0); assert.match(out, /web-3d +uxvocab \(Web 3D scenes: coming soon\)/);
    assert.match(out, /\.agents\/skills\/unfloaty-3d +\d+\.\d+\.\d+ +you changed: SKILL\.md/); assert.match(out, /All your projects \(~\):\n +nothing installed/);
  }
  assert.deepEqual([snapshot(dir), snapshot(home)], [before, {}]);
});

// ---------- hỏi trong terminal (TTY giả)

async function answer(t, keys, { args = ['init'], env = {}, tty = true, files = {} } = {}) {
  const dir = project(t, files), home = project(t), stdin = new PassThrough(), lines = []; let screen = '', raw = [];
  if (tty) stdin.isTTY = true; stdin.setRawMode = v => raw.push(v);
  const stdout = { isTTY: tty, columns: 100, write: s => { screen += s; } };
  stdin.write(keys);
  const code = await runInstall(args, { cwd: dir, stdin, stdout, env: { UNFLOATY_HOME: home, ...env }, log: s => lines.push(s), error: s => lines.push(s) });
  if (raw.length) assert.equal(raw.at(-1), false, 'trả terminal về bình thường');
  return { code, dir, home, screen, asked: raw.length > 0, out: lines.join('\n') };
}
const DOWN = '\x1b[B';

test('TTY: Enter liên tục → dự án này, game và web, 2D; phần web chưa có hiện "coming soon"', async t => {
  const r = await answer(t, '\r\r\r\r\r');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(both(r.dir), ['unfloaty', 'unfloaty-2d', 'uxmotion', 'uxvocab']);
  assert.deepEqual(snapshot(r.home), {});
  assert.doesNotMatch(r.screen, /Web 2D motion/); assert.match(r.screen, /Web 3D scenes \(coming soon\)/);
});

test('TTY: chọn global, chỉ game, chỉ 3D', async t => {
  const r = await answer(t, `${DOWN}\r\r${DOWN} \r ${DOWN} \ry`);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(at(r.home), ['unfloaty', 'unfloaty-3d']);
  assert.deepEqual(snapshot(r.dir), {});
});

test('TTY: "Everything" bỏ qua hai câu sau; chỉ web thì không hỏi 2D hay 3D; phải chọn ít nhất một', async t => {
  const all = await answer(t, `\r${DOWN}\r\r`);
  assert.deepEqual(both(all.dir), ALL); assert.doesNotMatch(all.screen, /What do you build/);
  const web = await answer(t, '\r\r \r\r');
  assert.deepEqual(both(web.dir), ['uxmotion', 'uxvocab']); assert.doesNotMatch(web.screen, /2D or 3D/);
  const none = await answer(t, `\r\r ${DOWN} \r \r\r`);
  assert.match(none.screen, /Select at least one/); assert.deepEqual(both(none.dir), ['uxmotion', 'uxvocab']);
});

test('TTY: trả lời n, Ctrl+C, Esc hoặc hết đầu vào → không ghi gì, mã 1', async t => {
  for (const keys of ['\r\r\r\rn', '\r\x03', '\x03']) {
    const r = await answer(t, keys, { files: USER });
    assert.equal(r.code, 1); assert.match(r.out, /Nothing was changed/); assert.deepEqual(Object.values(snapshot(r.dir)).sort(), Object.values(USER).sort());
  }
});

test('không hỏi khi: CI, không TTY, -y, có cờ chọn phần; chỉ --scope thì bỏ đúng câu phạm vi', async t => {
  for (const o of [{ env: { CI: '1' } }, { tty: false }, { args: ['init', '-y'] }, { args: ['init', '--dim', '2d'] }, { args: ['init', '--all'] }, { args: ['init', '--skill', 'uxvocab'] }]) {
    const r = await answer(t, '', o); assert.equal(r.code, 0); assert.equal(r.asked, false); assert.ok(both(r.dir).length);
  }
  const g = await answer(t, '\r\r\r\r', { args: ['init', '-g'] });
  assert.ok(g.asked); assert.doesNotMatch(g.screen, /Where should/); assert.deepEqual(at(g.home), ['unfloaty', 'unfloaty-2d', 'uxmotion', 'uxvocab']);
  const dry = await answer(t, '\r\r\r\r', { args: ['init', '--dry-run'] });
  assert.equal(dry.code, 0); assert.deepEqual(snapshot(dry.dir), {});
});

test('SKILLS khớp các thư mục skill thật', () => assert.deepEqual([...SKILLS].sort(), readdirSync(join(import.meta.dirname, '..', '..', '..', 'skills')).sort()));
