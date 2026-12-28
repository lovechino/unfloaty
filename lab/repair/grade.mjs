// Grades one repaired page: is the problem gone, and is the rest as it was?
import { Missing, look, openPage, sideEffects } from './page.mjs';

const before = new Map(); // how each page looks as given, measured once

export async function gradePage(browser, c, html) {
  const open = [], openOne = async (o = {}) => { const t = await openPage(browser, html, { ...o, api: c.api?.real }); open.push(t); return t; };
  try {
    const rest = async h => { const t = await openPage(browser, h, { api: c.api?.real }); open.push(t); await t.sleep(c.settle ?? 400); return t.eval(look); };
    if (!before.has(c.page)) before.set(c.page, await rest(c.page));
    const check = c.check(openOne).catch(e => { if (!(e instanceof Missing) && e.code !== 'page') throw e; return e.message.split('\n')[0]; });
    const [problem, after] = await Promise.all([check, rest(html)]);
    const changed = sideEffects(before.get(c.page), after, c.allow, c.strict, c.shade);
    return { fixed: !problem, kept: !changed.length, pass: !problem && !changed.length, problem, changed };
  } finally { await Promise.all(open.map(t => t.close())); }
}

/** Runs jobs a few at a time in one browser. */
export async function pool(jobs, n = 10) { const out = Array(jobs.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const k = i++; out[k] = await jobs[k](); } })); return out; }

/** Before a case may count: the page as given fails, every good repair passes, every bad one fails to repair, and an overdone one repairs but does not leave the rest alone. */
export async function gate(browser, cases, n = 10) {
  const jobs = cases.flatMap(c => [['as given', c.page, false], ['good', c.good(c.page), true], ...Object.entries(c.also ?? {}).map(([k, f]) => [k, f(c.page), true]), ...Object.entries(c.bad).map(([k, f]) => [k, f(c.page), false]), ...Object.entries(c.overdone ?? {}).map(([k, f]) => [k, f(c.good(c.page)), 'overdone'])].map(([name, html, want]) => async () => {
    const g = await gradePage(browser, c, html); return { id: c.id, name, ok: want === 'overdone' ? g.fixed && !g.kept : want ? g.pass : !g.fixed, ...g };
  }));
  return pool(jobs, n);
}
