// M1 bước 1b: thu thập nguồn ngoài trang glossary Wikipedia tiếng Anh, theo data/glossary/seed_sources.json.
// Đầu ra (data/glossary/raw/):
//   wiktionary.json       — nghĩa liên quan tới game của các mục Wiktionary (CC BY-SA 4.0)
//   wikidata.json         — item Wikidata ứng viên cho từng truy vấn, nhãn/mô tả en+vi (CC0 1.0)
//   viwiki_evidence.json  — trang Wikipedia tiếng Việt nhắc tới từng cụm từ (CC BY-SA 4.0)
//   external_refs.json    — nguồn không phải CC: chỉ URL + hash + thuật ngữ tìm thấy (không lưu nội dung)
// Dùng: npm run collect:sources            (gọi mạng, có cache trong .cache/)
//       npm run collect:sources -- --offline (chỉ đọc cache)
//       thêm --only=wiktionary,wikidata,viwiki,external để chạy một phần
//       thêm --dir=data/domains/ui-ux để chạy cho domain khác (đọc <dir>/seed_sources.json, ghi <dir>/raw/)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createWiktionaryClient, filterSenses } from './wiktionary.mjs';
import { createWikidataClient } from './wikidata.mjs';
import { createWikiClient } from './wikipedia.mjs';
import { createExternalVerifier } from './external.mjs';
import { parseDataArgs } from './args.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const { dir: DATA } = parseDataArgs(process.argv, ROOT);
const OUT = join(DATA, 'raw');
const CACHE = join(ROOT, '.cache');
const offline = process.argv.includes('--offline');
const onlyArg = process.argv.find(a => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null;
const want = s => !only || only.has(s);

const seed = JSON.parse(readFileSync(join(DATA, 'seed_sources.json'), 'utf8'));
mkdirSync(OUT, { recursive: true });
const write = (f, obj) => writeFileSync(join(OUT, f), JSON.stringify(obj, null, 2) + '\n');

if (want('wiktionary')) {
  const wkt = createWiktionaryClient({ cacheDir: join(CACHE, 'wiktionary'), offline });
  const entries = [];
  for (const title of seed.wiktionary.titles) {
    const e = await wkt.getEntry(title);
    if (!e) { console.warn(`wiktionary: không có mục English cho "${title}"`); continue; }
    const senses = filterSenses(e.senses, seed.wiktionary.keep_labels);
    if (!senses.length) { console.warn(`wiktionary: "${title}" không có nghĩa nào thuộc keep_labels`); continue; }
    entries.push({ title: e.title, provenance: e.provenance, senses });
    console.log(`wiktionary: ${e.title} — ${senses.length} nghĩa (rev ${e.provenance.revid})`);
  }
  write('wiktionary.json', {
    _license: 'Nội dung trích từ Wiktionary tiếng Anh, CC BY-SA 4.0. Xem provenance của từng mục.',
    sense_filter: seed.wiktionary.keep_labels,
    entries,
  });
}

if (want('wikidata')) {
  const wd = createWikidataClient({ cacheDir: join(CACHE, 'wikidata'), offline });
  const searches = [];
  for (const q of seed.wikidata.queries) {
    const hits = await wd.searchItems(q, 5);
    searches.push({ query: q, ids: hits.map(h => h.id) });
    console.log(`wikidata: "${q}" → ${hits.map(h => `${h.id} (${h.label})`).join(', ') || '—'}`);
  }
  const ids = [...new Set(searches.flatMap(s => s.ids))];
  const items = await wd.getItems(ids);
  write('wikidata.json', {
    _license: 'Dữ liệu từ Wikidata, CC0 1.0 (public domain). Xem provenance của từng item.',
    searches,
    items,
  });
}

if (want('viwiki')) {
  const vi = createWikiClient({ cacheDir: join(CACHE, 'wikipedia-vi'), offline, lang: 'vi' });
  const evidence = [];
  for (const phrase of seed.viwiki.phrases) {
    const hits = await vi.searchPhrase(phrase, 5);
    evidence.push({ phrase, hits });
    console.log(`viwiki: "${phrase}": ${hits.length} trang`);
  }
  write('viwiki_evidence.json', {
    _license: 'Đoạn trích (snippet) từ Wikipedia tiếng Việt, CC BY-SA 4.0. Xem provenance của từng mục.',
    evidence,
  });
}

if (want('external')) {
  const ex = createExternalVerifier({ cacheDir: join(CACHE, 'external'), offline });
  const refs = [];
  for (const r of seed.external.refs) {
    const rec = await ex.verify(r);
    refs.push(rec);
    console.log(`external: ${r.url} — robots ${rec.robots_allowed ? 'ok' : 'CẤM'}, HTTP ${rec.http_status}, thấy: ${rec.terms_found.join(', ') || '—'}`);
  }
  write('external_refs.json', {
    _license: 'Không lưu nội dung các trang này (không phải CC). Chỉ có URL, ngày lấy, HTTP status, SHA-256 của nội dung lúc lấy và các thuật ngữ đã xác nhận có xuất hiện.',
    refs,
  });
}
console.log(`Xong. Đầu ra trong ${OUT}`);
