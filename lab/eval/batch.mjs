// Client Message Batches API bằng HTTP thuần (lab không dependency). Đường dẫn và trường theo tài liệu
// https://platform.claude.com/docs/en/build-with-claude/batch-processing (đọc ngày 2026-12-21).
//   POST /v1/messages/batches                 {requests: [{custom_id, params}]}
//   GET  /v1/messages/batches/{id}            processing_status: in_progress | canceling | ended
//   GET  /v1/messages/batches/{id}/results    JSONL: {custom_id, result: {type: succeeded|errored|canceled|expired, ...}}
// Batch không nhận `fallbacks`, `stream`, `speed`. Kết quả giữ 29 ngày: runner lưu vào SQLite ngay khi xong.

export const API_VERSION = '2026-10-21';
export const CUSTOM_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export function createBatchClient({ apiKey, baseUrl = 'https://api.anthropic.com', fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey) throw new Error('Thiếu ANTHROPIC_API_KEY (xem .env.example). Chạy thử không gọi API: --dry-run');
  const headers = { 'x-api-key': apiKey, 'anthropic-version': API_VERSION, 'content-type': 'application/json' };
  async function call(method, path, body) {
    const res = await fetchImpl(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Batch API ${method} ${path}: HTTP ${res.status} ${text.slice(0, 500)}`);
    }
    return res;
  }
  return {
    async create(requests) {
      for (const r of requests) if (!CUSTOM_ID_RE.test(r.custom_id)) throw new Error(`custom_id không hợp lệ: ${r.custom_id}`);
      return (await call('POST', '/v1/messages/batches', { requests })).json();
    },
    async retrieve(id) {
      return (await call('GET', `/v1/messages/batches/${encodeURIComponent(id)}`)).json();
    },
    async *results(id) {
      const text = await (await call('GET', `/v1/messages/batches/${encodeURIComponent(id)}/results`)).text();
      for (const line of text.split('\n')) if (line.trim()) yield JSON.parse(line);
    },
  };
}

/** Chờ batch xong. `sleep` truyền vào để test không phải chờ thật. */
export async function waitForBatch(client, id, { intervalMs = 60_000, sleep = ms => new Promise(r => setTimeout(r, ms)), onPoll = () => {} } = {}) {
  for (;;) {
    const b = await client.retrieve(id);
    onPoll(b);
    if (b.processing_status === 'ended') return b;
    await sleep(intervalMs);
  }
}
