// Skill game tách ba thư mục: mỗi ghi chú engine nằm đúng một chỗ, phần 2D và 3D không lẫn nhau, liên kết nào cũng có thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { buildPackFiles, checkSkillFrontmatter, codeDim, dimLeaks, engineLines } from '../lab/pack/build-pack.mjs';

const root = join(import.meta.dirname, '..'), { files } = buildPackFiles();
const notes = JSON.parse(readFileSync(join(root, 'data/glossary/pack_notes_v1.json'), 'utf8')).notes;
const has = (p, line) => files[p].includes(`- ${line}\n`);

test('mỗi ghi chú engine nằm đúng ở phần của nó; bản một file có đủ', () => {
  let n = 0;
  for (const [id, t] of Object.entries(notes)) for (const list of Object.values(t.engines ?? {})) for (const { dim, text } of list) {
    n++;
    assert.deepEqual([has(`skills/unfloaty/references/terms/${id}.md`, text), has('skills/unfloaty-2d/references/engine-notes.md', text), has('skills/unfloaty-3d/references/engine-notes.md', text)], [dim === 'any', dim === '2d', dim === '3d'], `${id}: ${text}`);
    assert.ok(has('pack/glossary-game.md', text), text);
  }
  assert.ok(n > 40);
});

test('phần 2D và 3D không lẫn nhau, và cổng kiểm bắt được khi lẫn', () => {
  assert.deepEqual(dimLeaks(files), []);
  assert.equal(dimLeaks({ 'skills/unfloaty-2d/references/engine-notes.md': 'Use `Camera3D`.' }).length, 1);
  assert.equal(dimLeaks({ 'skills/unfloaty-3d/assets/code/x.gd': 'extends CharacterBody2D' }).length, 1);
  assert.deepEqual(['godot/knockback_3d.gd', 'godot/knockback.gd', 'godot/press_memory.gd', 'phaser/hitstop.js'].map(codeDim), ['3d', '2d', 'any', '2d']);
  assert.throws(() => engineLines({ godot: ['không có dim'] }), /thiếu dim/);
});

test('mọi liên kết và đường dẫn sang skill bên cạnh đều có thật', () => {
  for (const skill of ['unfloaty', 'unfloaty-2d', 'unfloaty-3d']) {
    const md = files[`skills/${skill}/SKILL.md`], base = `skills/${skill}`;
    assert.deepEqual(checkSkillFrontmatter(skill, md), []);
    for (const [, link] of md.matchAll(/\]\(([^)#]+)\)/g)) assert.ok(files[`${base}/${link}`], `${skill}: ${link}`);
  }
  for (const [p, md] of Object.entries(files)) if (p.startsWith('skills/unfloaty') && p.endsWith('.md'))
    for (const [, path] of md.matchAll(/`((?:\.\.\/)+unfloaty[\w./-]*)`/g)) { const to = posix.normalize(posix.join(posix.dirname(p), path)); assert.ok(Object.keys(files).some(f => f.startsWith(to)), `${p}: ${path}`); }
});

test('thuật ngữ trỏ sang phần nào thì phần đó có mục ấy; thiếu lõi thì SKILL.md chỉ cách thêm', () => {
  for (const [p, md] of Object.entries(files)) for (const [, dim] of md.matchAll(/unfloaty-(2d|3d)\/references\/engine-notes\.md/g)) {
    const id = p.match(/skills\/unfloaty\/references\/terms\/(.+)\.md$/)?.[1];
    if (id) assert.ok(files[`skills/unfloaty-${dim}/references/engine-notes.md`].includes(`\n## ${id}\n`), `${id} ${dim}`);
  }
  for (const d of ['2d', '3d']) assert.ok(files[`skills/unfloaty-${d}/SKILL.md`].includes(`npx unfloaty init --target game --dim ${d}`));
});

test('lookup --id gộp ghi chú của các phần nằm cạnh', () => {
  const r = spawnSync(process.execPath, [join(root, 'skills/unfloaty/scripts/lookup.mjs'), '--id=knockback'], { encoding: 'utf8' });
  const e = JSON.parse(r.stdout).engines;
  assert.ok(e.godot.length === 2 && e.roblox.length === 2);
});

test('mỗi phần cài được là một plugin riêng, plugin unfloaty vẫn đủ mọi skill', () => {
  const m = JSON.parse(readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8')), by = Object.fromEntries(m.plugins.map(p => [p.name, p]));
  assert.equal(by.unfloaty.skills, undefined, 'không liệt kê thì Claude Code nạp cả thư mục skills/');
  assert.deepEqual(by['unfloaty-game-2d'].skills, ['./skills/unfloaty', './skills/unfloaty-2d']);
  assert.deepEqual(by['unfloaty-game-3d'].skills, ['./skills/unfloaty', './skills/unfloaty-3d']);
  assert.deepEqual(by['unfloaty-web'].skills, ['./skills/uxvocab', './skills/uxmotion']);
  for (const p of m.plugins) { assert.equal(p.version, by.unfloaty.version); for (const s of p.skills ?? []) assert.ok(files[`${s.slice(2)}/SKILL.md`], s); }
});
