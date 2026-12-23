// Đọc kết quả một request trong batch thành output để chấm (rubric §2 "OUTPUT_RULES", §4 về refusal).
// Kiểm stop_reason trước khi đọc nội dung: refusal là một loại kết quả riêng, không tính là fail của prompt.

/**
 * @returns {{status: 'ok'|'no_html_block'|'refusal'|'truncated'|'errored'|'canceled'|'expired', html: string|null,
 *            text: string, stop_reason: string|null, usage: object|null, error: string|null}}
 */
export function extractResult(result) {
  const r = result?.result ?? {};
  if (r.type !== 'succeeded') {
    const err = r.type === 'errored' ? `${r.error?.error?.type ?? 'error'}: ${r.error?.error?.message ?? ''}`.trim() : null;
    return { status: r.type ?? 'errored', html: null, text: '', stop_reason: null, usage: null, error: err };
  }
  const msg = r.message ?? {};
  const text = (msg.content ?? []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  const base = { text, stop_reason: msg.stop_reason ?? null, usage: msg.usage ?? null, error: null };
  if (msg.stop_reason === 'refusal') return { ...base, status: 'refusal', html: null };
  const html = firstHtmlBlock(text);
  // Hết max_tokens giữa chừng thì khối html thường không đóng: coi là truncated, không chấm.
  if (msg.stop_reason === 'max_tokens' && !html) return { ...base, status: 'truncated', html: null };
  if (!html) return { ...base, status: 'no_html_block', html: null };
  return { ...base, status: 'ok', html };
}

/** Khối ```html đầu tiên đã đóng. */
export function firstHtmlBlock(text) {
  const m = /```html[ \t]*\r?\n([\s\S]*?)\r?\n?```/i.exec(text ?? '');
  return m ? m[1] : null;
}
