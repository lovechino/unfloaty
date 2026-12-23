// Đo chuỗi "đứng yên" (hitstop, khựng) theo quy ước của docs/case-format.md (mốc sự kiện H).
// Tách khỏi session.mjs để test được không cần trình duyệt.
import { HarnessError } from './browser.mjs';

/** Ngưỡng mặc định: đứng yên ở khung f khi |Δx| ≤ 0.5 và |Δy| ≤ 0.5 px so với khung f − 1. */
export const STILL_EPS = 0.5;

const usage = msg => new HarnessError(`stillRun: ${msg}`, { code: 'usage' });

/**
 * Đo chuỗi đứng yên bắt đầu ở khung đứng yên đầu tiên trong from … from + window − 1.
 * - posAt(f): (có thể async) vị trí { x, y } ở khung tuyệt đối f, hoặc null nếu đối tượng không còn.
 * - "Đứng yên ở khung f": có vị trí ở cả f − 1 và f, và |x(f) − x(f−1)| ≤ eps, |y(f) − y(f−1)| ≤ eps.
 * - Đếm tới trước khung đầu tiên không đứng yên, tối đa maxFrames khung.
 * Không ném lỗi khi chuỗi chưa kết thúc. Trả về:
 * - { start, length, ended: true, end }: chuỗi kết thúc, L = length chính xác, end = start + length − 1;
 * - { start, length: maxFrames, ended: false, end: null }: đã đo đủ maxFrames khung mà chưa kết thúc, tức L ≥ length;
 * - { start: null, length: 0, ended: true, end: null }: không khung nào trong cửa sổ bắt đầu đứng yên.
 */
export async function measureStillRun(posAt, { from, window = 3, maxFrames = 120, eps = STILL_EPS } = {}) {
  if (typeof posAt !== 'function') throw usage('posAt phải là hàm');
  if (!Number.isInteger(from) || from < 1) throw usage(`from phải là số khung tuyệt đối ≥ 1 (ví dụ H từ untilHit), nhận ${from}`);
  if (!Number.isInteger(window) || window < 1) throw usage(`window phải là số nguyên ≥ 1, nhận ${window}`);
  if (!Number.isInteger(maxFrames) || maxFrames < 1) throw usage(`maxFrames phải là số nguyên ≥ 1, nhận ${maxFrames}`);
  if (!(typeof eps === 'number' && eps >= 0)) throw usage(`eps phải là số ≥ 0, nhận ${eps}`);
  const cache = new Map();
  const pos = async f => {
    if (!cache.has(f)) cache.set(f, await posAt(f));
    return cache.get(f);
  };
  const still = async f => {
    const a = await pos(f - 1), b = await pos(f);
    return !!a && !!b && Math.abs(b.x - a.x) <= eps && Math.abs(b.y - a.y) <= eps;
  };
  let start = null;
  for (let f = from; f < from + window; f++) if (await still(f)) { start = f; break; }
  if (start === null) return { start: null, length: 0, ended: true, end: null };
  let length = 1;
  while (length < maxFrames) {
    if (!(await still(start + length))) return { start, length, ended: true, end: start + length - 1 };
    length++;
  }
  return { start, length, ended: false, end: null };
}

/** Hàm đọc vị trí từ một trạng thái của harness: 'player', tên quái (state().enemies), hoặc hàm state => { x, y } | null. */
export function stillTarget(target) {
  if (typeof target === 'function') return target;
  if (target === 'player') return st => st;
  if (typeof target === 'string' && target) return st => (st.enemies || []).find(e => e.name === target) ?? null;
  throw usage(`target phải là 'player', tên quái hoặc hàm state => { x, y }, nhận ${JSON.stringify(target)}`);
}
