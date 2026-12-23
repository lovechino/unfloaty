// Kiểm tra một thư mục dataset: cấu trúc, schema, term_ids, cổng PII, cổng trùng, cổng lộ đáp án, MANIFEST.
// Cổng mutation cần trình duyệt nên không chạy ở đây (xem mutation.mjs).
//
//   npm run dataset:check -- --dir <thư mục chứa các case>
//   npm run dataset:check -- --split sample|dev        (dev đọc $COYOTE_LAB_DATA/dataset/dev)
//   tuỳ chọn: --json, --dup-threshold 0.8, --glossary <file>
//
// Thoát mã 1 khi có lỗi. Không bao giờ in giá trị PII gốc, chỉ in bản đã che.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { getConfig, loadDotEnv, requireLabData } from '../core/config.mjs';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { validate } from './json-schema.mjs';
import { scanText } from './pii.mjs';
import { DEFAULT_DUP_THRESHOLD, containsPhrase, findDuplicates, findLeaks } from './text.mjs';
import { listContentFiles, readManifest, verifyManifest } from './manifest.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
export const SCHEMA = JSON.parse(readFileSync(join(import.meta.dirname, 'case.schema.json'), 'utf8'));
export const DEFAULT_GLOSSARY = join(ROOT, 'data', 'glossary', 'glossary_v0.json');

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Cổng dataset:check tự chạy (kết quả theo "<id>/v<N>"). */
export const CHECK_GATES = ['structure', 'schema', 'pii', 'duplicate', 'leak', 'manifest'];
/** Cổng mà case accepted phải có trong review.json, tất cả 'pass' (mutation của case clarify: 'skipped'). */
export const REQUIRED_REVIEW_GATES = [...CHECK_GATES, 'mutation'];
const VERSION_DIR_RE = /^v([1-9][0-9]*)$/;
/** File được phép trong một thư mục phiên bản (đường dẫn tương đối, dấu '/'). */
const ALLOWED_FILE_RES = [/^case\.json$/, /^MANIFEST$/, /^review\.json$/, /^test\.mjs$/, /^reference\/game\.html$/, /^mutants\/[a-z0-9]+(-[a-z0-9]+)*\.html$/, /^mutants\/mutants\.json$/, /^starter\/[A-Za-z0-9._-]+$/];
/** Mô tả mutant kiểu "đặt hằng số về 0": không nói được sai về ngữ nghĩa thế nào. */
const TRIVIAL_MUTANT_RE = /^\s*(?:set|đặt|cho|change|đổi)(?!\p{L}).{0,40}?(?:=|(?<!\p{L})(?:về|to|thành)(?!\p{L}))\s*(?:0|null|false|-?1)\s*\.?\s*$/iu;

/** Từ chối thư mục test set (docs/CLAUDE.md, "Điều KHÔNG được làm" mục 1). */
export function isTestSetPath(p) {
  return /(^|[\\/])dataset[\\/]test([\\/]|$)/i.test(resolve(p));
}

export function loadGlossary(file = DEFAULT_GLOSSARY) {
  const g = JSON.parse(readFileSync(file, 'utf8'));
  return new Map(g.terms.map(t => [t.id, t]));
}

/** Mục glossary được dùng cho loại case nào. */
function termAllowed(entry, kind) {
  if (!entry) return false;
  if (entry.review_status === 'accepted') return true;
  return kind === 'clarify' && entry.review_status === 'clarify-only';
}

function readJson(file) {
  try {
    return { value: JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) };
  } catch (e) {
    return { error: e.message };
  }
}

/**
 * Kiểm cả thư mục dataset. Trả về `{ issues, cases, gates }`:
 * - issues: `[{ level: 'error'|'warning', gate, where, message }]`;
 * - cases: số phiên bản case đã đọc;
 * - gates: theo "<id>/v<N>" → `{ schema, pii, duplicate, leak, manifest }` ∈ 'pass' | 'fail' (để arbiter ghi vào review.json).
 */
export function checkDataset(dir, { glossary = loadGlossary(), dupThreshold = DEFAULT_DUP_THRESHOLD } = {}) {
  if (isTestSetPath(dir)) throw new Error('Từ chối: đây là thư mục test set (khoá). Không kiểm, không đọc test set.');
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`Không thấy thư mục dataset: ${dir}`);

  const issues = [];
  const gates = {};
  const add = (level, gate, where, message, key) => {
    issues.push({ level, gate, where, message });
    if (key && level === 'error' && gates[key] && gate in gates[key]) gates[key][gate] = 'fail';
  };
  const latest = []; // phiên bản mới nhất của mỗi case, cho cổng trùng
  let count = 0;
  const seenIds = new Map(); // chữ thường → tên thư mục, bắt trùng khi FS không phân biệt hoa thường

  for (const caseName of readdirSync(dir).sort()) {
    const caseDir = join(dir, caseName);
    if (!statSync(caseDir).isDirectory()) {
      if (!/\.md$/i.test(caseName)) add('warning', 'structure', caseName, 'file lạ ở gốc dataset (chỉ nên có thư mục case và *.md)');
      continue;
    }
    const caseErrorsStart = issues.filter(i => i.level === 'error').length;
    if (!ID_RE.test(caseName)) add('error', 'structure', caseName, 'tên thư mục case phải là slug (a-z, 0-9, gạch nối)');
    const lower = caseName.toLowerCase();
    if (seenIds.has(lower)) add('error', 'structure', caseName, `trùng id với ${seenIds.get(lower)}`);
    seenIds.set(lower, caseName);

    const versions = [];
    for (const v of readdirSync(caseDir).sort()) {
      const m = v.match(VERSION_DIR_RE);
      if (!m || !statSync(join(caseDir, v)).isDirectory()) add('error', 'structure', `${caseName}/${v}`, 'trong thư mục case chỉ được có thư mục v<N> (N ≥ 1)');
      else versions.push(Number(m[1]));
    }
    versions.sort((a, b) => a - b);
    if (!versions.length) add('error', 'structure', caseName, 'case không có phiên bản nào (cần v1/)');
    versions.forEach((n, i) => {
      if (n !== i + 1) add('error', 'structure', `${caseName}/v${n}`, `phiên bản phải liên tục từ v1 (thiếu v${i + 1})`);
    });

    // Lỗi cấp thư mục case (tên, phiên bản) làm fail cổng structure của mọi phiên bản của case đó.
    const caseStructureError = issues.filter(i => i.level === 'error').length > caseErrorsStart;
    let latestEntry = null;
    for (const n of versions) {
      count++;
      const key = `${caseName}/v${n}`;
      gates[key] = Object.fromEntries(CHECK_GATES.map(g => [g, 'pass']));
      if (caseStructureError) gates[key].structure = 'fail';
      const entry = checkVersion(join(caseDir, `v${n}`), { caseName, n, key, glossary, add });
      if (entry) latestEntry = entry;
    }
    if (latestEntry && latestEntry.status !== 'rejected') latest.push(latestEntry);
  }

  for (const p of findDuplicates(latest.map(e => ({ key: e.key, text: e.prompt_vague })), dupThreshold)) {
    const msg = p.kind === 'exact' ? `prompt_vague trùng hệt ${p.b} (sau chuẩn hoá)` : `prompt_vague gần trùng ${p.b} (Jaccard 3-gram = ${p.similarity} ≥ ${dupThreshold})`;
    add('error', 'duplicate', `${p.a}/case.json`, msg, p.a);
    if (gates[p.b]) gates[p.b].duplicate = 'fail';
  }
  return { issues, cases: count, gates };
}

function checkVersion(vDir, { caseName, n, key, glossary, add }) {
  const where = f => `${key}/${f}`;
  const files = listContentFiles(vDir);
  const all = [...files, ...['review.json', 'MANIFEST'].filter(f => existsSync(join(vDir, f)))];

  for (const f of all) if (!ALLOWED_FILE_RES.some(re => re.test(f))) add('error', 'structure', where(f), 'file không thuộc định dạng case (xem docs/case-format.md)', key);

  // Cổng PII: mọi file văn bản, kể cả review.json.
  for (const f of all) {
    if (f === 'MANIFEST') continue;
    for (const hit of scanText(readFileSync(join(vDir, f), 'utf8')))
      add('error', 'pii', `${where(f)}:${hit.line}:${hit.column}`, `nghi PII (${hit.kind}): ${hit.masked}`, key);
  }

  if (!existsSync(join(vDir, 'case.json'))) {
    add('error', 'structure', where('case.json'), 'thiếu case.json', key);
    return null;
  }
  const { value: c, error } = readJson(join(vDir, 'case.json'));
  if (error) {
    add('error', 'schema', where('case.json'), `JSON lỗi: ${error}`, key);
    return null;
  }
  const schemaErrors = validate(c, SCHEMA);
  for (const e of schemaErrors) add('error', 'schema', `${where('case.json')}#${e.path || '/'}`, e.message, key);
  if (typeof c !== 'object' || c === null || Array.isArray(c)) return null;

  if (c.id !== undefined && c.id !== caseName) add('error', 'structure', where('case.json'), `id "${c.id}" khác tên thư mục "${caseName}"`, key);
  if (c.version !== undefined && c.version !== n) add('error', 'structure', where('case.json'), `version ${c.version} khác thư mục v${n}`, key);

  // term_ids
  const termIds = Array.isArray(c.term_ids) ? c.term_ids.filter(t => typeof t === 'string') : [];
  for (const t of termIds) {
    const entry = glossary.get(t);
    if (!entry) add('error', 'schema', where('case.json'), `term_id "${t}" không có trong glossary`, key);
    else if (!termAllowed(entry, c.kind))
      add('error', 'schema', where('case.json'), `term_id "${t}" có review_status "${entry.review_status}": case ${c.kind ?? '?'} chỉ được dùng mục accepted${c.kind === 'clarify' ? ' hoặc clarify-only' : ''}`, key);
  }

  // Cổng lộ đáp án
  if (typeof c.prompt_vague === 'string') {
    for (const l of findLeaks(c.prompt_vague, termIds, glossary))
      add('error', 'leak', where('case.json'), `prompt_vague chứa thuật ngữ/alias "${l.phrase}" của ${l.term_id}`, key);
  }
  // starter/ cũng được đưa cho model (cả biến thể không thuật ngữ) nên không được lộ thuật ngữ.
  for (const f of files.filter(f => f.startsWith('starter/')))
    for (const l of findLeaks(readFileSync(join(vDir, f), 'utf8'), termIds, glossary))
      add('error', 'leak', where(f), `starter chứa thuật ngữ/alias "${l.phrase}" của ${l.term_id}`, key);
  if (typeof c.prompt_termed === 'string' && termIds.length) {
    const hasTerm = termIds.some(t => {
      const e = glossary.get(t);
      return e && [e.term, ...(e.aliases ?? [])].some(p => containsPhrase(c.prompt_termed, p));
    });
    if (!hasTerm) add('warning', 'leak', where('case.json'), 'prompt_termed không chứa thuật ngữ hay alias nào của term_ids');
  }

  // Ràng buộc chéo trong spec
  const behaviorIds = new Set((c.spec?.behaviors ?? []).map(b => b?.id));
  if (Array.isArray(c.spec?.behaviors) && behaviorIds.size !== c.spec.behaviors.length) add('error', 'schema', where('case.json'), 'spec.behaviors có id trùng', key);
  if (c.kind === 'implement' && Array.isArray(c.spec?.behaviors) && c.spec.behaviors.length && c.spec.behaviors.every(b => b?.boundary === true))
    add('error', 'schema', where('case.json'), 'mọi hành vi đều là hành vi biên (boundary): cần ít nhất một hành vi cốt lõi để starter fail được', key);
  for (const [name, p] of Object.entries(c.spec?.params ?? {})) {
    if (!p || typeof p.value !== 'number') continue;
    if ((typeof p.min === 'number' && p.value < p.min) || (typeof p.max === 'number' && p.value > p.max) || (typeof p.min === 'number' && typeof p.max === 'number' && p.min > p.max))
      add('error', 'schema', where('case.json'), `spec.params.${name}: cần min ≤ value ≤ max`, key);
  }
  const qIds = (c.expected_questions ?? []).map(q => q?.id);
  if (new Set(qIds).size !== qIds.length) add('error', 'schema', where('case.json'), 'expected_questions có id trùng', key);
  if (c.starter && !existsSync(join(vDir, c.starter))) {
    // Ở bước proposer chưa có starter (builder viết sau): case pending mà starter chưa từng niêm phong thì chỉ cảnh báo.
    // Case accepted/rejected, hoặc starter đã có trong MANIFEST (đã niêm phong rồi bị xoá), vẫn là lỗi.
    let sealedStarter = false;
    try { sealedStarter = c.starter in (readManifest(vDir) ?? {}); } catch { /* MANIFEST lỗi: cổng manifest báo riêng */ }
    const early = c.status === 'pending' && !sealedStarter;
    add(early ? 'warning' : 'error', 'structure', where('case.json'), early ? `chưa có starter "${c.starter}" (builder viết sau proposer; bắt buộc trước khi accepted)` : `starter "${c.starter}" không tồn tại`, key);
  }
  const starterFiles = files.filter(f => f.startsWith('starter/'));
  for (const f of starterFiles) if (f !== c.starter) add('error', 'structure', where(f), 'file starter không được case.json.starter trỏ tới', key);

  // File theo loại case
  const accepted = c.status === 'accepted';
  const has = f => files.includes(f);
  const mutantHtml = files.filter(f => /^mutants\/.+\.html$/.test(f)).map(f => f.slice(8, -5));
  if (c.kind === 'clarify') {
    for (const f of files.filter(f => f === 'test.mjs' || f.startsWith('reference/') || f.startsWith('mutants/')))
      add('error', 'structure', where(f), 'case clarify không có test.mjs, reference/ hay mutants/ (dùng expected_questions)', key);
  } else if (c.kind === 'implement') {
    const need = [];
    if (!has('test.mjs')) need.push('test.mjs');
    if (!has('reference/game.html')) need.push('reference/game.html');
    if (!mutantHtml.length) need.push('mutants/*.html');
    if (mutantHtml.length && !has('mutants/mutants.json')) need.push('mutants/mutants.json');
    if (need.length) add(accepted ? 'error' : 'warning', 'structure', key, `${accepted ? 'case accepted' : 'chưa đủ file'}: thiếu ${need.join(', ')}`, key);
    if (has('mutants/mutants.json')) checkMutants(vDir, { key, where, mutantHtml, behaviorIds, add });
  }

  // review.json
  let review = null;
  if (existsSync(join(vDir, 'review.json'))) {
    const r = readJson(join(vDir, 'review.json'));
    if (r.error) add('error', 'schema', where('review.json'), `JSON lỗi: ${r.error}`, key);
    else {
      review = r.value;
      for (const e of validate(review, SCHEMA.$defs.review, SCHEMA)) add('error', 'schema', `${where('review.json')}#${e.path || '/'}`, e.message, key);
      if (review?.case_id !== undefined && review.case_id !== caseName) add('error', 'structure', where('review.json'), `case_id "${review.case_id}" khác "${caseName}"`, key);
      if (review?.version !== undefined && review.version !== n) add('error', 'structure', where('review.json'), `version ${review.version} khác v${n}`, key);
    }
  }
  if (accepted && review?.decision?.verdict !== 'accepted') add('error', 'review', where('case.json'), 'status accepted nhưng review.json chưa có decision.verdict = accepted', key);
  if (c.status === 'rejected' && review?.decision?.verdict !== 'rejected') add('warning', 'review', where('case.json'), 'status rejected nhưng review.json chưa ghi decision.verdict = rejected');
  if (accepted && review) {
    for (const g of REQUIRED_REVIEW_GATES) {
      const st = review.gates?.[g]?.status;
      const ok = st === 'pass' || (g === 'mutation' && c.kind === 'clarify' && st === 'skipped');
      if (!ok) add('error', 'review', where('review.json'), st === undefined ? `status accepted nhưng review.json thiếu kết quả cổng ${g}` : `status accepted nhưng cổng ${g} là "${st}"`, key);
    }
    if (c.kind === 'implement' && review.gates?.mutation?.status === 'skipped') add('error', 'review', where('review.json'), 'case implement không được bỏ qua cổng mutation', key);
  }

  // MANIFEST: nội dung đã niêm phong không được đổi.
  try {
    const m = verifyManifest(vDir);
    for (const f of m.changed) add('error', 'manifest', where(f), 'nội dung khác MANIFEST: đã sửa tại chỗ một phiên bản đã niêm phong. Hãy hoàn tác và tạo phiên bản mới.', key);
    for (const f of m.missing) add('error', 'manifest', where(f), 'file đã niêm phong trong MANIFEST bị xoá', key);
    if (!m.sealed) add(accepted ? 'error' : 'warning', 'manifest', key, 'chưa có MANIFEST (chạy npm run dataset:seal)', key);
    else if (m.unsealed.length) add(accepted ? 'error' : 'warning', 'manifest', key, `file chưa niêm phong: ${m.unsealed.join(', ')} (chạy npm run dataset:seal)`, key);
  } catch (e) {
    add('error', 'manifest', where('MANIFEST'), e.message, key);
  }

  return { key, status: c.status, prompt_vague: typeof c.prompt_vague === 'string' ? c.prompt_vague : '' };
}

function checkMutants(vDir, { key, where, mutantHtml, behaviorIds, add }) {
  const { value: mj, error } = readJson(join(vDir, 'mutants', 'mutants.json'));
  if (error) return add('error', 'schema', where('mutants/mutants.json'), `JSON lỗi: ${error}`, key);
  for (const e of validate(mj, SCHEMA.$defs.mutants, SCHEMA)) add('error', 'schema', `${where('mutants/mutants.json')}#${e.path || '/'}`, e.message, key);
  if (!mj || typeof mj !== 'object' || Array.isArray(mj)) return;
  for (const name of mutantHtml) if (!(name in mj)) add('error', 'structure', where(`mutants/${name}.html`), 'mutant chưa có mô tả trong mutants.json', key);
  for (const [name, m] of Object.entries(mj)) {
    if (!mutantHtml.includes(name)) add('error', 'structure', where('mutants/mutants.json'), `mô tả mutant "${name}" nhưng không có mutants/${name}.html`, key);
    for (const b of m?.breaks ?? []) if (!behaviorIds.has(b)) add('error', 'schema', where('mutants/mutants.json'), `mutant "${name}" trỏ tới hành vi "${b}" không có trong spec.behaviors`, key);
    if (typeof m?.description === 'string' && TRIVIAL_MUTANT_RE.test(m.description))
      add('warning', 'structure', where('mutants/mutants.json'), `mutant "${name}": mô tả chỉ là đặt hằng số, chưa nói sai về ngữ nghĩa thế nào`);
  }
}

/** Định dạng báo cáo cho người đọc. */
export function formatReport({ issues, cases }) {
  const errors = issues.filter(i => i.level === 'error');
  const warnings = issues.filter(i => i.level === 'warning');
  const lines = issues.map(i => `${i.level === 'error' ? 'LỖI ' : 'CẢNH BÁO'} [${i.gate}] ${i.where}: ${i.message}`);
  lines.push(`${cases} phiên bản case, ${errors.length} lỗi, ${warnings.length} cảnh báo.`);
  return lines.join('\n');
}

/** Giải --dir / --split thành thư mục dataset. */
export function resolveDatasetDir({ dir, split }, cfg = getConfig()) {
  if (dir && split) throw new Error('Chỉ dùng một trong --dir hoặc --split');
  if (dir) return resolve(dir);
  if (split === 'sample') return join(cfg.root, 'data', 'dataset', 'sample');
  if (split === 'dev') return join(requireLabData(cfg), 'dataset', 'dev');
  if (split === 'test') throw new Error('Từ chối: test set khoá, không chạy dataset:check trên test set.');
  throw new Error('Cần --dir <thư mục> hoặc --split sample|dev');
}

if (isMainModule(import.meta)) {
  assertNodeVersion();
  loadDotEnv();
  try {
    const { values } = parseArgs({ options: { dir: { type: 'string' }, split: { type: 'string' }, json: { type: 'boolean' }, 'dup-threshold': { type: 'string' }, glossary: { type: 'string' } } });
    const threshold = values['dup-threshold'] === undefined ? DEFAULT_DUP_THRESHOLD : Number(values['dup-threshold']);
    if (!(threshold > 0 && threshold <= 1)) throw new Error('--dup-threshold phải trong (0, 1]');
    const dir = resolveDatasetDir(values);
    const result = checkDataset(dir, { glossary: loadGlossary(values.glossary ? resolve(values.glossary) : DEFAULT_GLOSSARY), dupThreshold: threshold });
    console.log(values.json ? JSON.stringify(result, null, 2) : formatReport(result));
    process.exitCode = result.issues.some(i => i.level === 'error') ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
