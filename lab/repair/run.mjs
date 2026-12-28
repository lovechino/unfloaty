// Requests and scoring for the repair test. Pure functions; nothing here calls a model.
import { buildPackFiles } from '../pack/build-pack.mjs';
import { ROOT, SIDES } from '../compare/requests.mjs';
import { signTest } from '../compare/score.mjs';

export const ATTEMPTS = 3;
export const MAX_TOKENS = 12000;
/** The third side of the final test: is the whole skill worth more than this? */
export const SENTENCE = 'Change only what was asked; leave everything else exactly as it is.';
export const FINAL_SIDES = ['without', 'sentence', 'with'];
/** A pilot runs before a skill exists: is there anything left for it to do? */
export const PILOT_SIDES = ['without', 'sentence'];

export const TASK = `You repair existing web pages. The user gives you a page and says what bothers them.
Return the complete repaired page as one HTML file inside a single \`\`\`html code block, and nothing else inside that block.
You cannot ask questions, run commands or open files here. Where something is open, decide.
No network is available: no external fonts, images, scripts or styles.
Keep the ids and the script with id "server" as they are. New visible text is in the language of the page.`;

/** What an agent could open in a skill: the main file, the references and the code. Not the scripts and their data, because it cannot run them here. */
const READ = ['SKILL.md', 'references/INDEX.md', 'references/slop-signs.md', 'references/clarify.md', /^references\/terms\/[^/]+\.md$/, /^assets\/code\//];
/** The files of one skill, released or still a draft, in the order of READ. */
export function skillTexts(name, root = ROOT) {
  const { files, drafts } = buildPackFiles(root), base = `skills/${name}/`, from = Object.keys(files).some(f => f.startsWith(base)) ? files : drafts;
  const mine = Object.keys(from).filter(f => f.startsWith(base)).map(f => f.slice(base.length)).sort(); if (!mine.includes('SKILL.md')) throw new Error(`Unknown skill: ${name}`);
  return READ.flatMap(r => mine.filter(f => typeof r === 'string' ? f === r : r.test(f))).map(file => ({ file, text: from[base + file].replace(/\r\n/g, '\n').trim() }));
}
/** The skill as an agent could read it. It cannot open files here, so it gets every term, not only the ones the lookup finds. */
const skillBlock = (name, root) => `\n\nThe skill below is installed. Follow it as far as you can here; you cannot run its scripts.\n<skill>\n${skillTexts(name, root).map(f => `<file path="${f.file}">\n${f.text}\n</file>`).join('\n')}\n</skill>`;

/** ids look like island-news-1.with. The sides of an attempt differ only in what is added to the task: nothing, one sentence, or the skill. */
export async function repairRequests(cases, { model, attempts = ATTEMPTS, root = ROOT, sides = SIDES, skill = 'uxvocab' }) {
  const extra = { without: '', sentence: `\n${SENTENCE}`, with: sides.includes('with') ? skillBlock(skill, root) : '' };
  return cases.flatMap(c => Array.from({ length: attempts }, (_, i) => sides.map(side => ({ custom_id: `${c.id}-${i + 1}.${side}`, params: {
    model, max_tokens: MAX_TOKENS, output_config: { effort: 'medium' },
    system: [{ type: 'text', text: TASK + extra[side] }],
    messages: [{ role: 'user', content: `${c.complaint}\n\n\`\`\`html\n${c.page}\`\`\`` }],
  } })))).flat();
}

/**
 * grades: { '<case>-<attempt>.<side>': { fixed, kept, pass } }. An attempt passes when the problem is gone and the rest is as it was.
 * A case goes to the side with more passes. The skill helps when a sign test over the cases gives p < 5%.
 */
export function scoreRepairs(cases, grades, attempts = ATTEMPTS, [first, second] = SIDES) {
  const rows = cases.map(c => {
    const count = (side, key) => Array.from({ length: attempts }, (_, i) => grades[`${c.id}-${i + 1}.${side}`]).reduce((n, g) => { if (!g) throw new Error(`No grade for ${c.id} ${side}`); return n + (g[key] ? 1 : 0); }, 0);
    const of = side => ({ pass: count(side, 'pass'), fixed: count(side, 'fixed'), kept: count(side, 'kept') });
    return { id: c.id, term: c.term, without: of(first), with: of(second) };
  });
  const better = rows.filter(r => r.with.pass > r.without.pass).length, worse = rows.filter(r => r.with.pass < r.without.pass).length;
  const p = signTest(better, worse), of = cases.length * attempts;
  const sum = side => Object.fromEntries(['pass', 'fixed', 'kept'].map(k => [k, rows.reduce((n, r) => n + r[side][k], 0)]));
  const total = { without: sum('without'), with: sum('with') };
  return { rows, better, worse, same: rows.length - better - worse, p, of, total, verdict: p < 0.05 ? (better > worse ? 'better' : 'worse') : 'not shown', tooEasy: total.without.pass >= of * 0.85 };
}

export function formatRepairs(s) {
  const say = { better: 'With the skill, repairs are better.', worse: 'With the skill, repairs are worse.', 'not shown': 'Not shown: this run does not prove that the skill makes repairs better or worse.' }[s.verdict];
  const pc = n => `${n} of ${s.of} (${Math.round(n / s.of * 100)}%)`;
  return ['# Repair test', '', `**${say}**`, '', '| | Without | With skill |', '|---|---|---|',
    ...[['Repaired, and the rest unchanged', 'pass'], ['Problem gone', 'fixed'], ['Rest unchanged', 'kept']].map(([n, k]) => `| ${n} | ${pc(s.total.without[k])} | ${pc(s.total.with[k])} |`), '',
    `Cases: ${s.better} better with the skill, ${s.worse} worse, ${s.same} the same. Chance of a split this uneven if the skill made no difference: ${(s.p * 100).toFixed(1)}%. Rule: under 5%.`,
    ...(s.tooEasy ? ['', 'The model already repairs most pages without the skill, so there was little room to do better.'] : []),
    '', '| Case | Without | With |', '|---|---|---|', ...s.rows.map(r => `| ${r.id} (${r.term}) | ${r.without.pass} | ${r.with.pass} |`), ''].join('\n');
}

/**
 * The final test asks two questions, in this order, both fixed before the run:
 * 1. Does the skill beat no skill? 2. Only if it does: does it also beat one sentence? Each needs a sign test over the cases under 5%.
 * Asking the second only after a yes to the first keeps the chance of a false yes at 5% without a correction. The third comparison is for information.
 */
export function scoreFinal(cases, grades, attempts = ATTEMPTS) {
  const pair = (a, b) => scoreRepairs(cases, grades, attempts, [a, b]);
  const skill = pair('without', 'with'), sentence = pair('without', 'sentence'), extra = pair('sentence', 'with');
  const verdict = skill.verdict !== 'better' ? skill.verdict : extra.verdict === 'better' ? 'skill' : extra.verdict === 'worse' ? 'sentence' : 'either';
  return { skill, sentence, extra, verdict };
}

export function formatFinal({ skill, sentence, extra, verdict }) {
  const say = {
    skill: 'The skill makes repairs better, and more so than one sentence does.',
    either: 'The skill makes repairs better, but this run does not show that it does more than one sentence.',
    sentence: 'The skill makes repairs better, but one sentence does more.',
    'not shown': 'Not shown: this run does not prove that the skill makes repairs better or worse.', worse: 'With the skill, repairs are worse.',
  }[verdict];
  const of = skill.of, pc = n => `${n} of ${of} (${Math.round(n / of * 100)}%)`, sides = [skill.total.without, sentence.total.with, skill.total.with];
  const line = (name, s) => `| ${name} | ${s.better} | ${s.worse} | ${s.same} | ${(s.p * 100).toFixed(1)}% |`;
  return ['# Final repair test', '', `**${say}**`, '', '| | Without | One sentence | With skill |', '|---|---|---|---|',
    ...[['Repaired, and the rest unchanged', 'pass'], ['Problem gone', 'fixed'], ['Rest unchanged', 'kept']].map(([n, k]) => `| ${n} | ${sides.map(s => pc(s[k])).join(' | ')} |`), '',
    '| Compared, case by case | Better | Worse | Same | Chance of luck |', '|---|---|---|---|---|', line('1. Skill against nothing', skill), line('2. Skill against one sentence', extra), line('For information: one sentence against nothing', sentence), '',
    'Rule: under 5%. Question 2 counts only when question 1 is a yes.', ...(skill.tooEasy ? ['', 'The model already repairs most pages without help, so there was little room to do better.'] : []),
    '', '| Case | Without | One sentence | With |', '|---|---|---|---|', ...skill.rows.map((r, i) => `| ${r.id} (${r.term}) | ${r.without.pass} | ${sentence.rows[i].with.pass} | ${r.with.pass} |`), ''].join('\n');
}

/**
 * Pilot, rule fixed before the run. Only the side with the sentence decides, because a skill has to do more than one sentence.
 * It passes 85% or more overall: too little room, no skill. Otherwise a topic is worth a place in the skill when at least a third of its attempts fail.
 */
export function scorePilot(cases, grades, attempts = ATTEMPTS) {
  const { rows, total, of } = scoreRepairs(cases, grades, attempts, PILOT_SIDES);
  const topics = [...new Set(cases.map(c => c.term))].map(term => {
    const mine = rows.filter(r => r.term === term), n = mine.length * attempts, sum = (side, k) => mine.reduce((a, r) => a + r[side][k], 0);
    return { term, of: n, without: sum('without', 'pass'), sentence: sum('with', 'pass'), fixed: sum('with', 'fixed'), keep: (n - sum('with', 'pass')) * 3 >= n };
  });
  return { rows, topics, of, total: { without: total.without, sentence: total.with }, room: total.with.pass < of * 0.85 };
}

export function formatPilot({ rows, topics, of, total, room }) {
  const pc = n => `${n} of ${of} (${Math.round(n / of * 100)}%)`;
  return ['# Pilot', '', `**${room ? 'There is room for a skill.' : 'Too little room: one sentence is nearly enough. Do not write this skill.'}**`, '', '| | Without | One sentence |', '|---|---|---|',
    ...[['Repaired, and the rest unchanged', 'pass'], ['Problem gone', 'fixed'], ['Rest unchanged', 'kept']].map(([n, k]) => `| ${n} | ${pc(total.without[k])} | ${pc(total.sentence[k])} |`), '',
    'A topic is worth a place in the skill when at least a third of the attempts with the sentence fail.', '',
    '| Topic | Without | One sentence | Problem gone, one sentence | Worth a place |', '|---|---|---|---|---|', ...topics.map(t => `| ${t.term} | ${t.without} of ${t.of} | ${t.sentence} of ${t.of} | ${t.fixed} of ${t.of} | ${room && t.keep ? 'yes' : 'no'} |`), '',
    '| Page | Without | One sentence |', '|---|---|---|', ...rows.map(r => `| ${r.id} (${r.term}) | ${r.without.pass} | ${r.with.pass} |`), ''].join('\n');
}
