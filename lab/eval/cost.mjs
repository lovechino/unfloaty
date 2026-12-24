// Ước tính chi phí. Giá theo bảng model hiện hành (USD / triệu token); KIỂM LẠI trang giá trước khi chạy thật.
// Batch API giảm 50% mọi loại token. Ghi cache: 1,25× (TTL 5 phút) hoặc 2× (TTL 1 giờ) giá input; đọc cache theo bảng.
export const PRICES = {
  'claude-sonnet-5-5': { input: 2.0, output: 10.0, cacheRead: 0.10 },
  'claude-haiku-5-5': { input: 0.10, output: 0.50, cacheRead: 0.01 }, // prompt ≤ 100k token
  'claude-opus-5-5': { input: 4.0, output: 20.0, cacheRead: 0.20 },
};
export const BATCH_DISCOUNT = 0.5;
const CACHE_WRITE_1H = 2.0;

/** Chi phí thật của một kết quả, từ `usage` của response. Trả null nếu không biết giá model. */
export function costFromUsage(model, usage, { batch = true } = {}) {
  if (typeof usage?.cost_usd === 'number') return usage.cost_usd; // OpenRouter trả chi phí thật
  const p = PRICES[model];
  if (!p || !usage) return null;
  const m = 1e6;
  const usd = (usage.input_tokens ?? 0) * p.input / m
    + (usage.cache_creation_input_tokens ?? 0) * p.input * CACHE_WRITE_1H / m
    + (usage.cache_read_input_tokens ?? 0) * p.cacheRead / m
    + (usage.output_tokens ?? 0) * p.output / m;
  return usd * (batch ? BATCH_DISCOUNT : 1);
}

/**
 * Ước tính thô trước khi gửi (để chặn vượt trần $50/vòng A/B, PLAN §7 mục 2): khoảng 4 ký tự một token,
 * coi toàn bộ input là không trúng cache, output bằng max_tokens (cận trên). Chỉ để chặn sai số lớn.
 */
export function estimateUpperBound(model, requests, { price = null, batch = true } = {}) {
  const p = price ?? PRICES[model];
  if (!p) return null;
  let usd = 0;
  for (const r of requests) {
    const chars = JSON.stringify(r.params.system).length + JSON.stringify(r.params.messages).length;
    usd += (chars / 4) * p.input / 1e6 + r.params.max_tokens * p.output / 1e6;
  }
  return usd * (batch ? BATCH_DISCOUNT : 1);
}
