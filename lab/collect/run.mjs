// M1 bước 1: thu thập nguồn thô từ Wikipedia (API chính thức) kèm provenance.
// Đầu ra (public, CC BY-SA, có ghi nguồn):
//   data/glossary/raw/wikipedia_glossary.json  — mọi cặp term/defn của trang glossary
//   data/glossary/raw/phrase_evidence.json      — trang Wikipedia nhắc tới từng cụm từ trong seed_phrases.json
// Dùng: npm run collect          (gọi mạng, có cache trong .cache/)
//       npm run collect:offline  (chỉ đọc cache)
//       thêm -- --dir=data/domains/ui-ux để chạy cho domain khác (đọc <dir>/seed_phrases.json, ghi <dir>/raw/)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createWikiClient } from './wikipedia.mjs';
import { parseGlossary } from './wikitext.mjs';
import { parseDataArgs } from './args.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const { dir: DATA } = parseDataArgs(process.argv, ROOT);
const OUT = join(DATA, 'raw');
const offline = process.argv.includes('--offline');

const seed = JSON.parse(readFileSync(join(DATA, 'seed_phrases.json'), 'utf8'));
const wiki = createWikiClient({ cacheDir: join(ROOT, '.cache', 'wikipedia'), offline });
mkdirSync(OUT, { recursive: true });

const glossary = [];
for (const title of seed.glossary_pages ?? []) {
  const page = await wiki.getPage(title);
  if (!page) { console.warn(`Không có trang: ${title}`); continue; }
  const entries = parseGlossary(page.wikitext);
  console.log(`${page.title}: ${entries.length} mục (rev ${page.provenance.revid})`);
  glossary.push({ provenance: page.provenance, entries });
}
writeFileSync(join(OUT, 'wikipedia_glossary.json'), JSON.stringify({
  _license: 'Nội dung trích từ Wikipedia, CC BY-SA 4.0. Xem provenance của từng trang.',
  pages: glossary,
}, null, 2) + '\n');

const evidence = [];
for (const phrase of seed.phrases) {
  const hits = await wiki.searchPhrase(phrase, 5);
  evidence.push({ phrase, hits });
  console.log(`"${phrase}": ${hits.length} trang`);
}
writeFileSync(join(OUT, 'phrase_evidence.json'), JSON.stringify({
  _license: 'Đoạn trích (snippet) từ Wikipedia, CC BY-SA 4.0. Xem provenance của từng mục.',
  evidence,
}, null, 2) + '\n');

console.log(`Xong. Đầu ra trong ${OUT}`);
