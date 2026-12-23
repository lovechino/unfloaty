// Wikidata (CC0 1.0) qua MediaWiki API (wbsearchentities + wbgetentities).
// Lấy nhãn, mô tả, alias tiếng Anh/Việt và liên kết sang Wikipedia — hữu ích cho tên tiếng Việt của thuật ngữ.
import { createMediaWikiClient } from './mediawiki.mjs';

export const WIKIDATA_LICENSE = 'CC0 1.0';
const HOST = 'www.wikidata.org';
export const LANGS = ['en', 'vi'];

/** Hàm thuần: chuẩn hoá một entity của wbgetentities thành mục gọn. */
export function normalizeEntity(e, retrievedAt) {
  const pick = (obj = {}) => Object.fromEntries(LANGS.filter(l => obj[l]).map(l => [l, obj[l].value]));
  const pickAliases = (obj = {}) => Object.fromEntries(LANGS.filter(l => obj[l]?.length).map(l => [l, obj[l].map(a => a.value)]));
  const sitelinks = {};
  for (const site of LANGS.map(l => `${l}wiki`).concat(LANGS.map(l => `${l}wiktionary`)))
    if (e.sitelinks?.[site]) sitelinks[site] = e.sitelinks[site].title;
  return {
    id: e.id,
    labels: pick(e.labels),
    descriptions: pick(e.descriptions),
    aliases: pickAliases(e.aliases),
    sitelinks,
    provenance: wikidataProvenance(e.id, e.lastrevid, retrievedAt),
  };
}

export function wikidataProvenance(id, revid, retrievedAt) {
  return {
    source: 'wikidata',
    title: id,
    url: revid ? `https://${HOST}/w/index.php?title=${id}&oldid=${revid}` : `https://${HOST}/wiki/${id}`,
    revid: revid ?? null,
    license: WIKIDATA_LICENSE,
    retrieved_at: retrievedAt,
  };
}

export function createWikidataClient({ cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep } = {}) {
  // Không gửi maxlag: trên Wikidata, maxlag tính cả độ trễ của WDQS (thường > 5s) và chỉ cần cho bot sửa dữ liệu;
  // client này chỉ đọc, vẫn giữ ≤1 request/giây và lùi lại khi gặp 429/503.
  const mw = createMediaWikiClient({ endpoint: `https://${HOST}/w/api.php`, cacheDir, offline, fetchImpl, sleep, baseParams: { format: 'json', formatversion: '2' } });

  /** Tìm item theo nhãn/alias tiếng Anh. Trả về [{id, label, description}] */
  async function searchItems(query, limit = 5) {
    const entry = await mw.api({ action: 'wbsearchentities', search: query, language: 'en', uselang: 'en', type: 'item', limit: String(limit) });
    return entry.body.search.map(r => ({ id: r.id, label: r.label ?? r.display?.label?.value ?? null, description: r.description ?? r.display?.description?.value ?? null }));
  }

  /** Lấy chi tiết nhiều item (≤50 id mỗi lần). Trả về mảng mục đã chuẩn hoá, theo thứ tự id. */
  async function getItems(ids) {
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      const entry = await mw.api({ action: 'wbgetentities', ids: chunk.join('|'), props: 'labels|descriptions|aliases|sitelinks|info', languages: LANGS.join('|') });
      for (const id of chunk) {
        const e = entry.body.entities[id];
        if (e && !('missing' in e)) out.push(normalizeEntity(e, entry.retrieved_at));
      }
    }
    return out;
  }

  return { api: mw.api, searchItems, getItems };
}
