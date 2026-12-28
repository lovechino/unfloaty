// uxmotion is a draft: it is built and checked, but it must never reach skills/, because users can install that folder as it is on main.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildPackFiles, checkSkillFrontmatter, duplicateIds } from '../lab/pack/build-pack.mjs';
import { lookup } from '../lab/pack/lookup.mjs';

const { files, drafts } = buildPackFiles(), base = 'skills/uxmotion', md = drafts[`${base}/SKILL.md`], g = JSON.parse(drafts[`${base}/assets/glossary.json`]);
const other = s => JSON.parse(files[`skills/${s}/assets/glossary.json`]);

test('the draft does not ship: not in skills/, pack/, the installer or the marketplace', () => {
  assert.ok(md);
  assert.deepEqual(Object.keys(files).filter(f => /uxmotion|web-motion/.test(f)), []);
  assert.ok(!existsSync(new URL('../skills/uxmotion', import.meta.url)));
  for (const f of ['packages/unfloaty/src/parts.json', '.claude-plugin/marketplace.json']) assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /uxmotion/, f);
});

test('the skill is well formed, and every link and id in it exists', () => {
  assert.deepEqual(checkSkillFrontmatter('uxmotion', md), []);
  const ids = new Set(g.terms.map(t => t.id));
  for (const [, link] of md.matchAll(/\]\(((?:references|assets)\/[^)]+|[A-Z]+\.md)\)/g)) assert.ok(drafts[`${base}/${link}`], link);
  for (const [, id] of md.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) assert.ok(ids.has(id), id);
  for (const t of g.terms) {
    assert.ok(t.definition.en && t.how_to?.length && t.pitfalls?.length && t.sources.length, t.id);
    for (const r of t.related ?? []) assert.ok(ids.has(r), `${t.id} → ${r}`);
  }
  for (const f of ['README.md', 'reorder.js', 'change-view.js']) assert.ok(drafts[`${base}/assets/code/${f}`], f);
  assert.match(drafts[`${base}/LICENSE.md`], /`assets\/code\/`, `scripts\/`\): Apache/);
  assert.doesNotMatch(drafts['pack/glossary-web-motion.md'], /references\/|scripts\/lookup|check\.mjs|assets\/code\//);
});

test('no id lives in two web skills', () => {
  const t = id => ({ terms: [{ id }], clarify_only: [] });
  assert.deepEqual(duplicateIds([{ skill: 'uxvocab', g: other('uxvocab') }, { skill: 'uxmotion', g }]), []);
  assert.equal(duplicateIds([{ skill: 'a', g: t('toast') }, { skill: 'b', g: t('toast') }]).length, 1);
});

test('lookup: complaints that are not listed word for word still find their term', () => {
  for (const [id, s] of [
    ['layout-animation', 'when I sort the table I lose track of the row I was on'],
    ['layout-animation', 'sắp xếp lại theo giá là tôi không biết món nào nằm đâu'],
    ['pause-control', 'I cannot stop the slideshow on my tablet'],
    ['pause-control', 'băng ảnh tự chạy nhanh quá, chưa kịp đọc'],
    ['stagger', 'the menu items trickle in one after another'],
    ['stagger', 'phải đợi mãi danh sách mới hiện đủ'],
    ['view-transition', 'the screen flashes blank whenever I switch tabs'],
    ['view-transition', 'bấm đổi tab là màn hình chớp trắng'],
    ['scroll-hijacking', 'this page fights my scroll wheel all the time'],
    ['scroll-hijacking', 'cuộn chuột mà trang cứ không nghe lời'],
  ]) assert.equal(lookup(g, s)[0]?.id, id, s);
  assert.equal(lookup(g, 'can you make it feel alive')[0].clarify, true);
});

test('lookup: complaints for the other skills find nothing here', () => {
  for (const s of ['the animations make me dizzy', 'the text jumps while I read', 'nút nhỏ quá bấm hay trượt', 'hits feel weak', 'nhảy hụt mép oan', 'make the header blue', 'thêm số điện thoại ở cuối trang']) assert.deepEqual(lookup(g, s), [], s);
});
