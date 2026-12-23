// Nguồn KHÔNG phải CC (blog dev, tài liệu engine, bài báo): chỉ dùng làm bằng chứng URL.
// Không lưu nội dung trang (kể cả trong cache): chỉ lưu URL, HTTP status, hash SHA-256 của nội dung,
// và danh sách thuật ngữ (do mình cung cấp) có xuất hiện trong trang. Định nghĩa glossary viết bằng lời mới.
// Tôn trọng robots.txt (kể cả Crawl-delay, và cho cả URL đích khi bị chuyển hướng) và giới hạn ≤1 request/giây.
// Chỉ cache kết quả chắc chắn (HTTP 2xx, hoặc robots.txt cấm rõ ràng); lỗi tạm thời (429, 5xx, robots không đọc được)
// không được cache để lần chạy sau thử lại.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { UA, MIN_INTERVAL_MS } from './mediawiki.mjs';
import { parseRobots, isAllowed, groupFor } from './robots.mjs';

export const EXTERNAL_LICENSE = 'Không phải CC (bản quyền thuộc tác giả): chỉ ghi URL làm bằng chứng, không lưu nội dung';
const UA_TOKEN = 'unfloaty-collector';
const sleepReal = ms => new Promise(r => setTimeout(r, ms));
const MAX_REDIRECTS = 3;
const MAX_RETRIES = 3;
const isTransient = status => status === 429 || status >= 500;

/** Hàm thuần: HTML → chữ thường, gộp khoảng trắng, chuẩn hoá gạch nối/dấu nháy. */
export function normalizeText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#8217;|&rsquo;|’/g, "'")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;|[‐‑–—]/g, '-')
    .replace(/&amp;/g, '&')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** Hàm thuần: thuật ngữ nào (không phân biệt hoa thường, coi '-' và ' ' như nhau) có trong văn bản đã chuẩn hoá. */
export function findTerms(normText, terms) {
  const flat = normText.replace(/-/g, ' ');
  return terms.filter(t => {
    const needle = t.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    const re = new RegExp(`(^|[^a-z0-9])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
    return re.test(flat);
  });
}

export function createExternalVerifier({ cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep = sleepReal } = {}) {
  mkdirSync(cacheDir, { recursive: true });
  const robotsByOrigin = new Map();
  const lastByOrigin = new Map();

  async function politeFetch(url, delayMs, redirect = 'follow') {
    const origin = new URL(url).origin;
    const wait = (lastByOrigin.get(origin) ?? 0) + delayMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastByOrigin.set(origin, Date.now());
    return fetchImpl(url, { headers: { 'User-Agent': UA, Accept: 'text/html,text/plain;q=0.9' }, redirect });
  }

  /** Kiểm robots cho một URL. Trả về {allowed, note, transient, delay}. */
  async function checkRobots(u) {
    const robots = await robotsFor(u.origin);
    if (!robots.groups) return { allowed: false, transient: true, note: `robots.txt không đọc được (HTTP ${robots.status})` };
    if (!isAllowed(robots.groups, UA_TOKEN, u.pathname + u.search)) return { allowed: false, transient: false, note: 'robots.txt cấm đường dẫn này' };
    return { allowed: true, delay: Math.max(MIN_INTERVAL_MS, (groupFor(robots.groups, UA_TOKEN).crawlDelay ?? 0) * 1000) };
  }

  /** Tải trang, tự theo chuyển hướng (tối đa MAX_REDIRECTS bước) và kiểm robots cho từng URL đích; thử lại khi 429/5xx. */
  async function fetchPage(url) {
    let cur = new URL(url);
    for (let hop = 0; ; hop++) {
      const rb = await checkRobots(cur);
      if (!rb.allowed) return { blocked: rb, url: cur.href };
      let res;
      for (let attempt = 0; ; attempt++) {
        res = await politeFetch(cur.href, rb.delay, 'manual');
        if (!isTransient(res.status) || attempt >= MAX_RETRIES) break;
        const ra = Number(res.headers?.get?.('retry-after'));
        await sleep(Math.max(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 0, 5000 * 2 ** attempt));
      }
      const loc = res.status >= 300 && res.status < 400 ? res.headers?.get?.('location') : null;
      if (!loc) return { res, url: cur.href };
      if (hop >= MAX_REDIRECTS) return { tooManyRedirects: true, url: cur.href, status: res.status };
      cur = new URL(loc, cur);
    }
  }

  async function robotsFor(origin) {
    if (robotsByOrigin.has(origin)) return robotsByOrigin.get(origin);
    const res = await politeFetch(`${origin}/robots.txt`, MIN_INTERVAL_MS);
    let info;
    if (res.status >= 400 && res.status < 500 && res.status !== 429) info = { groups: [], status: res.status }; // không có robots.txt = được phép
    else if (!res.ok) info = { groups: null, status: res.status }; // lỗi máy chủ hoặc 429 = coi như cấm (tạm thời)
    else {
      const text = await res.text();
      // Trang challenge (HTML) thay cho robots.txt => không xác định được, coi như cấm
      info = /^\s*</.test(text) ? { groups: null, status: res.status } : { groups: parseRobots(text), status: res.status };
    }
    robotsByOrigin.set(origin, info);
    return info;
  }

  /**
   * Xác minh một tham chiếu {url, title, publisher, terms}. Trả về bản ghi raw (không có nội dung trang).
   */
  async function verify(ref) {
    const key = createHash('sha1').update(JSON.stringify([ref.url, [...ref.terms].sort()])).digest('hex');
    const file = join(cacheDir, `${key}.json`);
    if (existsSync(file)) return { ...JSON.parse(readFileSync(file, 'utf8')), title: ref.title, publisher: ref.publisher ?? null };
    if (offline) throw new Error(`offline: chưa có cache cho ${ref.url}`);

    const base = { url: ref.url, license: EXTERNAL_LICENSE, retrieved_at: new Date().toISOString(), terms_checked: ref.terms };
    const empty = { http_status: null, content_sha256: null, terms_found: [] };
    const got = await fetchPage(ref.url);
    const redirected = got.url !== new URL(ref.url).href ? { final_url: got.url } : {};
    let rec, cacheable;
    if (got.blocked) {
      const note = got.url === new URL(ref.url).href ? got.blocked.note : `chuyển hướng tới ${got.url}: ${got.blocked.note}`;
      rec = { ...base, ...redirected, robots_allowed: false, robots_note: note, ...empty };
      cacheable = !got.blocked.transient;
    } else if (got.tooManyRedirects) {
      rec = { ...base, ...redirected, robots_allowed: true, robots_note: `quá ${MAX_REDIRECTS} lần chuyển hướng`, ...empty, http_status: got.status };
      cacheable = false;
    } else {
      const { res } = got;
      const body = await res.text();
      const ok = res.ok && /html|text/.test(res.headers.get('content-type') || '');
      rec = {
        ...base,
        ...redirected,
        robots_allowed: true,
        http_status: res.status,
        content_sha256: createHash('sha256').update(body).digest('hex'),
        terms_found: ok ? findTerms(normalizeText(body), ref.terms) : [],
      };
      cacheable = res.ok;
    }
    if (cacheable) writeFileSync(file, JSON.stringify(rec));
    return { ...rec, title: ref.title, publisher: ref.publisher ?? null };
  }

  return { verify };
}
