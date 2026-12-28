#!/usr/bin/env node
// Repair test: does a skill help to fix an existing page? See README.md here.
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
import { CASES as FIRST } from './cases.mjs';
import { CASES as SECOND } from './cases-2.mjs';
import { CASES as FINAL } from './cases-3.mjs';
import { CASES as MOTION } from './cases-motion.mjs';
import { CASES as MOTION_FINAL } from './cases-motion-final.mjs';
import { gate, gradePage, pool } from './grade.mjs';
import { FINAL_SIDES, PILOT_SIDES, formatFinal, formatPilot, formatRepairs, repairRequests, scoreFinal, scorePilot, scoreRepairs } from './run.mjs';

const USAGE = 'Usage: npm run repair -- gate|build|score [--set 1|2|3|motion|motion-final]; gate [--only id,id] [--part 1/3]; build --out <run folder> [--run --max-usd <limit>]; score --out <run folder>';

export async function main(argv = process.argv.slice(2), env = process.env, print = console.log) {
  const { values: v, positionals: [cmd] } = parseArgs({ args: argv, allowPositionals: true, options: { out: { type: 'string' }, run: { type: 'boolean' }, 'max-usd': { type: 'string' }, only: { type: 'string' }, part: { type: 'string', default: '1/1' }, set: { type: 'string', default: '3' } } });
  const CASES = { 1: FIRST, 2: SECOND, 3: FINAL, motion: MOTION, 'motion-final': MOTION_FINAL }[v.set], atOnce = v.set.startsWith('motion') ? 5 : 10; // moving pages need smooth frames
  if (!CASES) throw new Error(USAGE);
  if (!['gate', 'build', 'score'].includes(cmd) || (cmd !== 'gate' && !v.out)) throw new Error(USAGE);
  const browse = async fn => { const b = await launchBrowser(); try { return await fn(b); } finally { await b.close(); } };

  if (cmd === 'gate') {
    const pick = v.only?.split(','), [part, parts] = v.part.split('/').map(Number), cases = CASES.filter((c, i) => pick ? pick.includes(c.id) : i % parts === part - 1);
    if (!cases.length) throw new Error(pick ? `Unknown case: ${v.only}` : USAGE);
    const all = await browse(b => gate(b, cases, atOnce)), wrong = all.filter(r => !r.ok);
    print(`${all.length - wrong.length} of ${all.length} pages judged as they should be.${wrong.map(r => `\n- ${r.id}, ${r.name}: ${r.problem ?? 'counted as repaired'}${r.changed.length ? `; ${r.changed.join('; ')}` : ''}`).join('')}`);
    if (wrong.length) process.exitCode = 1;
    return;
  }
  const dir = resolve(v.out); mkdirSync(dir, { recursive: true });
  const { model, baseUrl, dataCollection } = getConfig(env).openrouter, final = ['3', 'motion-final'].includes(v.set), pilot = v.set === 'motion', requests = await repairRequests(CASES, { model, ...final && { sides: FINAL_SIDES }, ...pilot && { sides: PILOT_SIDES }, ...v.set === 'motion-final' && { skill: 'uxmotion' } });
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
  const grades = Object.fromEntries(await browse(b => pool(jobs.map(j => () => j(b)), atOnce)));
  const text = pilot ? formatPilot(scorePilot(CASES, grades)) : final ? formatFinal(scoreFinal(CASES, grades)) : formatRepairs(scoreRepairs(CASES, grades));
  writeFileSync(join(dir, 'grades.json'), JSON.stringify(grades, null, 1)); writeFileSync(join(dir, 'score.md'), text); print(text);
}

if (isMainModule(import.meta)) {
  assertNodeVersion(); loadDotEnv();
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
