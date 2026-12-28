// uxmotion: the files are complete, the installer and the plugin list know it, and the lookup finds the right term or nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPackFiles, checkSkillFrontmatter, duplicateIds } from '../lab/pack/build-pack.mjs';
import { lookup } from '../lab/pack/lookup.mjs';

const { files, drafts } = buildPackFiles(), base = 'skills/uxmotion', md = files[`${base}/SKILL.md`], g = JSON.parse(files[`${base}/assets/glossary.json`]);
const other = s => JSON.parse(files[`skills/${s}/assets/glossary.json`]);

test('released: in skills/ and pack/, no drafts left, and named by the installer, the plugin list and the agent snippet', () => {
  assert.deepEqual(drafts, {}); assert.ok(md && files['pack/glossary-web-motion.md']);
  for (const f of ['packages/unfloaty/src/parts.json', '.claude-plugin/marketplace.json', 'pack/templates/agent-snippet.md', 'README.md', 'packages/unfloaty/README.md', 'SECURITY.md']) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /uxmotion/, f);
});

test('scroll snapping is only named as a mistake: advising it caused two failed repairs in the final test', () => {
  const t = g.terms.find(t => t.id === 'scroll-hijacking');
  assert.doesNotMatch(t.how_to.join(), /snap/i); assert.equal(t.pitfalls.filter(p => /snap/i.test(p)).length, 1);
});

test('the skill is well formed, and every link and id in it exists', () => {
  assert.deepEqual(checkSkillFrontmatter('uxmotion', md), []);
  const ids = new Set(g.terms.map(t => t.id));
  for (const [, link] of md.matchAll(/\]\(((?:references|assets)\/[^)]+|[A-Z]+\.md)\)/g)) assert.ok(files[`${base}/${link}`], link);
  for (const [, id] of md.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) assert.ok(ids.has(id), id);
  for (const t of g.terms) {
    assert.ok(t.definition.en && t.how_to?.length && t.pitfalls?.length && t.sources.length, t.id);
    for (const r of t.related ?? []) assert.ok(ids.has(r), `${t.id} → ${r}`);
  }
  for (const f of ['README.md', 'reorder.js', 'change-view.js']) assert.ok(files[`${base}/assets/code/${f}`], f);
  assert.match(files[`${base}/LICENSE.md`], /`assets\/code\/`, `scripts\/`\): Apache/); assert.match(md, /^license: .*Apache-2\.0 for scripts\/ and assets\/code\//m);
  assert.doesNotMatch(files['pack/glossary-web-motion.md'], /references\/|scripts\/lookup|check\.mjs|assets\/code\//);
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

test('lookup: long sentences find their term by meaning, also without accents; Vietnamese words do not match English ones', () => {
  for (const [id, s] of [
    ['layout-animation', 'every time I filter the products they suddenly sit somewhere else and I cannot follow'], ['layout-animation', 'bam loc la may the nhay lung tung'],
    ['pause-control', 'the quotes keep changing on their own before I am done reading'], ['stagger', 'mấy cái tên cứ lần lượt hiện, chờ dài cổ'],
    ['view-transition', 'the old page vanishes and nothing is there for a moment'], ['scroll-hijacking', 'the site will not let me scroll at my own pace'],
  ]) assert.equal(lookup(g, s)[0]?.id, id, s);
  for (const s of ['the answers snap open and everything goes down in one go', 'the message is gone before I have read it', 'switch the background to white', 'sort the list by price', 'sắp xếp danh sách theo tên', 'the text jumps when I scroll', 'cho hien het danh sach']) assert.deepEqual(lookup(g, s), [], s);
  assert.deepEqual(Object.keys(g.cues.rules).sort(), g.terms.map(t => t.id).sort());
});

test('lookup: complaints for the other skills find nothing here', () => {
  for (const s of ['the animations make me dizzy', 'the text jumps while I read', 'nút nhỏ quá bấm hay trượt', 'hits feel weak', 'nhảy hụt mép oan', 'make the header blue', 'thêm số điện thoại ở cuối trang']) assert.deepEqual(lookup(g, s), [], s);
});
