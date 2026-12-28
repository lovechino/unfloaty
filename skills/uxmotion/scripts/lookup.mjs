#!/usr/bin/env node
// Tra thuật ngữ theo câu mô tả mơ hồ (ví dụ "nhảy hụt mép oan quá"). Không gọi mạng, không dependency.
// File này được chép nguyên vào skills/<skill>/scripts/lookup.mjs; nó đọc ../assets/glossary.json.
// Dùng:  node scripts/lookup.mjs "<câu của người dùng>" [--top=3] [--json]
//        node scripts/lookup.mjs --id=coyote-time
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Chữ thường, bỏ dấu câu, gộp khoảng trắng; `strip` = bỏ luôn dấu tiếng Việt (đ → d). */
export function normalize(s, strip = true) {
  let t = String(s).normalize('NFC').toLowerCase();
  if (strip) t = t.normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/g, 'd');
  return t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Câu không dấu (kiểu "nhay o mep k an") thì so không dấu; câu có dấu thì so giữ dấu, để "nhảy" không trùng "nhạy". */
const hasMarks = s => normalize(s, false) !== normalize(s, true);

/** Từ quá phổ biến, không tính khi khớp từng phần (vẫn tính khi cả cụm nằm nguyên trong câu). */
const STOP = new Set(['nhân', 'vật', 'nhan', 'vat', 'game', 'không', 'khong', 'ko', 'bị', 'bi', 'mà', 'ma', 'thì', 'thi', 'là', 'la',
  'có', 'co', 'được', 'duoc', 'quá', 'qua', 'the', 'it', 'is', 'my', 'and', 'to', 'of', 'too', 'feels', 'feel']);

/**
 * Điểm khớp giữa câu hỏi và một cụm: cụm nằm nguyên trong câu = 1; nếu không, cần ít nhất 2 từ của cụm có trong câu
 * và điểm là tỉ lệ từ khớp. Từ một chữ cái bị bỏ qua.
 */
function phraseScore(q, phrase, strip) {
  const p = normalize(phrase, strip);
  if (!p) return 0;
  if (` ${q.norm} `.includes(` ${p} `)) return 1;
  const pt = [...new Set(p.split(' ').filter(t => t.length > 1 && !STOP.has(t)))];
  const hit = pt.filter(t => q.tokens.has(t)).length;
  return hit >= 2 ? hit / pt.length : 0;
}

/** Một cách nói có trong câu không: so theo từ nguyên vẹn; từ kết thúc bằng * thì khớp đầu từ. */
function says(words, phrase, strip) {
  const p = phrase.split(' ').map(w => ({ w: normalize(w, strip), prefix: w.endsWith('*') }));
  const same = (x, { w, prefix }) => (prefix ? x.startsWith(w) : x === w);
  return words.some((_, i) => i + p.length <= words.length && p.every((t, j) => same(words[i + j], t)));
}

/**
 * Điểm theo ý (glossary.cues): câu dài hiếm khi chứa nguyên một câu mẫu, nhưng thường có đủ vài ý ("mép" + "nhảy" + "rớt").
 * Tổ hợp 2 ý = 0.65, 3 ý = 0.8; mỗi tổ hợp khớp thêm +0.05, tối đa 0.95 (luôn dưới một câu mẫu nằm nguyên trong câu).
 */
function cueScores(cues, words, strip) {
  const out = new Map();
  if (!cues) return out;
  const found = new Map(Object.entries(cues.concepts).map(([k, ps]) => [k, ps.find(p => says(words, p, strip))]));
  for (const [id, rules] of Object.entries(cues.rules)) {
    const hit = rules.filter(r => r.every(k => found.get(k))).sort((a, b) => b.length - a.length);
    if (!hit.length) continue;
    out.set(id, { score: Math.min(0.95, 0.35 + 0.15 * hit[0].length + 0.05 * (hit.length - 1)), matched: hit[0].map(k => found.get(k)).join(' + ') });
  }
  return out;
}

/** Trả về các mục khớp nhất: [{id, term, score, matched, file, clarify}]. Mục clarify_only (từ ô dù) có clarify = true. */
export function lookup(glossary, query, top = 3) {
  const strip = !hasMarks(query);
  const norm = normalize(query, strip);
  const q = { norm, tokens: new Set(norm.split(' ').filter(t => t.length > 1)) };
  const byCue = cueScores(glossary.cues, norm.split(' '), strip);
  const out = [];
  const entries = [...glossary.terms.map(t => [t, false]), ...(glossary.clarify_only || []).map(t => [t, true])];
  for (const [t, clarify] of entries) {
    const phrases = [t.term, ...(t.aliases || []), ...(t.triggers?.vi || []), ...(t.triggers?.en || [])];
    let best = byCue.get(t.id) ?? { score: 0, matched: null };
    for (const p of phrases) {
      const sc = phraseScore(q, p, strip);
      if (sc > best.score) best = { score: sc, matched: p };
    }
    if (best.score >= 0.6) out.push({ id: t.id, term: t.term, score: Number(best.score.toFixed(2)), matched: best.matched,
      file: clarify ? 'references/clarify.md' : `references/terms/${t.id}.md`, clarify });
  }
  return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, top);
}

/** Thêm ghi chú engine của các skill đi kèm (glossary.companions) nếu chúng nằm cạnh thư mục skill này. Trả glossary mới. */
export function withCompanions(glossary, skillDir) {
  const extra = (glossary.companions ?? []).map(s => join(skillDir, '..', s, 'assets', 'notes.json')).filter(f => existsSync(f)).map(f => JSON.parse(readFileSync(f, 'utf8')).engines);
  return { ...glossary, terms: glossary.terms.map(t => {
    const engines = { ...t.engines };
    for (const e of extra) for (const [k, lines] of Object.entries(e[t.id] ?? {})) engines[k] = [...(engines[k] ?? []), ...lines];
    return Object.keys(engines).length ? { ...t, engines } : t;
  }) };
}

// So đường dẫn thật: nhiều trình cài đặt chỉ tạo link tới thư mục skill, khi đó argv[1] là đường dẫn link.
const real = p => { try { return realpathSync(p); } catch { return null; } };
const isMain = !!process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url));
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const glossary = JSON.parse(readFileSync(join(root, 'assets', 'glossary.json'), 'utf8'));
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const topArg = args.find(a => a.startsWith('--top='));
  const idArg = args.find(a => a.startsWith('--id='));
  const query = args.filter(a => !a.startsWith('--')).join(' ');
  if (idArg) {
    const t = withCompanions(glossary, root).terms.find(x => x.id === idArg.slice(5));
    if (!t) { console.error(`No entry "${idArg.slice(5)}"`); process.exit(1); }
    console.log(JSON.stringify(t, null, 2));
  } else if (!query) {
    console.error('Usage: node scripts/lookup.mjs "<user sentence>" [--top=3] [--json]  |  --id=<id>');
    process.exit(2);
  } else {
    const hits = lookup(glossary, query, topArg ? Number(topArg.slice(6)) : 3);
    if (json) console.log(JSON.stringify({ query, hits }, null, 2));
    else if (!hits.length) console.log('No term matched. You may need to ask the user what they mean (see references/clarify.md).');
    else for (const h of hits) console.log(`${h.score.toFixed(2)}  ${h.id}  (${h.term})${h.clarify ? '  [too broad: ask back]' : ''}  match: "${h.matched}"  → ${h.file}`);
  }
}
