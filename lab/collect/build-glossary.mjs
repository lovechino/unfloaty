// M1 bước 2: ghép ứng viên (candidates_v0.json) với dữ liệu thô để gắn provenance thật.
// Mọi tham chiếu nguồn phải khớp với dữ liệu thô đã tải; không khớp => lỗi (không cho bịa nguồn).
// Đầu ra: data/glossary/glossary_v0.json
//
// Các loại nguồn ("kind") trong candidates_v0.json:
//   glossary   {term}            — mục trong trang "Glossary of video game terms" (raw/wikipedia_glossary.json)
//   page       {phrase, title}   — trang Wikipedia tiếng Anh tìm được theo cụm từ (raw/phrase_evidence.json)
//   wiktionary {title, label}    — nghĩa có nhãn `label` của một mục Wiktionary (raw/wiktionary.json)
//   wikidata   {id}              — item Wikidata (raw/wikidata.json)
//   viwiki     {phrase, title}   — trang Wikipedia tiếng Việt tìm được theo cụm từ (raw/viwiki_evidence.json)
//   external   {url, term}       — trang không phải CC, đã xác nhận có thuật ngữ `term` (raw/external_refs.json)
//   needs_source {note}          — chưa có nguồn
//
// GIỚI HẠN: build chỉ chứng minh nguồn có TỒN TẠI trong dữ liệu thô, không chứng minh nguồn ĐÚNG NGHĨA.
// Một nguồn có thật nhưng nói về chuyện khác vẫn lọt qua; người duyệt phải mở nguồn ra xem. Để đỡ việc đó,
// mỗi provenance có trường `match`: 'term' / 'alias' nếu chuỗi khớp của nguồn (tên mục glossary hoặc alias của nó,
// cụm tìm kiếm, tên mục Wiktionary, nhãn/alias Wikidata, thuật ngữ đã tìm thấy trên URL ngoài) trùng với term hoặc
// một alias của ứng viên; 'related' nếu không trùng, kèm cảnh báo (không phải lỗi); 'vi_phrase' cho viwiki (cụm
// tiếng Việt, không so tự động với term tiếng Anh được, người duyệt tự xem). Khớp chữ cũng chưa đủ:
// alias có thể trùng chữ mà khác nghĩa (ví dụ "dead zone" của camera và của cần analog).
//
// Trạng thái duyệt (review_status) lấy từ selection_v0.json: accepted / reserve / clarify-only; mục không có
// trong file đó là candidate.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseDataArgs } from './args.mjs';

const CC_SOURCES = new Set(['wikipedia', 'wikipedia-vi', 'wiktionary', 'wikidata']);

/** Đọc mọi file raw đang có trong data/glossary/raw (file chưa có thì coi như rỗng). */
export function loadRaw(dir) {
  const read = (f, empty) => existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : empty;
  return {
    rawGlossary: read('raw/wikipedia_glossary.json', { pages: [] }),
    rawEvidence: read('raw/phrase_evidence.json', { evidence: [] }),
    rawWiktionary: read('raw/wiktionary.json', { entries: [] }),
    rawWikidata: read('raw/wikidata.json', { items: [] }),
    rawViwiki: read('raw/viwiki_evidence.json', { evidence: [] }),
    rawExternal: read('raw/external_refs.json', { refs: [] }),
    selection: read('selection_v0.json', null),
  };
}

export const DEFINITION_LICENSE = 'Diễn đạt lại bằng tiếng Việt dựa trên nguồn CC BY-SA (có chỗ dịch sát), ghi nguồn trong provenance.';
export const TYPICAL_PARAMS_NOTE = 'Giá trị gợi ý, không có nguồn.';
export const REVIEW_STATUSES = ['candidate', 'accepted', 'reserve', 'clarify-only'];
const SELECTION_KEYS = { accepted: 'accepted', reserve: 'reserve', 'clarify-only': 'clarify_only' };

/** Chuẩn hoá để so khớp: chữ thường, gạch nối/gạch dưới = khoảng trắng, bỏ ngoặc và dấu câu cuối. */
export const normTerm = s => String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[-_‐‑–—]/g, ' ').replace(/[.,;:!?'"]/g, '').replace(/\s+/g, ' ').trim();

/** Dạng gọn để so: bỏ khoảng trắng và "s" số nhiều ở cuối ("stun-lock" = "stunlock", "invincibility frames" = "invincibility frame"). */
const compact = s => normTerm(s).replace(/\s+/g, '').replace(/s$/, '');

/** So các chuỗi khớp của một nguồn với term/alias của ứng viên. */
export function matchKind(c, labels) {
  const want = new Set(labels.filter(Boolean).map(compact));
  if (want.has(compact(c.term))) return 'term';
  if ((c.aliases || []).some(a => want.has(compact(a)))) return 'alias';
  return 'related';
}

/** Đọc selection_v0.json thành Map id → review_status, kèm lỗi (id lạ, id nằm ở nhiều nhóm). */
function selectionIndex(selection, ids) {
  const map = new Map();
  const errors = [];
  if (!selection) return { map, errors };
  for (const [status, key] of Object.entries(SELECTION_KEYS)) {
    for (const id of selection[key] ?? []) {
      if (!ids.has(id)) errors.push(`selection: "${id}" (${status}) không có trong candidates`);
      if (map.has(id)) errors.push(`selection: "${id}" nằm ở cả "${map.get(id)}" và "${status}"`);
      map.set(id, status);
    }
  }
  return { map, errors };
}

/** Hàm thuần: trả về {glossary, errors}. */
export const DEFAULT_META = { version: 'v0', genre: '2d-platformer', built_from: ['data/glossary/candidates_v0.json', 'data/glossary/selection_v0.json'] };

export function buildGlossary({ candidates, rawGlossary, rawEvidence, rawWiktionary = { entries: [] }, rawWikidata = { items: [] },
  rawViwiki = { evidence: [] }, rawExternal = { refs: [] }, selection = null, meta = DEFAULT_META }) {
  const errors = [];
  const warnings = [];
  const sel = selectionIndex(selection, new Set(candidates.candidates.map(c => c.id)));
  errors.push(...sel.errors);
  const glossIndex = new Map();
  for (const page of rawGlossary.pages)
    for (const e of page.entries) glossIndex.set(e.term.toLowerCase(), { entry: e, provenance: page.provenance });
  const evIndex = (raw) => {
    const m = new Map();
    for (const ev of raw.evidence) for (const h of ev.hits) m.set(`${ev.phrase.toLowerCase()}::${h.title}`, h);
    return m;
  };
  const enEv = evIndex(rawEvidence);
  const viEv = evIndex(rawViwiki);
  const wktIndex = new Map(rawWiktionary.entries.map(e => [e.title.toLowerCase(), e]));
  const wdIndex = new Map(rawWikidata.items.map(i => [i.id, i]));
  const exIndex = new Map(rawExternal.refs.map(r => [r.url, r]));

  const seen = new Set();
  const terms = [];
  for (const c of candidates.candidates) {
    if (seen.has(c.id)) errors.push(`${c.id}: id trùng`);
    seen.add(c.id);
    for (const f of ['id', 'term', 'definition', 'category']) if (!c[f]) errors.push(`${c.id}: thiếu ${f}`);
    if (!c.vague_phrases?.vi?.length) errors.push(`${c.id}: cần ít nhất một cách nói mơ hồ tiếng Việt`);

    const provenance = [];
    let needsSource = false;
    let sourceNote = null;
    const add = (p, labels, what) => {
      // viwiki: cụm tìm kiếm là bản dịch tiếng Việt của thuật ngữ, không so tự động được với term tiếng Anh
      const match = labels === 'vi' ? 'vi_phrase' : matchKind(c, labels);
      if (match === 'related') warnings.push(`${c.id}: nguồn ${what} không nhắc term hay alias của mục; người duyệt cần xem nguồn có đúng nghĩa không`);
      provenance.push({ ...p, match });
    };
    for (const s of c.sources || []) {
      if (s.kind === 'glossary') {
        const hit = glossIndex.get(s.term.toLowerCase());
        if (!hit) { errors.push(`${c.id}: không thấy mục glossary "${s.term}" trong dữ liệu thô`); continue; }
        add({ ...hit.provenance, evidence: `glossary entry: ${hit.entry.term}` }, [hit.entry.term, ...(hit.entry.aliases || [])], `glossary "${hit.entry.term}"`);
      } else if (s.kind === 'page' || s.kind === 'viwiki') {
        const hit = (s.kind === 'page' ? enEv : viEv).get(`${s.phrase.toLowerCase()}::${s.title}`);
        const where = s.kind === 'page' ? '' : ' (Wikipedia tiếng Việt)';
        if (!hit) { errors.push(`${c.id}: không thấy trang "${s.title}" cho cụm "${s.phrase}" trong dữ liệu thô${where}`); continue; }
        add({ ...hit.provenance, evidence: `search hit for "${s.phrase}"` }, s.kind === 'viwiki' ? 'vi' : [s.phrase], `${s.kind} "${s.title}" (cụm "${s.phrase}")`);
      } else if (s.kind === 'wiktionary') {
        const e = wktIndex.get(s.title.toLowerCase());
        if (!e) { errors.push(`${c.id}: không thấy mục Wiktionary "${s.title}" trong dữ liệu thô`); continue; }
        const sense = e.senses.find(x => x.labels.some(l => l.toLowerCase() === s.label.toLowerCase()));
        if (!sense) { errors.push(`${c.id}: mục Wiktionary "${s.title}" không có nghĩa nhãn "${s.label}"`); continue; }
        add({ ...e.provenance, evidence: `wiktionary sense (${s.label}, ${sense.pos})` }, [e.title], `wiktionary "${e.title}"`);
      } else if (s.kind === 'wikidata') {
        const it = wdIndex.get(s.id);
        if (!it) { errors.push(`${c.id}: không thấy item Wikidata "${s.id}" trong dữ liệu thô`); continue; }
        const wdAliases = Object.values(it.aliases || {}).flat();
        add({ ...it.provenance, evidence: `wikidata item: ${it.labels.en ?? it.id}${it.labels.vi ? ` / vi: ${it.labels.vi}` : ''}` },
          [it.labels.en, it.labels.vi, ...wdAliases], `wikidata ${it.id}`);
      } else if (s.kind === 'external') {
        const r = exIndex.get(s.url);
        if (!r) { errors.push(`${c.id}: không thấy URL "${s.url}" trong dữ liệu thô`); continue; }
        if (!r.robots_allowed) { errors.push(`${c.id}: URL "${s.url}" bị robots.txt cấm, không dùng được`); continue; }
        if (!r.terms_found.some(t => t.toLowerCase() === s.term.toLowerCase())) { errors.push(`${c.id}: URL "${s.url}" không xác nhận được thuật ngữ "${s.term}"`); continue; }
        add({
          source: 'external', title: r.title, publisher: r.publisher ?? null, url: r.url, revid: null,
          license: r.license, retrieved_at: r.retrieved_at, content_sha256: r.content_sha256,
          evidence: `term "${s.term}" found on page (URL only)`,
        }, [s.term], `external "${s.url}"`);
      } else if (s.kind === 'needs_source') {
        needsSource = true;
        sourceNote = s.note ?? null;
      } else errors.push(`${c.id}: loại nguồn không hợp lệ "${s.kind}"`);
    }
    if (!provenance.length && !needsSource) errors.push(`${c.id}: không có nguồn nào`);

    if (needsSource && provenance.length) errors.push(`${c.id}: vừa có nguồn vừa đánh dấu needs_source`);

    const { sources, ...rest } = c;
    const sourced = provenance.length > 0;
    const review_status = sel.map.get(c.id) ?? 'candidate';
    if (review_status !== 'candidate' && !sourced) errors.push(`${c.id}: đã chọn (${review_status}) nhưng chưa có nguồn`);
    if (review_status === 'accepted' && !c.reference_games?.length && !c.reference_games_note)
      warnings.push(`${c.id}: đã chọn nhưng không có game tham chiếu (thêm reference_games hoặc reference_games_note)`);
    terms.push({
      ...rest,
      ...(c.typical_params ? { typical_params_note: TYPICAL_PARAMS_NOTE } : {}),
      definition_license: DEFINITION_LICENSE,
      provenance,
      source_status: needsSource && !sourced ? 'needs_source' : 'sourced',
      ...(sourceNote ? { source_note: sourceNote } : {}),
      // cc = có ít nhất một nguồn CC (Wikipedia/Wiktionary/Wikidata); url_only = chỉ có nguồn không phải CC (URL làm bằng chứng)
      source_strength: !sourced ? null : provenance.some(p => CC_SOURCES.has(p.source)) ? 'cc' : 'url_only',
      review_status,
    });
  }
  return {
    glossary: {
      version: meta.version,
      license: 'CC BY-SA 4.0',
      genre: meta.genre,
      built_from: meta.built_from,
      counts: {
        total: terms.length,
        sourced: terms.filter(t => t.source_status === 'sourced').length,
        needs_source: terms.filter(t => t.source_status === 'needs_source').length,
        url_only: terms.filter(t => t.source_strength === 'url_only').length,
        review_status: Object.fromEntries(REVIEW_STATUSES.map(s => [s, terms.filter(t => t.review_status === s).length])),
      },
      terms,
    },
    errors,
    warnings,
  };
}

if (import.meta.main) {
  // Mặc định giữ nguyên hành vi cũ (data/glossary, v0). Domain/phiên bản khác: xem lab/collect/args.mjs, ví dụ
  //   npm run build:glossary -- --dir=data/domains/ui-ux
  //   npm run build:glossary -- --version=v1 --candidates=candidates_v0.json,candidates_v1_proposed.json --selection=selection_v0.json
  const root = join(import.meta.dirname, '..', '..');
  const a = parseDataArgs(process.argv, root);
  const files = a.candidates.map(f => join(a.dir, f));
  for (const f of files) if (!existsSync(f)) { console.error(`Không có file ứng viên: ${relative(root, f)}`); process.exit(1); }
  const parts = files.map(f => JSON.parse(readFileSync(f, 'utf8')));
  const candidates = { candidates: parts.flatMap(p => p.candidates) };
  const selFile = join(a.dir, a.selection);
  const raw = loadRaw(a.dir);
  const selection = existsSync(selFile) ? JSON.parse(readFileSync(selFile, 'utf8')) : null;
  const isDefault = a.rel === 'data/glossary' && a.version === 'v0' && a.candidates.join() === 'candidates_v0.json' && a.selection === 'selection_v0.json';
  const meta = isDefault ? DEFAULT_META : {
    version: a.version,
    genre: parts.find(p => p.domain)?.domain ?? DEFAULT_META.genre,
    built_from: [...a.candidates.map(f => `${a.rel}/${f}`), ...(selection ? [`${a.rel}/${a.selection}`] : [])],
  };
  const { glossary, errors, warnings } = buildGlossary({ candidates, ...raw, selection, meta });
  if (warnings.length) console.warn(`Cảnh báo (${warnings.length}):\n- ${warnings.join('\n- ')}`);
  if (errors.length) {
    console.error(`Lỗi (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  writeFileSync(join(a.dir, a.output), JSON.stringify(glossary, null, 2) + '\n');
  const c = glossary.counts;
  console.log(`${a.rel}/${a.output}: ${c.total} ứng viên (${c.sourced} có nguồn, trong đó ${c.url_only} chỉ có URL; ${c.needs_source} cần nguồn)`);
  console.log(`review_status: ${Object.entries(c.review_status).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
