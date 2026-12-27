#!/usr/bin/env node
// Test of uxvocab's page checker: what does it find, and does that help a model? See README.md here.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { getConfig, loadDotEnv } from '../core/config.mjs';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { estimateUpperBound } from '../eval/cost.mjs';
import { createOpenRouterClient } from '../eval/openrouter.mjs';
import { runRequests, saveBuild } from '../compare/cli.mjs';
import { failedFile, outputFile } from '../compare/sheet.mjs';
import { launchBrowser } from '../harness/index.mjs';
import { gate, gradePage, pool } from '../repair/grade.mjs';
import * as first from './cases.mjs';
import * as second from './cases-2.mjs';
import { checkerRequests, formatChecker, formatModel, runChecker, scoreChecker, scoreModel } from './run.mjs';

const USAGE = 'Usage: npm run checker -- gate|measure|build|score [--set 1|2]; gate [--part 1/3]; measure [--script <another check.mjs>] [--min <faults it must find, with no false alarm>]; build --out <run folder> [--run --max-usd <limit>]; score --out <run folder>';

export async function main(argv = process.argv.slice(2), env = process.env, print = console.log) {
  const { values: v, positionals: [cmd] } = parseArgs({ args: argv, allowPositionals: true, options: { out: { type: 'string' }, run: { type: 'boolean' }, 'max-usd': { type: 'string' }, part: { type: 'string', default: '1/1' }, script: { type: 'string' }, min: { type: 'string' }, set: { type: 'string', default: '2' } } });
  const { CASES, DECOYS } = { 1: first, 2: second }[v.set] ?? {}; if (!CASES) throw new Error(USAGE);
  if (!['gate', 'measure', 'build', 'score'].includes(cmd) || (['build', 'score'].includes(cmd) && !v.out)) throw new Error(USAGE);
  const browse = async fn => { const b = await launchBrowser(); try { return await fn(b); } finally { await b.close(); } };

  if (cmd === 'gate') {
    const [k, of] = v.part.split('/').map(Number); if (!(k >= 1 && k <= of)) throw new Error(USAGE);
    const all = await browse(b => gate(b, CASES.filter((_, i) => i % of === k - 1), 6)), wrong = all.filter(r => !r.ok);
    print(`${all.length - wrong.length} of ${all.length} pages judged as they should be.${wrong.map(r => `\n- ${r.id}, ${r.name}: ${r.problem ?? 'counted as repaired'}${r.changed.length ? `; ${r.changed.join('; ')}` : ''}`).join('')}`);
    if (wrong.length) process.exitCode = 1;
    return;
  }
  if (cmd === 'measure') {
    const results = await runChecker(Object.fromEntries([...CASES.flatMap(c => [[c.id, c.page], [`${c.id} clean`, c.clean]]), ...DECOYS.map(d => [d.id, d.page])]), v.script ? { script: resolve(v.script) } : {});
    if (v.out) { mkdirSync(resolve(v.out), { recursive: true }); writeFileSync(join(resolve(v.out), 'checker.json'), JSON.stringify(results, null, 1)); }
    const score = scoreChecker(CASES, DECOYS, results);
    if (v.min && (score.rows.filter(r => r.found).length < Number(v.min) || score.quiet.some(q => q.alarms.length))) process.exitCode = 1;
    return print(formatChecker(score));
  }
  const dir = resolve(v.out), saved = join(dir, 'reports.json'); mkdirSync(dir, { recursive: true });
  if (!existsSync(saved)) { if (cmd === 'score') throw new Error(`Nothing was built in ${dir}`); writeFileSync(saved, JSON.stringify(await runChecker(Object.fromEntries(CASES.map(c => [c.id, c.page])), { json: false }), null, 1)); }
  const { model, baseUrl, dataCollection } = getConfig(env).openrouter, requests = checkerRequests(CASES, JSON.parse(readFileSync(saved, 'utf8')), { model });
  if (cmd === 'build') {
    if (!v.run) {
      writeFileSync(join(dir, 'build-requests.jsonl'), requests.map(r => JSON.stringify(r)).join('\n') + '\n');
      let most = 'unknown (the price list could not be read)';
      try { most = `$${(Math.ceil(estimateUpperBound(null, requests, { price: await createOpenRouterClient({ apiKey: 'price-only', baseUrl }).price(model), batch: false }) * 100) / 100).toFixed(2)}`; } catch {}
      return print(`Dry run: ${requests.length} requests for ${model} written to ${dir}. Nothing was sent. Most it could cost: ${most}. Add --run --max-usd <limit> to send them.`);
    }
    const maxUsd = Number(v['max-usd']); if (!(maxUsd > 0)) throw new Error('--run needs --max-usd <limit>');
    const client = createOpenRouterClient({ apiKey: env.OPENROUTER_API_KEY, baseUrl, dataCollection });
    const r = await runRequests({ name: 'build', requests, dir, client, price: await client.price(model), maxUsd, log: m => console.error(m), onResult: (id, x) => saveBuild(dir, id, x) });
    return print(`${r.sent} sent, ${r.failed} failed (run the same command again to retry). Spent in this folder: $${r.cost.toFixed(3)}.`);
  }
  const jobs = requests.map(({ custom_id: id }) => async b => {
    const [name, side] = id.split('.'), c = CASES.find(x => name.replace(/-\d+$/, '') === x.id), file = outputFile(dir, name, side);
    if (!existsSync(file)) { if (existsSync(failedFile(dir, name, side))) return [id, { fixed: false, kept: false, pass: false, problem: 'no page in the answer', changed: [] }]; throw new Error(`Not generated yet: ${id}`); }
    return [id, await gradePage(b, c, readFileSync(file, 'utf8'))];
  });
  const grades = Object.fromEntries(await browse(b => pool(jobs.map(j => () => j(b)), 6))), text = formatModel(scoreModel(CASES, grades));
  writeFileSync(join(dir, 'grades.json'), JSON.stringify(grades, null, 1)); writeFileSync(join(dir, 'score.md'), text); print(text);
}

if (isMainModule(import.meta)) {
  assertNodeVersion(); loadDotEnv();
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
