// Plays a demo in headless Chrome, one exact frame at a time. For checking by hand and for screenshots.
//   node demos/_kit/play.mjs <page, e.g. demos/mesa-run/> <script.mjs> [--size=1280x720] [--touch] [--reduced] [--all]
// The script's default export gets { page }: page.eval(js), page.shot(file), page.key(code, down), page.tap(x, y), page.wait(ms), page.errors.
// Only one runs at a time on a machine (it waits for its turn), because each needs a browser and about 400 MB.
import { createServer } from 'node:http';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../../../lab/harness/browser.mjs';
const args = process.argv.slice(2), flag = n => args.find(a => a.startsWith(`--${n}`))?.split('=')[1] ?? args.includes(`--${n}`), [path, script] = args.filter(a => !a.startsWith('--'));
const site = fileURLToPath(new URL('../..', import.meta.url)), lock = join(tmpdir(), 'unfloaty-demo-play.lock'), sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; ; i++) { try { const f = openSync(lock, 'wx'); writeFileSync(f, String(process.pid)); closeSync(f); break; } catch { let old = false; try { old = Date.now() - statSync(lock).mtimeMs > 150000; } catch {} if (old) { rmSync(lock, { force: true }); continue; } if (i === 0) console.log('waiting for another run to finish'); if (i > 300) throw Error('gave up waiting for the browser'); await sleep(1000 + Math.random() * 500); } }
const out = mkdtempSync(join(tmpdir(), 'unfloaty-demo-')); let browser, server;
const bye = async () => { try { await browser?.close(); } catch {} server?.close(); rmSync(out, { recursive: true, force: true }); rmSync(lock, { force: true }); };
const guard = setTimeout(async () => { console.error('stopped after 110 s'); await bye(); process.exit(2); }, 110000);
try {
  process.env.UNFLOATY_REPO ??= join(site, '..'); if (!flag('all')) process.env.UNFLOATY_PAGE = path;
  const { build } = await import('vite'); await build({ root: site, configFile: join(site, 'vite.config.js'), logLevel: 'error', build: { outDir: out, emptyOutDir: true, minify: false } });
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
  server = createServer((q, r) => { let f = join(out, decodeURIComponent(q.url.split('?')[0])); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); }); await new Promise(r => server.listen(0, '127.0.0.1', r));
  const [w, h] = (flag('size') || '1280x720').split('x').map(Number), origin = `http://127.0.0.1:${server.address().port}`;
  browser = await launchBrowser({ launchTimeout: 30000, extraArgs: ['--proxy-server=direct://', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', `--window-size=${w},${h}`] });
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p = {}, t = 60000) => browser.send(m, p, sessionId, { timeout: t }), errors = []; let loaded;
  browser.on(m => { if (m.sessionId !== sessionId) return; if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.endsWith('.webp')) errors.push(`${m.params.response.status} ${m.params.response.url}`); if (m.method === 'Page.loadEventFired') loaded?.(); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!flag('touch') });
  if (flag('touch')) await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: flag('reduced') ? 'reduce' : 'no-preference' }] });
  const page = { errors, origin, send,
    async go(p) { const l = new Promise(r => { loaded = r; }); await send('Page.navigate', { url: `${origin}/${p}` }); await Promise.race([l, sleep(30000)]); await sleep(300); },
    async eval(js) { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; },
    async shot(file, { quality = 86 } = {}) { const { data } = await send('Page.captureScreenshot', { format: file.endsWith('.webp') ? 'webp' : file.endsWith('.jpg') ? 'jpeg' : 'png', ...(file.endsWith('.png') ? {} : { quality }) }); writeFileSync(resolve(file), Buffer.from(data, 'base64')); console.log('saved', resolve(file)); },
    async key(code, down = true) { const key = code.replace(/^Key|^Digit/, ''), k = { Space: ' ', KeyJ: 'j' }[code] ?? (code.startsWith('Key') ? key.toLowerCase() : key); await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: k, windowsVirtualKeyCode: { Space: 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Tab: 9, Enter: 13 }[code] ?? k.toUpperCase().charCodeAt(0) }); },
    async tap(x, y) { if (flag('touch')) { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); }, wait: sleep };
  await page.go(path); try { await (await import(pathToFileURL(resolve(script)))).default({ page }); } catch (e) { if (errors.length) console.log(`PAGE ERRORS:\n${errors.join('\n')}`); throw e; } console.log(errors.length ? `PAGE ERRORS:\n${errors.join('\n')}` : 'no page errors'); if (errors.length) process.exitCode = 1;
} catch (e) { console.error(e); process.exitCode = 1; } finally { clearTimeout(guard); await bye(); }
process.exit();
