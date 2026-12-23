// Client MediaWiki API dùng chung cho mọi wiki (Wikipedia en/vi, Wiktionary, Wikidata...).
// Có cache trên đĩa, giới hạn tốc độ (~1 request/giây), lùi lại khi gặp 429/503 (theo Retry-After).
// Chỉ dùng API chính thức (không cào HTML). User-Agent có cách liên hệ là URL repo public, theo User-Agent policy
// của Wikimedia (https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy); không có email hay
// thông tin cá nhân.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { decodeEntities } from './wikitext.mjs';

export const CONTACT_URL = 'https://github.com/lovechino/unfloaty';
export const UA = `unfloaty-collector/0.1 (+${CONTACT_URL}; research prototype)`;
export const MIN_INTERVAL_MS = 1100;
const MAX_RETRIES = 4;

const sleepReal = ms => new Promise(r => setTimeout(r, ms));

/**
 * @param {object} o
 * @param {string} o.endpoint  URL đầy đủ của api.php
 * @param {string} o.cacheDir  thư mục cache (mỗi nguồn một thư mục riêng)
 * @param {boolean} [o.offline] chỉ đọc cache
 * @param {object} [o.baseParams] tham số mặc định (format, formatversion, maxlag...)
 */
export function createMediaWikiClient({ endpoint, cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep = sleepReal,
  baseParams = { format: 'json', formatversion: '2', maxlag: '5' } }) {
  mkdirSync(cacheDir, { recursive: true });
  let last = 0;

  async function api(params) {
    const qs = new URLSearchParams({ ...baseParams, ...params });
    const key = createHash('sha1').update(qs.toString()).digest('hex');
    const file = join(cacheDir, `${key}.json`);
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
    if (offline) throw new Error(`offline: chưa có cache cho ${qs}`);

    for (let attempt = 0; ; attempt++) {
      const wait = last + MIN_INTERVAL_MS - Date.now();
      if (wait > 0) await sleep(wait);
      last = Date.now();
      const res = await fetchImpl(`${endpoint}?${qs}`, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
      if ((res.status === 429 || res.status === 503) && attempt < MAX_RETRIES) {
        const ra = Number(res.headers?.get?.('retry-after'));
        await sleep(Math.max(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 0, 5000 * 2 ** attempt));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} cho ${endpoint}?${qs}`);
      const body = await res.json();
      if (body.error?.code === 'maxlag' && attempt < MAX_RETRIES) { await sleep(5000 * 2 ** attempt); continue; }
      if (body.error) throw new Error(`API error ${body.error.code}: ${body.error.info}`);
      const entry = { retrieved_at: new Date().toISOString(), params: Object.fromEntries(qs), body };
      writeFileSync(file, JSON.stringify(entry));
      return entry;
    }
  }

  /** Lấy wikitext + revid của một trang. Trả về null nếu không tồn tại. */
  async function parsePage(title) {
    let entry;
    try {
      entry = await api({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' });
    } catch (e) {
      if (/missingtitle/.test(e.message)) return null;
      throw e;
    }
    const p = entry.body.parse;
    return { title: p.title, revid: p.revid, wikitext: p.wikitext, retrieved_at: entry.retrieved_at };
  }

  /** Tìm trang chứa cụm từ chính xác. Trả về [{title, snippet, retrieved_at}] */
  async function search(phrase, limit = 5) {
    const entry = await api({ action: 'query', list: 'search', srsearch: `"${phrase}"`, srlimit: String(limit), srprop: 'snippet' });
    return entry.body.query.search.map(r => ({
      title: r.title,
      snippet: decodeEntities(r.snippet.replace(/<[^>]+>/g, '')),
      retrieved_at: entry.retrieved_at,
    }));
  }

  return { api, parsePage, search };
}

/** URL trang (có oldid nếu biết revid) trên một wiki dạng https://host/wiki/Title. */
export function pageUrl(host, title, revid) {
  const t = encodeURIComponent(title.replace(/ /g, '_'));
  return revid ? `https://${host}/w/index.php?title=${t}&oldid=${revid}` : `https://${host}/wiki/${t}`;
}
