// Test harness trình duyệt (lab/harness). Phần cần trình duyệt: trên máy dev không có Chrome/Edge hoặc
// chưa chạy `npm run harness:fetch` thì skip kèm lý do; trên CI (biến CI) thì bắt buộc chạy.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import {
  ContractError, GameCrashError, HarnessError, STILL_EPS, classifyError, findBrowser, harnessAvailability, keyName, launchBrowser, measureStillRun, openGame, runScenario, writeReport,
} from '../lab/harness/index.mjs';
import { extractFromTgz } from '../lab/harness/tar.mjs';
import { redact, reproSteps } from '../lab/harness/report.mjs';
import { EXAMPLES, SCENARIOS } from '../lab/harness/examples/coyote.scenarios.mjs';

const ROOT = join(import.meta.dirname, '..');

// ---------- Phần không cần trình duyệt ----------

function tarEntry(name, body) {
  const h = Buffer.alloc(512);
  h.write(name, 0, 'utf8');
  h.write('0000644\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116);
  h.write(body.length.toString(8).padStart(11, '0') + '\0', 124);
  h.write('00000000000\0', 136);
  h.write('        ', 148); h.write('0', 156); h.write('ustar\0', 257); h.write('00', 263);
  let sum = 0; for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  const data = Buffer.alloc(Math.ceil(body.length / 512) * 512); body.copy(data);
  return Buffer.concat([h, data]);
}

test('tar: lấy đúng file trong .tgz, kể cả file sau file khác và tên dài qua PAX', () => {
  const longName = 'package/' + 'd/'.repeat(60) + 'x.js';
  // Record PAX: "<độ dài> path=<tên>\n", độ dài tính cả phần số của chính nó.
  const rec = s => { let n = s.length + 3; while (String(n).length + 1 + s.length + 1 !== n) n = String(n).length + 1 + s.length + 1; return Buffer.from(`${n} ${s}\n`); };
  const paxHeader = tarEntry('PaxHeader/x', rec(`path=${longName}`));
  paxHeader[156] = 'x'.charCodeAt(0);
  // Sửa checksum sau khi đổi typeflag.
  paxHeader.write('        ', 148); let sum = 0; for (const b of paxHeader.subarray(0, 512)) sum += b; paxHeader.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  const tgz = gzipSync(Buffer.concat([
    tarEntry('package/a.txt', Buffer.from('aaa'.repeat(300))),
    tarEntry('package/dist/phaser.min.js', Buffer.from('/* phaser */')),
    paxHeader, tarEntry('package/short-name.js', Buffer.from('long one')),
    Buffer.alloc(1024),
  ]));
  assert.equal(extractFromTgz(tgz, 'package/dist/phaser.min.js').toString(), '/* phaser */');
  assert.equal(extractFromTgz(tgz, longName).toString(), 'long one');
  assert.throws(() => extractFromTgz(tgz, 'package/missing.js'), /không thấy/);
});

test('bộ phím chung và tên gọi tắt', () => {
  assert.equal(keyName('jump'), 'Space');
  assert.equal(keyName('attack'), 'X');
  assert.equal(keyName('dash'), 'C');
  assert.equal(keyName('ArrowLeft'), 'ArrowLeft');
  assert.throws(() => keyName('Z'), HarnessError);
});

test('stillRun (measureStillRun): đo chuỗi đứng yên theo |Δx|, |Δy| ≤ 0.5; chưa kết thúc thì ended: false, không ném lỗi', async () => {
  // x theo khung 0..10; khung 6, 7, 8 đứng yên (Δ 0, 0.3, 0.3), khung 9 không (Δ 0.9).
  const xs = [0, 1, 2, 3, 4, 5, 5, 5.3, 5.6, 6.5, 7.5];
  let maxAsked = -1;
  const posAt = f => { maxAsked = Math.max(maxAsked, f); return f < xs.length ? { x: xs[f], y: 10 } : null; };
  assert.equal(STILL_EPS, 0.5);
  assert.deepEqual(await measureStillRun(posAt, { from: 5 }), { start: 6, length: 3, ended: true, end: 8 });
  // Đo đủ maxFrames khung mà chưa thấy khung không đứng yên: L ≥ length, không đọc thêm khung nào.
  maxAsked = -1;
  assert.deepEqual(await measureStillRun(posAt, { from: 5, maxFrames: 2 }), { start: 6, length: 2, ended: false, end: null });
  assert.equal(maxAsked, 7, 'không đọc quá khung start + maxFrames − 1');
  // Không khung nào trong from … from + window − 1 đứng yên: L = 0.
  assert.deepEqual(await measureStillRun(posAt, { from: 5, window: 1 }), { start: null, length: 0, ended: true, end: null });
  assert.deepEqual(await measureStillRun(posAt, { from: 9 }), { start: null, length: 0, ended: true, end: null }, 'đối tượng biến mất (null) thì không đứng yên');
  assert.deepEqual(await measureStillRun(posAt, { from: 5, eps: 0 }), { start: 6, length: 1, ended: true, end: 6 });
  // Đứng yên mãi: không ném lỗi.
  assert.deepEqual(await measureStillRun(() => ({ x: 1, y: 1 }), { from: 3, maxFrames: 40 }), { start: 3, length: 40, ended: false, end: null });
  // Trục y cũng tính; posAt async được.
  assert.deepEqual(await measureStillRun(async f => ({ x: 0, y: f >= 4 ? 20 : f * 5 }), { from: 3, maxFrames: 3 }), { start: 5, length: 3, ended: false, end: null });
  for (const bad of [{}, { from: 0 }, { from: 2.5 }, { from: 3, maxFrames: 0 }, { from: 3, window: 0 }, { from: 3, eps: -1 }])
    await assert.rejects(measureStillRun(posAt, bad), e => e.code === 'usage');
});

test('COYOTE_BROWSER trỏ tới file không tồn tại thì báo lỗi rõ', () => {
  assert.throws(() => findBrowser({ COYOTE_BROWSER: join(tmpdir(), 'khong-co-trinh-duyet.exe') }), /COYOTE_BROWSER/);
});

test('báo cáo: lọc đường dẫn người dùng và chuỗi giống token; bước tái hiện đúng thứ tự', () => {
  assert.equal(redact('C:\\Users\\alice\\x.js /home/bob/y ghp_abcdefghijklmnopqrstuvwxyz'), 'C:\\Users\\<user>\\x.js /home/<user>/y <redacted>');
  assert.deepEqual(reproSteps([{ op: 'step', n: 3 }, { op: 'press', key: 'Space' }, { op: 'release', key: 'Space' }]),
    ['await s.step(3);', "await s.press('Space');", "await s.release('Space');"]);
});

test('Phaser không bị commit vào repo, .cache/ bị .gitignore chặn', () => {
  const r = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(!r.stdout.split('\n').some(p => /phaser[^/]*\.js$/i.test(p)), 'có file phaser*.js trong git');
  assert.equal(spawnSync('git', ['check-ignore', '-q', '--no-index', '.cache/phaser/3.90.0/phaser.min.js'], { cwd: ROOT }).status, 0);
});

// ---------- Phần cần trình duyệt ----------

const avail = harnessAvailability();
const IN_CI = Boolean(process.env.CI);
if (!avail.ok && !IN_CI) console.log(`# harness: bỏ qua test trình duyệt (${avail.reason})`);
const skip = !avail.ok && !IN_CI ? `cần trình duyệt + Phaser: ${avail.reason}` : false;

// Trang game tối giản theo hợp đồng; `create` là mã chèn vào create(), `update` vào update().
const gameHtml = ({ create = '', update = '', head = '', sceneKey = 'main', assign = true, phaserSrc = 'phaser.min.js', afterPhaser = '' } = {}) => `<!DOCTYPE html>
<html><head><meta charset="utf-8">${head}</head><body style="margin:0">
<script src="${phaserSrc}"></script>
<script>${afterPhaser}</script>
<script>
class Main extends Phaser.Scene {
  constructor() { super('${sceneKey}'); }
  create() {
    const g = this.add.graphics(); g.fillStyle(0xffffff).fillRect(0, 0, 16, 16); g.generateTexture('p', 16, 16); g.destroy();
    this.player = this.physics.add.sprite(100, 100, 'p');
    ${create}
  }
  update(time, delta) { ${update} }
}
${assign ? 'window.__game = ' : ''}new Phaser.Game({ type: Phaser.AUTO, width: 320, height: 240, physics: { default: 'arcade', arcade: { gravity: { y: 0 } } }, scene: Main });
</script></body></html>`;

describe('harness trình duyệt', { skip }, () => {
  let browser;
  before(async () => {
    if (!avail.ok) assert.fail(`CI phải chạy được harness: ${avail.reason}`);
    browser = await launchBrowser();
  });
  after(async () => { await browser?.close(); });

  test('ví dụ coyote: bản đúng pass mọi kịch bản, bản sai fail đúng kịch bản coyote', async () => {
    const timings = [];
    for (const [name, fn] of Object.entries(SCENARIOS)) {
      const ok = await runScenario({ html: EXAMPLES.ok, browser }, fn, { name });
      const mut = await runScenario({ html: EXAMPLES.mutant, browser }, fn, { name });
      timings.push(`${name}: ${ok.ms}/${mut.ms} ms`);
      assert.ok(ok.pass, `bản đúng fail ${name}: ${ok.error}`);
      assert.equal(ok.status, 'passed');
      if (name === 'coyote') assert.ok(mut.status === 'failed' && /coyote time/.test(mut.error), `bản sai phải fail (không crash) ở coyote: ${mut.status} ${mut.error}`);
      else assert.ok(mut.pass, `bản sai chỉ khác coyote, ${name} phải pass: ${mut.error}`);
    }
    console.log(`# thời gian (đúng/sai): ${timings.join(', ')}`);
  });

  test('tất định: trace giống hệt qua 3 lần chạy; Math.random/Date.now theo seed', async () => {
    const hashes = [];
    for (let i = 0; i < 3; i++) {
      const r = await runScenario({ html: EXAMPLES.ok, browser }, SCENARIOS.coyote, { name: 'det' });
      assert.ok(r.pass, r.error);
      hashes.push(r.traceHash);
    }
    assert.equal(new Set(hashes).size, 1, `hash khác nhau: ${hashes}`);

    const html = gameHtml({ create: 'this.r = []; this.d = 0;', update: 'this.r.push(Math.random()); this.d = Date.now();' });
    const probe = scene => ({ r: scene.r.slice(-3).join(','), d: scene.d, now: performance.now() });
    const run = async seed => { const s = await openGame({ html, seed, probe, browser }); await s.step(10); const st = s.state(); await s.close(); return st; };
    const [a, b, c] = [await run(7), await run(7), await run(8)];
    assert.deepEqual(a, b, 'cùng seed phải cùng trạng thái');
    assert.notEqual(a.r, c.r, 'khác seed thì Math.random khác');
    const frames = a.now * 60 / 1000; // performance.now ảo = số khung * 1000/60
    assert.ok(Math.abs(frames - Math.round(frames)) < 1e-3, `performance.now không theo khung: ${a.now}`);
    assert.ok(a.d > 1.7e12, `Date.now ảo: ${a.d}`);
  });

  for (const csp of [true, false]) test(`chặn mạng${csp ? '' : ' (tắt CSP: chỉ còn Fetch domain + DNS/proxy)'}: request ra ngoài và tới dịch vụ trên 127.0.0.1 đều bị chặn, kể cả WebSocket`, async () => {
    let hits = 0;
    const srv = createServer((req, res) => { hits++; res.end('x'); });
    srv.on('upgrade', (req, sock) => { hits++; sock.destroy(); });
    srv.on('connection', () => { hits++; });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    try {
      const s = await openGame({ html: gameHtml(), browser, strict: false, csp });
      await s.evaluate(`window.__net = null; (async () => {
        const out = {};
        const tryFetch = async u => { try { await fetch(u); return 'ok'; } catch (e) { return 'blocked'; } };
        out.fetchExternal = await tryFetch('https://example.com/');
        out.fetchLoopback = await tryFetch('http://127.0.0.1:${port}/');
        out.ws = await new Promise(r => { try { const w = new WebSocket('ws://127.0.0.1:${port}/'); w.onopen = () => r('open'); w.onerror = () => r('blocked'); } catch { r('blocked'); } });
        out.img = await new Promise(r => { const i = new Image(); i.onload = () => r('ok'); i.onerror = () => r('blocked'); i.src = 'http://203.0.113.5/x.png'; });
        return out;
      })().then(x => { window.__net = x; }); 0`);
      // evaluate không đợi Promise: chờ thời gian thật rồi đọc kết quả.
      let net = null;
      for (let i = 0; i < 100 && !net; i++) { await new Promise(r => setTimeout(r, 30)); net = await s.evaluate('window.__net || null'); }
      assert.deepEqual(net, { fetchExternal: 'blocked', fetchLoopback: 'blocked', ws: 'blocked', img: 'blocked' });
      const v = await s.violations();
      assert.ok(v.some(x => x.kind === 'network' && /example\.com/.test(x.detail)), JSON.stringify(v));
      // fetch/ảnh/WebSocket bị CSP chặn trước cả khi ra mạng. Điều hướng top-level không thuộc CSP:
      // lớp Fetch domain phải chặn nó.
      await s.evaluate("location.href = 'https://example.com/landing'; 0");
      for (let i = 0; i < 100 && !s.blocked().some(u => u.includes('/landing')); i++) await new Promise(r => setTimeout(r, 30));
      assert.ok(s.blocked().some(u => u.startsWith('https://example.com/landing')), `Fetch domain phải chặn điều hướng: ${s.blocked()}`);
      await s.close();
      assert.equal(hits, 0, 'dịch vụ trên 127.0.0.1 không được nhận kết nối nào');
    } finally { srv.close(); }
  });

  test('chặn mạng: Phaser nạp từ CDN bị chặn, harness báo rõ', async () => {
    await assert.rejects(openGame({ html: gameHtml({ phaserSrc: 'https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js' }), browser, readyTimeoutMs: 3000 }),
      e => e instanceof ContractError && /window\.Phaser/.test(e.message) && e.violations.some(v => v.kind === 'network'));
  });

  test('vi phạm hợp đồng: setTimeout trong code game bị báo, chế độ strict ném ContractError', async () => {
    const html = gameHtml({ create: 'this.time0 = 0; setTimeout(() => { this.player.x = 0; }, 50);' });
    const s = await openGame({ html, browser, strict: false });
    const v = await s.violations();
    assert.ok(v.some(x => x.kind === 'timer' && /setTimeout/.test(x.detail)), JSON.stringify(v));
    await s.close();
    await assert.rejects(openGame({ html, browser }), e => e instanceof ContractError && /setTimeout/.test(e.message));
  });

  test('vi phạm hợp đồng: thiếu scene main, thiếu player, Phaser sai phiên bản đều có thông báo rõ', async () => {
    await assert.rejects(openGame({ html: gameHtml({ sceneKey: 'game' }), browser, readyTimeoutMs: 3000 }),
      e => e instanceof ContractError && /scene key 'main'/.test(e.message) && /"game"/.test(e.message));
    await assert.rejects(openGame({ html: gameHtml({ create: 'delete this.player;' }), browser, readyTimeoutMs: 3000 }),
      e => e instanceof ContractError && /this\.player/.test(e.message));
    await assert.rejects(openGame({ html: gameHtml({ create: 'this.physics.world.fps = 30; this.physics.world.fixedStep = false;' }), browser }),
      e => e instanceof ContractError && /fixedStep/.test(e.message) && /fps = 30/.test(e.message));
  });

  test('quên window.__game: harness vẫn bắt được instance, chỉ ghi cảnh báo', async () => {
    const s = await openGame({ html: gameHtml({ assign: false }), browser });
    await s.step(5);
    assert.equal(s.state().x, 100);
    const v = await s.violations();
    assert.ok(v.some(x => x.kind === 'warning' && /window\.__game/.test(x.detail)));
    await s.close();
  });

  test('input: phím đi qua KeyboardPlugin; probe đọc thuộc tính tuỳ case; trace đủ từng khung', async () => {
    const html = gameHtml({ create: 'this.keys = this.input.keyboard.addKeys("X,C,SPACE"); this.hits = 0; this.dashes = 0;',
      update: 'if (Phaser.Input.Keyboard.JustDown(this.keys.X)) this.hits++; if (this.keys.C.isDown) this.dashes++; this.spaceDur = this.keys.SPACE.getDuration();' });
    const s = await openGame({ html, browser, probe: scene => ({ hits: scene.hits, dashes: scene.dashes, spaceDur: scene.spaceDur }) });
    await s.tap('attack'); await s.tap('X', 2);
    await s.press('dash'); await s.step(4); await s.release('dash');
    await s.press('Space'); await s.step(6);
    const st = await s.step(1);
    assert.equal(st.hits, 2);
    assert.equal(st.dashes, 4);
    assert.ok(Math.abs(st.spaceDur - 7 * 1000 / 60) < 0.01, `Key.getDuration theo đồng hồ ảo: ${st.spaceDur}`);
    assert.equal(s.trace().length, st.f + 1);
    assert.deepEqual(s.trace().map(x => x.f), [...Array(st.f + 1).keys()]);
    await s.close();
  });

  test('watchdog: vòng lặp vô hạn trong game bị cắt, trình duyệt dùng chung vẫn chạy tiếp', async () => {
    const html = gameHtml({ update: 'if (this.hang) { while (true) {} }', create: 'this.input.keyboard.on("keydown-X", () => { this.hang = true; });' });
    const s = await openGame({ html, browser, stepTimeoutMs: 1500 });
    await s.press('X');
    const t0 = performance.now();
    await assert.rejects(s.step(1), e => e instanceof HarnessError && e.code === 'timeout');
    assert.ok(performance.now() - t0 < 10000);
    await s.close();
    // Trình duyệt vẫn dùng được (đã huỷ riêng context bị treo) hoặc đã bị kill: phiên sau phải chạy được.
    if (!browser.alive) browser = await launchBrowser();
    const r = await runScenario({ html: EXAMPLES.ok, browser }, SCENARIOS.walk, { name: 'after-hang' });
    assert.ok(r.pass, r.error);
  });

  test('crash: lỗi JS chưa bắt kết thúc kịch bản với trạng thái crashed (khác failed), kể cả strict: false', async () => {
    const html = gameHtml({ create: 'this.k = this.input.keyboard.addKey("X");', update: 'if (Phaser.Input.Keyboard.JustDown(this.k)) { null.boom(); }' });
    const r = await runScenario({ html, browser, strict: false }, async s => { await s.step(3); await s.press('X'); await s.step(30); }, { name: 'crash' });
    assert.equal(r.status, 'crashed', r.error);
    assert.equal(r.frames, 4, 'dừng ngay ở khung crash, không chạy hết 30 khung');
    assert.match(r.error, /Cannot read properties of null/);
    // Crash lúc khởi động (trong create) cũng là crashed, không phải contract.
    await assert.rejects(openGame({ html: gameHtml({ create: 'undefinedFn();' }), browser, readyTimeoutMs: 2000 }),
      e => e instanceof GameCrashError && /undefinedFn/.test(e.message));
    // Promise bị từ chối mà không ai bắt cũng là crash.
    // Trình duyệt phát unhandledrejection ở một task sau (thời gian thật): harness thấy ở lần step kế tiếp.
    const r2 = await runScenario({ html: gameHtml({ update: 'if (!this.done) { this.done = true; Promise.reject(new Error("async boom")); }' }), browser },
      async s => { await s.step(5); await new Promise(r => setTimeout(r, 100)); await s.step(1); }, { name: 'reject' });
    assert.equal(r2.status, 'crashed', String(r2.error));
    assert.match(r2.error, /async boom/);
    assert.equal(classifyError(new Error('x')), 'failed');
  });

  test('game không bao giờ khởi động xong (vòng lặp không start) thì fail nhanh với lỗi rõ', async () => {
    const t0 = performance.now();
    await assert.rejects(openGame({ html: gameHtml({ afterPhaser: 'Phaser.Game.prototype.start = function () {};' }), browser, readyTimeoutMs: 2000 }),
      e => e instanceof ContractError && /vòng lặp/.test(e.message));
    assert.ok(performance.now() - t0 < 8000, `mất ${Math.round(performance.now() - t0)} ms`);
  });

  test('hạn tổng của phiên: game chậm mà không treo vẫn bị cắt đúng hạn', async () => {
    // Mỗi khung bận 200 ms thời gian thật: từng lệnh đều dưới watchdog, nhưng 120 khung thì quá hạn tổng.
    const html = gameHtml({ update: 'const e = __harness.realNow() + 200; while (__harness.realNow() < e) {}' });
    const t0 = performance.now();
    const r = await runScenario({ html, browser, deadlineMs: 4000, stepTimeoutMs: 30000 }, s => s.until(() => false, 120, 'không bao giờ'), { name: 'slow' });
    assert.equal(r.status, 'timeout', r.error);
    assert.match(r.error, /hạn tổng 4000 ms/);
    assert.ok(performance.now() - t0 < 12000, `mất ${Math.round(performance.now() - t0)} ms`);
    if (!browser.alive) browser = await launchBrowser();
  });

  test('until: điều kiện chạy trong trang; điều kiện dùng biến ngoài thì tự lùi về chạy từng khung, cùng kết quả', async () => {
    const html = gameHtml({ create: 'this.player.setVelocityX(60);' });
    const s1 = await openGame({ html, browser });
    const a = await s1.until(st => st.x >= 120, 200, 'x >= 120');
    const evalsPage = s1.trace().length;
    await s1.close();
    const limit = 120;
    const s2 = await openGame({ html, browser });
    const b = await s2.until(st => st.x >= limit, 200, 'x >= limit (closure)');
    await s2.close();
    assert.deepEqual(a, b);
    assert.equal(evalsPage, a.f + 1);
    await assert.rejects((async () => { const s = await openGame({ html, browser }); try { await s.until(st => st.x < 0, 20, 'x âm'); } finally { await s.close(); } })(), /x âm không xảy ra sau 20 khung/);
  });

  test('vi phạm hợp đồng: postMessage / MessageChannel bị ghi như timer', async () => {
    const html = gameHtml({ create: 'const ch = new MessageChannel(); ch.port1.onmessage = () => {}; ch.port2.postMessage(1); window.postMessage("x", "*");' });
    const s = await openGame({ html, browser, strict: false });
    const v = (await s.violations()).filter(x => x.kind === 'timer').map(x => x.detail).join('\n');
    assert.match(v, /MessagePort\.postMessage/);
    assert.match(v, /window\.postMessage/);
    await s.close();
  });

  // Hợp đồng starter (lab/harness/game-contract.md S3–S6): this.enemies, this.player.hp, đọc qua state()/enemies()/enemy()/playerHp().
  const ENEMY_CREATE = `
    this.player.hp = 5;
    this.enemies = this.physics.add.group();
    for (const [name, x] of [['e1', 130], ['e2', 220]]) { const e = this.enemies.create(x, 100, 'p'); e.name = name; e.hp = 2; }
    this.enemies.getChildren()[1].setVelocityX(-30);
    this.keys = this.input.keyboard.addKeys({ attack: 'X' });`;
  // X: mỗi lần nhấn trừ 1 hp quái gần nhất trong 50 px; hết máu thì e1 bị disableBody, e2 bị destroy.
  const ENEMY_UPDATE = `
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) {
      for (const e of this.enemies.getChildren().slice()) {
        if (!e.active || Math.abs(e.x - this.player.x) > 50) continue;
        e.hp -= 1;
        if (e.hp <= 0) { if (e.name === 'e1') e.disableBody(true, true); else e.destroy(); }
      }
    }`;

  test('hợp đồng starter: state() có enemies và hp; enemies()/enemy()/playerHp() đọc theo khung; quái chết vẫn đọc được hoặc biến mất', async () => {
    const s = await openGame({ html: gameHtml({ create: ENEMY_CREATE, update: ENEMY_UPDATE }), browser });
    assert.equal(s.playerHp(), 5);
    assert.deepEqual(s.state().enemies.map(e => e.name), ['e1', 'e2']);
    assert.deepEqual(s.enemy('e1'), { name: 'e1', x: 130, y: 100, vx: 0, vy: 0, hp: 2, active: true, onFloor: false });
    await s.step(1);
    assert.equal(s.enemy('e2').vx, -30);
    // Khung trúng = khung đầu tiên hp giảm.
    await s.press('attack');
    const hitFrame = s.frame + 1;
    await s.until(st => st.enemies[0].hp < 2, 5, 'e1 mất máu');
    await s.release('attack');
    assert.equal(s.frame, hitFrame, 'cú trúng có hiệu lực ở khung kế tiếp sau khi nhấn');
    await s.tap('attack', 1);
    assert.deepEqual([s.enemy('e1').hp, s.enemy('e1').active], [0, false], 'disableBody: quái vẫn trong group, active = false');
    // e2 đi lại gần (vx -30) rồi bị đánh hai lần: destroy() thì biến khỏi enemies.
    await s.until(st => Math.abs(st.enemies[1].x - st.x) <= 50, 300, 'e2 tới gần');
    await s.tap('attack', 1); await s.tap('attack', 1);
    assert.equal(s.enemy('e2'), null);
    assert.deepEqual(s.enemies().map(e => e.name), ['e1']);
    await s.close();
  });

  test('hợp đồng starter: game không có quái hay máu thì state() giữ nguyên, các hàm đọc ném ContractError (status contract)', async () => {
    const s = await openGame({ html: gameHtml(), browser });
    assert.ok(!('enemies' in s.state()) && !('hp' in s.state()), JSON.stringify(s.state()));
    assert.throws(() => s.enemies(), e => e instanceof ContractError && /this\.enemies/.test(e.message));
    assert.throws(() => s.enemy('e1'), ContractError);
    assert.throws(() => s.playerHp(), e => e instanceof ContractError && /this\.player\.hp/.test(e.message));
    await s.close();
    const r = await runScenario({ html: gameHtml(), browser }, async t => { t.enemies(); }, { name: 'no-enemies' });
    assert.equal(r.status, 'contract');
  });

  test('hợp đồng starter: staticGroup, quái thiếu hp/name/body, trùng name, player.hp không phải số đều là vi phạm contract', async () => {
    const bad = [
      ['this.enemies = this.physics.add.staticGroup();', /group Arcade/],
      ["this.enemies = this.physics.add.group(); const e = this.enemies.create(50, 50, 'p'); e.name = 'e1';", /không có thuộc tính hp/],
      ["this.enemies = this.physics.add.group(); this.enemies.create(50, 50, 'p').hp = 1;", /không có name/],
      ["this.enemies = this.physics.add.group(); for (const x of [50, 80]) { const e = this.enemies.create(x, 50, 'p'); e.name = 'e1'; e.hp = 1; }", /trùng name/],
      ["this.enemies = this.add.group(); const e = this.add.sprite(50, 50, 'p'); e.name = 'e1'; e.hp = 1; this.enemies.add(e);", /group Arcade/],
      ["this.player.hp = '3';", /this\.player\.hp phải là số/],
    ];
    for (const [create, re] of bad)
      await assert.rejects(openGame({ html: gameHtml({ create }), browser }), e => e instanceof ContractError && re.test(e.message), create);
    // Group Arcade tự gắn body cho quái được add; giả lập quái mất body: chỉ ghi vi phạm (strict: false),
    // state() vẫn đọc được với vx null thay vì làm hỏng kịch bản.
    const s = await openGame({ html: gameHtml({ create: "this.enemies = this.physics.add.group(); const e = this.enemies.create(50, 50, 'p'); e.name = 'e1'; e.hp = 1; e.body = null;" }), browser, strict: false });
    assert.ok((await s.violations()).some(v => v.kind === 'contract' && /không có body Arcade/.test(v.detail)));
    await s.step(1);
    assert.equal(s.enemy('e1').vx, null);
    await s.close();
  });

  // Quy ước đếm khung (docs/case-format.md "Quy ước thời gian"): X1 waitGrounded, X2 pressAtFrame, mốc H untilHit.
  const TIMING_CREATE = `
    this.ground = this.physics.add.staticGroup();
    this.ground.create(100, 200, 'p').setScale(4, 1).refreshBody();
    this.player.body.setGravityY(1200);
    this.keys = this.input.keyboard.addKeys({ jump: 'SPACE', attack: 'X' });
    this.physics.add.collider(this.player, this.ground);
    this.enemies = this.physics.add.group();
    const e = this.enemies.create(260, 100, 'p'); e.name = 'e1'; e.hp = 3;`;
  // Nhảy chỉ khi chạm nền; X trừ 1 hp của e1 ngay ở khung phím có hiệu lực.
  const TIMING_UPDATE = `
    if (Phaser.Input.Keyboard.JustDown(this.keys.jump) && this.player.body.blocked.down) this.player.setVelocityY(-300);
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) this.enemies.getChildren()[0].hp -= 1;`;

  test('quy ước thời gian: waitGrounded, untilLeaveGround, pressAtFrame (phím có hiệu lực đúng khung n của mốc), stepTo, untilHit', async () => {
    const s = await openGame({ html: gameHtml({ create: TIMING_CREATE, update: TIMING_UPDATE }), browser });
    assert.equal(s.state().onFloor, false, 'X1: khung 0 sau spawn chưa chạm nền');
    const g = await s.waitGrounded();
    assert.ok(g.onFloor && g.f > 0);
    // Bấm nhảy ở khung 3 tính từ mốc "khung hiện tại + 1": vy < 0 xuất hiện đúng ở khung đó, không sớm hơn.
    const from = s.frame + 1;
    const eff = await s.pressAtFrame('jump', 3, from);
    assert.equal(eff, from + 2);
    assert.equal(s.frame, eff - 1, 'pressAtFrame dừng ở khung n − 1 rồi mới press');
    await s.step(1); await s.release('jump');
    assert.ok(s.state().vy < 0 && s.trace()[eff - 1].vy >= 0, 'nhảy có hiệu lực đúng ở khung n');
    const L = await s.untilLeaveGround(10);
    assert.equal(s.state().onFloor, false);
    assert.ok(s.trace()[L - 1].onFloor, 'khung L − 1 còn chạm nền: L là khung 1 của mốc rời nền');
    // Mốc đã qua: báo lỗi dùng sai thay vì âm thầm bấm muộn.
    await assert.rejects(s.pressAtFrame('jump', 1, L), e => e.code === 'usage' && /đã qua/.test(e.message));
    await assert.rejects(s.stepTo(L - 1), /không lùi được/);
    await s.stepTo(L + 5);
    assert.equal(s.frame, L + 5);
    // untilHit: H là khung đầu tiên hp giảm.
    await s.press('attack');
    const H = await s.untilHit('e1', 5);
    await s.release('attack');
    assert.equal(H, L + 6);
    assert.deepEqual([s.trace()[H - 1].enemies[0].hp, s.enemy('e1').hp], [3, 2]);
    await assert.rejects(s.untilHit('khong-co'), /không có quái/);
    await s.close();
  });

  // Hitstop tối giản: X trừ 1 hp của e1 và dừng vật lý FREEZE khung (world.pause/resume). Người chơi đi ngang, e1 đi dọc.
  const HITSTOP_CREATE = `
    this.player.setVelocityX(120);
    this.enemies = this.physics.add.group();
    const e = this.enemies.create(200, 60, 'p'); e.name = 'e1'; e.hp = 3; e.body.setVelocityY(90);
    this.keys = this.input.keyboard.addKeys({ attack: 'X' });
    this.freeze = 0;`;
  const hitstopUpdate = n => `
    if (this.freeze > 0 && --this.freeze === 0) this.physics.world.resume();
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) { this.enemies.getChildren()[0].hp -= 1; this.freeze = ${n}; this.physics.world.pause(); }`;

  test('stillRun: đo hitstop của người chơi và quái từ mốc H; khựng không bao giờ hết thì trả ended: false, không ném lỗi', async () => {
    const hit = async n => {
      const s = await openGame({ html: gameHtml({ create: HITSTOP_CREATE, update: hitstopUpdate(n) }), browser });
      await s.step(5); await s.press('attack');
      const H = await s.untilHit('e1', 5); await s.release('attack');
      return { s, H };
    };
    {
      const { s, H } = await hit(6);
      const p = await s.stillRun('player', { from: H, maxFrames: 20 });
      // Vật lý của khung H đã chạy trước update() nên chuỗi bắt đầu ở H + 1; resume ở update của khung thứ 6 sau đó.
      assert.deepEqual(p, { start: H + 1, length: 6, ended: true, end: H + 6 });
      assert.equal(s.frame, H + 7, 'dừng ở khung đầu tiên không đứng yên');
      assert.deepEqual(await s.stillRun('e1', { from: H, maxFrames: 20 }), p, 'quái khựng cùng chuỗi');
      assert.equal(s.frame, H + 7, 'đọc lại từ trace, không step thêm');
      assert.deepEqual(await s.stillRun(st => ({ x: st.x, y: 0 }), { from: H, maxFrames: 3 }), { start: H + 1, length: 3, ended: false, end: null });
      await assert.rejects(s.stillRun('player', { maxFrames: 3 }), e => e.code === 'usage');
      await assert.rejects(s.stillRun(42, { from: H }), e => e.code === 'usage');
      await s.close();
    }
    {
      const { s, H } = await hit(100000);
      const p = await s.stillRun('player', { from: H, maxFrames: 30 });
      assert.deepEqual(p, { start: H + 1, length: 30, ended: false, end: null });
      assert.equal(s.frame, H + 30, 'dừng ở khung start + maxFrames − 1');
      // Cách dùng trong test.mjs: "khựng đủ dài" chỉ xét length nên vẫn pass; "phải kết thúc" mới xét ended.
      assert.ok(p.length >= 4);
      assert.equal(p.ended, false);
      await s.close();
    }
  });

  // Game đi 60 px/s: bản "delta" cộng theo delta của update(), bản "cố định" cộng 1 px mỗi khung.
  const MOVE_CREATE = `this.player.body.moves = false;`;
  const DELTA_UPDATE = `this.player.x += 60 * delta / 1000;`;
  const FIXED_UPDATE = `this.player.x += 1;`;

  test('frameMs: đổi tốc độ khung ảo; game dùng delta đi cùng quãng đường ở 30 và 144 Hz, game cộng cố định mỗi khung thì không', async () => {
    await assert.rejects(openGame({ html: gameHtml(), browser, frameMs: 0 }), e => e.code === 'usage');
    const oneSecond = async (update, hz) => {
      const s = await openGame({ html: gameHtml({ create: MOVE_CREATE, update }), browser, frameMs: 1000 / hz });
      const settled = await s.waitDeltaSettled();
      const a = s.state();
      const b = await s.step(hz); // 1 giây ảo
      await s.close();
      return { settled, dx: b.x - a.x, dt: b.t - a.t };
    };
    const d30 = await oneSecond(DELTA_UPDATE, 30), d144 = await oneSecond(DELTA_UPDATE, 144);
    const f30 = await oneSecond(FIXED_UPDATE, 30), f144 = await oneSecond(FIXED_UPDATE, 144);
    for (const r of [d30, d144, f30, f144]) assert.ok(Math.abs(r.dt - 1000) < 0.01, `state().t tăng 1000 ms sau 1 giây ảo, nhận ${r.dt}`);
    assert.ok(Math.abs(d30.dx - 60) < 0.01 && Math.abs(d144.dx - 60) < 0.01, `delta: 60 px ở cả hai tốc độ, nhận ${d30.dx} và ${d144.dx}`);
    assert.ok(Math.abs(f30.dx - 30) < 0.01 && Math.abs(f144.dx - 144) < 0.01, `cố định: 30 và 144 px, nhận ${f30.dx} và ${f144.dx}`);
    // Phaser 3.90: 120 khung đầu (panicMax) delta bị chặn ở 1000/60, rồi làm mượt 10 khung (deltaHistory).
    assert.equal(d30.settled, 130);
    // Hệ quả cho test-writer: đo trước waitDeltaSettled thì ở 30 Hz game dùng delta chỉ đi nửa quãng.
    const s = await openGame({ html: gameHtml({ create: MOVE_CREATE, update: DELTA_UPDATE }), browser, frameMs: 1000 / 30 });
    const x0 = s.state().x;
    assert.ok(Math.abs((await s.step(30)).x - x0 - 30) < 0.01, 'trong cooldown, 1 giây ảo ở 30 Hz chỉ đi 30 px');
    await s.close();
  });

  test('onFloor (docs/case-format.md): bục động immovable đặt cả blocked.down; hộp đẩy được chỉ đặt touching.down', async () => {
    const stand = async below => {
      const s = await openGame({ html: gameHtml({ create: `this.player.body.setGravityY(600); ${below}` }), browser,
        probe: (sc, p) => ({ touchDown: p.body.touching.down, onFloorFn: p.body.onFloor() }) });
      await s.step(60);
      const st = s.state();
      await s.close();
      return [st.blocked.down, st.touchDown, st.onFloorFn, st.onFloor];
    };
    // Bục động immovable đang đi lên và sang phải (như bục di chuyển).
    assert.deepEqual(await stand(`const b = this.physics.add.image(100, 160, 'p').setScale(8, 1); b.body.setAllowGravity(false); b.body.setImmovable(true); b.setVelocity(40, -20);
      this.physics.add.collider(this.player, b);`), [true, true, true, true]);
    // Hộp động không immovable nằm trên nền tĩnh.
    assert.deepEqual(await stand(`const ground = this.physics.add.staticImage(100, 200, 'p').setScale(16, 1).refreshBody();
      const box = this.physics.add.image(100, 150, 'p').setScale(3, 1); box.body.setGravityY(600);
      this.physics.add.collider(this.player, box); this.physics.add.collider(box, ground);`), [false, true, false, true]);
  });

  test('runScenario openAt: phiên phụ cùng game, dùng phần còn lại của deadlineMs, đóng khi kịch bản xong', async () => {
    let aux;
    const r = await runScenario({ html: gameHtml(), browser, deadlineMs: 30000 }, async (s, { openAt }) => {
      aux = await openAt({ frameMs: 1000 / 30 });
      assert.equal(aux.html, s.html);
      assert.ok(aux.deadlineMs <= 30000 && aux.deadlineMs > 20000, `hạn của phiên phụ ${aux.deadlineMs}`);
      assert.ok(Math.abs((await aux.step(3)).t - 100) < 0.01, 'phiên phụ chạy ở 30 Hz');
      await assert.rejects(openAt({ browser: null }), e => e.code === 'usage');
    });
    assert.equal(r.status, 'passed', r.error);
    assert.equal(aux.closed, true);
  });

  test('báo cáo fail: đủ ảnh, log gắn khung, input, khung cuối, bước tái hiện; không ghi vào repo', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'coyote-report-'));
    try {
      const r = await runScenario({ html: EXAMPLES.mutant, browser }, SCENARIOS.coyote, { name: 'mutant/coyote', reportDir: dir });
      assert.ok(!r.pass);
      for (const f of ['report.json', 'report.md', 'screenshot.png', 'game.html', 'repro.mjs']) assert.ok(existsSync(join(dir, f)), `thiếu ${f}`);
      const rep = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
      assert.match(rep.error, /coyote time/);
      assert.ok(rep.inputs.some(i => i.op === 'press' && i.key === 'Space'));
      assert.ok(rep.lastFrames.length > 0 && rep.lastFrames.at(-1).f === rep.frame);
      assert.ok(rep.logs.some(l => /Phaser v3\.90\.0/.test(l.text)));
      assert.ok(rep.repro.includes("await s.press('Space');"));
      assert.equal(readFileSync(join(dir, 'screenshot.png')).subarray(1, 4).toString(), 'PNG');

      const s = await openGame({ html: EXAMPLES.ok, browser });
      await assert.rejects(writeReport(s, join(ROOT, 'lab', 'tmp-report')), /không ghi báo cáo vào repo/);
      await s.close();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

test('launchBrowser: không khởi động kịp thì thử lại với hạn chờ gấp đôi; lỗi khác thì báo ngay', async () => {
  const fake = (code, failures) => {
    const timeouts = [];
    const launch = async ({ launchTimeout }) => { timeouts.push(launchTimeout); if (timeouts.length <= failures) throw new HarnessError('x', { code }); return 'browser'; };
    return { launch, timeouts };
  };
  const ok = fake('launch', 2);
  assert.equal(await launchBrowser({ launch: ok.launch, launchTimeout: 10, retryDelayMs: 0 }), 'browser');
  assert.deepEqual(ok.timeouts, [10, 20, 40]);
  const down = fake('launch', 9);
  await assert.rejects(launchBrowser({ launch: down.launch, launchTimeout: 10, retryDelayMs: 0 }), { code: 'launch' });
  assert.equal(down.timeouts.length, 3);
  const missing = fake('no-browser', 9);
  await assert.rejects(launchBrowser({ launch: missing.launch, retryDelayMs: 0 }), { code: 'no-browser' });
  assert.equal(missing.timeouts.length, 1);
});
