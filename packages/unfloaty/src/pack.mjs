// Đọc dữ liệu pack (skills/<skill>/) cho MCP server. Không gọi mạng; chỉ đọc file đóng kèm.
// Thuật toán gợi ý thuật ngữ là scripts/lookup.mjs của chính skill (một nguồn thuật toán, docs/mcp-design.md §7).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Gói npm kèm skills/ và pack/ ngay trong gói (scripts/bundle.mjs chép lúc npm pack); trong repo thì dùng bản ở gốc repo.
 * Bản trong gói được ưu tiên: khi cài vào node_modules, "gốc repo" sẽ là thư mục của người dùng. Đổi bằng UNFLOATY_SKILLS_DIR.
 */
const bundled = resolve(import.meta.dirname, '..');
const base = existsSync(join(bundled, 'skills')) ? bundled : resolve(bundled, '..', '..');
export const DEFAULT_SKILLS_DIR = join(base, 'skills');
export const DEFAULT_PACK_DIR = join(base, 'pack');

export async function loadPack(skillsDir = process.env.UNFLOATY_SKILLS_DIR || DEFAULT_SKILLS_DIR) {
  if (!existsSync(skillsDir)) throw new Error(`Không thấy thư mục skill: ${skillsDir}`);
  const domains = [];
  for (const skill of readdirSync(skillsDir).sort()) {
    const dir = join(skillsDir, skill);
    const glossaryFile = join(dir, 'assets', 'glossary.json');
    if (!existsSync(glossaryFile)) continue;
    const raw = JSON.parse(readFileSync(glossaryFile, 'utf8'));
    const { lookup, withCompanions } = await import(pathToFileURL(join(dir, 'scripts', 'lookup.mjs')).href);
    const glossary = withCompanions ? withCompanions(raw, dir) : raw; // skill từ bản cũ hơn chưa tách
    const clarifyFile = join(dir, 'references', 'clarify.md');
    domains.push({
      domain: glossary.domain, skill, dir, glossary, lookup,
      clarifyMd: existsSync(clarifyFile) ? readFileSync(clarifyFile, 'utf8') : '',
    });
  }
  if (!domains.length) throw new Error(`Không có skill nào có assets/glossary.json trong ${skillsDir}`);
  const packVersion = domains[0].glossary.pack_version;
  return { domains, packVersion, byDomain: new Map(domains.map(d => [d.domain, d])) };
}

/** Mọi mục (thuật ngữ thật và từ ô dù clarify_only) của một domain, kèm cờ. */
export function entries(d) {
  return [...d.glossary.terms.map(t => ({ ...t, clarify_only: false })), ...(d.glossary.clarify_only ?? []).map(t => ({ ...t, clarify_only: true }))];
}

/** Tìm theo id, tên hoặc alias (không phân biệt hoa thường). */
export function findTerm(pack, { id, term, domain }) {
  const key = String(id ?? term ?? '').trim().toLowerCase();
  for (const d of pack.domains) {
    if (domain && d.domain !== domain) continue;
    for (const t of entries(d)) {
      if (t.id === key || t.term.toLowerCase() === key || (t.aliases ?? []).some(a => a.toLowerCase() === key)) return { d, t };
    }
  }
  return null;
}

/** Gợi ý id gần nhất khi không thấy (khoảng cách chỉnh sửa trên id và tên). */
export function nearestIds(pack, text, n = 3) {
  const q = String(text).toLowerCase();
  const dist = (a, b) => {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  };
  return pack.domains.flatMap(d => entries(d).map(t => ({ id: t.id, d: Math.min(dist(q, t.id), dist(q, t.term.toLowerCase())) })))
    .sort((x, y) => x.d - y.d || x.id.localeCompare(y.id)).slice(0, n).map(x => x.id);
}
