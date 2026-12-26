// Nạp case cho eval từ một thư mục dataset (docs/case-format.md). Chỉ đọc; chỉ đọc test set khi được mở khoá cho lần đánh giá cuối (--final-test).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isTestSetPath } from '../dataset/check.mjs';

/**
 * Trả về phiên bản mới nhất của mỗi case, theo thứ tự id (tất định, để custom_id của batch ổn định khi chạy lại).
 * - statuses: trạng thái được nhận (mặc định chỉ `accepted`). Dataset mẫu toàn `accepted`/`rejected`.
 * - finalTest: mở khoá test set cho lần đánh giá cuối đã được người duyệt cho phép; mặc định từ chối.
 * - Case `clarify` bị bỏ qua kèm lý do: chấm câu hỏi cần judge (M4), khung này chưa làm.
 */
export function loadEvalCases(dir, { statuses = ['accepted'], finalTest = false } = {}) {
  const root = resolve(dir);
  if (isTestSetPath(root) && !finalTest) throw new Error('Từ chối: test set khoá, eval khung không chạy trên test set (chỉ người duyệt cho phép chạy đánh giá cuối).');
  if (!existsSync(root)) throw new Error(`Không có thư mục dataset: ${root}`);
  const cases = [];
  const skipped = [];
  for (const id of readdirSync(root).sort()) {
    const caseDir = join(root, id);
    if (!statSync(caseDir).isDirectory()) continue;
    const versions = readdirSync(caseDir).filter(v => /^v[0-9]+$/.test(v)).map(v => Number(v.slice(1))).sort((a, b) => b - a);
    const picked = versions.map(n => ({ n, dir: join(caseDir, `v${n}`) }))
      .map(x => ({ ...x, json: JSON.parse(readFileSync(join(x.dir, 'case.json'), 'utf8')) }))
      .find(x => statuses.includes(x.json.status));
    if (!picked) { skipped.push({ id, reason: `không có phiên bản ở trạng thái ${statuses.join('/')}` }); continue; }
    const j = picked.json;
    if (j.kind !== 'implement') { skipped.push({ id, version: picked.n, reason: `case ${j.kind}: chấm cần judge (M4), chưa làm` }); continue; }
    const starterFile = join(picked.dir, 'starter', 'game.html');
    const testFile = join(picked.dir, 'test.mjs');
    if (!existsSync(starterFile) || !existsSync(testFile)) { skipped.push({ id, version: picked.n, reason: 'thiếu starter/game.html hoặc test.mjs' }); continue; }
    cases.push({
      id: j.id, version: picked.n, dir: picked.dir, kind: j.kind, lang: j.lang ?? null, term_ids: j.term_ids ?? [],
      prompt_vague: j.prompt_vague, prompt_termed: j.prompt_termed, starterHtml: readFileSync(starterFile, 'utf8'),
      testFile, caseJson: j,
    });
  }
  return { cases, skipped };
}
