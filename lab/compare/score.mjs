// Turns blind answers into a result. The reader's pick decides; everything a script measured is only listed next to it.
/** Two-sided exact sign test: how likely a split at least this uneven is when both sides are equally good. */
export function signTest(a, b) {
  const n = a + b, k = Math.max(a, b);
  if (!n) return 1;
  let term = 0.5 ** n, tail = 0;
  for (let i = 0; i <= n; i++) { if (i >= k) tail += term; term = term * (n - i) / (i + 1); }
  return Math.min(1, 2 * tail);
}

export function scoreBuilds(key, answers, forfeits = []) {
  const rows = Object.entries(key).map(([n, k]) => {
    const pick = answers[n]?.pick ?? null;
    if (pick !== null && !['left', 'right', 'same'].includes(pick)) throw new Error(`${n}: unknown answer "${pick}"`);
    return { id: k.id, kind: k.kind, result: pick === null ? 'unanswered' : pick === 'same' ? 'same' : k[pick], why: answers[n]?.why || null };
  });
  for (const f of forfeits) rows.push({ id: f.id, kind: f.kind, result: f.winner, why: 'the other side produced no usable page' });
  const count = list => Object.fromEntries(['with', 'without', 'same', 'unanswered'].map(r => [r, list.filter(x => x.result === r).length]));
  const total = count(rows), kinds = Object.fromEntries(['game', 'page'].map(k => [k, count(rows.filter(r => r.kind === k))]));
  const p = signTest(total.with, total.without);
  const verdict = total.unanswered ? 'incomplete'
    : p < 0.05 && total.without > total.with ? 'worse'
    : p < 0.05 && Object.values(kinds).every(k => k.with >= k.without) ? 'better' : 'not shown';
  return { rows, total, kinds, p, verdict };
}

const VERDICT = {
  incomplete: 'Not finished: some pairs have no answer yet.',
  better: 'Better with the skills, by the rule set before the run.',
  worse: 'WORSE with the skills, by the rule set before the run.',
  'not shown': 'Not shown: this run does not prove that the skills make results better or worse.',
};
export function formatScore(s, facts = null) {
  const line = (name, c) => `| ${name} | ${c.with} | ${c.without} | ${c.same} |`;
  const out = [`# Before/after comparison`, '', `**${VERDICT[s.verdict]}**`, '', '## Is the result better?', '', '| | With skill better | Without better | Same |', '|---|---|---|---|', line('Games', s.kinds.game), line('Pages', s.kinds.page), line('All', s.total), '',
    `Chance of a split this uneven if the skills made no difference: ${(s.p * 100).toFixed(1)}%. Rule: "better" needs under 5% and neither games nor pages doing worse.`, ''];
  const why = s.rows.filter(r => r.why);
  if (why.length) out.push('Reasons:', '', ...why.map(r => `- ${r.id} (${r.result === 'same' ? 'same' : `${r.result} skill`}): ${r.why.replace(/\s+/g, ' ')}`), '');
  if (facts) {
    out.push('## Was the skill followed, and does it run?', '', 'Measured by script. It explains the result above and never overrules it.', '', '| | Without | With |', '|---|---|---|', ...Object.entries(facts).map(([id, f]) => `| ${id} | ${f.without ?? '-'} | ${f.with ?? '-'} |`), '');
  }
  return out.join('\n');
}

/** Misses, wrong skill and unwanted loads are different problems, so they are counted apart. */
export function scoreRouting(prompts, choices) {
  const c = { right: [], missed: [], wrong: [], extra: [], unwanted: [], unusable: [], pending: [] };
  const ours = ['unfloaty', 'uxvocab'];
  for (const r of prompts) {
    if (!(r.id in choices)) { c.pending.push(r.id); continue; }
    if (choices[r.id] === null) { c.unusable.push(r.id); continue; }
    const got = choices[r.id].filter(x => ours.includes(x));
    if (r.expect === 'none') c[got.length ? 'unwanted' : 'right'].push(r.id);
    else if (!got.length) c.missed.push(r.id);
    else if (!got.includes(r.expect)) c.wrong.push(r.id);
    else c[got.length > 1 ? 'extra' : 'right'].push(r.id);
  }
  return c;
}
export function formatRouting(prompts, c, { usedToTune = false } = {}) {
  const say = { right: 'Right choice', missed: 'Skill not loaded when it should be', wrong: 'Wrong one of the two skills', extra: 'Right skill plus the other one', unwanted: 'Loaded when not wanted', unusable: 'Reply could not be read', pending: 'Not run yet' };
  const byId = new Map(prompts.map(p => [p.id, p.prompt]));
  return ['# Skill selection', '', usedToTune ? 'These prompts have already shaped the skills: read this as a regression check, not as a clean measurement.' : 'Fresh prompts: the skills were not changed because of them.', '',
    'One model choosing from short descriptions. A real app may show skills differently.', '',
    ...Object.entries(c).filter(([k, v]) => k === 'right' || v.length).flatMap(([k, v]) => [`- ${say[k]}: ${v.length} of ${prompts.length}`, ...(k === 'right' ? [] : v.map(id => `    - ${byId.get(id)}`))]), ''].join('\n');
}
