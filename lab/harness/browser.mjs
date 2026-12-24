// Tìm và khởi động Chrome/Edge headless, điều khiển qua CDP trên --remote-debugging-pipe.
// Không dependency: chỉ child_process. Pipe thay cho port: trang không dò được cổng CDP trên loopback
// và không có cổng nào mở ra ngoài. Tin nhắn CDP trên pipe là JSON kết thúc bằng byte NUL.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

export class HarnessError extends Error {
  constructor(message, { code = 'harness', cause } = {}) { super(message, { cause }); this.name = 'HarnessError'; this.code = code; }
}

function windowsCandidates() {
  const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA,
    'C:\\Program Files', 'C:\\Program Files (x86)'].filter(Boolean);
  const out = [];
  for (const r of roots) out.push(join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  for (const r of roots) out.push(join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  return out;
}

function pathCandidates(names) {
  const dirs = (process.env.PATH || '').split(delimiter).filter(Boolean);
  return names.flatMap(n => dirs.map(d => join(d, n)));
}

/** Đường dẫn trình duyệt: COYOTE_BROWSER, rồi Chrome, rồi Edge (Windows) / google-chrome, chromium (Linux). null nếu không có. */
export function findBrowser(env = process.env) {
  if (env.COYOTE_BROWSER) {
    if (!existsSync(env.COYOTE_BROWSER)) throw new HarnessError(`COYOTE_BROWSER trỏ tới file không tồn tại: ${env.COYOTE_BROWSER}`, { code: 'no-browser' });
    return env.COYOTE_BROWSER;
  }
  let cands;
  if (process.platform === 'win32') cands = windowsCandidates();
  else if (process.platform === 'darwin') cands = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'];
  else cands = pathCandidates(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']);
  return cands.find(p => existsSync(p)) ?? null;
}

// Cờ cố định cho mọi lần chạy. Lý do từng cờ ghi trong docs/HANDOFF.md (mục harness).
export const BROWSER_ARGS = [
  '--headless=new',
  '--remote-debugging-pipe',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', // WebGL giống nhau trên mọi máy, có hay không có GPU
  // Compositing bằng phần mềm: WebGL vẫn chạy trên SwiftShader, nhưng không phải dựng compositor GPU trên
  // SwiftShader cho mỗi context (đo trên máy dev: mở game 4-7 s -> ~0,6 s; đổi lại ~5 ms mỗi khung).
  '--disable-gpu-compositing',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
  '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
  '--disable-domain-reliability', '--disable-client-side-phishing-detection', '--metrics-recording-only',
  '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', '--disable-features=Translate,MediaRouter,OptimizationHints',
  // Chặn mạng tầng trình duyệt (lớp 2 và 3; lớp 1 là Fetch domain trong session.mjs):
  // - mọi tên miền phân giải ra NOTFOUND (WebSocket không đi qua Fetch domain nên cần lớp này);
  // - mọi kết nối (kể cả IP literal như ws://127.0.0.1) đi qua proxy không tồn tại => thất bại;
  //   '<-loopback>' bỏ ngoại lệ mặc định "loopback không qua proxy".
  '--host-resolver-rules=MAP * ~NOTFOUND',
  '--proxy-server=http://0.0.0.0:9', '--proxy-bypass-list=<-loopback>',
  '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--webrtc-ip-handling-policy=disable_non_proxied_udp',
  '--window-size=1024,768',
  // Edge tự khởi động lại thành process tách rời (rồi thoát mã 0, mất pipe) khi thấy biến __COMPAT_LAYER
  // trong môi trường; Chrome bỏ qua cờ lạ này. Ta cũng xoá biến đó khỏi env của trình duyệt.
  '--edge-skip-compat-layer-relaunch',
];

/**
 * Khởi động trình duyệt; không khởi động kịp (máy thiếu RAM, hay gặp khi chạy lâu) thì đóng hẳn rồi thử lại với hạn chờ
 * gấp đôi. Chỉ thử lại lỗi 'launch'; thiếu trình duyệt thì báo ngay. `launch` truyền vào được để test.
 */
export async function launchBrowser({ attempts = 3, launchTimeout = 20000, retryDelayMs = 2000, launch = launchOnce, ...opts } = {}) {
  for (let i = 1; ; i++) {
    try { return await launch({ ...opts, launchTimeout: launchTimeout * 2 ** (i - 1) }); } catch (e) {
      if (e.code !== 'launch' || i >= attempts) throw e;
      await new Promise(r => setTimeout(r, retryDelayMs));
    }
  }
}

/**
 * Một lần khởi động trình duyệt. Trả về { send(method, params, sessionId, {timeout}), on(fn), close(), kill(), alive }.
 * Watchdog: lệnh CDP quá `timeout` ms thì reject bằng HarnessError code 'timeout'.
 */
async function launchOnce({ executablePath, extraArgs = [], launchTimeout = 20000 } = {}) {
  const exe = executablePath ?? findBrowser();
  if (!exe) throw new HarnessError('Không tìm thấy Chrome hoặc Edge. Cài một trong hai, hoặc đặt COYOTE_BROWSER=<đường dẫn>.', { code: 'no-browser' });
  const userDir = mkdtempSync(join(tmpdir(), 'coyote-harness-'));
  const args = [...BROWSER_ARGS, `--user-data-dir=${userDir}`, ...extraArgs, 'about:blank'];
  // fd 3: ta ghi, trình duyệt đọc; fd 4: trình duyệt ghi, ta đọc.
  const env = { ...process.env };
  delete env.__COMPAT_LAYER;
  const proc = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], windowsHide: true, env });
  let stderr = '';
  proc.stderr.on('data', d => { stderr = (stderr + d).slice(-4000); });
  const out = proc.stdio[3], inp = proc.stdio[4];

  let alive = true, nextId = 0, buf = '';
  const pending = new Map(), listeners = new Set();
  let exitInfo = null;
  const failAll = err => { for (const p of pending.values()) { clearTimeout(p.timer); p.reject(err); } pending.clear(); };
  const exited = new Promise(res => proc.once('exit', (code, signal) => {
    alive = false; exitInfo = { code, signal };
    failAll(new HarnessError(`Trình duyệt đã thoát (code ${code}, signal ${signal}). stderr cuối: ${stderr.slice(-800)}`, { code: 'browser-exit' }));
    res();
  }));
  proc.once('error', e => { alive = false; failAll(new HarnessError(`Không chạy được trình duyệt ${exe}: ${e.message}`, { code: 'no-browser' })); });
  out.on('error', () => {}); inp.on('error', () => {});

  inp.setEncoding('utf8');
  inp.on('data', chunk => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\0')) !== -1) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      let msg; try { msg = JSON.parse(raw); } catch { continue; }
      if (msg.id !== undefined && pending.has(msg.id)) {
        const p = pending.get(msg.id); pending.delete(msg.id); clearTimeout(p.timer);
        if (msg.error) p.reject(new HarnessError(`CDP ${p.method}: ${msg.error.message}${msg.error.data ? ' ' + msg.error.data : ''}`, { code: 'cdp' }));
        else p.resolve(msg.result);
      } else for (const l of listeners) { try { l(msg); } catch {} }
    }
  });

  const kill = () => { if (alive) { try { proc.kill('SIGKILL'); } catch {} } };
  const browser = {
    executablePath: exe,
    get alive() { return alive; },
    get exitInfo() { return exitInfo; },
    send(method, params = {}, sessionId, { timeout = 15000 } = {}) {
      if (!alive) return Promise.reject(new HarnessError(`Trình duyệt không còn chạy (gửi ${method})`, { code: 'browser-exit' }));
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new HarnessError(`Watchdog: lệnh CDP ${method} quá ${timeout} ms`, { code: 'timeout' }));
        }, timeout);
        pending.set(id, { resolve, reject, timer, method });
        out.write(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }) + '\0');
      });
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    kill,
    async close() {
      if (alive) {
        try { await browser.send('Browser.close', {}, undefined, { timeout: 3000 }); } catch {}
        const t = setTimeout(kill, 3000);
        await exited; clearTimeout(t);
      }
      // Windows giữ khoá file profile thêm một lúc sau khi process thoát: thử xoá vài lần.
      for (let i = 0; i < 10; i++) {
        try { rmSync(userDir, { recursive: true, force: true }); break; } catch { await new Promise(r => setTimeout(r, 100)); }
      }
    },
  };

  try {
    await browser.send('Browser.getVersion', {}, undefined, { timeout: launchTimeout }).then(v => { browser.version = v.product; });
  } catch (e) {
    kill(); await browser.close();
    throw new HarnessError(`Trình duyệt không khởi động được qua --remote-debugging-pipe (${exe}): ${e.message}\nstderr: ${stderr.slice(-1500)}`, { code: 'launch', cause: e });
  }
  return browser;
}
