// Cổng mutation: test.mjs phải PASS ổn định trên reference/game.html và FAIL trên mọi mutants/*.html,
// đúng ở hành vi mà mutant khai báo làm sai (`breaks` trong mutants/mutants.json).
// Starter (starter/game.html, "bản chưa sửa") chạy như một mutant đặc biệt: test phải FAIL (status failed,
// không crashed/contract/timeout) ở ít nhất một hành vi không đánh dấu `boundary` trong spec.behaviors.
// Kết quả: `starter_fails` (boolean) và `starter` (chi tiết).
// Cổng này cần trình duyệt nên không tự chạy game: nó gọi một `harness` được truyền vào.
// Harness thật: lab/harness/, nối qua createCaseHarness() trong case-harness.mjs.
//
//   npm run dataset:mutation -- --split sample|dev | --dir <dataset> [--case <id>] [--version <N>] [--report <thư mục>] [--json]
//
// Lệnh chỉ in kết quả, không tự ghi review.json (việc của arbiter). Kết quả kèm thông điệp fail của từng hành vi
// (đã lọc và cắt còn MESSAGE_MAX ký tự): failures / pageErrors / error của reference, starter, mutant.
//
// Giao diện harness (tối thiểu):
//   harness.runTest({ caseDir, testFile, gameFile, caseJson })
//     → Promise<{ pass: boolean, failures?: Array<string | { behavior?: string, message: string }>, errors?: string[] }>
// - testFile, gameFile: đường dẫn tuyệt đối.
// - failures: assertion fail. Quy ước test.mjs: thông điệp assertion bắt đầu bằng id hành vi ("B3: ...");
//   harness có thể trả sẵn `behavior`. Gate tự tách id từ chuỗi nếu thiếu.
// - errors: lỗi JS của trang, vi phạm hợp đồng game, game crash. Có errors thì lần chạy đó không dùng được
//   làm bằng chứng: reference coi như fail, mutant coi như không hợp lệ (không tính là bị giết).
// - Ném lỗi khi không chạy được (trình duyệt hỏng, test.mjs lỗi cú pháp...).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { loadDotEnv } from '../core/config.mjs';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { redact } from '../harness/report.mjs';

export const DEFAULT_REFERENCE_RUNS = 3;
/** Độ dài tối đa của một thông điệp fail trong kết quả cổng (ký tự). */
export const MESSAGE_MAX = 300;

/** Id hành vi của một failure: trường `behavior`, hoặc tiền tố "B<n>:" của thông điệp. */
export function failureBehavior(f) {
  if (f && typeof f === 'object') return f.behavior ?? failureBehavior(f.message);
  return String(f ?? '').match(/^\s*(B[0-9]+)\b/)?.[1] ?? null;
}
const failureText = f => (f && typeof f === 'object' ? f.message : String(f));

/**
 * Thông điệp gọn để in: lọc đường dẫn người dùng và chuỗi giống token (redact của harness), gộp khoảng trắng
 * (assert.deepEqual in nhiều dòng), cắt còn MESSAGE_MAX ký tự. Chỉ dùng cho thông điệp assertion/lỗi, không cho dữ liệu game.
 */
export function clipMessage(text, max = MESSAGE_MAX) {
  const s = redact(String(text ?? '')).replace(/\s+/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
/** Thông điệp từng hành vi fail của một lần chạy: [{ behavior, message }]. */
const failureDetails = r => (r.failures ?? []).map(f => ({ behavior: failureBehavior(f), message: clipMessage(failureText(f)) }));

/**
 * Chạy cổng mutation cho một thư mục phiên bản case (<case_id>/v<N>).
 * Trả về `{ status: 'pass' | 'fail' | 'skipped', reasons: string[], reference: { runs, passes }, mutants: [{ name, outcome, ... }],
 * starter_fails: boolean, starter: { outcome, failedBehaviors, coreFailures, ... } }`.
 * starter.outcome ∈
 * - 'fails' (đạt): test fail ở ít nhất một hành vi không phải hành vi biên, trang không lỗi;
 * - 'passes': test pass trên starter (test không đòi cơ chế mà case yêu cầu, hoặc starter đã có sẵn cơ chế);
 * - 'boundary-only': test chỉ fail ở hành vi biên;
 * - 'invalid': trang starter crash / vi phạm hợp đồng / timeout (starter hỏng);
 * - 'error': harness ném lỗi.
 * Mutant: outcome ∈
 * outcome ∈
 * - 'killed': test fail ở một hành vi trong `breaks`, trang không có lỗi;
 * - 'survived': test vẫn pass (test quá lỏng);
 * - 'wrong-reason': test fail nhưng không ở hành vi nào trong `breaks`;
 * - 'invalid': trang có lỗi JS / crash / vi phạm hợp đồng (mutant hỏng, không chứng minh được gì);
 * - 'error': harness ném lỗi.
 * Chỉ 'killed' là đạt.
 */
export async function runMutationGate(caseDir, harness, { referenceRuns = DEFAULT_REFERENCE_RUNS } = {}) {
  const caseJson = JSON.parse(readFileSync(join(caseDir, 'case.json'), 'utf8'));
  if (caseJson.kind === 'clarify') return { status: 'skipped', reasons: ['case clarify không có reference/mutant'], reference: null, mutants: [] };
  if (!harness || typeof harness.runTest !== 'function') throw new TypeError('runMutationGate cần harness có hàm runTest()');
  if (!(Number.isInteger(referenceRuns) && referenceRuns >= 1)) throw new RangeError('referenceRuns phải là số nguyên ≥ 1');

  const reasons = [];
  const testFile = join(caseDir, 'test.mjs');
  const refFile = join(caseDir, 'reference', 'game.html');
  const mutantsDir = join(caseDir, 'mutants');
  const mutantNames = existsSync(mutantsDir) ? readdirSync(mutantsDir).filter(f => f.endsWith('.html')).sort().map(f => f.slice(0, -5)) : [];
  let descriptions = null;
  if (!existsSync(testFile)) reasons.push('thiếu test.mjs');
  if (!existsSync(refFile)) reasons.push('thiếu reference/game.html');
  const starterFile = caseJson.starter ? join(caseDir, caseJson.starter) : null;
  if (!starterFile) reasons.push('thiếu starter: case implement phải có case.json.starter = "starter/game.html"');
  else if (!existsSync(starterFile)) reasons.push(`thiếu file starter ${caseJson.starter}`);
  if (!mutantNames.length) reasons.push('không có mutant nào trong mutants/');
  else if (!existsSync(join(mutantsDir, 'mutants.json'))) reasons.push('thiếu mutants/mutants.json (cần `breaks` để biết mutant phải bị bắt ở hành vi nào)');
  else descriptions = JSON.parse(readFileSync(join(mutantsDir, 'mutants.json'), 'utf8'));
  if (reasons.length) return { status: 'fail', reasons, reference: null, mutants: [] };

  const run = async gameFile => {
    try {
      const r = await harness.runTest({ caseDir, testFile, gameFile, caseJson });
      return { pass: r?.pass === true, failures: r?.failures ?? [], errors: r?.errors ?? [], scenarios: r?.scenarios };
    } catch (e) {
      return { thrown: String(e?.message ?? e) };
    }
  };

  // Reference: chạy nhiều lần để bắt test chập chờn; mọi lần phải pass và trang không lỗi.
  const refRuns = [];
  for (let i = 0; i < referenceRuns; i++) refRuns.push(await run(refFile));
  const refOk = r => !r.thrown && r.pass && !r.errors.length;
  const passes = refRuns.filter(refOk).length;
  if (passes < referenceRuns) {
    const bad = refRuns.find(r => !refOk(r));
    const why = bad.thrown ? `harness lỗi (${clipMessage(bad.thrown)})` : bad.errors.length ? `trang lỗi (${bad.errors.map(e => clipMessage(e)).join('; ')})` : `test FAIL (${failureDetails(bad).map(f => f.message).join('; ') || 'không có chi tiết'})`;
    reasons.push(passes > 0 ? `reference: chập chờn, pass ${passes}/${referenceRuns} lần; lần lỗi: ${why}` : `reference: ${why}`);
  }

  const mutants = [];
  for (const name of mutantNames) {
    const breaks = descriptions?.[name]?.breaks ?? [];
    const r = await run(join(mutantsDir, `${name}.html`));
    let outcome;
    if (r.thrown) outcome = 'error';
    else if (r.errors.length) outcome = 'invalid';
    else if (r.pass) outcome = 'survived';
    else outcome = r.failures.some(f => breaks.includes(failureBehavior(f))) ? 'killed' : 'wrong-reason';
    const failedBehaviors = r.failures ? [...new Set(r.failures.map(failureBehavior).filter(Boolean))] : [];
    mutants.push({
      name, outcome, breaks, failedBehaviors,
      ...(r.scenarios ? { scenarios: Object.fromEntries(r.scenarios.map(x => [x.behavior, x.status])) } : {}),
      ...runDetail(r),
    });
    if (outcome === 'survived') reasons.push(`mutant ${name}: test vẫn PASS (test không phân biệt được bản sai)`);
    if (outcome === 'wrong-reason') reasons.push(`mutant ${name}: test fail ở ${failedBehaviors.join(', ') || 'assertion không gắn id hành vi'}, không ở hành vi khai báo (${breaks.join(', ') || 'không có breaks'})`);
    if (outcome === 'invalid') reasons.push(`mutant ${name}: trang lỗi (${r.errors.map(e => clipMessage(e)).join('; ')}), mutant không hợp lệ, không tính là bị giết`);
    if (outcome === 'error') reasons.push(`mutant ${name}: harness lỗi (${clipMessage(r.thrown)}), không tính là bị giết`);
  }
  // Starter = bản chưa sửa: phải fail ở một hành vi cốt lõi (không boundary), và fail vì sai hành vi chứ không vì hỏng.
  const boundary = new Set((caseJson.spec?.behaviors ?? []).filter(b => b?.boundary === true).map(b => b.id));
  const sr = await run(starterFile);
  const starterFailed = sr.failures ? [...new Set(sr.failures.map(failureBehavior).filter(Boolean))] : [];
  const coreFailures = starterFailed.filter(b => !boundary.has(b));
  const starterOutcome = sr.thrown ? 'error' : sr.errors.length ? 'invalid' : sr.pass ? 'passes' : coreFailures.length ? 'fails' : 'boundary-only';
  const starter = {
    file: caseJson.starter, outcome: starterOutcome, failedBehaviors: starterFailed, coreFailures,
    ...(sr.scenarios ? { scenarios: Object.fromEntries(sr.scenarios.map(x => [x.behavior, x.status])) } : {}),
    ...runDetail(sr),
  };
  if (starterOutcome === 'passes') reasons.push('starter: test vẫn PASS trên starter (bản chưa sửa), test không đòi cơ chế mà case yêu cầu');
  if (starterOutcome === 'boundary-only') reasons.push(`starter: test chỉ fail ở hành vi biên (${starterFailed.join(', ')}); cần fail ở ít nhất một hành vi cốt lõi`);
  if (starterOutcome === 'invalid') reasons.push(`starter: trang lỗi (${sr.errors.map(e => clipMessage(e)).join('; ')}); starter phải chạy được và fail vì sai hành vi (status failed), không crashed`);
  if (starterOutcome === 'error') reasons.push(`starter: harness lỗi (${clipMessage(sr.thrown)})`);

  const summarize = r => (r.scenarios ? Object.fromEntries(r.scenarios.map(x => [x.behavior, x.status])) : undefined);
  // Lần chạy reference không đạt: thông điệp từng hành vi fail (cắt gọn), để biết vì sao mà không cần mở báo cáo.
  const failedRuns = refRuns.map((r, i) => (refOk(r) ? null : { run: i + 1, ...runDetail(r) })).filter(Boolean);
  return { status: reasons.length ? 'fail' : 'pass', reasons, reference: { runs: referenceRuns, passes, scenarios: refRuns.map(summarize).filter(Boolean), ...(failedRuns.length ? { failedRuns } : {}) }, mutants, starter_fails: starterOutcome === 'fails', starter };
}

/**
 * Chi tiết fail của một lần chạy, đã cắt gọn (clipMessage): `failures` [{ behavior, message }] cho hành vi fail vì assertion,
 * `pageErrors` cho kịch bản crashed/contract/timeout, `error` khi harness ném lỗi. Trường rỗng thì bỏ.
 */
function runDetail(r) {
  const failures = r.thrown ? [] : failureDetails(r);
  return {
    ...(failures.length ? { failures } : {}),
    ...(r.errors?.length ? { pageErrors: r.errors.map(e => clipMessage(e)) } : {}),
    ...(r.thrown ? { error: clipMessage(r.thrown) } : {}),
  };
}

/** Bản in thường của kết quả `dataset:mutation`: mỗi case một khối, kèm thông điệp từng hành vi fail. */
export function formatResults(results) {
  const lines = [];
  const details = (d, indent = '    ') => {
    // Quy ước: thông điệp assertion bắt đầu bằng id hành vi; chưa có thì thêm vào.
    for (const f of d.failures ?? []) lines.push(`${indent}${f.behavior && !f.message.startsWith(f.behavior) ? `${f.behavior}: ` : f.behavior ? '' : '?: '}${f.message}`);
    for (const e of d.pageErrors ?? []) lines.push(`${indent}lỗi trang: ${e}`);
    if (d.error) lines.push(`${indent}harness lỗi: ${d.error}`);
  };
  for (const [key, r] of Object.entries(results)) {
    lines.push(`${r.status.toUpperCase().padEnd(7)} ${key}`);
    if (r.reference) {
      lines.push(`  reference: pass ${r.reference.passes}/${r.reference.runs}`);
      for (const fr of r.reference.failedRuns ?? []) { lines.push(`    lần ${fr.run}:`); details(fr, '      '); }
    }
    if (r.starter) {
      lines.push(`  starter: ${r.starter.outcome}${r.starter.failedBehaviors.length ? ` (fail ở ${r.starter.failedBehaviors.join(', ')}; cốt lõi: ${r.starter.coreFailures.join(', ') || 'không'})` : ''}; starter_fails = ${r.starter_fails}`);
      details(r.starter);
    }
    for (const m of r.mutants) {
      lines.push(`  mutant ${m.name}: ${m.outcome}${m.failedBehaviors.length ? ` (fail ở ${m.failedBehaviors.join(', ')}; breaks ${m.breaks.join(', ')})` : ''}`);
      details(m);
    }
    for (const x of r.reasons) lines.push(`  - ${x}`);
  }
  return lines.join('\n');
}

if (isMainModule(import.meta)) {
  assertNodeVersion();
  loadDotEnv();
  const { resolveDatasetDir, isTestSetPath } = await import('./check.mjs');
  const { createCaseHarness } = await import('./case-harness.mjs');
  const { launchBrowser, harnessAvailability } = await import('../harness/index.mjs');
  let browser = null;
  try {
    const { values } = parseArgs({ options: { dir: { type: 'string' }, split: { type: 'string' }, case: { type: 'string' }, version: { type: 'string' }, report: { type: 'string' }, json: { type: 'boolean' } } });
    const dir = resolveDatasetDir(values);
    if (isTestSetPath(dir)) throw new Error('Từ chối: test set khoá.');
    const avail = harnessAvailability();
    if (!avail.ok) throw new Error(`Không chạy được harness: ${avail.reason}`);
    const targets = [];
    for (const id of (values.case ? [values.case] : readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory())).sort()) {
      const versions = readdirSync(join(dir, id)).filter(v => /^v[1-9][0-9]*$/.test(v)).sort((a, b) => a.slice(1) - b.slice(1));
      const picked = values.version ? versions.filter(v => v === `v${values.version}`) : versions.slice(-1); // mặc định: bản mới nhất
      for (const v of picked) targets.push(`${id}/${v}`);
    }
    browser = await launchBrowser();
    const harness = await createCaseHarness({ browser, reportDir: values.report ?? null });
    const results = {};
    for (const key of targets) results[key] = await runMutationGate(join(dir, ...key.split('/')), harness);
    console.log(values.json ? JSON.stringify(results, null, 2) : formatResults(results));
    process.exitCode = Object.values(results).some(r => r.status === 'fail') ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}
