// Nối cổng mutation (mutation.mjs) với harness trình duyệt thật (lab/harness/).
//
// Hợp đồng test.mjs (docs/case-format.md):
//   export const scenarios = {
//     async B1(s, { spec, assert, openAt }) { ... },   // khoá = id hành vi trong case.json.spec.behaviors
//     // openAt({ frameMs }): phiên phụ của cùng game ở tốc độ khung khác (test delta-time), tự đóng khi kịch bản xong
//     ...
//   };
// Mỗi kịch bản chạy bằng runScenario trên một phiên game mới (BrowserContext mới), nên các hành vi độc lập với nhau
// và "fail ở hành vi nào" đọc thẳng từ tên kịch bản.
//
// Ánh xạ status của harness (lab/harness/README.md) sang kết quả cho runMutationGate:
//   passed   → không ghi gì;
//   failed   → failures: [{ behavior, message }]  (chỉ trạng thái này có thể giết mutant);
//   crashed / contract / timeout → errors: lần chạy không dùng làm bằng chứng (mutant không hợp lệ, reference fail);
//   error    → ném lỗi (lỗi của harness hoặc trình duyệt, không phải của game) → outcome 'error'.
//
// Lưu ý an toàn: test.mjs là code Node do test-writer viết, chạy với quyền của tiến trình (như mọi code trong repo).
// Code game (reference, mutant, output của model) chỉ chạy trong trình duyệt cô lập của harness.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const BEHAVIOR_RE = /^B[0-9]+$/;

/** Nạp `scenarios` từ test.mjs và kiểm khoá khớp spec.behaviors. */
export async function loadScenarios(testFile, caseJson) {
  // Thêm mtime vào URL để chạy lại sau khi sửa file trong cùng tiến trình không dùng bản cache cũ.
  const mod = await import(`${pathToFileURL(testFile).href}?v=${statSync(testFile).mtimeMs}`);
  const scenarios = mod.scenarios;
  if (!scenarios || typeof scenarios !== 'object') throw new Error(`test.mjs: thiếu "export const scenarios = { B1: async (s, ctx) => ... }"`);
  const behaviorIds = new Set((caseJson.spec?.behaviors ?? []).map(b => b.id));
  const entries = Object.entries(scenarios);
  if (!entries.length) throw new Error(`test.mjs: scenarios rỗng`);
  for (const [id, fn] of entries) {
    if (!BEHAVIOR_RE.test(id) || !behaviorIds.has(id)) throw new Error(`test.mjs: kịch bản "${id}" không phải id hành vi trong spec.behaviors`);
    if (typeof fn !== 'function') throw new Error(`test.mjs: kịch bản "${id}" không phải hàm`);
  }
  return entries;
}

/**
 * Tạo harness cho runMutationGate.
 * - harness: module lab/harness/index.mjs (truyền vào để test thay được); mặc định import thật.
 * - browser: trình duyệt dùng chung (launchBrowser()); không truyền thì mỗi kịch bản tự mở/đóng (chậm hơn).
 * - reportDir: nơi ghi báo cáo khi kịch bản không pass (harness từ chối ghi vào repo, trừ .cache/).
 */
export async function createCaseHarness({ harness, browser = null, reportDir = null, seed = 1 } = {}) {
  harness ??= await import('../harness/index.mjs');
  let runCount = 0;
  return {
    async runTest({ testFile, gameFile, caseJson }) {
      const scenarios = await loadScenarios(testFile, caseJson);
      const html = readFileSync(gameFile, 'utf8');
      const tag = `${++runCount}-${gameFile.replaceAll('\\', '/').split('/').slice(-2).join('-').replace(/\.html$/, '')}`;
      const failures = [];
      const errors = [];
      const scenarioResults = [];
      for (const [id, fn] of scenarios) {
        // openAt: phiên phụ của cùng game ở tốc độ khung khác (test delta-time), do harness quản lý và đóng.
        const r = await harness.runScenario({ html, seed, browser }, (s, helpers = {}) => fn(s, { spec: caseJson.spec, assert, openAt: helpers.openAt }), {
          name: id,
          reportDir: reportDir ? join(reportDir, tag, id) : null,
        });
        scenarioResults.push({ behavior: id, status: r.status, error: r.error, frames: r.frames, report: r.report });
        if (r.status === 'passed') continue;
        if (r.status === 'failed') failures.push({ behavior: id, message: r.error });
        else if (r.status === 'error') throw new Error(`${id}: harness lỗi (${r.error})`);
        else errors.push(`${id}: ${r.status} (${r.error})`);
      }
      return { pass: !failures.length && !errors.length, failures, errors, scenarios: scenarioResults };
    },
  };
}
