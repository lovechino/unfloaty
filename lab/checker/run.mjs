// The page checker's own score, and requests and scoring for the test with a model. Nothing here calls a model.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../compare/requests.mjs';
import { pool } from '../repair/grade.mjs';
import { ATTEMPTS, MAX_TOKENS, SENTENCE, scoreRepairs } from '../repair/run.mjs';

export const SCRIPT = join(ROOT, 'skills', 'uxvocab', 'scripts', 'check.mjs');
export const SIDES = ['without', 'hint', 'report'];
/** The second side: what one sentence can do in place of the checker. */
export const HINT = 'Look for text that is cut off, covered by something else or hard to read, on a phone as well as on a large screen.';

const node = args => new Promise(done => { const p = spawn(process.execPath, args); let out = '', err = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; }); p.on('close', code => done({ code, out, err })); });

/** Runs the shipped script on pages, as a user would. pages: { name: html }. Text or JSON for each name; the path on this computer is taken out. */
export async function runChecker(pages, { json = true, n = 3, script = SCRIPT } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'checker-'));
  try {
    return Object.fromEntries(await pool(Object.entries(pages).map(([name, html], i) => async () => {
      const file = join(dir, `p${i}.html`); writeFileSync(file, html);
      const r = await node([script, file, ...json ? ['--json'] : []]); if (r.code !== 0) throw new Error(`${name}: ${r.err}`);
      return [name, json ? JSON.parse(r.out) : r.out.replace(/file:\/\/\S+/, 'page.html').trim()];
    }), n));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** What the checker says is broken or hard to read. Its other signs are remarks about style, not faults. */
export const alarms = r => [...Object.keys(r.faults), ...Object.keys(r.found).filter(k => k === 'low-contrast-text')];
const RIGHT = { cut: ['text-cut-off', 'text-covered'], covered: ['text-cut-off', 'text-covered'], pale: ['low-contrast-text'] };

/** results: { '<case>': json, '<case> clean': json, '<decoy>': json }. A fault counts as found when the right alarm is there and the clean twin does not have it. */
export function scoreChecker(cases, decoys, results) {
  const get = k => { if (!results[k]) throw new Error(`No result for ${k}`); return results[k]; };
  const rows = cases.map(c => { const now = alarms(get(c.id)), twin = alarms(get(`${c.id} clean`)); return { id: c.id, kind: c.kind, found: RIGHT[c.kind].some(k => now.includes(k) && !twin.includes(k)), other: now.filter(k => !RIGHT[c.kind].includes(k)) }; });
  const quiet = [...cases.map(c => `${c.id} clean`), ...decoys.map(d => d.id)].map(id => ({ id, alarms: alarms(get(id)), remarks: Object.keys(get(id).found).filter(k => k !== 'low-contrast-text') }));
  return { rows, quiet };
}

export function formatChecker({ rows, quiet }) {
  const kinds = [['cut', 'Cut off'], ['covered', 'Covered'], ['pale', 'Hard to read']], n = l => `${l.filter(r => r.found).length} of ${l.length}`, wrong = quiet.filter(q => q.alarms.length), twins = quiet.filter(q => q.id.endsWith(' clean')), rest = quiet.filter(q => !q.id.endsWith(' clean')), bad = l => `${l.filter(q => q.alarms.length).length} of ${l.length}`;
  return ['# What the page checker finds', '', `**${n(rows)} hidden faults found. False alarm on ${bad(quiet)} clean pages.**`, '', '| Fault | Found |', '|---|---|', ...kinds.map(([k, name]) => `| ${name} | ${n(rows.filter(r => r.kind === k))} |`), '',
    '| Clean pages | With a false alarm |', '|---|---|', `| The same pages without the fault | ${bad(twins)} |`, `| Pages that only look suspicious | ${bad(rest)} |`, '',
    `Missed: ${rows.filter(r => !r.found).map(r => r.id).join(', ') || 'none'}.`, `False alarms: ${wrong.map(q => `${q.id} (${q.alarms.join(', ')})`).join(', ') || 'none'}.`, `Clean pages with a remark about style: ${quiet.filter(q => q.remarks.length).length} of ${quiet.length}.`, ''].join('\n');
}

const TASK = `You check existing web pages and fix what is wrong with them. Nobody has told you what is wrong; there may be something a visitor cannot read.
Return the complete page as one HTML file inside a single \`\`\`html code block, and nothing else inside that block.
You cannot ask questions, run commands or open files here. Where something is open, decide.
No network is available: no external fonts, images, scripts or styles.
Fix only real faults. ${SENTENCE}`;

/** ids look like card-floor-1.report. The three sides differ only in what is added: nothing, one sentence, or what the checker printed. */
export function checkerRequests(cases, reports, { model, attempts = ATTEMPTS }) {
  return cases.flatMap(c => Array.from({ length: attempts }, (_, i) => SIDES.map(side => {
    if (side === 'report' && !reports[c.id]) throw new Error(`No report for ${c.id}`);
    return { custom_id: `${c.id}-${i + 1}.${side}`, params: { model, max_tokens: MAX_TOKENS, output_config: { effort: 'medium' }, system: [{ type: 'text', text: TASK + (side === 'hint' ? `\n${HINT}` : '') }],
      messages: [{ role: 'user', content: `Please check this page and fix what is wrong with it.\n\n\`\`\`html\n${c.page}\`\`\`${side === 'report' ? `\n\nA script opened the page in a browser and printed this:\n\n${reports[c.id]}` : ''}` }] } };
  }))).flat();
}

/** Two questions in a fixed order: does the report beat nothing, and only if so, does it also beat one sentence? Each needs a sign test over the pages under 5%. */
export function scoreModel(cases, grades, attempts = ATTEMPTS) {
  const list = cases.map(c => ({ ...c, term: c.kind })), pair = (a, b) => scoreRepairs(list, grades, attempts, [a, b]), first = pair('without', 'report'), hint = pair('without', 'hint'), second = pair('hint', 'report');
  return { first, hint, second, verdict: first.verdict !== 'better' ? first.verdict : { better: 'report', worse: 'hint', 'not shown': 'either' }[second.verdict] };
}

export function formatModel({ first, hint, second, verdict }) {
  const say = { report: 'The checker\'s report helps, and more than one sentence does.', either: 'The checker\'s report helps, but this run does not show that it does more than one sentence.', hint: 'The checker\'s report helps, but one sentence does more.', 'not shown': 'Not shown: this run does not prove that the checker\'s report helps.', worse: 'With the checker\'s report, results are worse.' }[verdict];
  const pc = n => `${n} of ${first.of} (${Math.round(n / first.of * 100)}%)`, sides = [first.total.without, hint.total.with, first.total.with], line = (name, s) => `| ${name} | ${s.better} | ${s.worse} | ${s.same} | ${(s.p * 100).toFixed(1)}% |`;
  return ['# Does the checker help a model?', '', `**${say}**`, '', '| | Page only | One sentence | Checker\'s report |', '|---|---|---|---|', ...[['Fault gone, and the rest unchanged', 'pass'], ['Fault gone', 'fixed'], ['Rest unchanged', 'kept']].map(([n, k]) => `| ${n} | ${sides.map(s => pc(s[k])).join(' | ')} |`), '',
    '| Compared, page by page | Better | Worse | Same | Chance of luck |', '|---|---|---|---|---|', line('1. Report against page only', first), line('2. Report against one sentence', second), line('For information: one sentence against page only', hint), '', 'Rule: under 5%. Question 2 counts only when question 1 is a yes.', '',
    '| Page | Page only | One sentence | Report |', '|---|---|---|---|', ...first.rows.map((r, i) => `| ${r.id} (${r.term}) | ${r.without.pass} | ${hint.rows[i].with.pass} | ${r.with.pass} |`), ''].join('\n');
}
