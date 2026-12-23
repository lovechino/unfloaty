// suggest_terms: câu mơ hồ → thuật ngữ ứng viên, hoặc "cần hỏi lại" (docs/mcp-design.md §3–§4). Hàm thuần, tất định.
import { entries } from './pack.mjs';

export const CLOSE_GAP = 0.15; // hai ứng viên đầu chênh dưới mức này và khác category → hỏi lại
export const NONE_OPTION = 'none';

const summary = (d, t) => t.definition?.en ?? t.definition?.vi ?? '';

export function suggest(pack, { text, domain, top = 3 }) {
  const domains = domain ? pack.domains.filter(d => d.domain === domain) : pack.domains;
  if (!domains.length) throw new Error(`Không có domain "${domain}" (có: ${pack.domains.map(d => d.domain).join(', ')})`);
  const all = [];
  for (const d of domains) {
    const byId = new Map(entries(d).map(t => [t.id, t]));
    for (const h of d.lookup(d.glossary, text, top)) {
      const t = byId.get(h.id);
      all.push({ id: h.id, term: h.term, domain: d.domain, category: t?.category ?? null, score: h.score, matched_phrase: h.matched,
        definition: summary(d, t), clarify_only: Boolean(h.clarify) });
    }
  }
  const candidates = all.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, top);
  if (!candidates.length) return { status: 'no_match', candidates: [] };
  const [first, second] = candidates;
  if (first.clarify_only) {
    // Từ ô dù (ví dụ game-feel): đưa các nhóm cơ chế làm lựa chọn, giữ đúng lời người dùng trong câu hỏi.
    const d = pack.byDomain.get(first.domain);
    const cats = [...new Set(d.glossary.terms.map(t => t.category))].sort();
    const options = cats.map(c => ({ value: `category:${c}`, label: `${c}: ${d.glossary.terms.filter(t => t.category === c).map(t => t.term).join(', ')}` }));
    return {
      status: 'needs_clarification', candidates,
      question: `"${text}" is broad. Which part of the game should change?`,
      options: [...options, { value: NONE_OPTION, label: 'None of these' }],
    };
  }
  if (second && first.score - second.score < CLOSE_GAP && first.category !== second.category) {
    const close = candidates.filter(c => first.score - c.score < CLOSE_GAP && !c.clarify_only);
    return {
      status: 'needs_clarification', candidates,
      question: `"${text}" could mean different things. Which one fits?`,
      options: [...close.map(c => ({ value: c.id, label: `${c.term}: ${c.definition}` })), { value: NONE_OPTION, label: 'None of these' }],
    };
  }
  return { status: 'matched', candidates };
}

/** Kết quả sau khi người dùng chọn một lựa chọn (qua elicitation). */
export function resolveChoice(pack, prior, choice) {
  if (choice === NONE_OPTION) return { status: 'no_match', candidates: [] };
  if (choice.startsWith('category:')) {
    const cat = choice.slice('category:'.length);
    const d = pack.byDomain.get(prior.candidates[0].domain);
    const terms = d.glossary.terms.filter(t => t.category === cat);
    if (!terms.length) return { status: 'no_match', candidates: [] };
    return { status: 'matched', candidates: terms.map(t => ({ id: t.id, term: t.term, domain: d.domain, category: t.category, score: null, matched_phrase: null, definition: summary(d, t), clarify_only: false })) };
  }
  const c = prior.candidates.find(x => x.id === choice);
  return c ? { status: 'matched', candidates: [c] } : { status: 'no_match', candidates: [] };
}
