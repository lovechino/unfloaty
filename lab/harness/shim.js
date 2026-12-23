// Shim tiêm vào trang trước mọi script (Page.addScriptToEvaluateOnNewDocument).
// session.mjs nối file này thành `(<hàm>)(<cfg JSON>)`. Không dùng import/export: chạy thẳng trong trang.
// Việc làm: rAF ảo do harness bơm; performance.now / Date / Event.timeStamp ảo; Math.random và
// crypto.getRandomValues có seed; bắt instance Phaser.Game; ghi console, lỗi, vi phạm hợp đồng.
function coyoteHarnessShim(cfg) {
  if (window.__harness) return;
  // Khoảng thời gian ảo giữa hai khung (ms). Mặc định 1000/60; openGame({ frameMs }) đổi được (test delta-time).
  const FRAME = cfg.frameMs || 1000 / 60;
  const BASE_EPOCH = 1767225600000; // 2026-01-01T00:00:00Z: Date.now() = BASE_EPOCH + thời gian ảo
  let frame = 0, now = 0, rafQ = [], rafId = 0, f0 = null;
  const logs = [], violations = []; // kind 'warning' không làm fail ở chế độ strict
  const crashes = []; // lỗi JS chưa bắt của game: kịch bản kết thúc với trạng thái 'crashed'
  const MAX_LOGS = 2000, MAX_LINE = 1000;

  // Số khung tương đối với lúc game sẵn sàng (khung 0 = ngay sau create()); null = trong lúc tải.
  const relFrame = () => (f0 === null ? null : frame - f0);
  const pushLog = (level, text) => {
    if (logs.length >= MAX_LOGS) { if (logs.length === MAX_LOGS) logs.push({ frame: relFrame(), level: 'harness', text: 'log bị cắt: quá 2000 dòng' }); return; }
    logs.push({ frame: relFrame(), level, text: String(text).slice(0, MAX_LINE) });
  };
  const crash = text => { if (crashes.length < 50) crashes.push({ frame: f0 === null ? null : frame - f0, text: String(text).slice(0, MAX_LINE) }); };
  const violate = (kind, detail) => {
    if (violations.length < 200) violations.push({ kind, frame: relFrame(), detail: String(detail).slice(0, MAX_LINE) });
  };

  // --- Vị trí gọi: dòng stack đầu tiên không thuộc shim. Gọi từ phaser.min.js thì không tính là vi phạm.
  const SHIM_TAG = 'coyote-harness-shim';
  const callSite = () => {
    const lines = String(new Error().stack || '').split('\n').slice(1);
    const l = lines.find(x => !x.includes(SHIM_TAG));
    return l ? l.trim() : '<không rõ>';
  };
  const fromPhaser = site => /\/phaser\.min\.js[:?]/.test(site);

  // --- requestAnimationFrame ảo
  window.requestAnimationFrame = cb => { const id = ++rafId; rafQ.push([id, cb]); return id; };
  window.cancelAnimationFrame = id => { rafQ = rafQ.filter(e => e[0] !== id); };

  // --- Đồng hồ ảo
  const realPerfNow = Performance.prototype.now;
  const perf = window.performance;
  Object.defineProperty(Performance.prototype, 'now', { value: function now_() { return now; }, configurable: true, writable: true });
  Object.defineProperty(Event.prototype, 'timeStamp', { get() { return now; }, configurable: true }); // Phaser Key.timeDown dùng event.timeStamp
  const RealDate = Date;
  function VDate(...a) {
    if (!new.target) return new RealDate(BASE_EPOCH + now).toString();
    return a.length ? new RealDate(...a) : new RealDate(BASE_EPOCH + now);
  }
  VDate.prototype = RealDate.prototype;
  VDate.now = () => BASE_EPOCH + Math.floor(now);
  VDate.parse = RealDate.parse; VDate.UTC = RealDate.UTC;
  window.Date = VDate;

  // --- Random có seed (xorshift32); seed 0 bị đổi thành hằng số khác 0
  let seed = (cfg.seed >>> 0) || 0x9e3779b9;
  const rand32 = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
  Math.random = () => rand32() / 4294967296;
  if (window.crypto && crypto.getRandomValues) {
    const realGRV = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = arr => {
      if (!ArrayBuffer.isView(arr)) return realGRV(arr);
      const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
      for (let i = 0; i < bytes.length; i++) bytes[i] = rand32() & 0xff;
      return arr;
    };
  }

  // --- setTimeout / setInterval: vẫn chạy (theo đồng hồ thật) nhưng bị ghi là vi phạm hợp đồng
  for (const api of ['setTimeout', 'setInterval']) {
    const real = window[api];
    window[api] = function (fn, ms, ...rest) {
      const site = callSite();
      if (!fromPhaser(site)) violate('timer', `${api}(…, ${ms}) gọi tại ${site}`);
      return real.call(window, fn, ms, ...rest);
    };
  }
  // Các macrotask khác cũng chạy theo thời gian thật: postMessage (kể cả MessageChannel), requestIdleCallback.
  // Microtask (Promise, queueMicrotask) chạy ngay trong khung hiện tại nên vẫn tất định: không chặn.
  const wrapTimerLike = (obj, name, label) => {
    const real = obj && obj[name];
    if (typeof real !== 'function') return;
    obj[name] = function (...a) {
      const site = callSite();
      if (!fromPhaser(site)) violate('timer', `${label} gọi tại ${site}`);
      return real.apply(this, a);
    };
  };
  wrapTimerLike(window, 'postMessage', 'window.postMessage');
  wrapTimerLike(window.MessagePort && MessagePort.prototype, 'postMessage', 'MessagePort.postMessage (MessageChannel)');
  wrapTimerLike(window, 'requestIdleCallback', 'requestIdleCallback');

  // --- Console và lỗi, gắn số khung
  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    const orig = console[level].bind(console);
    console[level] = (...a) => {
      pushLog(level, a.map(v => { try { return typeof v === 'string' ? v : (v instanceof Error ? v.stack || v.message : JSON.stringify(v)); } catch { return String(v); } }).join(' '));
      orig(...a);
    };
  }
  window.addEventListener('error', e => {
    if (e.message) { const t = `${e.message} @${e.filename}:${e.lineno}:${e.colno}`; pushLog('uncaught', t); crash(t); }
    else if (e.target && e.target !== window) pushLog('resource-error', `${e.target.tagName} ${e.target.src || e.target.href || ''}`);
  }, true);
  window.addEventListener('unhandledrejection', e => { const t = String(e.reason && e.reason.stack || e.reason); pushLog('unhandledrejection', t); crash(t); });
  document.addEventListener('securitypolicyviolation', e => violate('network', `CSP chặn ${e.effectiveDirective}: ${e.blockedURI}`));

  // --- Bắt Phaser.Game: bản UMD gán window.Phaser = …, setter bọc Game.prototype.boot để ghi instance
  const games = [];
  let P;
  Object.defineProperty(window, 'Phaser', {
    configurable: true, enumerable: true,
    get: () => P,
    set(v) {
      P = v;
      try {
        const boot = v.Game.prototype.boot;
        v.Game.prototype.boot = function () { games.push(this); return boot.apply(this, arguments); };
      } catch { /* không phải Phaser */ }
    },
  });

  const game = () => window.__game || games[0] || null;
  const round = v => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
  // probe do test khai báo: (scene, player, game) => object; cfg.probe là mã nguồn hàm
  const probe = cfg.probe ? (0, eval)(`(${cfg.probe})`) : null;

  function state() {
    const g = game();
    const s = g.scene.getScene('main');
    const p = s.player, b = p.body;
    const out = {
      f: frame - f0, t: round(s.time.now),
      x: round(p.x), y: round(p.y), vx: round(b.velocity.x), vy: round(b.velocity.y),
      blocked: { down: !!b.blocked.down, up: !!b.blocked.up, left: !!b.blocked.left, right: !!b.blocked.right },
      onFloor: !!(b.blocked.down || b.touching.down),
    };
    // Hợp đồng starter (lab/harness/game-contract.md §Starter): máu người chơi và quái. Chỉ thêm trường khi game có,
    // nên trace của game không có quái hay máu giữ nguyên như trước.
    if (typeof p.hp === 'number') out.hp = round(p.hp);
    const eg = s.enemies;
    if (eg && typeof eg.getChildren === 'function') {
      out.enemies = eg.getChildren().map(e => {
        const eb = e.body;
        const arcade = !!(eb && eb.velocity && eb.blocked);
        return {
          name: e.name || null,
          x: round(e.x), y: round(e.y),
          vx: arcade ? round(eb.velocity.x) : null, vy: arcade ? round(eb.velocity.y) : null,
          hp: typeof e.hp === 'number' ? round(e.hp) : null,
          active: !!e.active,
          onFloor: arcade ? !!(eb.blocked.down || eb.touching.down) : null,
        };
      });
    }
    if (probe) {
      let extra;
      try { extra = probe(s, p, g); } catch (e) { throw new Error(`probe lỗi: ${e && e.message}`); }
      for (const [k, v] of Object.entries(extra || {})) out[k] = round(v);
    }
    return out;
  }

  // Trạng thái khởi động: harness dùng để biết lúc nào bơm khung, lúc nào chờ thời gian thật.
  function status() {
    if (!P) return { phase: 'no-phaser' };
    const g = game();
    if (!g) return { phase: 'no-game' };
    // Chờ tới khi vòng lặp đã start. Game.texturesReady (chạy trong callback bất đồng bộ giải mã texture)
    // phát READY, scene tự start (create() có thể chạy ngay tại đây, ngoài mọi khung), rồi mới start loop.
    // Bơm khung trước thời điểm này thì số khung trước create() phụ thuộc tốc độ máy: không tất định.
    if (!g.isBooted || !g.isRunning) return { phase: 'booting' };
    const scenes = g.scene.scenes.map(x => x.sys.settings.key);
    const s = g.scene.getScene('main');
    if (!s) return { phase: 'no-scene', scenes };
    const st = s.sys.settings.status; // 3 = LOADING, 5 = RUNNING
    if (st === 3) return { phase: 'scene-loading' };
    if (st < 5) return { phase: 'scene-starting', status: st };
    if (!s.player) return { phase: 'no-player' };
    if (!s.player.body) return { phase: 'no-body' };
    if (typeof s.player.body.velocity !== 'object' || !s.player.body.blocked) return { phase: 'not-arcade' };
    return { phase: 'ready' };
  }

  // Kiểm tra hợp đồng lúc sẵn sàng (không ném lỗi, chỉ ghi vi phạm).
  function checkContract() {
    const g = game();
    if (P.VERSION !== cfg.phaserVersion) violate('contract', `Phaser.VERSION = ${P.VERSION}, cần ${cfg.phaserVersion}`);
    if (!window.__game) violate('warning', 'không gán window.__game (harness dùng instance bắt được qua Phaser.Game.boot)');
    if (g.loop && g.loop.raf && g.loop.raf.isSetTimeOut) violate('contract', 'game loop chạy bằng setTimeout (fps.forceSetTimeOut) thay vì requestAnimationFrame');
    const main = g.scene.getScene('main');
    // Starter: this.player.hp (nếu có) là số; this.enemies (nếu có) là group Arcade, mỗi quái có body Arcade, hp số, name riêng.
    if ('hp' in main.player && typeof main.player.hp !== 'number') violate('contract', `this.player.hp phải là số, nhận ${typeof main.player.hp}`);
    if (main.enemies !== undefined) {
      const eg = main.enemies;
      if (!eg || typeof eg.getChildren !== 'function' || !(P.Physics && P.Physics.Arcade && eg instanceof P.Physics.Arcade.Group))
        violate('contract', 'this.enemies phải là group Arcade (this.physics.add.group())');
      else {
        const names = new Set();
        eg.getChildren().forEach((e, i) => {
          const label = e.name ? `quái "${e.name}"` : `quái thứ ${i}`;
          if (!e.body || !e.body.velocity || !e.body.blocked) violate('contract', `${label} không có body Arcade`);
          if (typeof e.hp !== 'number') violate('contract', `${label} không có thuộc tính hp (số)`);
          if (!e.name) violate('contract', `${label} không có name (cần tên riêng, ví dụ 'e1')`);
          else if (names.has(e.name)) violate('contract', `trùng name quái: "${e.name}"`);
          names.add(e.name);
        });
      }
    }
    const w = main.physics && main.physics.world;
    if (!w) violate('contract', "scene 'main' không có Arcade Physics (this.physics.world)");
    else {
      if (w.fixedStep === false) violate('contract', 'Arcade Physics tắt fixedStep');
      if (w.fps !== 60) violate('contract', `Arcade Physics fps = ${w.fps}, cần 60`);
    }
  }

  window.__harness = {
    FRAME, logs, violations, games, crashes,
    get frame() { return frame; },
    realNow: () => realPerfNow.call(perf),
    status, state,
    markReady() { f0 = frame; checkContract(); return frame; },
    // Bơm n khung; nếu record thì trả mảng trạng thái từng khung. Dừng sớm khi game crash.
    // predSrc (tuỳ chọn): mã nguồn hàm state => boolean; dừng ở khung đầu tiên mà hàm trả true.
    // Kết quả: { s: các trạng thái, hit, predError }.
    tick(n, record, predSrc) {
      const out = record ? [] : null;
      let pred = null, hit = false, predError = null;
      if (predSrc) {
        try { pred = (0, eval)(`(${predSrc})`); pred(state()); } // thử trên trạng thái hiện tại trước khi bơm
        catch (e) { return { s: out, hit, predError: String(e && e.message || e) }; }
      }
      const c0 = crashes.length;
      for (let i = 0; i < n; i++) {
        frame++; now = frame * FRAME;
        const q = rafQ; rafQ = [];
        // Như trình duyệt thật: lỗi trong một callback rAF không chặn các callback khác; ghi là crash.
        for (const [, cb] of q) { try { cb(now); } catch (e) { const t = e && e.stack || e; pushLog('uncaught', t); crash(t); } }
        const st = record ? state() : null;
        if (record) out.push(st);
        if (crashes.length > c0) break;
        if (pred) {
          try { if (pred(st)) { hit = true; break; } } catch (e) { predError = String(e && e.message || e); break; }
        }
      }
      return { s: out, hit, predError };
    },
  };
}
