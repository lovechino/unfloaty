// Một phiên chơi thử: mở game trong BrowserContext riêng, bơm khung, phát phím, đọc trạng thái.
// Mạng: mọi request đi qua Fetch domain; chỉ origin ảo GAME_ORIGIN được phục vụ từ bộ nhớ
// (trang HTML + phaser.min.js), mọi request khác bị chặn và ghi vi phạm. Không mở server nào.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HarnessError, launchBrowser } from './browser.mjs';
import { PHASER_VERSION, loadPhaser } from './phaser.mjs';
import { measureStillRun, stillTarget } from './still.mjs';

export class ContractError extends Error {
  constructor(message, violations = []) { super(message); this.name = 'ContractError'; this.code = 'contract'; this.violations = violations; }
}

/** Game ném lỗi JS chưa bắt (error, unhandledrejection, lỗi trong callback rAF). Khác với kịch bản fail vì sai hành vi. */
export class GameCrashError extends Error {
  constructor(message, crashes = []) { super(message); this.name = 'GameCrashError'; this.code = 'crashed'; this.crashes = crashes; }
}

export const GAME_ORIGIN = 'http://game.coyote.test';

// Bộ phím chung của hợp đồng (lab/harness/game-contract.md) và tên gọi tắt.
export const KEYS = {
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', vk: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', vk: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', vk: 40 },
  Space: { key: ' ', code: 'Space', vk: 32 },
  X: { key: 'x', code: 'KeyX', vk: 88 },
  C: { key: 'c', code: 'KeyC', vk: 67 },
};
const ALIASES = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'Space', attack: 'X', dash: 'C', ' ': 'Space', x: 'X', c: 'C' };
export function keyName(k) {
  const name = KEYS[k] ? k : ALIASES[k];
  if (!name) throw new HarnessError(`Phím không thuộc bộ phím chung: ${JSON.stringify(k)}. Dùng: ${Object.keys(KEYS).join(', ')}`, { code: 'usage' });
  return name;
}

const SHIM_SRC = readFileSync(join(import.meta.dirname, 'shim.js'), 'utf8');
const CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let phaserB64 = null;
const COUNT_PAGE_VIOLATIONS = "__harness.violations.filter(v => v.kind !== 'warning').length";

/**
 * Mở game. Tuỳ chọn:
 * - html (bắt buộc): nội dung file HTML theo hợp đồng.
 * - seed: seed cho Math.random (mặc định 1).
 * - probe: hàm (scene, player, game) => object, các thuộc tính thêm vào state() mỗi khung. Hàm được
 *   chuyển thành mã nguồn và chạy trong trang, nên không dùng được biến bên ngoài nó.
 * - browser: trình duyệt dùng chung (launchBrowser()); không truyền thì tự mở và tự đóng khi close().
 * - strict (mặc định true): có vi phạm hợp đồng mới thì step()/state() ném ContractError.
 * - readyTimeoutMs (10000), stepTimeoutMs (5000 + 20 ms/khung): watchdog cho từng lệnh.
 * - deadlineMs (60000): hạn tổng của cả phiên, tính từ lúc mở. Chặn trường hợp trang chậm mà chưa treo
 *   (mỗi lệnh dưới watchdog nhưng cộng lại không có trần).
 * - frameMs (mặc định 1000/60): khoảng thời gian ảo giữa hai khung, tức tốc độ khung giả lập (ví dụ 1000/30, 1000/144).
 *   Dùng cho test delta-time. Phaser vẫn làm mượt và chặn delta (README, mục "Tốc độ khung khác 60 Hz").
 * - csp (mặc định true): gửi header CSP chặn mạng; chỉ test của harness tắt để kiểm các lớp chặn còn lại.
 */
export async function openGame(opts = {}) {
  const s = new GameSession(opts);
  try { await s._open(); } catch (e) {
    await s.close().catch(() => {});
    e.session = s; // phiên đã đóng nhưng còn log/vi phạm để ghi báo cáo
    throw e;
  }
  return s;
}

export class GameSession {
  constructor({ html, seed = 1, probe = null, browser = null, strict = true, readyTimeoutMs = 10000, stepTimeoutMs = 5000, deadlineMs = 60000, viewport = { width: 960, height: 600 }, csp = true, frameMs = 1000 / 60 } = {}) {
    if (typeof html !== 'string' || !html.trim()) throw new HarnessError('openGame: thiếu html', { code: 'usage' });
    if (!(typeof frameMs === 'number' && Number.isFinite(frameMs) && frameMs >= 1 && frameMs <= 1000)) throw new HarnessError(`openGame: frameMs phải là số trong [1, 1000] (ms mỗi khung), nhận ${frameMs}`, { code: 'usage' });
    if (probe !== null && typeof probe !== 'function') throw new HarnessError('openGame: probe phải là hàm (scene, player, game) => object', { code: 'usage' });
    Object.assign(this, { html, seed: seed >>> 0, frameMs, strict, readyTimeoutMs, stepTimeoutMs, deadlineMs, viewport, csp });
    this._deadline = Infinity; this._crashesSeen = 0;
    this.probeSrc = probe ? probe.toString() : null;
    this.browser = browser; this.ownBrowser = !browser;
    this.closed = false;
    this._trace = []; this._inputs = []; this._blocked = []; this._held = new Set();
    this._lastState = null; this._violationsSeen = 0; this._violations = []; this._logs = [];
    this.timing = {};
  }

  async _open() {
    const t0 = performance.now();
    if (!phaserB64) phaserB64 = loadPhaser().toString('base64');
    if (!this.browser) this.browser = await launchBrowser();
    // Tính hạn từ lúc trình duyệt đã sẵn sàng: máy mở trình duyệt chậm không được tính là game treo.
    this._deadline = performance.now() + this.deadlineMs;
    const b = this.browser;
    const { browserContextId } = await b.send('Target.createBrowserContext', { disposeOnDetach: true });
    this.contextId = browserContextId;
    const { targetId } = await b.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await b.send('Target.attachToTarget', { targetId, flatten: true });
    this.sessionId = sessionId;
    this._off = b.on(msg => { if (msg.sessionId === sessionId && msg.method === 'Fetch.requestPaused') this._onRequest(msg.params); });

    const S = (m, p, o) => b.send(m, p, sessionId, o);
    this._S = S;
    await S('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
    await S('Page.enable');
    await S('Emulation.setFocusEmulationEnabled', { enabled: true }); // tránh BLUR làm Phaser resetKeys
    await S('Emulation.setDeviceMetricsOverride', { ...this.viewport, deviceScaleFactor: 1, mobile: false });
    await S('Emulation.setScrollbarsHidden', { hidden: true });
    const cfg = { seed: this.seed, probe: this.probeSrc, phaserVersion: PHASER_VERSION, frameMs: this.frameMs };
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `(${SHIM_SRC.replace(/^[\s\S]*?(?=function coyoteHarnessShim)/, '')})(${JSON.stringify(cfg)});\n//# sourceURL=coyote-harness-shim.js` });
    await S('Page.navigate', { url: `${GAME_ORIGIN}/index.html` });
    this.timing.loadStartMs = performance.now() - t0;
    await this._waitReady();
    this.timing.openMs = Math.round(performance.now() - t0);
  }

  _onRequest(p) {
    const S = this._S;
    const url = p.request.url;
    const fulfill = (status, type, b64) => S('Fetch.fulfillRequest', {
      requestId: p.requestId, responseCode: status,
      responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Cache-Control', value: 'no-store' }, ...(this.csp ? [{ name: 'Content-Security-Policy', value: CSP }] : [])],
      body: b64,
    }).catch(() => {});
    if (url.startsWith(GAME_ORIGIN + '/')) {
      const path = new URL(url).pathname;
      if (path === '/' || path === '/index.html') return fulfill(200, 'text/html; charset=utf-8', Buffer.from(this.html).toString('base64'));
      if (path === '/phaser.min.js') return fulfill(200, 'text/javascript', phaserB64);
      if (path !== '/favicon.ico') this._violations.push({ kind: 'network', frame: this._lastState ? this.frame : null, detail: `file cục bộ không tồn tại: ${path} (hợp đồng: chỉ một file HTML + phaser.min.js)` });
      return fulfill(404, 'text/plain', '');
    }
    this._blocked.push(url);
    this._violations.push({ kind: 'network', frame: this._lastState ? this.frame : null, detail: `chặn request ra ngoài: ${url.slice(0, 300)}` });
    S('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
  }

  // Chạy biểu thức trong trang, có watchdog. Treo (vòng lặp vô hạn) thì huỷ context, rồi kill trình duyệt nếu cần.
  async _eval(expr, timeout = this.stepTimeoutMs) {
    if (this.closed) throw new HarnessError('Phiên đã đóng', { code: 'closed' });
    const remaining = this._deadline - performance.now();
    const byDeadline = remaining < timeout;
    const deadlineMsg = () => `Watchdog: phiên vượt hạn tổng ${this.deadlineMs} ms (game chạy quá chậm?) ở khung ${this.frame}`;
    if (remaining <= 0) { await this._recoverFromHang(); throw new HarnessError(deadlineMsg(), { code: 'timeout' }); }
    let r;
    try {
      r = await this._S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: false }, { timeout: Math.min(timeout, remaining) });
    } catch (e) {
      if (e.code === 'timeout') {
        await this._recoverFromHang();
        throw new HarnessError(byDeadline ? deadlineMsg() : `Watchdog: trang không phản hồi sau ${timeout} ms (vòng lặp vô hạn hoặc treo?) ở khung ${this.frame}`, { code: 'timeout', cause: e });
      }
      throw e;
    }
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new HarnessError(d.exception?.description || d.text, { code: 'page' });
    }
    return r.result.value;
  }

  async _recoverFromHang() {
    this.hung = true;
    try { await this.browser.send('Target.disposeBrowserContext', { browserContextId: this.contextId }, undefined, { timeout: 5000 }); this.contextId = null; }
    catch { this.browser.kill(); }
  }

  async _waitReady() {
    const t0 = performance.now();
    let st = { phase: 'not-loaded' }, ticks = 0, loadingSince = null, lastPhase = null, phaseTicks = 0;
    while (true) {
      if (performance.now() - t0 > this.readyTimeoutMs || phaseTicks > 300) {
        const d = await this._pullPageData().catch(() => ({ violations: this._violations, crashes: [] }));
        // Game chưa sẵn sàng vì ném lỗi JS khi khởi động: đó là crash, không phải vi phạm hợp đồng.
        // Thiếu Phaser hoặc có request bị chặn thì lỗi gốc là vi phạm hợp đồng; lỗi JS chỉ là hệ quả.
        const contractRoot = ['not-loaded', 'no-phaser'].includes(st.phase) || d.violations.some(v => v.kind === 'network');
        if (d.crashes?.length && !contractRoot) throw new GameCrashError(`Game crash khi khởi động (${readyMessage(st, [])})\n${fmtCrashes(d.crashes)}`, d.crashes);
        throw new ContractError(readyMessage(st, this._logs), d.violations);
      }
      st = await this._eval(`window.__harness ? __harness.status() : { phase: 'not-loaded' }`).catch(e => {
        if (e.code === 'timeout' || e.code === 'browser-exit') throw e;
        return { phase: 'not-loaded', error: e.message };
      });
      if (st.phase !== lastPhase) { lastPhase = st.phase; phaseTicks = 0; }
      if (st.phase === 'ready') break;
      if (st.phase === 'scene-loading') loadingSince ??= performance.now(); else loadingSince = null;
      // Giai đoạn chờ sự kiện bất đồng bộ (tải script, giải mã texture, loader) thì chờ thời gian thật,
      // không bơm khung, để số khung trước create() không phụ thuộc tốc độ máy.
      const waitReal = ['not-loaded', 'no-phaser', 'no-game', 'booting'].includes(st.phase)
        || (st.phase === 'scene-loading' && performance.now() - loadingSince < 2000);
      if (waitReal) { await sleep(5); continue; }
      // Khung đầu tiên của Phaser biên dịch shader WebGL trên SwiftShader: cho watchdog rộng hơn lúc khởi động.
      await this._eval('__harness.tick(1, false)', Math.max(this.stepTimeoutMs, 15000)); ticks++; phaseTicks++;
    }
    this.readyFrame = await this._eval('__harness.markReady()');
    this.timing.readyWaitMs = Math.round(performance.now() - t0);
    const r = await this._eval(`({ s: __harness.state(), nv: ${COUNT_PAGE_VIOLATIONS}, nc: __harness.crashes.length })`);
    this._lastState = r.s;
    this._trace.push(this._lastState);
    await this._checkCrashes(r.nc);
    await this._checkViolations(r.nv);
  }

  async _pullPageData() {
    const d = await this._eval('window.__harness ? ({ logs: __harness.logs, violations: __harness.violations, crashes: __harness.crashes }) : null', 3000);
    if (!d) return { logs: [], violations: [...this._violations], crashes: [] };
    this._logs = d.logs; this._crashes = d.crashes;
    const net = this._violations.filter(v => v.kind === 'network');
    this._pageViolations = d.violations;
    return { logs: d.logs, violations: [...d.violations, ...net], crashes: d.crashes };
  }

  // nc: số crash trong trang. Crash luôn kết thúc kịch bản (kể cả strict: false).
  async _checkCrashes(nc) {
    if (nc > this._crashesSeen) {
      const all = await this.crashes();
      const fresh = all.slice(this._crashesSeen);
      this._crashesSeen = all.length;
      throw new GameCrashError(`Game crash (lỗi JS chưa bắt):\n${fmtCrashes(fresh)}`, fresh);
    }
  }

  // nPage: số vi phạm (không tính 'warning') trong trang, đọc cùng lượt với tick để khỏi thêm round-trip.
  async _checkViolations(nPage) {
    const n = nPage + this._violations.length;
    if (this.strict && n > this._violationsSeen) {
      const all = (await this.violations()).filter(v => v.kind !== 'warning');
      const fresh = all.slice(this._violationsSeen);
      this._violationsSeen = all.length;
      throw new ContractError(`Vi phạm hợp đồng game (lab/harness/game-contract.md):\n${fresh.map(v => `- [${v.kind}] ${v.detail}${v.frame != null ? ` (khung ${v.frame})` : ''}`).join('\n')}`, fresh);
    }
    this._violationsSeen = n;
  }

  /** Số khung đã chạy kể từ lúc game sẵn sàng (khung 0 = ngay sau create()). */
  get frame() { return this._lastState ? this._lastState.f : 0; }

  async _key(type, k) {
    const name = keyName(k);
    const { key, code, vk } = KEYS[name];
    const autoRepeat = type === 'keyDown' && this._held.has(name);
    await this._S('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, autoRepeat });
    if (type === 'keyDown') this._held.add(name); else this._held.delete(name);
    this._inputs.push({ frame: this.frame, op: type === 'keyDown' ? 'press' : 'release', key: name });
  }
  /** Nhấn giữ phím (có hiệu lực từ khung kế tiếp). */
  press(k) { return this._key('keyDown', k); }
  /** Nhả phím. */
  release(k) { return this._key('keyUp', k); }
  /** Nhấn rồi nhả sau `frames` khung. */
  async tap(k, frames = 1) { await this.press(k); await this.step(frames); await this.release(k); }

  /** Chạy n khung (mặc định 1); trả về trạng thái khung cuối. Một round-trip CDP cho cả n khung. */
  async step(n = 1) {
    if (!Number.isInteger(n) || n < 1) throw new HarnessError(`step(n): n phải là số nguyên ≥ 1, nhận ${n}`, { code: 'usage' });
    return (await this._tick(n, null)).state;
  }

  // Bơm tối đa n khung trong một lượt CDP; predSrc (nếu có) dừng sớm ở khung đầu tiên thoả.
  async _tick(n, predSrc) {
    const r = await this._eval(`({ r: __harness.tick(${n}, true, ${predSrc ? JSON.stringify(predSrc) : 'null'}), nv: ${COUNT_PAGE_VIOLATIONS}, nc: __harness.crashes.length })`, this.stepTimeoutMs + n * 20);
    const arr = r.r.s;
    if (arr.length) {
      this._trace.push(...arr);
      this._lastState = arr.at(-1);
      const last = this._inputs.at(-1);
      if (last?.op === 'step') last.n += arr.length; else this._inputs.push({ frame: this.frame - arr.length, op: 'step', n: arr.length });
    }
    await this._checkCrashes(r.nc);
    await this._checkViolations(r.nv);
    return { state: this._lastState, hit: r.r.hit, predError: r.r.predError, ran: arr.length };
  }

  /**
   * Chạy từng khung tới khi pred(state) đúng; quá maxFrames khung thì ném lỗi.
   * pred được chạy ngay trong trang (cả lô khung trong một lượt CDP) nếu nó là hàm thuần trên state.
   * Nếu pred dùng biến bên ngoài (closure) thì chạy trong trang sẽ lỗi: harness tự lùi về chạy từng khung ở Node.
   */
  async until(pred, maxFrames = 300, label = 'điều kiện') {
    let left = maxFrames;
    const src = pred.toString();
    if (!/^\s*(async\b|function\s*\*)/.test(src)) {
      const r = await this._tick(left, src);
      left -= r.ran;
      if (r.hit) {
        if (!pred(r.state)) throw new HarnessError(`until: pred cho kết quả khác nhau trong trang và ở Node (${label})`, { code: 'usage' });
        return r.state;
      }
      if (!r.predError) left = 0; // đã chạy hết ngân sách khung mà điều kiện chưa đúng
    }
    for (; left > 0; left--) {
      const s = await this.step(1);
      if (pred(s)) return s;
    }
    throw new Error(`until: ${label} không xảy ra sau ${maxFrames} khung (khung hiện tại ${this.frame})`);
  }

  // ---- Quy ước đếm khung (docs/case-format.md, "Quy ước thời gian") ----

  /**
   * X1: chờ người chơi chạm nền lần đầu (sau spawn, khung 0–1 thường còn onFloor = false). Trả trạng thái khung đó.
   * Mọi thao tác của kịch bản bắt đầu sau lệnh này.
   */
  waitGrounded(maxFrames = 120) {
    return this.until(st => st.onFloor, maxFrames, 'chạm nền lúc bắt đầu (waitGrounded)');
  }

  /** Chạy tới khung đầu tiên người chơi rời nền (onFloor = false). Trả số khung tuyệt đối: đó là "khung 1" của mốc rời nền. */
  async untilLeaveGround(maxFrames = 300) {
    await this.until(st => !st.onFloor, maxFrames, 'rời nền (untilLeaveGround)');
    return this.frame;
  }

  /**
   * Mốc sự kiện H: chạy tới khung đầu tiên quái `name` mất máu (hp giảm so với hiện tại), bị tắt (active = false)
   * hoặc biến khỏi this.enemies (hợp đồng S5). Trả số khung tuyệt đối H (dùng làm "khung 1" của mốc trúng).
   */
  async untilHit(name, maxFrames = 120) {
    const e = this.enemy(name);
    if (!e) throw new HarnessError(`untilHit: không có quái "${name}" ở khung ${this.frame}`, { code: 'usage' });
    // Hàm thuần dựng từ chuỗi để chạy được ngay trong trang (until gửi mã nguồn của pred).
    const pred = new Function('st', `const e = (st.enemies || []).find(x => x.name === ${JSON.stringify(name)}); return !e || !e.active || e.hp < ${Number(e.hp)};`);
    await this.until(pred, maxFrames, `quái ${name} bị trúng (untilHit)`);
    return this.frame;
  }

  /** Chạy tới khung tuyệt đối `frame` (không làm gì nếu đã ở đó). Đã qua khung đó thì ném lỗi. */
  async stepTo(frame) {
    if (!Number.isInteger(frame)) throw new HarnessError(`stepTo: frame phải là số nguyên, nhận ${frame}`, { code: 'usage' });
    if (frame < this.frame) throw new HarnessError(`stepTo(${frame}): đã ở khung ${this.frame}, không lùi được`, { code: 'usage' });
    if (frame > this.frame) await this.step(frame - this.frame);
    return this._lastState;
  }

  /**
   * X2: nhấn `key` sao cho phím có hiệu lực ở khung `n` tính từ mốc `from` (khung tuyệt đối của mốc = khung 1).
   * Tức là chạy tới khung tuyệt đối from + n − 2 rồi press; phím có hiệu lực ở from + n − 1.
   * Ví dụ: L = await s.untilLeaveGround(); await s.pressAtFrame('jump', 3, L) → bấm ở khung 3 sau khi rời nền.
   * Không tự nhả phím. Trả số khung tuyệt đối mà phím có hiệu lực.
   */
  async pressAtFrame(key, n, from) {
    if (!Number.isInteger(n) || n < 1) throw new HarnessError(`pressAtFrame: n phải là số nguyên ≥ 1 (khung mốc là khung 1), nhận ${n}`, { code: 'usage' });
    if (!Number.isInteger(from)) throw new HarnessError(`pressAtFrame: thiếu mốc from (số khung tuyệt đối, ví dụ từ untilLeaveGround())`, { code: 'usage' });
    const effective = from + n - 1;
    if (effective - 1 < this.frame) throw new HarnessError(`pressAtFrame: khung ${n} của mốc ${from} (khung tuyệt đối ${effective}) đã qua hoặc là khung hiện tại ${this.frame}; phím nhấn bây giờ chỉ có hiệu lực từ khung ${this.frame + 1}`, { code: 'usage' });
    await this.stepTo(effective - 1);
    await this.press(key);
    return effective;
  }

  /**
   * Đo chuỗi đứng yên (hitstop, khựng) của `target` bắt đầu trong from … from + window − 1 (mặc định window 3: H…H+2).
   * target: 'player' (mặc định), tên quái trong this.enemies, hoặc hàm state => { x, y } | null.
   * Đứng yên ở khung f: |Δx| ≤ eps và |Δy| ≤ eps (mặc định 0.5 px) so với khung f − 1; quái đã biến mất thì không đứng yên.
   * Tự step tới khung cần đọc (đã chạy qua thì đọc lại từ trace). Không ném lỗi khi chuỗi chưa kết thúc:
   * trả { start, length, ended, end }; ended = false nghĩa là đã đo đủ maxFrames khung, L ≥ length.
   * Dừng ở khung đầu tiên không đứng yên (ended) hoặc khung start + maxFrames − 1 (chưa kết thúc), nếu chưa qua.
   */
  async stillRun(target = 'player', { from, window = 3, maxFrames = 120, eps } = {}) {
    const get = stillTarget(target);
    return measureStillRun(async f => {
      if (f > this.frame) await this.stepTo(f);
      const st = this._trace[f];
      if (!st || st.f !== f) throw new HarnessError(`stillRun: trace không có khung ${f}`, { code: 'usage' });
      const p = get(st);
      return p && typeof p.x === 'number' && typeof p.y === 'number' ? p : null;
    }, { from, window, maxFrames, ...(eps === undefined ? {} : { eps }) });
  }

  /**
   * Chạy tới khi delta mà Phaser đưa cho update() bằng đúng frameMs (dùng trước khi đo ở tốc độ khung khác 60 Hz).
   * Phaser 3.90 (TimeStep): sau khi vòng lặp start, `panicMax` khung đầu (mặc định 120) delta bị chặn ở 1000/fps.target;
   * sau đó delta là trung bình `deltaHistory` khung gần nhất (mặc định 10). Hàm đọc đúng giá trị của game đang chạy.
   * Trả số khung tuyệt đối đã dừng.
   */
  async waitDeltaSettled(maxFrames = 600) {
    const l = await this._eval(`(() => { const g = window.__game || __harness.games[0]; const l = g.loop;
      return { cd: Math.max(0, l._coolDown | 0), hist: l.smoothStep ? l.deltaSmoothingMax : 0 }; })()`);
    const need = l.cd + l.hist;
    if (need > maxFrames) throw new HarnessError(`waitDeltaSettled: cần ${need} khung (cooldown ${l.cd} + deltaHistory ${l.hist}), quá maxFrames ${maxFrames}`, { code: 'usage' });
    if (need > 0) await this.step(need);
    return this.frame;
  }

  /** Trạng thái khung hiện tại (đã đọc ở lần step gần nhất). */
  state() { return this._lastState; }
  /**
   * Quái ở khung hiện tại (hợp đồng starter, lab/harness/game-contract.md):
   * [{ name, x, y, vx, vy, hp, active, onFloor }], theo thứ tự trong this.enemies. Quái đã destroy() không còn trong mảng.
   * Game không có this.enemies thì ném ContractError (kịch bản ra status 'contract').
   */
  enemies() {
    const list = this._lastState?.enemies;
    if (!Array.isArray(list)) throw new ContractError("Vi phạm hợp đồng game (lab/harness/game-contract.md): scene 'main' không có this.enemies (group Arcade) mà kịch bản cần đọc quái");
    return list;
  }
  /** Một quái theo name ở khung hiện tại; null nếu không còn trong this.enemies (đã destroy). */
  enemy(name) {
    return this.enemies().find(e => e.name === name) ?? null;
  }
  /** Máu người chơi (this.player.hp) ở khung hiện tại. Không có thì ném ContractError. */
  playerHp() {
    const hp = this._lastState?.hp;
    if (typeof hp !== 'number') throw new ContractError('Vi phạm hợp đồng game (lab/harness/game-contract.md): this.player.hp không có (cần số) mà kịch bản cần đọc máu người chơi');
    return hp;
  }
  /** Trạng thái từng khung từ lúc sẵn sàng (phần tử 0 là khung 0). */
  trace() { return this._trace; }
  /** Chuỗi input đã phát, kèm khung. */
  inputs() { return this._inputs; }
  /** Request ra ngoài đã bị chặn. */
  blocked() { return this._blocked; }
  /** Hash tất định của trace (SHA-256, 16 ký tự hex). */
  traceHash() { return createHash('sha256').update(JSON.stringify(this._trace)).digest('hex').slice(0, 16); }

  async logs() {
    if (!this.closed && !this.hung) { try { this._logs = await this._eval('__harness.logs', 3000); } catch {} }
    return this._logs;
  }
  /** Lỗi JS chưa bắt của game: [{ frame, text }]. */
  async crashes() {
    if (!this.closed && !this.hung) { try { this._crashes = await this._eval('__harness.crashes', 3000); } catch {} }
    return this._crashes || [];
  }
  async violations() {
    if (!this.closed && !this.hung) { try { this._pageViolations = await this._eval('__harness.violations', 3000); } catch {} }
    return [...(this._pageViolations || []), ...this._violations];
  }
  async screenshot() {
    const { data } = await this._S('Page.captureScreenshot', { format: 'png' }, { timeout: 5000 });
    return Buffer.from(data, 'base64');
  }
  /** Chạy biểu thức JS trong trang (cho test của harness, ví dụ kiểm chặn mạng). */
  evaluate(expr, timeout) { return this._eval(expr, timeout); }

  /** Ghi báo cáo fail vào thư mục dir (xem report.mjs). */
  async report(dir, info = {}) {
    const { writeReport } = await import('./report.mjs');
    return writeReport(this, dir, info);
  }

  async close() {
    if (this.closed) return;
    // Lấy log/vi phạm lần cuối để report sau khi đóng vẫn có dữ liệu.
    if (!this.hung && this.sessionId) { await this.logs(); await this.violations(); await this.crashes(); }
    this.closed = true;
    this._off?.();
    if (this.browser?.alive && this.contextId) {
      try { await this.browser.send('Target.disposeBrowserContext', { browserContextId: this.contextId }, undefined, { timeout: 5000 }); } catch {}
    }
    if (this.ownBrowser && this.browser) await this.browser.close();
  }
}

function fmtCrashes(list) {
  return list.map(c => `  [${c.frame == null ? 'tải' : 'f' + c.frame}] ${c.text}`).join('\n');
}

function readyMessage(st, logs) {
  const why = {
    'not-loaded': 'trang chưa tải xong (HTML lỗi?)',
    'no-phaser': 'không có window.Phaser: thiếu <script src="phaser.min.js"> hoặc nạp Phaser từ CDN (bị chặn)',
    'no-game': 'không tạo Phaser.Game nào (cần window.__game = new Phaser.Game(config))',
    booting: 'Phaser.Game chưa boot xong hoặc vòng lặp game chưa start (game.isRunning = false)',
    'no-scene': `không có scene key 'main' (các scene: ${JSON.stringify(st.scenes || [])})`,
    'scene-loading': "scene 'main' kẹt ở bước preload (tải asset từ mạng?)",
    'scene-starting': "scene 'main' chưa chạy tới create()",
    'no-player': "scene 'main' không có this.player",
    'no-body': 'this.player không có body (cần this.physics.add.sprite(...))',
    'not-arcade': 'this.player.body không phải body Arcade Physics',
  }[st.phase] || st.phase;
  const errs = (logs || []).filter(l => ['uncaught', 'error', 'unhandledrejection', 'resource-error'].includes(l.level)).slice(0, 5);
  return `Game không sẵn sàng theo hợp đồng: ${why}.${errs.length ? '\nLỗi trong trang:\n' + errs.map(l => `  [${l.frame == null ? 'tải' : 'f' + l.frame}] ${l.level}: ${l.text}`).join('\n') : ''}`;
}
