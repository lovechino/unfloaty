// Thống kê so cặp A/B (PLAN §3 nguyên tắc 8, §7 mục 4): so trên cùng case, khoảng tin cậy bootstrap cặp,
// số case tốt lên / tệ đi, tách theo nhóm (thuật ngữ). Không phụ thuộc thư viện; PRNG có seed để tái hiện.

/** mulberry32: PRNG 32-bit nhỏ, đủ cho bootstrap tái hiện được. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * Gộp kết quả thành điểm mỗi case: tỉ lệ lần thử qua test (N lần/case đo độ ổn định).
 * Kết quả không chấm được (refusal, errored, expired...) không vào mẫu số; case không còn lần nào thì bỏ.
 * @param rows [{case_id, case_version, attempt, tests_pass (0|1|null), group?}]
 */
export function perCaseRates(rows) {
  const by = new Map();
  for (const r of rows) {
    if (r.tests_pass === null || r.tests_pass === undefined) continue;
    const k = `${r.case_id}@${r.case_version}`;
    const e = by.get(k) ?? { key: k, case_id: r.case_id, groups: r.groups ?? [], n: 0, pass: 0, attempts: [] };
    e.n++; e.pass += r.tests_pass; e.attempts.push(r.tests_pass);
    by.set(k, e);
  }
  return new Map([...by].map(([k, e]) => [k, { ...e, rate: e.pass / e.n, consistent: e.attempts.every(x => x === e.attempts[0]) }]));
}

/**
 * Bootstrap cặp trên chênh lệch B − A theo case (lấy lại mẫu case có hoàn lại).
 * @returns {{n, diff, ci: [lo, hi], better, worse, same}} diff và ci tính bằng điểm % (0–100).
 */
export function pairedBootstrap(ratesA, ratesB, { iterations = 10_000, seed = 1, level = 0.95 } = {}) {
  const keys = [...ratesA.keys()].filter(k => ratesB.has(k)).sort();
  const d = keys.map(k => ratesB.get(k).rate - ratesA.get(k).rate);
  const n = d.length;
  const counts = { better: d.filter(x => x > 0).length, worse: d.filter(x => x < 0).length, same: d.filter(x => x === 0).length };
  if (!n) return { n, diff: null, ci: [null, null], ...counts, keys };
  const next = rng(seed);
  const boots = new Float64Array(iterations);
  for (let i = 0; i < iterations; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += d[Math.floor(next() * n)];
    boots[i] = s / n;
  }
  boots.sort();
  const q = p => boots[Math.min(iterations - 1, Math.max(0, Math.floor(p * iterations)))];
  const alpha = (1 - level) / 2;
  return { n, diff: mean(d) * 100, ci: [q(alpha) * 100, q(1 - alpha) * 100], ...counts, keys };
}

/** Chênh lệch theo nhóm (mỗi thuật ngữ trong term_ids là một nhóm; một case có thể ở nhiều nhóm). */
export function byGroup(ratesA, ratesB) {
  const groups = new Map();
  for (const [k, a] of ratesA) {
    const b = ratesB.get(k);
    if (!b) continue;
    for (const g of a.groups.length ? a.groups : ['(không nhóm)']) {
      const e = groups.get(g) ?? { group: g, n: 0, a: 0, b: 0 };
      e.n++; e.a += a.rate; e.b += b.rate;
      groups.set(g, e);
    }
  }
  return [...groups.values()].sort((x, y) => x.group.localeCompare(y.group))
    .map(e => ({ group: e.group, n: e.n, a: (e.a / e.n) * 100, b: (e.b / e.n) * 100, diff: ((e.b - e.a) / e.n) * 100 }));
}

/**
 * Áp điều kiện dừng tạm (PLAN §7 mục 4) cho một vòng: thắng khi diff ≥ +10 điểm %, cận dưới CI > 0 và không nhóm
 * nào tụt quá 5 điểm %. Điều kiện "thua" cần hai vòng liền nên runner chỉ báo vòng này dưới +2 điểm % hay không.
 */
export function verdict(boot, groups, { winDiff = 10, winGroupDrop = 5, flatDiff = 2 } = {}) {
  if (boot.diff === null) return { status: 'no_data', reasons: ['không có case nào chấm được ở cả hai biến thể'] };
  const reasons = [];
  const drops = groups.filter(g => g.diff < -winGroupDrop);
  if (boot.diff >= winDiff && boot.ci[0] > 0 && !drops.length) return { status: 'win', reasons: [`+${boot.diff.toFixed(1)} điểm %, cận dưới CI ${boot.ci[0].toFixed(1)} > 0, không nhóm nào tụt quá ${winGroupDrop} điểm %`] };
  if (boot.diff < winDiff) reasons.push(`chênh ${boot.diff.toFixed(1)} điểm %, chưa tới +${winDiff}`);
  if (boot.ci[0] <= 0) reasons.push(`cận dưới CI ${boot.ci[0].toFixed(1)} ≤ 0`);
  for (const g of drops) reasons.push(`nhóm ${g.group} tụt ${(-g.diff).toFixed(1)} điểm %`);
  return { status: boot.diff < flatDiff ? 'flat' : 'not_yet', reasons };
}
