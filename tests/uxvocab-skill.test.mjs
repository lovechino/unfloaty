// Skill UI/UX (uxvocab): đủ file, liên kết không gãy, tra cứu đúng, bản một file tự đứng được.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { buildPackFiles, parseSnippets, addExamples, MAX_SNIPPET_LINES } from '../lab/pack/build-pack.mjs';
import { lookup } from '../lab/pack/lookup.mjs';

const { files, skipped } = buildPackFiles();
const base = 'skills/uxvocab';
const g = JSON.parse(files[`${base}/assets/glossary.json`]);

test('uxvocab được sinh cùng unfloaty, không domain nào bị bỏ qua', () => {
  assert.deepEqual(skipped, []);
  assert.ok(files['skills/unfloaty/SKILL.md'] && files[`${base}/SKILL.md`]);
});

test('mọi liên kết và id nhắc trong SKILL.md, slop-signs, related đều tồn tại', () => {
  const ids = new Set([...g.terms, ...g.clarify_only].map(t => t.id));
  for (const [, link] of files[`${base}/SKILL.md`].matchAll(/\]\(((?:references|assets)\/[^)]+|[A-Z]+\.md)\)/g)) assert.ok(files[`${base}/${link}`], link);
  for (const [, id] of files[`${base}/SKILL.md`].matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) assert.ok(ids.has(id), id);
  for (const [, id] of files[`${base}/references/slop-signs.md`].matchAll(/`([a-z]+(?:-[a-z]+)*)`/g)) assert.ok(ids.has(id), id);
  for (const t of g.terms) for (const r of t.related ?? []) assert.ok(files[`${base}/references/terms/${r}.md`], `${t.id} → ${r}`);
});

test('mỗi thuật ngữ có định nghĩa tiếng Anh, cách cài, lỗi hay gặp và nguồn', () => {
  for (const t of g.terms) assert.ok(t.definition.en && t.how_to?.length && t.pitfalls?.length && t.sources.length, t.id);
});

test('ví dụ trước/sau: mục nào cũng có, ngắn, nằm trong file thuật ngữ và bản một file; không phải mẫu cả trang', () => {
  for (const t of g.terms) {
    const { before, after } = t.example;
    assert.ok((before + '\n' + after).split('\n').length <= MAX_SNIPPET_LINES, t.id);
    assert.notEqual(before, after, t.id);
    assert.doesNotMatch(before + after, /<(!doctype|html|head|body)\b/i, t.id);
    for (const f of [`${base}/references/terms/${t.id}.md`, 'pack/glossary-ui-ux.md']) for (const code of [before, after]) assert.ok(files[f].includes(code), `${t.id} trong ${f}`);
  }
  assert.ok(!files[`${base}/SKILL.md`].includes('```'), 'SKILL.md không chứa ví dụ');
});

test('parseSnippets, addExamples: sai quy ước thì báo lỗi', () => {
  const block = (side, code) => '```css ' + side + '\n' + code + '\n```\n';
  const ok = '## a\n' + block('before', 'a {}') + block('after', 'b {}');
  assert.deepEqual(parseSnippets(ok), { a: { lang: 'css', before: 'a {}', after: 'b {}' } });
  assert.throws(() => parseSnippets('## a\n' + block('after', 'b {}')), /before/);
  assert.throws(() => parseSnippets(ok + ok), /lặp/);
  assert.throws(() => parseSnippets('## a\n' + block('before', 'a {}') + block('after', Array(15).fill('b {}').join('\n'))), /dài/);
  assert.throws(() => parseSnippets('## a\n' + block('before', '#x {}') + block('after', 'b {}')), /bắt đầu bằng #/);
  assert.throws(() => addExamples({ domain: 'd', terms: [{ id: 'b' }] }, {}), /thiếu/);
  assert.throws(() => addExamples({ domain: 'd', terms: [] }, parseSnippets(ok)), /không accepted/);
});

test('tra cứu: lời than phiền ra đúng thuật ngữ, từ ô dù thì hỏi lại', () => {
  const top = s => lookup(g, s)[0];
  assert.equal(top('nút nhỏ quá bấm hay trượt').id, 'touch-target-size');
  assert.equal(top('the text jumps while I read').id, 'layout-shift');
  assert.equal(top('font sizes are all over the place').id, 'type-scale');
  for (const s of ['make it look modern', 'nhìn rối mắt', 'it looks AI-generated']) assert.equal(top(s)?.clarify, true, s);
});

test('bản một file có quy trình, dấu hiệu slop, và không trỏ tới file của skill', () => {
  const md = files['pack/glossary-ui-ux.md'];
  for (const s of ['## Fixing or changing', '## Checking an interface', '## Broken in any style', '## Signs of a generic', '## When to ask', '### Color scheme']) assert.ok(md.includes(s), s);
  assert.doesNotMatch(md, /references\/|scripts\/lookup/);
});

test('chỉ sửa và kiểm giao diện có sẵn: không hứa dựng trang mới, không bắt gỡ dấu hiệu khi người dùng không than phiền', () => {
  const md = files[`${base}/SKILL.md`], one = files['pack/glossary-ui-ux.md'];
  assert.match(md.split('\n---\n')[0], /Not for designing a new page/);
  for (const t of [md, one]) { assert.doesNotMatch(t, /## Creating|when creating a page|Name the default before you design/i); assert.match(t, /observations, not faults/); }
  assert.doesNotMatch(one, /check\.mjs|it lists as/);
});

test('plugin: marketplace trỏ gốc repo, có thư mục skills/', () => {
  assert.ok(existsSync(new URL('../.claude-plugin/marketplace.json', import.meta.url)));
});
