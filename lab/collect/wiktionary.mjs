// Wiktionary tiếng Anh (CC BY-SA 4.0) qua MediaWiki API: lấy các nghĩa (sense) trong mục English.
// Phần parse là hàm thuần để test được.
import { createMediaWikiClient, pageUrl } from './mediawiki.mjs';
import { readBalancedTemplate, splitTemplateParams, wikitextToPlain } from './wikitext.mjs';

export const WIKTIONARY_LICENSE = 'CC BY-SA 4.0';
const HOST = 'en.wiktionary.org';

const POS = new Set(['noun', 'verb', 'adjective', 'adverb', 'proper noun', 'phrase', 'interjection', 'prepositional phrase', 'idiom']);
// Template nhãn ngữ cảnh: {{lb|en|video games|...}} (alias: lbl, label, context)
const LABEL_TPL = new Set(['lb', 'lbl', 'label', 'context', 'term-label', 'tlb']);
// Từ nối trong nhãn (không phải nhãn thật)
const LABEL_JOINERS = new Set(['_', 'and', 'or', ',', 'with', 'of', 'in']);
// Template hiển thị chữ ở tham số thứ hai ({{l|en|word}}) hoặc thứ nhất ({{w|Title}}, {{gloss|...}})
const SHOW_SECOND = new Set(['l', 'll', 'm', 'mention', 'l-self', 'term']);
const SHOW_FIRST = new Set(['w', 'gloss', 'gl', 'q', 'qualifier', 'i', 'smallcaps', 'taxlink']);

/** Lấy đoạn ==English== (cấp 2) của một trang Wiktionary. */
export function englishSection(wikitext) {
  const m = /^==\s*English\s*==\s*$/m.exec(wikitext);
  if (!m) return '';
  const rest = wikitext.slice(m.index + m[0].length);
  const next = /^==[^=].*==\s*$/m.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}

/** Thay template Wiktionary hay gặp trong định nghĩa bằng chữ hiển thị; trả về {text, labels}. */
export function renderSense(line) {
  const labels = [];
  let s = line;
  for (let guard = 0; guard < 50 && s.includes('{{'); guard++) {
    const i = s.lastIndexOf('{{');
    const t = readBalancedTemplate(s, i);
    if (!t) { s = s.slice(0, i) + s.slice(i + 2); continue; }
    const { name, positional } = splitTemplateParams(t.text);
    let rep = '';
    if (LABEL_TPL.has(name)) {
      for (const l of positional.slice(1)) if (l && !LABEL_JOINERS.has(l)) labels.push(l);
    } else if (SHOW_SECOND.has(name)) rep = positional[1] || '';
    else if (SHOW_FIRST.has(name)) rep = name === 'w' ? (positional[1] || positional[0] || '') : (positional[0] || '');
    s = s.slice(0, i) + rep + s.slice(t.end);
  }
  return { text: wikitextToPlain(s), labels };
}

/**
 * Rút các nghĩa trong mục English.
 * Trả về [{pos, depth, labels, gloss}] — depth 1 = '#', 2 = '##' (nghĩa con).
 * Bỏ ví dụ (#:), trích dẫn (#*), và dòng không có chữ cái nào.
 */
export function parseWiktionary(wikitext) {
  const sec = englishSection(wikitext);
  const out = [];
  let pos = null;
  for (const raw of sec.split(/\r?\n/)) {
    const h = /^={3,5}\s*(.+?)\s*={3,5}\s*$/.exec(raw);
    if (h) { pos = POS.has(h[1].toLowerCase()) ? h[1].toLowerCase() : null; continue; }
    const d = /^(#+)\s(.*)$/.exec(raw);
    if (!d || !pos) continue;
    const { text, labels } = renderSense(d[2]);
    if (!/\p{L}/u.test(text)) continue; // nghĩa chỉ có template (không có chữ) => bỏ
    out.push({ pos, depth: d[1].length, labels, gloss: text });
  }
  return out;
}

/** Hàm thuần: giữ các nghĩa có nhãn thuộc keep (nghĩa con kế thừa nhãn của nghĩa cha gần nhất). */
export function filterSenses(senses, keep) {
  const k = new Set(keep.map(s => s.toLowerCase()));
  const out = [];
  let parentLabels = [];
  for (const s of senses) {
    if (s.depth === 1) parentLabels = s.labels;
    const labels = s.depth > 1 ? [...new Set([...parentLabels, ...s.labels])] : s.labels;
    if (labels.some(l => k.has(l.toLowerCase()))) out.push({ ...s, labels });
  }
  return out;
}

export function wiktionaryProvenance(title, revid, retrievedAt) {
  return { source: 'wiktionary', title, url: pageUrl(HOST, title, revid), revid: revid ?? null, license: WIKTIONARY_LICENSE, retrieved_at: retrievedAt };
}

export function createWiktionaryClient({ cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep } = {}) {
  const mw = createMediaWikiClient({ endpoint: `https://${HOST}/w/api.php`, cacheDir, offline, fetchImpl, sleep });
  /** Trả về {title, provenance, senses} hoặc null nếu không có trang / không có mục English. */
  async function getEntry(title) {
    const p = await mw.parsePage(title);
    if (!p) return null;
    const senses = parseWiktionary(p.wikitext);
    if (!senses.length) return null;
    return { title: p.title, provenance: wiktionaryProvenance(p.title, p.revid, p.retrieved_at), senses };
  }
  return { api: mw.api, getEntry };
}
