import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildGlossary, loadRaw, matchKind, REVIEW_STATUSES, DEFINITION_LICENSE, TYPICAL_PARAMS_NOTE } from '../lab/collect/build-glossary.mjs';

const DIR = join(import.meta.dirname, '..', 'data', 'glossary');
const read = f => JSON.parse(readFileSync(join(DIR, f), 'utf8'));

const prov = { source: 'wikipedia', title: 'G', url: 'u', revid: 1, license: 'CC BY-SA 4.0', retrieved_at: 't' };
const rawGlossary = { pages: [{ provenance: prov, entries: [{ term: 'Coyote time', definition: 'x' }] }] };
const rawEvidence = { evidence: [{ phrase: 'game feel', hits: [{ title: 'Game feel', provenance: prov }] }] };
const cand = (over = {}) => ({ id: 'a', term: 'A', definition: 'd', category: 'movement', vague_phrases: { vi: ['v'] }, sources: [{ kind: 'glossary', term: 'Coyote time' }], ...over });

test('buildGlossary gắn provenance khi nguồn khớp dữ liệu thô', () => {
  const { glossary, errors } = buildGlossary({ candidates: { candidates: [cand()] }, rawGlossary, rawEvidence });
  assert.deepEqual(errors, []);
  assert.equal(glossary.terms[0].provenance[0].license, 'CC BY-SA 4.0');
  assert.equal(glossary.terms[0].source_status, 'sourced');
});

test('buildGlossary báo lỗi khi nguồn không có trong dữ liệu thô (chống bịa nguồn)', () => {
  const bad = [cand({ sources: [{ kind: 'glossary', term: 'Made up' }] }), cand({ id: 'b', sources: [{ kind: 'page', phrase: 'game feel', title: 'Nope' }] })];
  const { errors } = buildGlossary({ candidates: { candidates: bad }, rawGlossary, rawEvidence });
  assert.ok(errors.some(e => /^a: không thấy mục glossary "Made up"/.test(e)));
  assert.ok(errors.some(e => /^b: không thấy trang "Nope"/.test(e)));
  // nguồn không khớp thì cũng không được tính là có nguồn
  assert.ok(errors.some(e => /^a: không có nguồn nào/.test(e)));
});

test('buildGlossary báo lỗi id trùng, thiếu cách nói tiếng Việt, không có nguồn', () => {
  const bad = [cand(), cand({ vague_phrases: { vi: [] } }), cand({ id: 'c', sources: [] })];
  const { errors } = buildGlossary({ candidates: { candidates: bad }, rawGlossary, rawEvidence });
  assert.ok(errors.some(e => /trùng/.test(e)));
  assert.ok(errors.some(e => /tiếng Việt/.test(e)));
  assert.ok(errors.some(e => /không có nguồn/.test(e)));
});

test('needs_source được đánh dấu riêng, không bị coi là có nguồn', () => {
  const { glossary, errors } = buildGlossary({ candidates: { candidates: [cand({ sources: [{ kind: 'needs_source' }] })] }, rawGlossary, rawEvidence });
  assert.deepEqual(errors, []);
  assert.equal(glossary.terms[0].source_status, 'needs_source');
});

// --- Kiểm tra trên dữ liệu thật ---
const hasData = existsSync(join(DIR, 'glossary_v0.json')) && existsSync(join(DIR, 'raw', 'wikipedia_glossary.json'));

test('glossary_v0.json khớp với lần build lại từ candidates + raw', { skip: !hasData && 'chưa chạy collect' }, () => {
  const { glossary, errors } = buildGlossary({ candidates: read('candidates_v0.json'), ...loadRaw(DIR) });
  assert.deepEqual(errors, []);
  assert.deepEqual(read('glossary_v0.json'), glossary);
});

test('glossary_v0 có khoảng 50 ứng viên, mỗi mục có nguồn + giấy phép hoặc đánh dấu needs_source', { skip: !hasData && 'chưa chạy collect' }, () => {
  const g = read('glossary_v0.json');
  assert.ok(g.terms.length >= 40 && g.terms.length <= 60, `có ${g.terms.length} mục`);
  for (const t of g.terms) {
    if (t.source_status === 'sourced') for (const p of t.provenance) {
      assert.ok(p.url && p.license && p.retrieved_at, `${t.id}: provenance thiếu trường`);
    } else assert.equal(t.source_status, 'needs_source');
  }
});

// Không chép nguyên văn: không có cụm 6 từ liên tiếp nào trùng với định nghĩa gốc Wikipedia.
function ngrams(text, n) {
  const w = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const out = new Set();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
}
// Mọi văn bản CC có tính định nghĩa trong dữ liệu thô: định nghĩa glossary Wikipedia, nghĩa Wiktionary,
// mô tả Wikidata (en/vi), snippet Wikipedia tiếng Anh/tiếng Việt. Nguồn ngoài (không phải CC) không lưu nội dung nên không có ở đây.
function sourceTexts(raw) {
  const out = [];
  for (const p of raw.rawGlossary.pages) for (const e of p.entries) out.push(['wikipedia glossary', e.definition]);
  for (const e of raw.rawWiktionary.entries) for (const s of e.senses) out.push(['wiktionary', s.gloss]);
  for (const it of raw.rawWikidata.items) for (const d of Object.values(it.descriptions)) out.push(['wikidata', d]);
  for (const ev of raw.rawEvidence.evidence) for (const h of ev.hits) out.push(['wikipedia snippet', h.snippet]);
  for (const ev of raw.rawViwiki.evidence) for (const h of ev.hits) out.push(['viwiki snippet', h.snippet]);
  return out;
}
test('định nghĩa không chép nguyên văn từ nguồn (không trùng cụm 6 từ với Wikipedia, Wiktionary, Wikidata, viwiki)', { skip: !hasData && 'chưa chạy collect' }, () => {
  const src = new Map();
  for (const [where, text] of sourceTexts(loadRaw(DIR))) for (const g of ngrams(text, 6)) src.set(g, where);
  assert.ok(src.size > 1000, 'phải có dữ liệu nguồn để so');
  for (const t of read('glossary_v0.json').terms) {
    const dup = [...ngrams(t.definition, 6)].filter(g => src.has(g));
    assert.deepEqual(dup, [], `${t.id} trùng cụm: ${dup.map(g => `${g} [${src.get(g)}]`).join(' | ')}`);
  }
});

test('ngrams: phát hiện cụm 6 từ trùng (kể cả tiếng Việt, bỏ dấu câu/hoa thường)', () => {
  const a = ngrams('Nhân vật vẫn nhảy được trong một khoảng ngắn.', 6);
  assert.ok(a.has('nhân vật vẫn nhảy được trong'));
  assert.equal(ngrams('một hai ba bốn năm', 6).size, 0);
});

// --- Các loại nguồn mới (Wiktionary, Wikidata, viwiki, external) ---
const wktProv = { source: 'wiktionary', title: 'buffer', url: 'w', revid: 2, license: 'CC BY-SA 4.0', retrieved_at: 't' };
const raws = {
  rawGlossary, rawEvidence,
  rawWiktionary: { entries: [{ title: 'buffer', provenance: wktProv, senses: [{ pos: 'verb', depth: 2, labels: ['computing', 'video games'], gloss: 'g' }] }] },
  rawWikidata: { items: [{ id: 'Q7', labels: { en: 'hitbox', vi: 'hộp va chạm' }, descriptions: {}, aliases: {}, sitelinks: {}, provenance: { source: 'wikidata', title: 'Q7', url: 'd', revid: 3, license: 'CC0 1.0', retrieved_at: 't' } }] },
  rawViwiki: { evidence: [{ phrase: 'nhảy đôi', hits: [{ title: 'Trang', provenance: { source: 'wikipedia-vi', title: 'Trang', url: 'v', revid: null, license: 'CC BY-SA 4.0', retrieved_at: 't' } }] }] },
  rawExternal: { refs: [
    { url: 'https://blog.example/a', title: 'A', publisher: 'P', license: 'not CC', retrieved_at: 't', robots_allowed: true, http_status: 200, content_sha256: 'h', terms_checked: ['jump buffer', 'hitstop'], terms_found: ['jump buffer'] },
    { url: 'https://blog.example/b', title: 'B', license: 'not CC', retrieved_at: 't', robots_allowed: false, http_status: null, content_sha256: null, terms_checked: ['jump buffer'], terms_found: [] },
  ] },
};

test('buildGlossary nhận nguồn Wiktionary/Wikidata/viwiki/external khi khớp dữ liệu thô', () => {
  const sources = [
    { kind: 'wiktionary', title: 'Buffer', label: 'video games' },
    { kind: 'wikidata', id: 'Q7' },
    { kind: 'viwiki', phrase: 'nhảy đôi', title: 'Trang' },
    { kind: 'external', url: 'https://blog.example/a', term: 'jump buffer' },
  ];
  const { glossary, errors } = buildGlossary({ candidates: { candidates: [cand({ sources })] }, ...raws });
  assert.deepEqual(errors, []);
  const p = glossary.terms[0].provenance;
  assert.deepEqual(p.map(x => x.source), ['wiktionary', 'wikidata', 'wikipedia-vi', 'external']);
  assert.match(p[0].evidence, /video games/);
  assert.match(p[1].evidence, /hộp va chạm/);
  assert.equal(p[3].content_sha256, 'h');
  assert.equal(glossary.terms[0].source_strength, 'cc');
});

test('buildGlossary báo lỗi khi nguồn mới không khớp: nhãn sai, item lạ, URL bị robots cấm, thuật ngữ không xác nhận', () => {
  const bad = [
    cand({ id: 'a', sources: [{ kind: 'wiktionary', title: 'buffer', label: 'baseball' }] }),
    cand({ id: 'b', sources: [{ kind: 'wikidata', id: 'Q999' }] }),
    cand({ id: 'c', sources: [{ kind: 'external', url: 'https://blog.example/b', term: 'jump buffer' }] }),
    cand({ id: 'd', sources: [{ kind: 'external', url: 'https://blog.example/a', term: 'hitstop' }] }),
    cand({ id: 'e', sources: [{ kind: 'external', url: 'https://nowhere.example/', term: 'x' }] }),
    cand({ id: 'f', sources: [{ kind: 'viwiki', phrase: 'nhảy đôi', title: 'Khác' }] }),
  ];
  const { errors } = buildGlossary({ candidates: { candidates: bad }, ...raws });
  assert.ok(errors.some(e => /^a: .*không có nghĩa nhãn "baseball"/.test(e)));
  assert.ok(errors.some(e => /^b: không thấy item Wikidata "Q999"/.test(e)));
  assert.ok(errors.some(e => /^c: .*robots\.txt cấm/.test(e)));
  assert.ok(errors.some(e => /^d: .*không xác nhận được thuật ngữ "hitstop"/.test(e)));
  assert.ok(errors.some(e => /^e: không thấy URL/.test(e)));
  assert.ok(errors.some(e => /^f: không thấy trang "Khác".*tiếng Việt/.test(e)));
  for (const id of 'abcdef') assert.ok(errors.some(e => e.startsWith(`${id}: không có nguồn nào`)), `${id} không được tính là có nguồn`);
});

test('mục chỉ có nguồn external được đánh dấu source_strength = url_only', () => {
  const { glossary } = buildGlossary({ candidates: { candidates: [cand({ sources: [{ kind: 'external', url: 'https://blog.example/a', term: 'jump buffer' }] })] }, ...raws });
  assert.equal(glossary.terms[0].source_status, 'sourced');
  assert.equal(glossary.terms[0].source_strength, 'url_only');
  assert.equal(glossary.counts.url_only, 1);
});

// --- Nguồn có thật nhưng sai mục (build không chặn được, chỉ cảnh báo) ---

test('nguồn có thật nhưng không nhắc term/alias: vẫn nhận, ghi match=related và cảnh báo', () => {
  const raw = { rawGlossary: { pages: [{ provenance: prov, entries: [{ term: 'Bottomless pit', aliases: [], definition: 'x' }, { term: 'Coyote time', aliases: ['grace jump'], definition: 'y' }] }] }, rawEvidence };
  const wrong = cand({ id: 'coyote-time', term: 'Coyote time', sources: [{ kind: 'glossary', term: 'Bottomless pit' }] });
  const { glossary, errors, warnings } = buildGlossary({ candidates: { candidates: [wrong] }, ...raw });
  assert.deepEqual(errors, [], 'giới hạn đã biết: build không chặn nguồn sai mục');
  assert.equal(glossary.terms[0].provenance[0].match, 'related');
  assert.ok(warnings.some(w => /^coyote-time: nguồn glossary "Bottomless pit"/.test(w)));
  const right = cand({ id: 'x', term: 'Coyote time', sources: [{ kind: 'glossary', term: 'Coyote time' }] });
  const viaAlias = cand({ id: 'y', term: 'Late jump', aliases: ['grace-jump'], sources: [{ kind: 'glossary', term: 'Coyote time' }] });
  const ok = buildGlossary({ candidates: { candidates: [right, viaAlias] }, ...raw });
  assert.deepEqual(ok.glossary.terms.map(x => x.provenance[0].match), ['term', 'alias']);
  assert.deepEqual(ok.warnings, []);
});

test('matchKind: so dạng gọn (gạch nối, khoảng trắng, số nhiều), không khớp từ chung chung', () => {
  assert.equal(matchKind({ term: 'Stun-lock', aliases: [] }, ['stunlock']), 'term');
  assert.equal(matchKind({ term: 'Invincibility frames', aliases: [] }, ['invincibility frame']), 'term');
  assert.equal(matchKind({ term: 'Jump buffer', aliases: ['jump buffering'] }, ['Jump Buffering']), 'alias');
  assert.equal(matchKind({ term: 'Jump buffer', aliases: [] }, ['buffer']), 'related');
});

test('viwiki ghi match=vi_phrase (cụm tiếng Việt, không so tự động) và không cảnh báo', () => {
  const { glossary, warnings } = buildGlossary({ candidates: { candidates: [cand({ sources: [{ kind: 'viwiki', phrase: 'nhảy đôi', title: 'Trang' }] })] }, ...raws });
  assert.equal(glossary.terms[0].provenance[0].match, 'vi_phrase');
  assert.deepEqual(warnings, []);
});

// --- Lựa chọn của người duyệt (selection_v0.json) ---

test('selection đặt review_status; mục không chọn giữ candidate; báo lỗi id lạ, id trùng nhóm, mục chọn mà chưa có nguồn', () => {
  const cs = [cand({ id: 'a' }), cand({ id: 'b' }), cand({ id: 'c' }), cand({ id: 'd' }), cand({ id: 'e' })];
  const { glossary, errors } = buildGlossary({ candidates: { candidates: cs }, ...raws, selection: { accepted: ['a'], reserve: ['b'], clarify_only: ['c'] } });
  assert.deepEqual(errors, []);
  assert.deepEqual(glossary.terms.map(x => x.review_status), ['accepted', 'reserve', 'clarify-only', 'candidate', 'candidate']);
  assert.deepEqual(glossary.counts.review_status, { candidate: 2, accepted: 1, reserve: 1, 'clarify-only': 1 });

  const bad = buildGlossary({
    candidates: { candidates: [cand({ id: 'a' }), cand({ id: 'n', sources: [{ kind: 'needs_source', note: 'chưa có' }] })] }, ...raws,
    selection: { accepted: ['a', 'zzz', 'n'], reserve: ['a'] },
  });
  assert.ok(bad.errors.some(e => /"zzz".*không có trong candidates/.test(e)));
  assert.ok(bad.errors.some(e => /"a" nằm ở cả "accepted" và "reserve"/.test(e)));
  assert.ok(bad.errors.some(e => /^n: đã chọn \(accepted\) nhưng chưa có nguồn/.test(e)));
  assert.equal(bad.glossary.terms[1].source_note, 'chưa có');
});

test('mục đã chọn thiếu game tham chiếu thì cảnh báo; typical_params luôn kèm ghi chú "không có nguồn"', () => {
  const { glossary, warnings } = buildGlossary({
    candidates: { candidates: [cand({ id: 'a', typical_params: { window_ms: '60–150' } }), cand({ id: 'b', reference_games: ['X'] }), cand({ id: 'c', reference_games_note: 'kỹ thuật nội bộ' })] },
    ...raws, selection: { accepted: ['a', 'b', 'c'] },
  });
  assert.deepEqual(warnings.filter(w => /game tham chiếu/.test(w)).map(w => w.split(':')[0]), ['a']);
  assert.equal(glossary.terms[0].typical_params_note, TYPICAL_PARAMS_NOTE);
  assert.equal(glossary.terms[1].typical_params_note, undefined);
  assert.match(TYPICAL_PARAMS_NOTE, /gợi ý.*không có nguồn/i);
});

test('definition_license mô tả trung thực: diễn đạt lại dựa trên nguồn CC BY-SA, không nói "viết lại bằng lời mới"', () => {
  const { glossary } = buildGlossary({ candidates: { candidates: [cand()] }, rawGlossary, rawEvidence });
  assert.equal(glossary.terms[0].definition_license, DEFINITION_LICENSE);
  assert.match(DEFINITION_LICENSE, /CC BY-SA/);
  assert.match(DEFINITION_LICENSE, /provenance/);
  assert.doesNotMatch(DEFINITION_LICENSE, /lời mới/);
});

// --- Kiểm tra lựa chọn trên dữ liệu thật ---

const ACCEPTED = ['coyote-time', 'jump-buffer', 'variable-jump-height', 'wall-jump', 'ledge-grab', 'mercy-invincibility', 'knockback', 'cooldown', 'hitbox', 'animation-priority', 'hitstop', 'delta-time'];

test('glossary_v0: đúng 12 mục accepted, 3 reserve, 1 clarify-only như người duyệt chọn', { skip: !hasData && 'chưa chạy collect' }, () => {
  const g = read('glossary_v0.json');
  const by = s => g.terms.filter(t => t.review_status === s).map(t => t.id).sort();
  assert.deepEqual(by('accepted'), [...ACCEPTED].sort());
  assert.deepEqual(by('reserve'), ['checkpoint', 'double-jump', 'hitstun']);
  assert.deepEqual(by('clarify-only'), ['game-feel']);
  for (const t of g.terms) assert.ok(REVIEW_STATUSES.includes(t.review_status), `${t.id}: review_status lạ "${t.review_status}"`);
  for (const t of g.terms.filter(t => t.review_status !== 'candidate')) {
    assert.equal(t.source_status, 'sourced', `${t.id}: đã chọn phải có nguồn`);
    if (t.review_status === 'accepted') assert.ok(t.reference_games?.length || t.reference_games_note, `${t.id}: thiếu game tham chiếu`);
  }
  for (const t of g.terms) if (t.typical_params) assert.equal(t.typical_params_note, TYPICAL_PARAMS_NOTE, `${t.id}`);
});

// --- v1: v0 + hiệu ứng hình ảnh ---

const V1 = [...ACCEPTED, 'screen-shake', 'hit-particles', 'hit-flash', 'squash-and-stretch', 'landing-dust'];

test('glossary_v1 khớp lần build lại, giữ nguyên mọi mục đã chọn ở v0 và chỉ thêm 5 mục hiệu ứng', { skip: !hasData && 'chưa chạy collect' }, () => {
  const files = ['candidates_v0.json', 'candidates_v1_visual.json'];
  const { glossary, errors } = buildGlossary({
    candidates: { candidates: files.flatMap(f => read(f).candidates) }, ...loadRaw(DIR), selection: read('selection_v1.json'),
    meta: { version: 'v1', genre: '2d-platformer', built_from: [...files, 'selection_v1.json'].map(f => `data/glossary/${f}`) },
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(read('glossary_v1.json'), glossary);
  assert.deepEqual(glossary.terms.filter(t => t.review_status === 'accepted').map(t => t.id).sort(), [...V1].sort());
  const v0 = read('glossary_v0.json').terms;
  for (const id of ACCEPTED) assert.deepEqual(glossary.terms.find(t => t.id === id), v0.find(t => t.id === id), id);
});

test('định nghĩa mới của v1 không trùng cụm 6 từ với nguồn', { skip: !hasData && 'chưa chạy collect' }, () => {
  const src = new Set(sourceTexts(loadRaw(DIR)).flatMap(([, text]) => [...ngrams(text, 6)]));
  for (const t of read('candidates_v1_visual.json').candidates) assert.deepEqual([...ngrams(t.definition, 6)].filter(g => src.has(g)), [], t.id);
});

test('camera-dead-zone: không còn dựa vào mục "Dead zone" (free look / cần analog), không mang source_strength cc', { skip: !hasData && 'chưa chạy collect' }, () => {
  const t = read('glossary_v0.json').terms.find(x => x.id === 'camera-dead-zone');
  assert.notEqual(t.source_strength, 'cc');
  assert.ok(!t.provenance.some(p => /Dead zone/i.test(p.evidence)), 'không được dùng mục glossary "Dead zone"');
  assert.ok(!t.aliases.includes('dead zone'), 'alias "dead zone" trùng nghĩa với deadzone của cần analog');
  assert.notEqual(t.review_status, 'accepted');
});
