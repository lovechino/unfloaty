#!/usr/bin/env node
// CLI một vòng A/B (PLAN M3):
//   npm run eval -- --a A --b D --split dev [--attempts 3] [--max-usd 50] [--out report.md]
//   npm run eval -- --a A --b D --split sample --include-pending --dry-run out.jsonl   (không gọi API, chỉ ghi request)
//   npm run eval -- --a A --b D --split dev --resume msgbatch_...                      (tiếp tục batch đã gửi)
//   npm run eval -- --a A --b D --split dev --provider openrouter                       (OPENROUTER_* trong .env)
// Biến thể hiện có: T, A, C, D. Không chạy trên test set.
import { parseArgs } from 'node:util';
import { writeFileSync } from 'node:fs';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { getConfig, loadDotEnv } from '../core/config.mjs';
import { resolveDatasetDir } from '../dataset/check.mjs';
import { loadEvalCases } from './dataset.mjs';
import { loadContractBlocks, loadPack, assertVariant } from './prompts.mjs';
import { createBatchClient } from './batch.mjs';
import { createOpenRouterClient, toChatBody, DEFAULT_CONCURRENCY } from './openrouter.mjs';
import { createHarnessGrader } from './grade.mjs';
import { runAB, loadRunResults, DEFAULT_ATTEMPTS, DEFAULT_MAX_USD } from './run.mjs';
import { analyze, formatReport } from './report.mjs';

export async function main(argv = process.argv.slice(2), env = process.env) {
  const { values } = parseArgs({ args: argv, options: {
    a: { type: 'string' }, b: { type: 'string' }, split: { type: 'string' }, dir: { type: 'string' },
    attempts: { type: 'string' }, 'max-usd': { type: 'string' }, 'dry-run': { type: 'string' }, resume: { type: 'string' },
    'include-pending': { type: 'boolean' }, db: { type: 'string' }, out: { type: 'string' },
    provider: { type: 'string' }, concurrency: { type: 'string' },
  } });
  if (!values.a || !values.b) throw new Error('Cần --a <biến thể> --b <biến thể> (T, A, C, D)');
  assertVariant(values.a);
  assertVariant(values.b);
  const cfg = getConfig(env);
  const dir = resolveDatasetDir({ dir: values.dir, split: values.split }, cfg);
  const { cases, skipped } = loadEvalCases(dir, { statuses: values['include-pending'] ? ['accepted', 'pending'] : ['accepted'] });
  const attempts = values.attempts ? Number(values.attempts) : DEFAULT_ATTEMPTS;
  if (!(Number.isInteger(attempts) && attempts >= 1 && attempts <= 10)) throw new Error('--attempts phải là số nguyên 1–10');
  const maxUsd = values['max-usd'] ? Number(values['max-usd']) : DEFAULT_MAX_USD;
  const provider = values.provider ?? cfg.evalProvider;
  if (!['anthropic', 'openrouter'].includes(provider)) throw new Error('--provider phải là anthropic hoặc openrouter');
  const viaOpenRouter = provider === 'openrouter';
  if (values.concurrency && !viaOpenRouter) throw new Error('--concurrency chỉ dùng với --provider openrouter');
  const concurrency = values.concurrency ? Number(values.concurrency) : DEFAULT_CONCURRENCY;
  if (!(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 10)) throw new Error('--concurrency phải là số nguyên 1–10');
  if (viaOpenRouter && !cfg.openrouter.model) throw new Error('Thiếu OPENROUTER_MODEL (id model trên openrouter.ai/models). Xem .env.example');
  const model = viaOpenRouter ? cfg.openrouter.model : (cfg.genModel ?? 'claude-sonnet-5-5');
  const blocks = loadContractBlocks();
  const pack = [values.a, values.b].some(v => assertVariant(v).needsPack) ? await loadPack() : null;
  const common = {
    cases, variants: [values.a, values.b], attempts, model, blocks, pack, maxUsd,
    datasetVersion: values.dir ? 'dir' : values.split, split: values.split ?? 'dev', provider,
    ...(viaOpenRouter ? {
      providerParams: { base_url: cfg.openrouter.baseUrl, data_collection: cfg.openrouter.dataCollection },
      formatRequest: r => ({ custom_id: r.custom_id, body: toChatBody(r.params, cfg.openrouter) }),
    } : {}),
  };

  if (values['dry-run']) {
    const r = await runAB({ ...common, db: null, dryRunFile: values['dry-run'] });
    console.log(`Đã ghi ${r.requests} request vào ${r.file}. Cận trên ước tính: $${r.estimateUsd?.toFixed(2) ?? '?'}. ${skipped.length} case bỏ qua.`);
    return;
  }
  const { openDb } = await import('../core/db.mjs');
  const dbPath = values.db ?? cfg.dbPath;
  if (!dbPath) throw new Error('Thiếu COYOTE_LAB_DATA (DB nằm ở repo private) hoặc --db <file>');
  const db = openDb(dbPath);
  try {
    const client = viaOpenRouter
      ? createOpenRouterClient({ apiKey: env.OPENROUTER_API_KEY, baseUrl: cfg.openrouter.baseUrl, dataCollection: cfg.openrouter.dataCollection, concurrency })
      : createBatchClient({ apiKey: env.ANTHROPIC_API_KEY });
    const price = viaOpenRouter && !values.resume ? await client.price(model) : null;
    const grader = await createHarnessGrader();
    const { batchId, runs } = await runAB({ ...common, db, client, grader, price, resumeBatchId: values.resume ?? null, log: m => console.error(m) });
    const analysis = analyze({ rowsA: loadRunResults(db, runs[0].id), rowsB: loadRunResults(db, runs[1].id), cases });
    const text = formatReport({ variants: [values.a, values.b], model: viaOpenRouter ? `${model} (OpenRouter)` : model, batchId, analysis, skipped });
    if (values.out) writeFileSync(values.out, text);
    console.log(text);
  } finally {
    db.close();
  }
}

if (isMainModule(import.meta)) {
  assertNodeVersion();
  loadDotEnv();
  main().catch(e => { console.error(e.message); process.exit(1); });
}
