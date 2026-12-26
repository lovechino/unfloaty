// Báo cáo một vòng A/B dạng markdown: kết luận, khoảng tin cậy, số case tốt lên / tệ đi, theo nhóm,
// và 2–3 case minh hoạ cho mỗi chiều (PLAN M3 "Hoàn thành khi"). Không in output thô của model.
import { perCaseRates, pairedBootstrap, byGroup, verdict } from './stats.mjs';

const pct = x => (x === null || x === undefined ? '–' : `${x.toFixed(1)}`);
const clip = (s, n = 160) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const STATUSES = ['ok', 'no_html_block', 'truncated', 'refusal', 'errored', 'canceled', 'expired'];

export function analyze({ rowsA, rowsB, cases, bootstrap = {} }) {
  const info = new Map(cases.map(c => [`${c.id}@${c.version}`, c]));
  const withGroups = rows => rows.map(r => ({ ...r, groups: info.get(`${r.case_id}@${r.case_version}`)?.term_ids ?? [] }));
  const ra = perCaseRates(withGroups(rowsA));
  const rb = perCaseRates(withGroups(rowsB));
  const boot = pairedBootstrap(ra, rb, bootstrap);
  const groups = byGroup(ra, rb);
  // Case mà hai biến thể gửi prompt giống hệt nhau: chênh lệch ở đó chỉ là nhiễu. Run cũ không có prompt_hash thì bỏ qua phần này.
  const hashes = rows => new Map(rows.filter(r => r.meta?.prompt_hash).map(r => [`${r.case_id}@${r.case_version}`, r.meta.prompt_hash]));
  const ha = hashes(rowsA), hb = hashes(rowsB);
  const subset = f => pairedBootstrap(new Map([...ra].filter(([k]) => ha.has(k) && hb.has(k) && f(ha.get(k) === hb.get(k)))), rb, bootstrap);
  const byPrompt = { same: subset(eq => eq), different: subset(eq => !eq) };
  const sum = (rows, f) => rows.reduce((s, r) => s + (f(r) ?? 0), 0);
  const share = (num, den) => (den ? (num / den) * 100 : null);
  const side = (rows, rates) => {
    const graded = rows.filter(r => r.runs_ok !== null);
    return {
      rate: rates.size ? share([...rates.values()].reduce((s, e) => s + e.rate, 0), rates.size) : null,
      runsOk: share(graded.filter(r => r.runs_ok === 1).length, graded.length),
      consistent: share([...rates.values()].filter(e => e.consistent).length, rates.size),
      status: Object.fromEntries(STATUSES.map(s => [s, rows.filter(r => r.meta?.status === s).length])),
      costUsd: sum(rows, r => r.cost_usd),
      cacheRead: sum(rows, r => r.meta?.usage?.cache_read_input_tokens),
    };
  };
  const failedBehaviors = (rows, key) => [...new Set(rows
    .filter(r => `${r.case_id}@${r.case_version}` === key)
    .flatMap(r => (r.meta?.failures ?? []).map(f => f.behavior)))];
  const examples = dir => boot.keys
    .map(k => ({ k, a: ra.get(k), b: rb.get(k) }))
    .filter(x => (dir > 0 ? x.b.rate > x.a.rate : x.b.rate < x.a.rate))
    .sort((x, y) => dir * ((y.b.rate - y.a.rate) - (x.b.rate - x.a.rate)) || x.k.localeCompare(y.k))
    .slice(0, 3)
    .map(x => ({
      key: x.k, prompt: info.get(x.k)?.prompt_vague ?? '', a: x.a.rate * 100, b: x.b.rate * 100,
      failsA: failedBehaviors(rowsA, x.k), failsB: failedBehaviors(rowsB, x.k),
    }));
  return { boot, byPrompt, groups, verdict: verdict(boot, groups), a: side(rowsA, ra), b: side(rowsB, rb), better: examples(1), worse: examples(-1) };
}

export function formatReport({ variants: [va, vb], model, batchId, analysis: x, skipped = [], hidePrompts = false }) {
  const L = [];
  const v = x.verdict;
  const head = { win: `${vb} thắng ${va}`, flat: `${vb} không hơn ${va} có ý nghĩa`, not_yet: `${vb} chưa đạt điều kiện thắng`, no_data: 'không đủ dữ liệu' }[v.status];
  L.push(`# Eval A/B: ${va} → ${vb}`, '', `**Kết luận:** ${head}. ${v.reasons.join('; ')}.`, '');
  L.push(`Model ${model}, batch ${batchId ?? '–'}. ${x.boot.n} case chấm được ở cả hai biến thể.`, '');
  L.push(`| | ${va} | ${vb} |`, '|---|---|---|');
  L.push(`| Qua test hành vi (trung bình theo case, %) | ${pct(x.a.rate)} | ${pct(x.b.rate)} |`);
  L.push(`| Code chạy được (theo lần thử, %) | ${pct(x.a.runsOk)} | ${pct(x.b.runsOk)} |`);
  L.push(`| Case nhất quán qua các lần thử (%) | ${pct(x.a.consistent)} | ${pct(x.b.consistent)} |`);
  L.push(`| Refusal / lỗi API / hết hạn | ${x.a.status.refusal} / ${x.a.status.errored} / ${x.a.status.expired} | ${x.b.status.refusal} / ${x.b.status.errored} / ${x.b.status.expired} |`);
  L.push(`| Không có khối html / bị cắt | ${x.a.status.no_html_block} / ${x.a.status.truncated} | ${x.b.status.no_html_block} / ${x.b.status.truncated} |`);
  L.push(`| Chi phí (USD, theo usage) | ${x.a.costUsd.toFixed(2)} | ${x.b.costUsd.toFixed(2)} |`);
  L.push(`| Token đọc cache | ${x.a.cacheRead} | ${x.b.cacheRead} |`, '');
  L.push(`**Chênh ${vb} − ${va}:** ${pct(x.boot.diff)} điểm %, CI 95% bootstrap cặp [${pct(x.boot.ci[0])}, ${pct(x.boot.ci[1])}]. Tốt lên ${x.boot.better}, tệ đi ${x.boot.worse}, như nhau ${x.boot.same}.`, '');
  if (x.byPrompt.same.n) {
    L.push('## Prompt giống hệt và khác nhau', '', `Ở ${x.byPrompt.same.n} case, ${va} và ${vb} gửi prompt giống hệt nhau: chênh lệch ở đó chỉ là nhiễu, đọc kết luận ở trên cùng với bảng này.`, '');
    L.push('| Nhóm | Số case | Chênh (điểm %) | CI 95% | Tốt lên / tệ đi |', '|---|---|---|---|---|');
    for (const [name, b] of [['Prompt giống hệt (nhiễu)', x.byPrompt.same], ['Prompt khác nhau', x.byPrompt.different]]) L.push(`| ${name} | ${b.n} | ${pct(b.diff)} | [${pct(b.ci[0])}, ${pct(b.ci[1])}] | ${b.better} / ${b.worse} |`);
    L.push('');
  }
  if (x.groups.length) {
    L.push('## Theo thuật ngữ', '', `| Nhóm | Số case | ${va} (%) | ${vb} (%) | Chênh |`, '|---|---|---|---|---|');
    for (const g of x.groups) L.push(`| ${g.group} | ${g.n} | ${pct(g.a)} | ${pct(g.b)} | ${pct(g.diff)} |`);
    L.push('');
  }
  for (const [title, list] of [[`## Case ${vb} tốt hơn`, x.better], [`## Case ${vb} tệ hơn`, x.worse]]) {
    L.push(title, '');
    if (!list.length) L.push('Không có.', '');
    for (const e of list) L.push(`- **${e.key}**: ${pct(e.a)}% → ${pct(e.b)}%. ${hidePrompts ? '' : `Yêu cầu: "${clip(e.prompt)}". `}Hành vi fail ở ${va}: ${e.failsA.join(', ') || 'không'}; ở ${vb}: ${e.failsB.join(', ') || 'không'}.`);
    L.push('');
  }
  if (skipped.length) L.push('## Case không chạy', '', ...skipped.map(s => `- ${s.id}${s.version ? ` v${s.version}` : ''}: ${s.reason}`), '');
  return L.join('\n');
}
