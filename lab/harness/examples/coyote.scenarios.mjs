// Kịch bản test hành vi cho ví dụ coyote time. Chạy thử: node lab/harness/examples/coyote.scenarios.mjs [thư mục báo cáo]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isMainModule } from '../../core/node-version.mjs';
import { launchBrowser, runScenario } from '../index.mjs';

export const EXAMPLES = {
  ok: readFileSync(join(import.meta.dirname, 'coyote-ok.html'), 'utf8'),
  mutant: readFileSync(join(import.meta.dirname, 'coyote-mut.html'), 'utf8'),
};

/** Đứng yên tới khi chạm nền (nhân vật xuất hiện lơ lửng vài px). */
const land = s => s.until(st => st.onFloor, 120, 'nhân vật chạm nền');

export const SCENARIOS = {
  // Chạy phải 30 khung với 200 px/s thì đi được ~100 px; nhả phím thì dừng.
  async walk(s) {
    const s0 = await land(s);
    await s.press('ArrowRight'); await s.step(30); await s.release('ArrowRight');
    const s1 = await s.step(2);
    assert.ok(Math.abs(s1.x - s0.x - 100) < 4, `đi 30 khung phải được ~100 px, được ${(s1.x - s0.x).toFixed(2)}`);
    assert.equal(s1.vx, 0, 'nhả phím thì vx = 0');
  },
  // Nhảy từ mặt nền: bật lên rồi rơi về nền.
  async jump(s) {
    await land(s);
    await s.press('Space'); const st = await s.step(2); await s.release('Space');
    assert.ok(st.vy < 0 && !st.onFloor, `phải bật lên, vy = ${st.vy}`);
    await s.until(x => x.onFloor, 120, 'rơi về nền');
  },
  // Coyote time: rời mép nền, 3 khung sau (~50 ms < 100 ms) bấm nhảy vẫn phải nhảy được.
  async coyote(s) {
    await land(s);
    await s.press('ArrowRight');
    await s.until(st => !st.onFloor, 120, 'rời mép nền');
    await s.release('ArrowRight');
    await s.step(3);
    await s.press('Space'); const st = await s.step(2); await s.release('Space');
    assert.ok(st.vy < 0, `nhảy 3 khung sau khi rời mép phải được (coyote time), vy = ${st.vy}`);
  },
};

if (isMainModule(import.meta)) {
  const reportRoot = process.argv[2] || join(tmpdir(), 'coyote-harness-reports');
  const browser = await launchBrowser();
  try {
    for (const [variant, html] of Object.entries(EXAMPLES)) {
      for (const [name, fn] of Object.entries(SCENARIOS)) {
        const r = await runScenario({ html, seed: 1, browser }, fn, { name: `${variant}/${name}`, reportDir: join(reportRoot, `${variant}-${name}`) });
        console.log(`${r.status.toUpperCase().padEnd(8)} ${r.name.padEnd(16)} ${String(r.ms).padStart(5)} ms (mở ${r.openMs} ms), ${r.frames} khung, trace ${r.traceHash}${r.pass ? '' : `\n     ${r.error}\n     báo cáo: ${r.report}`}`);
      }
    }
  } finally { await browser.close(); }
}
