// Chuẩn hoá văn bản, cổng trùng và cổng lộ đáp án.

/**
 * Bỏ dấu (kể cả đ), tách camelCase/PascalCase (`coyoteTimeFrames` → `coyote time frames`), chữ thường,
 * dấu câu và `_`/`-` thành khoảng trắng, gộp khoảng trắng.
 */
export function normalize(s) {
  return String(s)
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Tập 3-gram ký tự của chuỗi đã chuẩn hoá (có đệm khoảng trắng hai đầu để từ ngắn vẫn có gram). */
export function trigrams(s) {
  const t = ` ${normalize(s)} `;
  const set = new Set();
  for (let i = 0; i + 3 <= t.length; i++) set.add(t.slice(i, i + 3));
  return set;
}

export function jaccard(a, b) {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export const DEFAULT_DUP_THRESHOLD = 0.8;

/**
 * Cổng trùng. `items`: `[{ key, text }]` (key thường là "<id>/v<N>"). Trả về các cặp
 * `{ a, b, kind: 'exact' | 'near', similarity }`, similarity làm tròn 3 chữ số.
 */
export function findDuplicates(items, threshold = DEFAULT_DUP_THRESHOLD) {
  const prepared = items.map(it => ({ ...it, norm: normalize(it.text), grams: trigrams(it.text) }));
  const pairs = [];
  for (let i = 0; i < prepared.length; i++)
    for (let j = i + 1; j < prepared.length; j++) {
      const a = prepared[i], b = prepared[j];
      if (a.norm === b.norm) pairs.push({ a: a.key, b: b.key, kind: 'exact', similarity: 1 });
      else {
        const sim = jaccard(a.grams, b.grams);
        if (sim >= threshold) pairs.push({ a: a.key, b: b.key, kind: 'near', similarity: Math.round(sim * 1000) / 1000 });
      }
    }
  return pairs;
}

/** Các biến thể cần tìm của một thuật ngữ/alias: bản chuẩn hoá, bản bỏ phần trong ngoặc. */
function needleVariants(phrase) {
  const out = new Set([normalize(phrase)]);
  const noParen = normalize(String(phrase).replace(/\([^)]*\)/g, ' '));
  if (noParen) out.add(noParen);
  out.delete('');
  return [...out];
}

/**
 * true nếu `haystack` chứa cụm `phrase` theo ranh giới từ, sau khi chuẩn hoá. Bắt cả khi khác cách
 * viết liền/rời: "hit box" khớp "hitbox" và ngược lại, "knock-back" khớp "knockback".
 */
export function containsPhrase(haystack, phrase) {
  const hay = ` ${normalize(haystack)} `;
  const tokens = hay.trim().split(' ').filter(Boolean);
  const joined = new Set();
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= tokens.length; i++) joined.add(tokens.slice(i, i + n).join(''));
  return needleVariants(phrase).some(v => hay.includes(` ${v} `) || joined.has(v.replaceAll(' ', '')));
}

/**
 * Cổng lộ đáp án: `prompt_vague` không được chứa term hay alias của các mục trong `termIds`.
 * `glossaryById`: Map id → mục glossary. Trả về `[{ term_id, phrase }]`.
 */
export function findLeaks(promptVague, termIds, glossaryById) {
  const leaks = [];
  for (const id of termIds) {
    const entry = glossaryById.get(id);
    if (!entry) continue;
    for (const phrase of [entry.term, ...(entry.aliases ?? [])]) if (phrase && containsPhrase(promptVague, phrase)) leaks.push({ term_id: id, phrase });
  }
  return leaks;
}
