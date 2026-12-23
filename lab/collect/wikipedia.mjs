// Client Wikipedia (en mặc định, có thể đổi sang vi): bọc client MediaWiki chung, gắn provenance.
// Chỉ dùng API chính thức (không cào HTML). User-Agent lấy từ mediawiki.mjs (có URL repo để liên hệ, không có email).
import { createMediaWikiClient, pageUrl } from './mediawiki.mjs';

export const WIKI_LICENSE = 'CC BY-SA 4.0';

/**
 * @param {object} o
 * @param {string} [o.lang] 'en' (mặc định) hoặc 'vi'...
 * Nguồn trong provenance: 'wikipedia' cho en (giữ tương thích dữ liệu cũ), 'wikipedia-<lang>' cho ngôn ngữ khác.
 */
export function createWikiClient({ cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep, lang = 'en' } = {}) {
  const host = `${lang}.wikipedia.org`;
  const mw = createMediaWikiClient({ endpoint: `https://${host}/w/api.php`, cacheDir, offline, fetchImpl, sleep });
  const source = lang === 'en' ? 'wikipedia' : `wikipedia-${lang}`;

  /** Lấy wikitext của một trang + provenance. Trả về null nếu trang không tồn tại. */
  async function getPage(title) {
    const p = await mw.parsePage(title);
    if (!p) return null;
    return { title: p.title, wikitext: p.wikitext, provenance: provenanceFor(p.title, p.revid, p.retrieved_at, { host, source }) };
  }

  /** Tìm trang có chứa cụm từ chính xác. Trả về [{title, snippet, provenance}] */
  async function searchPhrase(phrase, limit = 5) {
    const hits = await mw.search(phrase, limit);
    return hits.map(h => ({ title: h.title, snippet: h.snippet, provenance: provenanceFor(h.title, null, h.retrieved_at, { host, source }) }));
  }

  return { api: mw.api, getPage, searchPhrase };
}

export function provenanceFor(title, revid, retrievedAt, { host = 'en.wikipedia.org', source = 'wikipedia' } = {}) {
  return {
    source,
    title,
    url: pageUrl(host, title, revid),
    revid: revid ?? null,
    license: WIKI_LICENSE,
    retrieved_at: retrievedAt,
  };
}
