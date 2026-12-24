// Chấm tầng 1 (code chạy được) và tầng 2 (test hành vi) bằng harness trình duyệt (lab/dataset/case-harness.mjs).
// Tầng 3 (rubric judge) là M4, chưa làm: cột results.rubric để trống.
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Grader thật. Code do model sinh chỉ chạy trong trình duyệt cô lập của harness (chặn mạng, ảo hoá thời gian).
 * `createHarness` truyền vào được để test thay bằng bản giả.
 */
export async function createHarnessGrader({ createHarness } = {}) {
  createHarness ??= (await import('../dataset/case-harness.mjs')).createCaseHarness;
  const harness = await createHarness({});
  return {
    async grade(c, html) {
      const dir = mkdtempSync(join(tmpdir(), 'coyote-eval-'));
      try {
        const gameFile = join(dir, 'game.html');
        writeFileSync(gameFile, html);
        const run = () => harness.runTest({ testFile: c.testFile, gameFile, caseJson: c.caseJson });
        // runTest chỉ ném lỗi khi harness hoặc trình duyệt hỏng, không phải khi game sai: chấm lại một lần trên trình duyệt mới.
        return summarize(await run().catch(run));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

/**
 * Từ kết quả runTest sang hai tầng:
 * - runs_ok = 0 khi có kịch bản crashed / contract / timeout (game không chạy được theo hợp đồng); ngược lại 1.
 * - tests_pass = 1 chỉ khi mọi kịch bản passed.
 */
export function summarize(r) {
  const bad = (r.scenarios ?? []).filter(s => ['crashed', 'contract', 'timeout'].includes(s.status));
  return {
    runs_ok: bad.length ? 0 : 1,
    tests_pass: r.pass ? 1 : 0,
    failures: (r.failures ?? []).map(f => ({ behavior: f.behavior, message: String(f.message ?? '').slice(0, 300) })),
    errors: (r.errors ?? []).map(e => String(e).slice(0, 300)),
  };
}
