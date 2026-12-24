// Client OpenRouter (định dạng chat completions kiểu OpenAI) cho eval runner, HTTP thuần, không dependency.
// Cùng giao diện với createBatchClient (create / retrieve / results) để runAB dùng chung. OpenRouter được gọi từng
// request, không phải batch: việc gọi diễn ra trong results(), trả từng kết quả ngay khi xong để runAB lưu SQLite.
// Bị ngắt (hết hạn mức ngày của model miễn phí, mất mạng...) thì --resume chỉ gọi các request chưa có kết quả.
//
// Đối chiếu tài liệu ngày 2026-12-24 (openrouter.ai/docs):
//   api-reference/overview          POST /chat/completions; finish_reason: stop | length | content_filter | tool_calls | error
//   api-reference/errors            lỗi có thể nằm trong body của HTTP 200; Retry-After, X-RateLimit-Reset (ms epoch), X-Should-Retry
//   use-cases/usage-accounting      usage.cost luôn có, tính bằng credit (USD)
//   use-cases/reasoning-tokens      reasoning.effort
//   guides/routing/provider-selection  provider.data_collection: deny = chỉ provider không thu thập dữ liệu
// Dùng stream vì fetch của Node bỏ kết nối sau 5 phút không có byte nào, còn model chậm có thể sinh lâu hơn.
import { randomUUID } from 'node:crypto';

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_CONCURRENCY = 3;
const MAX_WAIT_MS = 120_000; // phải chờ lâu hơn mức này (vd hết hạn mức ngày) thì dừng, để người dùng --resume sau
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504, 524, 529]);

/** Lỗi làm dừng cả vòng chạy (key, tiền, hạn mức, tên model): không lưu thành kết quả của case. */
export class OpenRouterFatal extends Error {}

/** `params` kiểu Messages API → body chat completions. */
export function toChatBody(params, { dataCollection = 'deny' } = {}) {
  return {
    model: params.model,
    max_tokens: params.max_tokens,
    reasoning: { effort: params.output_config.effort },
    messages: [{ role: 'system', content: params.system.map(b => b.text).join('\n\n') }, ...params.messages],
    provider: { data_collection: dataCollection },
    stream: true,
  };
}

/** usage của OpenRouter → tên trường của Messages API (input_tokens không gồm phần cache), kèm chi phí thật. */
export function toUsage(u) {
  if (!u) return null;
  const read = u.prompt_tokens_details?.cached_tokens ?? 0;
  const write = u.prompt_tokens_details?.cache_write_tokens ?? 0;
  return {
    input_tokens: Math.max(0, (u.prompt_tokens ?? 0) - read - write), cache_read_input_tokens: read, cache_creation_input_tokens: write,
    output_tokens: u.completion_tokens ?? 0, reasoning_tokens: u.completion_tokens_details?.reasoning_tokens ?? 0,
    cost_usd: typeof u.cost === 'number' ? u.cost : null,
  };
}

const STOP = { stop: 'end_turn', length: 'max_tokens', content_filter: 'refusal' };

/** Đọc SSE của chat completions thành {text, finish, refusal, usage, provider, model, error, done}. */
export async function readStream(body) {
  const out = { text: '', finish: null, refusal: false, usage: null, provider: null, model: null, error: null, done: false };
  const decoder = new TextDecoder();
  let buf = '';
  const onLine = line => {
    if (!line.startsWith('data:')) return; // dòng trống và comment giữ kết nối (": OPENROUTER PROCESSING")
    const data = line.slice(5).trim();
    if (data === '[DONE]') { out.done = true; return; }
    const j = JSON.parse(data);
    const ch = j.choices?.[0];
    out.error ??= j.error ?? ch?.error ?? null;
    out.provider ??= j.provider ?? null;
    out.model ??= j.model ?? null;
    if (j.usage) out.usage = j.usage;
    if (ch?.delta?.content) out.text += ch.delta.content;
    if (ch?.delta?.refusal) out.refusal = true;
    if (ch?.finish_reason) out.finish = ch.finish_reason;
  };
  for await (const chunk of body) {
    buf += decoder.decode(chunk, { stream: true });
    const lines = buf.split(/\r?\n/);
    buf = lines.pop();
    lines.forEach(onLine);
  }
  if (buf.trim()) onLine(buf);
  return out;
}

export function createOpenRouterClient({
  apiKey, baseUrl = DEFAULT_BASE_URL, dataCollection = 'deny', concurrency = DEFAULT_CONCURRENCY, maxRetries = 5,
  timeoutMs = 20 * 60_000, fetchImpl = globalThis.fetch, sleep = ms => new Promise(r => setTimeout(r, ms)),
  now = Date.now, random = Math.random,
} = {}) {
  if (!apiKey) throw new Error('Thiếu OPENROUTER_API_KEY (xem .env.example). Chạy thử không gọi API: --dry-run');
  if (!['allow', 'deny'].includes(dataCollection)) throw new Error('OPENROUTER_DATA_COLLECTION phải là allow hoặc deny');
  const url = new URL(baseUrl);
  // Key đi kèm mọi request: không gửi qua http, trừ máy local.
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('OPENROUTER_BASE_URL phải dùng https');
  const base = baseUrl.replace(/\/+$/, '');
  const clean = s => String(s ?? '').replaceAll(apiKey, '<key>').slice(0, 500);

  function waitMs(res, attempt) {
    const after = Number(res?.headers.get('retry-after'));
    if (after > 0) return after * 1000;
    const reset = Number(res?.headers.get('x-ratelimit-reset'));
    if (reset > now()) return reset - now();
    return 2000 * 2 ** attempt;
  }

  async function once(body) {
    let res;
    try {
      res = await fetchImpl(`${base}/chat/completions`, {
        method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body, signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        let message = text;
        try { message = JSON.parse(text).error?.message ?? text; } catch {}
        return { res, code: res.status, message: clean(message), http: true };
      }
      const s = await readStream(res.body);
      if (s.error) return { res, code: Number(s.error.code) || 502, message: clean(s.error.message) };
      if (!s.finish || s.finish === 'error') return { res, code: 502, message: 'stream kết thúc giữa chừng' };
      return { ok: s };
    } catch (e) {
      return { res, code: 0, message: clean(e.message) }; // lỗi mạng, hết giờ, SSE hỏng
    }
  }

  async function run(request) {
    const body = JSON.stringify(toChatBody(request.params, { dataCollection }));
    for (let attempt = 0; ; attempt++) {
      const r = await once(body);
      if (r.ok) {
        const s = r.ok;
        return { type: 'succeeded', message: {
          content: [{ type: 'text', text: s.text }], stop_reason: s.refusal ? 'refusal' : (STOP[s.finish] ?? s.finish),
          usage: toUsage(s.usage), provider: s.provider, model: s.model,
        } };
      }
      const what = r.code ? `HTTP ${r.code}` : 'lỗi mạng';
      const retry = (r.code === 0 || RETRYABLE.has(r.code)) && r.res?.headers.get('x-should-retry') !== 'false';
      const wait = waitMs(r.res, attempt);
      if (retry && attempt < maxRetries && wait <= MAX_WAIT_MS) { await sleep(wait + random() * 1000); continue; }
      // Lỗi lúc model đang sinh, hoặc provider hỏng sau nhiều lần thử: một kết quả lỗi, các request khác vẫn chạy.
      if (r.code !== 429 && r.code !== 0 && (!r.http || r.code >= 500 || r.code === 408)) {
        return { type: 'errored', error: { error: { type: `openrouter_${r.code}`, message: r.message } } };
      }
      const hint = r.code === 404 && dataCollection === 'deny'
        ? ' Có thể model này chỉ có provider thu thập dữ liệu: đổi model, hoặc đặt OPENROUTER_DATA_COLLECTION=allow nếu chấp nhận.' : '';
      throw new OpenRouterFatal(`OpenRouter: ${what} ${r.message}.${hint}`);
    }
  }

  return {
    /** Giá USD / triệu token của model, từ danh sách model công khai; model không có trong danh sách thì báo lỗi. */
    async price(model) {
      const res = await fetchImpl(`${base}/models`, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`OpenRouter: không đọc được danh sách model (HTTP ${res.status})`);
      const m = (await res.json()).data?.find(x => x.id === model);
      if (!m) throw new Error(`OpenRouter không có model "${model}" (xem https://openrouter.ai/models)`);
      const input = Number(m.pricing?.prompt) * 1e6, output = Number(m.pricing?.completion) * 1e6;
      if (!(input >= 0 && output >= 0)) throw new Error(`OpenRouter không công bố giá cố định cho "${model}"; chọn một model cụ thể`);
      return { input, output };
    },
    async create() { return { id: `openrouter_${randomUUID()}`, processing_status: 'ended' }; },
    async retrieve() { return { processing_status: 'ended' }; },
    /** Gọi các request trong `pending`, tối đa `concurrency` cùng lúc; trả kết quả theo thứ tự xong. */
    async *results(id, pending = []) {
      const queue = [...pending];
      const running = new Map();
      let fatal = null;
      while (running.size || (queue.length && !fatal)) {
        while (!fatal && queue.length && running.size < concurrency) {
          const r = queue.shift();
          running.set(r.custom_id, run(r).then(result => ({ custom_id: r.custom_id, result }), error => ({ custom_id: r.custom_id, error })));
        }
        const x = await Promise.race(running.values());
        running.delete(x.custom_id);
        // Khi có lỗi dừng: không gửi thêm, nhưng vẫn trả các request đang chạy (đã tốn tiền) rồi mới báo lỗi.
        if (x.error) fatal ??= x.error; else yield x;
      }
      if (fatal) throw new Error(`${fatal.message} Các kết quả đã xong được lưu; chạy lại cùng lệnh với --resume ${id}`);
    },
  };
}
