import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGlossary, wikitextToPlain, readBalancedTemplate, splitTemplateParams, decodeEntities, splitDefn } from '../lab/collect/wikitext.mjs';

test('readBalancedTemplate xử lý template lồng nhau', () => {
  const s = 'x {{a|{{b|c}}|d}} y';
  assert.equal(readBalancedTemplate(s, 2).text, '{{a|{{b|c}}|d}}');
});

test('splitTemplateParams không tách | nằm trong link hay template con', () => {
  const p = splitTemplateParams('{{term|[[A|B]]|content={{x|y}}}}');
  assert.equal(p.name, 'term');
  assert.deepEqual(p.positional, ['[[A|B]]']);
  assert.equal(p.named.content, '{{x|y}}');
});

test('wikitextToPlain bỏ ref, giữ chữ của gli, gỡ link và in đậm', () => {
  const s = "An '''object''' that gives an extra {{gli|life}} in [[Platform game|platformers]].<ref>{{cite web|url=x}}</ref>";
  assert.equal(wikitextToPlain(s), 'An object that gives an extra life in platformers.');
});

test('parseGlossary ghép term với defn và ghi section', () => {
  const w = `==C==\n{{term|Coyote time}}\n{{defn|A mechanic {{gli|jump}} late.<ref>r</ref>}}\n==D==\n{{Term|Double jump|content=[[Double jump]]}}\n{{Defn|Also air jump. Jump twice.}}`;
  const out = parseGlossary(w);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0], { term: 'Coyote time', aliases: [], definition: 'A mechanic jump late.', section: 'C' });
  assert.equal(out[1].section, 'D');
  assert.deepEqual(out[1].aliases, ['air jump']);
});

test('parseGlossary bỏ defn mồ côi (không có term đứng trước)', () => {
  assert.deepEqual(parseGlossary('{{defn|orphan}}'), []);
});

test('splitTemplateParams: "1=..." là tham số vị trí 1 (như MediaWiki), không phải tham số có tên', () => {
  const p = splitTemplateParams('{{defn|1=An item: a=b. See {{gli|x}}.}}');
  assert.deepEqual(p.positional, ['An item: a=b. See {{gli|x}}.']);
  assert.deepEqual(p.named, {});
  assert.deepEqual(splitTemplateParams('{{t|a|2=c}}').positional, ['a', 'c']);
  assert.deepEqual(splitTemplateParams('{{t|2=c}}').positional, ['', 'c']);
});

test('parseGlossary: {{Defn|1=...}} không cho ra định nghĩa rỗng', () => {
  const out = parseGlossary('{{term|Item}}\n{{Defn|1=An object the player can pick up, e.g. HP=health.}}');
  assert.equal(out[0].definition, 'An object the player can pick up, e.g. HP=health.');
});

test('wikitextToPlain: thay tag (kể cả <br>) bằng khoảng trắng và giải mã entity', () => {
  assert.equal(wikitextToPlain("Also ''guild''<br>An organized group"), 'Also guild An organized group');
  assert.equal(wikitextToPlain('a<br/>b<span>c</span>d'), 'a b c d');
  assert.equal(decodeEntities('A&nbsp;B &quot;C&quot; D&#039;s &#x27;E&#x27; &amp; &unknown;'), 'A B "C" D\'s \'E\' & &unknown;');
});

test('splitDefn: alias trên dòng riêng (hatnote hoặc <br>) không nuốt câu định nghĩa', () => {
  assert.deepEqual(splitDefn("Also ''guild''<br>An organized group of players."), { aliases: ['guild'], definition: 'An organized group of players.' });
  assert.deepEqual(splitDefn("{{ghat|Also '''guild'''}}An organized group."), { aliases: ['guild'], definition: 'An organized group.' });
  assert.deepEqual(splitDefn("{{ghat|Also '''triple A'''.}}A high-budget game."), { aliases: ['triple A'], definition: 'A high-budget game.' });
  assert.deepEqual(splitDefn("{{ghat|Also: '''infinite health''', '''invincibility'''}}\nA cheat."), { aliases: ['infinite health', 'invincibility'], definition: 'A cheat.' });
  assert.deepEqual(splitDefn("{{ghat|Also '''K/D''', '''KTD''', or '''KDR'''}}A statistic."), { aliases: ['K/D', 'KTD', 'KDR'], definition: 'A statistic.' });
  // Dạng cũ trên cùng dòng vẫn được nhận, định nghĩa giữ nguyên
  assert.deepEqual(splitDefn('Also air jump. Jump twice.'), { aliases: ['air jump'], definition: 'Also air jump. Jump twice.' });
});
