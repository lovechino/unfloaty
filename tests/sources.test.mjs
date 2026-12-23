import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMediaWikiClient, MIN_INTERVAL_MS, UA } from '../lab/collect/mediawiki.mjs';
import { createWikiClient } from '../lab/collect/wikipedia.mjs';
import { parseWiktionary, englishSection, renderSense, filterSenses, createWiktionaryClient } from '../lab/collect/wiktionary.mjs';
import { normalizeEntity, createWikidataClient } from '../lab/collect/wikidata.mjs';
import { parseRobots, isAllowed, groupFor } from '../lab/collect/robots.mjs';
import { normalizeText, findTerms, createExternalVerifier } from '../lab/collect/external.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'coyote-test-'));
const noSleep = async () => {};
const jsonRes = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: { get: k => headers[k.toLowerCase()] ?? null },
  json: async () => body, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});
/** fetch giả: ghi lại URL + header, trả lời theo hàm route(url). */
function fakeFetch(route) {
  const calls = [];
  const f = async (url, opts) => { calls.push({ url, opts }); return route(url, calls.length); };
  f.calls = calls;
  return f;
}

// ---------------- MediaWiki client chung ----------------

test('mediawiki: gửi User-Agent chung, cache kết quả, lần sau không gọi mạng', async () => {
  const dir = tmp();
  const f = fakeFetch(() => jsonRes({ query: { search: [{ title: 'A', snippet: '<b>x</b> y' }] } }));
  const mw = createMediaWikiClient({ endpoint: 'https://example.org/w/api.php', cacheDir: dir, fetchImpl: f, sleep: noSleep });
  const a = await mw.search('coyote time');
  const b = await mw.search('coyote time');
  assert.equal(f.calls.length, 1);
  assert.deepEqual(a.map(h => [h.title, h.snippet]), [['A', 'x y']]);
  assert.deepEqual(a, b);
  const ua = f.calls[0].opts.headers['User-Agent'];
  assert.match(ua, /^unfloaty-collector\//);
  assert.ok(ua.includes('https://github.com/lovechino/unfloaty'), 'UA phải có URL repo để liên hệ (User-Agent policy của Wikimedia)');
  assert.doesNotMatch(ua, /@|gmail/i, 'UA không được chứa email/thông tin cá nhân');
  assert.equal(ua, UA);
  assert.match(f.calls[0].url, /srsearch=%22coyote\+time%22/);
  assert.equal(readdirSync(dir).length, 1);
});

test('mediawiki: lùi lại khi gặp 429 (tôn trọng Retry-After) rồi thử lại', async () => {
  const waits = [];
  const f = fakeFetch((url, n) => n === 1 ? jsonRes('busy', 429, { 'retry-after': '7' }) : jsonRes({ parse: { title: 'T', revid: 5, wikitext: 'w' } }));
  const mw = createMediaWikiClient({ endpoint: 'https://e/w/api.php', cacheDir: tmp(), fetchImpl: f, sleep: async ms => { waits.push(ms); } });
  const p = await mw.parsePage('T');
  assert.equal(p.revid, 5);
  assert.equal(f.calls.length, 2);
  assert.ok(waits.some(ms => ms >= 7000), `phải chờ ≥ Retry-After, đã chờ ${waits}`);
});

test('mediawiki: offline không gọi mạng; trang không tồn tại trả null', async () => {
  const off = createMediaWikiClient({ endpoint: 'https://e/w/api.php', cacheDir: tmp(), offline: true, fetchImpl: () => assert.fail('không được gọi mạng') });
  await assert.rejects(off.search('x'), /offline/);
  const f = fakeFetch(() => jsonRes({ error: { code: 'missingtitle', info: 'no page' } }));
  const mw = createMediaWikiClient({ endpoint: 'https://e/w/api.php', cacheDir: tmp(), fetchImpl: f, sleep: noSleep });
  assert.equal(await mw.parsePage('Nope'), null);
});

test('wikipedia vi: provenance ghi nguồn wikipedia-vi, URL vi.wikipedia.org, CC BY-SA', async () => {
  const f = fakeFetch(() => jsonRes({ query: { search: [{ title: 'Trò chơi đi cảnh', snippet: 's' }] } }));
  const vi = createWikiClient({ cacheDir: tmp(), fetchImpl: f, sleep: noSleep, lang: 'vi' });
  const [h] = await vi.searchPhrase('đi cảnh');
  assert.match(f.calls[0].url, /^https:\/\/vi\.wikipedia\.org\/w\/api\.php\?/);
  assert.equal(h.provenance.source, 'wikipedia-vi');
  assert.equal(h.provenance.url, 'https://vi.wikipedia.org/wiki/Tr%C3%B2_ch%C6%A1i_%C4%91i_c%E1%BA%A3nh');
  assert.equal(h.provenance.license, 'CC BY-SA 4.0');
});

// ---------------- Wiktionary ----------------

const WKT = `==English==
===Etymology===
From {{m|en|hit}} + {{m|en|stop}}.

===Noun===
{{en-noun|-}}

# {{lb|en|animation|video games}} A brief delay with a [[comedic|comic]] purpose, after {{w|Wile E. Coyote}}.
## {{lb|en|video games|specifically}} A short window after leaving a [[ledge]] to still jump.
#: {{ux|en|example sentence}}
#* {{quote-web|en|text=quote}}

===Verb===
# {{lb|en|computing}} To store data temporarily.
## {{lb|en|video games}} To [[queue up]] (an input) so it runs once possible.
# To cushion.

====See also====
* hitstun

==French==
===Noun===
# {{lb|fr|video games}} pas anglais`;

test('wiktionary: englishSection chỉ lấy mục English', () => {
  const s = englishSection(WKT);
  assert.ok(s.includes('queue up'));
  assert.ok(!s.includes('pas anglais'));
});

test('wiktionary: renderSense rút nhãn và chữ hiển thị', () => {
  const r = renderSense("{{lb|en|video games|_|in|fighting games}} A {{l|en|freeze}} on [[hit|hits]], see {{w|Masahiro Sakurai|Sakurai}}.<ref>x</ref>");
  assert.deepEqual(r.labels, ['video games', 'fighting games']);
  assert.equal(r.text, 'A freeze on hits, see Sakurai.');
});

test('wiktionary: parseWiktionary ghép nghĩa với từ loại, bỏ ví dụ/trích dẫn và mục ngoài English', () => {
  const out = parseWiktionary(WKT);
  assert.deepEqual(out.map(s => [s.pos, s.depth, s.labels.join('/')]), [
    ['noun', 1, 'animation/video games'], ['noun', 2, 'video games/specifically'],
    ['verb', 1, 'computing'], ['verb', 2, 'video games'], ['verb', 1, ''],
  ]);
  assert.equal(out[0].gloss, 'A brief delay with a comic purpose, after Wile E. Coyote.');
  assert.equal(out[3].gloss, 'To queue up (an input) so it runs once possible.');
});

test('wiktionary: filterSenses giữ nghĩa có nhãn liên quan, nghĩa con kế thừa nhãn cha', () => {
  const senses = [
    { pos: 'noun', depth: 1, labels: ['baseball'], gloss: 'a' },
    { pos: 'noun', depth: 1, labels: ['video games'], gloss: 'b' },
    { pos: 'noun', depth: 2, labels: ['specifically'], gloss: 'c' },
    { pos: 'noun', depth: 1, labels: [], gloss: 'd' },
  ];
  const out = filterSenses(senses, ['Video games']);
  assert.deepEqual(out.map(s => s.gloss), ['b', 'c']);
  assert.deepEqual(out[1].labels, ['video games', 'specifically']);
});

test('wiktionary client: provenance có revid, URL oldid, CC BY-SA; không có English thì null', async () => {
  const f = fakeFetch(url => url.includes('page=hitstop')
    ? jsonRes({ parse: { title: 'hitstop', revid: 92376945, wikitext: WKT } })
    : jsonRes({ parse: { title: 'chat', revid: 1, wikitext: '==French==\n===Noun===\n# chat' } }));
  const c = createWiktionaryClient({ cacheDir: tmp(), fetchImpl: f, sleep: noSleep });
  const e = await c.getEntry('hitstop');
  assert.equal(e.provenance.source, 'wiktionary');
  assert.equal(e.provenance.revid, 92376945);
  assert.equal(e.provenance.url, 'https://en.wiktionary.org/w/index.php?title=hitstop&oldid=92376945');
  assert.equal(e.provenance.license, 'CC BY-SA 4.0');
  assert.ok(e.provenance.retrieved_at);
  assert.equal(await c.getEntry('chat'), null);
});

// ---------------- Wikidata ----------------

const ENTITY = {
  id: 'Q1', lastrevid: 42,
  labels: { en: { value: 'parallax scrolling' }, vi: { value: 'cuộn thị sai' }, fr: { value: 'défilement' } },
  descriptions: { en: { value: 'technique in computer graphics' } },
  aliases: { en: [{ value: 'parallax' }] },
  sitelinks: { enwiki: { title: 'Parallax scrolling' }, frwiki: { title: 'x' } },
};

test('wikidata: normalizeEntity chỉ giữ en/vi, ghi CC0 + revid', () => {
  const n = normalizeEntity(ENTITY, '2026-01-01T00:00:00Z');
  assert.deepEqual(n.labels, { en: 'parallax scrolling', vi: 'cuộn thị sai' });
  assert.deepEqual(n.descriptions, { en: 'technique in computer graphics' });
  assert.deepEqual(n.aliases, { en: ['parallax'] });
  assert.deepEqual(n.sitelinks, { enwiki: 'Parallax scrolling' });
  assert.equal(n.provenance.license, 'CC0 1.0');
  assert.equal(n.provenance.url, 'https://www.wikidata.org/w/index.php?title=Q1&oldid=42');
});

test('wikidata client: searchItems + getItems (bỏ item missing)', async () => {
  const f = fakeFetch(url => url.includes('wbsearchentities')
    ? jsonRes({ search: [{ id: 'Q1', label: 'parallax scrolling', description: 'd' }] })
    : jsonRes({ entities: { Q1: ENTITY, Q9: { id: 'Q9', missing: '' } } }));
  const wd = createWikidataClient({ cacheDir: tmp(), fetchImpl: f, sleep: noSleep });
  assert.deepEqual(await wd.searchItems('parallax'), [{ id: 'Q1', label: 'parallax scrolling', description: 'd' }]);
  const items = await wd.getItems(['Q1', 'Q9']);
  assert.deepEqual(items.map(i => i.id), ['Q1']);
  assert.match(f.calls[1].url, /languages=en%7Cvi/);
});

// ---------------- robots.txt ----------------

const ROBOTS = `# comment
User-agent: ClaudeBot
User-agent: GPTBot
Disallow: /

User-agent: *
Crawl-delay: 2
Allow: /*action=raw
Disallow: /api.php
Disallow: /*?
Disallow:
`;

test('robots: chọn nhóm theo user-agent, quy tắc dài nhất thắng, wildcard', () => {
  const g = parseRobots(ROBOTS);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0].agents, ['claudebot', 'gptbot']);
  assert.equal(groupFor(g, 'unfloaty-collector').crawlDelay, 2);
  assert.equal(isAllowed(g, 'unfloaty-collector', '/wiki/Hitlag'), true);
  assert.equal(isAllowed(g, 'unfloaty-collector', '/api.php'), false);
  assert.equal(isAllowed(g, 'unfloaty-collector', '/wiki/X?a=1'), false);
  assert.equal(isAllowed(g, 'unfloaty-collector', '/wiki/X?action=raw'), true);
  assert.equal(isAllowed(g, 'ClaudeBot/1.0', '/wiki/Hitlag'), false);
  assert.equal(isAllowed(parseRobots(''), 'x', '/anything'), true);
  assert.equal(isAllowed(parseRobots('User-agent: *\nDisallow: /blog$'), 'x', '/blog/post'), true);
  assert.equal(isAllowed(parseRobots('User-agent: *\nDisallow: /blog$'), 'x', '/blog'), false);
});

// ---------------- Nguồn ngoài (không phải CC) ----------------

test('external: normalizeText + findTerms (không phân biệt hoa thường, gạch nối = khoảng trắng, khớp nguyên từ)', () => {
  const t = normalizeText('<p>Use <b>Jump&nbsp;Buffering</b> and hit&#8211;stop.</p><script>coyote time</script>');
  assert.deepEqual(findTerms(t, ['jump buffering', 'hit stop', 'coyote time', 'buffer', 'jump buffer']), ['jump buffering', 'hit stop']);
});

test('external: tôn trọng robots.txt, không lưu nội dung trang (chỉ hash + thuật ngữ)', async () => {
  const dir = tmp();
  const f = fakeFetch(url => {
    if (url.endsWith('/robots.txt')) return jsonRes('User-agent: *\nDisallow: /private/\nCrawl-delay: 3', 200, { 'content-type': 'text/plain' });
    return jsonRes('<html><body>SECRET-BODY-TEXT with a jump buffer</body></html>', 200, { 'content-type': 'text/html; charset=utf-8' });
  });
  const waits = [];
  const ex = createExternalVerifier({ cacheDir: dir, fetchImpl: f, sleep: async ms => { waits.push(ms); } });
  const ok = await ex.verify({ url: 'https://blog.example/post', title: 'P', terms: ['jump buffer', 'coyote time'] });
  assert.equal(ok.robots_allowed, true);
  assert.equal(ok.http_status, 200);
  assert.deepEqual(ok.terms_found, ['jump buffer']);
  assert.match(ok.content_sha256, /^[0-9a-f]{64}$/);
  assert.ok(waits.some(ms => ms > 2000), 'phải tôn trọng Crawl-delay');
  const banned = await ex.verify({ url: 'https://blog.example/private/x', title: 'X', terms: ['jump buffer'] });
  assert.equal(banned.robots_allowed, false);
  assert.deepEqual(banned.terms_found, []);
  assert.equal(f.calls.filter(c => c.url.includes('/private/')).length, 0, 'không được tải trang bị robots cấm');
  assert.equal(f.calls.filter(c => c.url.endsWith('/robots.txt')).length, 1, 'robots.txt chỉ tải một lần mỗi origin');
  for (const file of readdirSync(dir)) assert.ok(!readFileSync(join(dir, file), 'utf8').includes('SECRET-BODY-TEXT'), 'cache không được chứa nội dung trang');
  assert.ok(!JSON.stringify(ok).includes('SECRET-BODY-TEXT'));
});

test('external: robots.txt là trang challenge HTML hoặc lỗi 5xx => coi như cấm, không tải trang', async () => {
  const f = fakeFetch(url => url.includes('a.example') ? jsonRes('<!DOCTYPE html><title>Just a moment...</title>', 200) : jsonRes('err', 503));
  const ex = createExternalVerifier({ cacheDir: tmp(), fetchImpl: f, sleep: noSleep });
  for (const url of ['https://a.example/p', 'https://b.example/p']) {
    const r = await ex.verify({ url, title: 't', terms: ['x'] });
    assert.equal(r.robots_allowed, false);
  }
  assert.equal(f.calls.length, 2, 'chỉ gọi robots.txt');
});

test('external: offline chỉ đọc cache', async () => {
  const ex = createExternalVerifier({ cacheDir: tmp(), offline: true, fetchImpl: () => assert.fail('không được gọi mạng') });
  await assert.rejects(ex.verify({ url: 'https://x.example/', title: 't', terms: ['a'] }), /offline/);
});

test('wiktionary: bỏ nghĩa không có chữ cái (chỉ có template/dấu câu)', () => {
  const out = parseWiktionary('==English==\n===Noun===\n# {{lb|en|video games}} .\n# {{n-g|only template}}\n# {{lb|en|video games}} Real sense.');
  assert.deepEqual(out.map(s => s.gloss), ['Real sense.']);
});

// ---------------- Giới hạn tốc độ (sleep giả: không chờ thật, chỉ ghi lại thời gian chờ) ----------------

test('mediawiki: giữa hai request không có cache phải chờ ~MIN_INTERVAL_MS', async () => {
  const waits = [];
  const f = fakeFetch(() => jsonRes({ query: { search: [] } }));
  const mw = createMediaWikiClient({ endpoint: 'https://e/w/api.php', cacheDir: tmp(), fetchImpl: f, sleep: async ms => { waits.push(ms); } });
  await mw.search('a');
  await mw.search('b');
  await mw.search('c');
  assert.equal(f.calls.length, 3);
  assert.equal(waits.length, 2, `phải chờ trước request thứ 2 và thứ 3, đã chờ: ${waits}`);
  for (const ms of waits) assert.ok(ms > MIN_INTERVAL_MS - 200 && ms <= MIN_INTERVAL_MS, `chờ ${ms} ms, cần ≈ ${MIN_INTERVAL_MS}`);
  assert.ok(MIN_INTERVAL_MS >= 1000, 'không quá 1 request/giây');
});

test('external: các request tới cùng origin cách nhau ≥ MIN_INTERVAL_MS (không có Crawl-delay)', async () => {
  const waits = [];
  const f = fakeFetch(url => url.endsWith('/robots.txt') ? jsonRes('User-agent: *\nAllow: /', 200, { 'content-type': 'text/plain' }) : jsonRes('<p>hitstop</p>', 200, { 'content-type': 'text/html' }));
  const ex = createExternalVerifier({ cacheDir: tmp(), fetchImpl: f, sleep: async ms => { waits.push(ms); } });
  await ex.verify({ url: 'https://blog.example/a', title: 'A', terms: ['hitstop'] });
  await ex.verify({ url: 'https://blog.example/b', title: 'B', terms: ['hitstop'] });
  assert.equal(f.calls.length, 3, 'robots.txt + 2 trang');
  assert.equal(waits.length, 2, `phải chờ trước trang a và trang b, đã chờ: ${waits}`);
  for (const ms of waits) assert.ok(ms > MIN_INTERVAL_MS - 200 && ms <= MIN_INTERVAL_MS, `chờ ${ms} ms`);
});

// ---------------- Nguồn ngoài: lỗi tạm thời, chuyển hướng ----------------

const ROBOTS_OK = jsonRes('User-agent: *\nDisallow: /private/', 200, { 'content-type': 'text/plain' });

test('external: 429/5xx được thử lại; thất bại thì KHÔNG cache, lần chạy sau thử lại', async () => {
  const dir = tmp();
  const f1 = fakeFetch(url => url.endsWith('/robots.txt') ? ROBOTS_OK : jsonRes('busy', 503));
  const ex1 = createExternalVerifier({ cacheDir: dir, fetchImpl: f1, sleep: noSleep });
  const r1 = await ex1.verify({ url: 'https://blog.example/p', title: 'P', terms: ['hitstop'] });
  assert.equal(r1.http_status, 503);
  assert.deepEqual(r1.terms_found, []);
  assert.equal(f1.calls.filter(c => c.url.endsWith('/p')).length, 4, 'thử 1 lần + 3 lần lại');
  assert.equal(readdirSync(dir).length, 0, 'không được cache lỗi 5xx');

  const f2 = fakeFetch((url, n) => url.endsWith('/robots.txt') ? ROBOTS_OK : n === 2 ? jsonRes('slow down', 429, { 'retry-after': '9' }) : jsonRes('<p>hitstop</p>', 200, { 'content-type': 'text/html' }));
  const waits = [];
  const ex2 = createExternalVerifier({ cacheDir: dir, fetchImpl: f2, sleep: async ms => { waits.push(ms); } });
  const r2 = await ex2.verify({ url: 'https://blog.example/p', title: 'P', terms: ['hitstop'] });
  assert.equal(r2.http_status, 200);
  assert.deepEqual(r2.terms_found, ['hitstop']);
  assert.ok(waits.some(ms => ms >= 9000), 'phải tôn trọng Retry-After');
  assert.equal(readdirSync(dir).length, 1, 'kết quả 2xx được cache');
});

test('external: robots.txt không đọc được (5xx/429) thì không cache, để lần sau thử lại', async () => {
  const dir = tmp();
  const ex = createExternalVerifier({ cacheDir: dir, fetchImpl: fakeFetch(() => jsonRes('x', 429)), sleep: noSleep });
  const r = await ex.verify({ url: 'https://a.example/p', title: 't', terms: ['x'] });
  assert.equal(r.robots_allowed, false);
  assert.equal(readdirSync(dir).length, 0);
});

test('external: chuyển hướng thì kiểm robots.txt cho URL đích; đích bị cấm thì không tải', async () => {
  const f = fakeFetch(url => {
    if (url === 'https://a.example/robots.txt') return ROBOTS_OK;
    if (url === 'https://b.example/robots.txt') return jsonRes('User-agent: *\nDisallow: /secret', 200, { 'content-type': 'text/plain' });
    if (url === 'https://a.example/p') return jsonRes('', 301, { location: 'https://b.example/secret/page' });
    if (url === 'https://a.example/q') return jsonRes('', 301, { location: '/q/' });
    if (url === 'https://a.example/q/') return jsonRes('<p>hitstop</p>', 200, { 'content-type': 'text/html' });
    if (url === 'https://a.example/loop') return jsonRes('', 302, { location: '/loop' });
    return assert.fail(`không được tải ${url}`);
  });
  const dir = tmp();
  const ex = createExternalVerifier({ cacheDir: dir, fetchImpl: f, sleep: noSleep });
  const banned = await ex.verify({ url: 'https://a.example/p', title: 'P', terms: ['hitstop'] });
  assert.equal(banned.robots_allowed, false);
  assert.match(banned.robots_note, /b\.example\/secret/);
  assert.equal(banned.final_url, 'https://b.example/secret/page');
  assert.ok(f.calls.every(c => c.opts.redirect === 'manual' || c.url.endsWith('/robots.txt')), 'trang phải tải với redirect: manual');

  const ok = await ex.verify({ url: 'https://a.example/q', title: 'Q', terms: ['hitstop'] });
  assert.deepEqual(ok.terms_found, ['hitstop']);
  assert.equal(ok.final_url, 'https://a.example/q/');

  const loop = await ex.verify({ url: 'https://a.example/loop', title: 'L', terms: ['hitstop'] });
  assert.match(loop.robots_note, /chuyển hướng/);
  assert.equal(f.calls.filter(c => c.url === 'https://a.example/loop').length, 4, 'tối đa 3 lần chuyển hướng');
});
