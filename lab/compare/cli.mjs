#!/usr/bin/env node
// Before/after comparison and skill selection. See README.md in this folder. Nothing is paid for unless --run is given.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { getConfig, loadDotEnv } from '../core/config.mjs';
import { costFromUsage, estimateUpperBound } from '../eval/cost.mjs';
import { extractResult } from '../eval/extract.mjs';
import { createOpenRouterClient } from '../eval/openrouter.mjs';
import { loadPhaser } from '../harness/phaser.mjs';
import { SIDES, buildRequests, loadPrompts, parseChoice, routingRequests, sha12 } from './requests.mjs';
import { failedFile, outputFile, pairStates, writeSheet } from './sheet.mjs';
import { formatRouting, formatScore, scoreBuilds, scoreRouting } from './score.mjs';

const lines = f => existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const json = f => JSON.parse(readFileSync(f, 'utf8'));

/** Sends what has no saved result yet. Every result is saved as it arrives, so an interrupted run continues where it stopped. */
export async function runRequests({ name, requests, dir, client, price, maxUsd, onResult, log = () => {} }) {
  const file = join(dir, `${name}.jsonl`), lock = join(dir, `${name}.version`), version = sha12(JSON.stringify(requests));
  if (existsSync(lock) && readFileSync(lock, 'utf8') !== version) throw new Error(`${dir} was made with other prompts, skills or model. Mixing them would spoil the comparison: use a new folder.`);
  const done = new Set(lines(file).map(r => r.id)), todo = requests.filter(r => !done.has(r.custom_id));
  const spent = lines(file).reduce((n, r) => n + (r.cost ?? 0), 0), most = estimateUpperBound(null, todo, { price, batch: false });
  if (spent + most > maxUsd) throw new Error(`Could cost up to $${(spent + most).toFixed(2)}, over the limit of $${maxUsd}. Nothing was sent.`);
  writeFileSync(lock, version);
  let failed = 0;
  for await (const r of client.results(name, todo)) {
    const x = extractResult(r);
    if (x.status === 'errored') { failed++; log(`${r.custom_id}: ${x.error}`); continue; } // not the model's answer: ask again next time
    onResult(r.custom_id, x);
    appendFileSync(file, JSON.stringify({ id: r.custom_id, status: x.status, usage: x.usage, cost: costFromUsage(null, x.usage), text: x.html ? undefined : x.text }) + '\n');
    log(`${r.custom_id}: ${x.status}`);
  }
  return { sent: todo.length, failed, cost: lines(file).reduce((n, r) => n + (r.cost ?? 0), 0) };
}

export function saveBuild(dir, id, x) {
  const [name, side] = id.split('.');
  mkdirSync(join(dir, 'outputs'), { recursive: true });
  if (x.html) writeFileSync(outputFile(dir, name, side), x.html); else writeFileSync(failedFile(dir, name, side), x.status);
}

/** What a script can measure: signs of generic design on pages, and whether games start and run. */
export async function measure(dir, builds, browsers = 2) {
  const { checkPage } = await import('../pack/check.mjs');
  const { openGame } = await import('../harness/index.mjs');
  const facts = {}, jobs = builds.flatMap(b => SIDES.map(side => ({ b, side }))).filter(j => existsSync(outputFile(dir, j.b.id, j.side)));
  const one = async ({ b, side }) => {
    const file = outputFile(dir, b.id, side); let v;
    try {
      if (b.kind === 'page') { const n = Object.keys((await checkPage(file)).found).length; v = `${n} design sign${n === 1 ? '' : 's'}`; } else {
        const g = await openGame({ html: readFileSync(file, 'utf8'), strict: false });
        try { await g.step(120); const c = await g.crashes(); v = c.length ? 'script error' : 'runs'; } finally { await g.close(); }
      }
    } catch (e) { v = b.kind === 'game' && e.code === 'crashed' ? 'script error' : 'could not be measured'; }
    (facts[b.id] ??= {})[side] = v;
  };
  await Promise.all(Array.from({ length: browsers }, async () => { while (jobs.length) await one(jobs.shift()); }));
  return Object.fromEntries(builds.filter(b => facts[b.id]).map(b => [b.id, facts[b.id]]));
}

export async function main(argv = process.argv.slice(2), env = process.env, print = console.log) {
  const { values: v, positionals: [cmd] } = parseArgs({ args: argv, allowPositionals: true, options: { out: { type: 'string' }, run: { type: 'boolean' }, 'max-usd': { type: 'string' }, answers: { type: 'string' }, only: { type: 'string' }, set: { type: 'string', default: '1' } } });
  if (!['build', 'sheet', 'score', 'routing'].includes(cmd) || !v.out) throw new Error('Usage: npm run compare -- <build|sheet|score|routing> --out <run folder> [--run] [--max-usd 1] [--answers answers.json] [--only id,id] [--set 1|2]');
  const dir = resolve(v.out), all = loadPrompts(v.set), cfg = getConfig(env);
  if (cmd === 'routing' && !all.routing) throw new Error('Only prompt set 1 has skill-selection questions.');
  const pick = v.only?.split(',');
  const unknown = pick?.filter(id => !all.builds.some(b => b.id === id)); if (unknown?.length) throw new Error(`Unknown prompt: ${unknown.join(', ')}`);
  const prompts = { ...all, builds: pick ? all.builds.filter(b => pick.includes(b.id)) : all.builds };
  mkdirSync(dir, { recursive: true });

  if (cmd === 'build' || cmd === 'routing') {
    const maxUsd = Number(v['max-usd'] ?? 1); if (!(maxUsd > 0)) throw new Error('--max-usd must be a positive number');
    const { model, baseUrl, dataCollection } = cfg.openrouter;
    const requests = await (cmd === 'build' ? buildRequests : routingRequests)(prompts, { model });
    if (!v.run) {
      writeFileSync(join(dir, `${cmd}-requests.jsonl`), requests.map(r => JSON.stringify(r)).join('\n') + '\n');
      let most = 'unknown (the price list could not be read)';
      try { most = `$${estimateUpperBound(null, requests, { price: await createOpenRouterClient({ apiKey: 'price-only', baseUrl }).price(model), batch: false }).toFixed(2)}`; } catch {}
      return print(`Dry run: ${requests.length} requests for ${model} written to ${dir}. Nothing was sent. Most it could cost: ${most}. Add --run to send them (limit $${maxUsd}).`);
    }
    const client = createOpenRouterClient({ apiKey: env.OPENROUTER_API_KEY, baseUrl, dataCollection });
    const choices = {};
    const r = await runRequests({ name: cmd, requests, dir, client, price: await client.price(model), maxUsd, log: m => console.error(m), onResult: (id, x) => { if (cmd === 'build') saveBuild(dir, id, x); } });
    print(`${r.sent} sent, ${r.failed} failed (run the same command again to retry). Spent in this folder: $${r.cost.toFixed(3)}.`);
    if (cmd === 'routing') {
      for (const l of lines(join(dir, 'routing.jsonl'))) choices[l.id] = parseChoice(l.text);
      const text = formatRouting(all.routing, scoreRouting(all.routing, choices), { usedToTune: all.used_to_tune });
      writeFileSync(join(dir, 'routing.md'), text); print(text);
    }
  } else if (cmd === 'sheet') {
    const s = writeSheet(dir, prompts.builds, { phaser: loadPhaser().toString('utf8') });
    print(`${s.pairs} pairs ready: open ${s.file}${s.forfeits.length ? `\nNot shown, one side has no usable result: ${s.forfeits.map(f => f.id).join(', ')}` : ''}${s.bothFailed.length ? `\nLeft out, neither side worked: ${s.bothFailed.join(', ')}` : ''}`);
  } else {
    if (!v.answers) throw new Error('score needs --answers <answers.json> (the "Save answers" button on the sheet)');
    const { forfeits } = pairStates(dir, prompts.builds), s = scoreBuilds(json(join(dir, 'key.json')), json(resolve(v.answers)), forfeits);
    const text = formatScore(s, s.verdict === 'incomplete' ? null : await measure(dir, prompts.builds));
    writeFileSync(join(dir, 'score.md'), text); print(text);
  }
}

if (isMainModule(import.meta)) {
  assertNodeVersion(); loadDotEnv();
  main().catch(e => { console.error(e.message); process.exit(1); });
}
