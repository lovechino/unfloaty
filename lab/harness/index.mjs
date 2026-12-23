// API harness test hành vi cho game Phaser (M2 cổng mutation, M3 chấm code do model sinh).
// Hướng dẫn: lab/harness/README.md; hợp đồng game: lab/harness/game-contract.md.
import { HarnessError, findBrowser, launchBrowser } from './browser.mjs';
import { ContractError, GameCrashError, GAME_ORIGIN, GameSession, KEYS, keyName, openGame } from './session.mjs';
import { PHASER_VERSION, fetchPhaser, loadPhaser, phaserCached } from './phaser.mjs';
import { writeReport } from './report.mjs';
import { STILL_EPS, measureStillRun } from './still.mjs';

export { HarnessError, ContractError, GameCrashError, findBrowser, launchBrowser, openGame, GameSession, KEYS, keyName, GAME_ORIGIN, PHASER_VERSION, fetchPhaser, loadPhaser, phaserCached, writeReport, STILL_EPS, measureStillRun };

/**
 * Phân loại kết quả một kịch bản:
 * - 'passed'   : chạy hết, mọi assert đúng;
 * - 'failed'   : sai hành vi (assert hoặc until không đạt). Chỉ trạng thái này tính là mutant "bị giết";
 * - 'crashed'  : game ném lỗi JS chưa bắt (GameCrashError);
 * - 'contract' : vi phạm hợp đồng game (ContractError), kể cả không khởi động được;
 * - 'timeout'  : watchdog cắt (treo hoặc vượt hạn tổng của phiên);
 * - 'error'    : lỗi của harness hoặc trình duyệt (không phải lỗi của game).
 */
export function classifyError(e) {
  if (!e) return 'passed';
  if (e instanceof GameCrashError || e.code === 'crashed') return 'crashed';
  if (e instanceof ContractError || e.code === 'contract') return 'contract';
  if (e instanceof HarnessError) return e.code === 'timeout' ? 'timeout' : 'error';
  return 'failed';
}

// Tuỳ chọn openAt được đổi; còn lại (html, browser, csp, viewport...) giữ như phiên chính để chắc là cùng một game.
const OPEN_AT_OPTIONS = ['frameMs', 'seed', 'probe', 'strict'];

/**
 * Chạy một kịch bản trọn gói: mở game, chạy fn(session, { openAt }), đóng. Fail thì ghi báo cáo vào reportDir (nếu có).
 * openAt({ frameMs, seed, probe, strict }) mở thêm một phiên của **cùng** game (cùng html, cùng trình duyệt), ví dụ ở tốc độ
 * khung khác cho test delta-time. Phiên phụ dùng phần còn lại của hạn tổng (deadlineMs) của phiên chính và được đóng khi
 * kịch bản kết thúc, kể cả khi lỗi. Lỗi của phiên phụ (crash, vi phạm hợp đồng, timeout) phân loại như của phiên chính.
 * Trả về { name, status, pass, error, errorCode, frames, traceHash, ms, openMs, report }; status theo classifyError. Không ném lỗi của kịch bản ra ngoài.
 */
export async function runScenario(gameOpts, fn, { name = 'scenario', reportDir = null } = {}) {
  const t0 = performance.now();
  let s = null, error = null, report = null;
  const extra = [];
  const openAt = async (opts = {}) => {
    const bad = Object.keys(opts).filter(k => !OPEN_AT_OPTIONS.includes(k));
    if (bad.length) throw new HarnessError(`openAt: không đổi được ${bad.join(', ')} (chỉ ${OPEN_AT_OPTIONS.join(', ')}); phiên phụ luôn là cùng game`, { code: 'usage' });
    if (!s || s.closed) throw new HarnessError('openAt: chỉ gọi được trong lúc kịch bản đang chạy', { code: 'usage' });
    const remaining = s._deadline - performance.now();
    if (remaining <= 0) throw new HarnessError(`Watchdog: phiên vượt hạn tổng ${s.deadlineMs} ms trước khi mở phiên phụ`, { code: 'timeout' });
    try {
      const aux = await openGame({ ...gameOpts, ...opts, deadlineMs: remaining });
      extra.push(aux);
      return aux;
    } catch (e) { delete e.session; throw e; } // báo cáo fail vẫn của phiên chính
  };
  try {
    s = await openGame(gameOpts);
    await fn(s, { openAt });
  } catch (e) { error = e; s ??= e.session ?? null; }
  for (const x of extra) await x.close().catch(() => {});
  if (error && reportDir && s) { try { report = await s.report(reportDir, { error, name }); } catch (e) { error.reportError = e.message; } }
  const out = {
    name, status: classifyError(error), pass: !error, error: error ? error.message : null, errorCode: error?.code ?? (error ? 'assert' : null),
    frames: s ? s.frame : 0, traceHash: s ? s.traceHash() : null, ms: 0, openMs: s?.timing.openMs ?? null, report,
  };
  if (s) await s.close().catch(() => {});
  out.ms = Math.round(performance.now() - t0);
  return out;
}

/** Có chạy được harness trên máy này không: { ok, reason }. Dùng để skip test có thông báo. */
export function harnessAvailability() {
  let exe;
  try { exe = findBrowser(); } catch (e) { return { ok: false, reason: e.message }; }
  if (!exe) return { ok: false, reason: 'không tìm thấy Chrome/Edge (đặt COYOTE_BROWSER)' };
  if (!phaserCached()) return { ok: false, reason: `chưa có Phaser ${PHASER_VERSION} trong .cache (chạy npm run harness:fetch)` };
  return { ok: true, reason: null, browser: exe };
}
