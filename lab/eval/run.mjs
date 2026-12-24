// Một vòng A/B: dựng request cho hai biến thể × mọi case × N lần, gửi một Message Batch, lưu kết quả vào SQLite
// ngay khi batch xong, chấm tầng 1–2 bằng harness, rồi trả số liệu cho báo cáo.
// Mọi phụ thuộc bên ngoài (client batch, grader, sleep) truyền vào, để test chạy bằng dữ liệu giả.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { buildParams, promptVersion, systemText, assertVariant, GEN_PARAMS } from './prompts.mjs';
import { waitForBatch, API_VERSION } from './batch.mjs';
import { extractResult } from './extract.mjs';
import { costFromUsage, estimateUpperBound } from './cost.mjs';

export const DEFAULT_ATTEMPTS = 3;
export const DEFAULT_MAX_USD = 50; // trần mỗi vòng A/B (PLAN §7 mục 2)

const customId = (runId, caseIdx, attempt) => `${runId}-${caseIdx}-${attempt}`;

function ensurePrompt(db, variant, version, blocks, pack) {
  const v = assertVariant(variant);
  const body = JSON.stringify({ system: systemText(variant, blocks, pack), request_field: v.request, per_case: v.perCase ? 'xem lab/eval/prompts.mjs' : null });
  db.prepare("INSERT OR IGNORE INTO prompts (id, version, body, notes, status) VALUES (?, ?, ?, ?, 'draft')")
    .run(`gen-${variant}`, version, body, `biến thể ${variant}: ${v.describe}`);
  return `gen-${variant}`;
}

const promptHash = p => createHash('sha256').update(JSON.stringify([p.system, p.messages])).digest('hex').slice(0, 12);

/**
 * Dựng toàn bộ request; trả kèm ánh xạ custom_id → {run, case, attempt, meta}.
 * Hai biến thể xen kẽ nhau (đổi bên đi trước theo case và lần thử), để giờ chạy hay provider không lệch về một bên.
 * meta.prompt_hash cho báo cáo biết case nào hai biến thể gửi prompt giống hệt nhau.
 */
export function buildRequests({ runs, cases, attempts, blocks, pack, model, genParams = GEN_PARAMS }) {
  const requests = [];
  const index = new Map();
  const built = cases.map(c => runs.map(run => {
    const { params, meta } = buildParams(run.variant, c, { blocks, pack, model, genParams });
    return { run, params, meta: { ...meta, prompt_hash: promptHash(params) } };
  }));
  for (let a = 1; a <= attempts; a++) {
    cases.forEach((c, ci) => {
      const pair = (ci + a) % 2 ? built[ci] : [...built[ci]].reverse();
      for (const { run, params, meta } of pair) {
        const id = customId(run.id, ci, a);
        requests.push({ custom_id: id, params });
        index.set(id, { run, c, attempt: a, meta });
      }
    });
  }
  return { requests, index };
}

/**
 * Chạy (hoặc tiếp tục) một vòng A/B.
 * - resumeBatchId: tiếp tục batch đã gửi (runner bị ngắt giữa chừng); dòng results đã có thì bỏ qua.
 * - provider / price / providerParams / formatRequest: nơi gọi model (mặc định Batch API của Anthropic); xem openrouter.mjs.
 * - dryRunFile: chỉ ghi request ra JSONL, không gọi API, không tạo run.
 */
export async function runAB({
  db, cases, variants: [va, vb], attempts = DEFAULT_ATTEMPTS, model, blocks, pack, client, grader,
  datasetVersion, split, resumeBatchId = null, dryRunFile = null, maxUsd = DEFAULT_MAX_USD,
  genParams = GEN_PARAMS, waitOptions = {}, log = () => {},
  provider = 'anthropic', price = null, providerParams = {}, formatRequest = r => r,
}) {
  if (va === vb) throw new Error('Hai biến thể A/B phải khác nhau');
  if (!cases.length) throw new Error('Không có case nào để chạy');
  let runs;
  if (resumeBatchId) {
    runs = db.prepare('SELECT id, prompt_id, model, params FROM runs WHERE batch_id = ? ORDER BY id').all(resumeBatchId)
      .map(r => ({ id: Number(r.id), model: r.model, variant: JSON.parse(r.params).variant, params: JSON.parse(r.params) }));
    if (runs.length !== 2) throw new Error(`Không tìm thấy đúng 2 run cho batch ${resumeBatchId}`);
    const sentVia = runs[0].params.provider ?? 'anthropic';
    if (sentVia !== provider || runs[0].model !== model) throw new Error(`Batch ${resumeBatchId} chạy bằng ${runs[0].model} (${sentVia}), không phải ${model} (${provider}); đặt lại đúng model để tiếp tục`);
    const want = runs[0].params.cases.map(x => `${x.id}@${x.version}`).join(',');
    if (cases.map(c => `${c.id}@${c.version}`).join(',') !== want) throw new Error('Dataset khác lúc gửi batch (danh sách case hoặc phiên bản đã đổi); không tiếp tục được');
    for (const r of runs) if (r.params.pack && JSON.stringify(r.params.pack) !== JSON.stringify(pack.hashes)) throw new Error('Pack (glossary hoặc lookup) đã đổi từ lúc gửi batch; không tiếp tục được, hãy chạy vòng mới');
    attempts = runs[0].params.attempts;
  } else {
    runs = [va, vb].map(variant => ({ id: 0, variant, version: promptVersion(variant, blocks, pack) }));
  }

  // Dry run: id giả (A = 1, B = 2) chỉ để custom_id hợp lệ; không ghi DB.
  if (dryRunFile) {
    const fake = runs.map((r, i) => ({ ...r, id: i + 1 }));
    const { requests } = buildRequests({ runs: fake, cases, attempts, blocks, pack, model, genParams });
    writeFileSync(dryRunFile, requests.map(r => JSON.stringify(formatRequest(r))).join('\n') + '\n');
    return { dryRun: true, file: dryRunFile, requests: requests.length, estimateUsd: estimateUpperBound(model, requests, { price, batch: provider === 'anthropic' }) };
  }

  if (!resumeBatchId) {
    const insert = db.prepare('INSERT INTO runs (prompt_id, prompt_version, dataset_version, split, model, agent, with_pack, params) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)');
    for (const r of runs) {
      const v = assertVariant(r.variant);
      const promptId = ensurePrompt(db, r.variant, r.version, blocks, pack);
      const params = {
        variant: r.variant, provider, ...(provider === 'anthropic' ? { api_version: API_VERSION } : providerParams), effort: genParams.effort, max_tokens: genParams.max_tokens,
        attempts, pack: v.needsPack ? pack.hashes : null, cases: cases.map(c => ({ id: c.id, version: c.version })),
      };
      r.id = Number(insert.run(promptId, r.version, datasetVersion, split, model, v.needsPack ? 1 : 0, JSON.stringify(params)).lastInsertRowid);
    }
  }

  const { requests, index } = buildRequests({ runs, cases, attempts, blocks, pack, model, genParams });
  let batchId = resumeBatchId;
  if (!batchId) {
    const est = estimateUpperBound(model, requests, { price, batch: provider === 'anthropic' });
    if (est !== null && est > maxUsd) throw new Error(`Ước tính cận trên $${est.toFixed(2)} vượt trần $${maxUsd} (đổi bằng --max-usd)`);
    log(`Gửi ${requests.length} request (cận trên ước tính $${est?.toFixed(2) ?? '?'})`);
    const created = await client.create(requests);
    batchId = created.id;
    const upd = db.prepare('UPDATE runs SET batch_id = ? WHERE id = ?');
    for (const r of runs) upd.run(batchId, r.id);
    log(`Batch ${batchId}`);
  }

  await waitForBatch(client, batchId, { ...waitOptions, onPoll: b => log(`batch ${batchId}: ${b.processing_status}`) });

  const exists = db.prepare('SELECT 1 FROM results WHERE run_id = ? AND case_id = ? AND case_version = ? AND attempt = ?');
  const insert = db.prepare(`INSERT OR IGNORE INTO results (run_id, case_id, case_version, attempt, output, runs_ok, tests_pass, cost_usd, latency_ms, meta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`);
  let stored = 0;
  // Client gọi từng request (OpenRouter) chỉ chạy phần chưa có kết quả; Batch API bỏ qua tham số này.
  const pending = requests.filter(({ custom_id }) => {
    const { run, c, attempt } = index.get(custom_id);
    return !exists.get(run.id, c.id, String(c.version), attempt);
  });
  for await (const line of client.results(batchId, pending)) {
    const entry = index.get(line.custom_id);
    if (!entry) { log(`bỏ qua custom_id lạ: ${line.custom_id}`); continue; }
    const { run, c, attempt, meta } = entry;
    if (exists.get(run.id, c.id, String(c.version), attempt)) continue;
    const x = extractResult(line);
    let runsOk = null, testsPass = null, graded = {};
    if (x.status === 'ok') {
      graded = await grader.grade(c, x.html);
      runsOk = graded.runs_ok; testsPass = graded.tests_pass;
    } else if (x.status === 'no_html_block' || x.status === 'truncated') {
      runsOk = 0; testsPass = 0; // output của model không dùng được: tính là fail của prompt
    } // refusal / errored / canceled / expired: không chấm, không vào mẫu số
    const m = { status: x.status, stop_reason: x.stop_reason, usage: x.usage, error: x.error, custom_id: line.custom_id,
      failures: graded.failures ?? [], errors: graded.errors ?? [],
      ...(line.result?.message?.provider ? { provider: line.result.message.provider, served_model: line.result.message.model } : {}), ...meta };
    insert.run(run.id, c.id, String(c.version), attempt, x.text, runsOk, testsPass, costFromUsage(model, x.usage), JSON.stringify(m));
    stored++;
  }
  db.prepare("UPDATE runs SET finished_at = datetime('now') WHERE id IN (?, ?)").run(runs[0].id, runs[1].id);
  log(`Lưu ${stored} kết quả mới`);
  return { batchId, runs };
}

/** Đọc lại kết quả của một run (để báo cáo, kể cả sau khi tiếp tục batch). */
export function loadRunResults(db, runId) {
  return db.prepare('SELECT case_id, case_version, attempt, runs_ok, tests_pass, cost_usd, meta FROM results WHERE run_id = ? ORDER BY case_id, attempt')
    .all(runId).map(r => ({ ...r, meta: r.meta ? JSON.parse(r.meta) : {} }));
}
