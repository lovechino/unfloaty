// Báo cáo khi một kịch bản fail: đầu vào cho M3 (chấm) và M8 (Failure Explorer).
// Ghi vào thư mục do người gọi chỉ định, KHÔNG ghi vào repo. Nội dung:
//   report.json  : lỗi, seed, phiên bản, chuỗi input, N khung cuối, console log gắn khung, vi phạm, request bị chặn
//   report.md    : bản đọc nhanh cho người và agent, kèm bước tái hiện
//   screenshot.png, game.html (bản game đã chạy), repro.mjs (script tái hiện đúng chuỗi input)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PHASER_VERSION } from './phaser.mjs';

const LAST_FRAMES = 30;
const REPO_ROOT = resolve(import.meta.dirname, '../..');

// Lọc thông tin nhạy cảm tối thiểu trong log: đường dẫn thư mục người dùng, chuỗi giống token.
export function redact(text) {
  return String(text)
    .replace(/[A-Za-z]:\\Users\\[^\\\s]+/g, 'C:\\Users\\<user>')
    .replace(/\/(home|Users)\/[^/\s]+/g, '/$1/<user>')
    .replace(/\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g, '<redacted>');
}

/** Chuỗi lệnh tái hiện ở dạng API harness. */
export function reproSteps(inputs) {
  return inputs.map(i => i.op === 'step' ? `await s.step(${i.n});` : `await s.${i.op}('${i.key}');`);
}

export async function writeReport(session, dir, { error, name = 'scenario' } = {}) {
  if (!dir) throw new Error('writeReport: cần thư mục đích');
  const out = resolve(dir);
  // Windows không phân biệt hoa thường trong đường dẫn (e:\ và E:\ là một).
  const norm = p => (process.platform === 'win32' ? p.toLowerCase() : p);
  const rel = norm(out).startsWith(norm(REPO_ROOT)) ? out.slice(REPO_ROOT.length) : null;
  if (rel !== null && !/^[\\/](\.cache)([\\/]|$)/.test(rel)) throw new Error(`writeReport: không ghi báo cáo vào repo (${out}); chọn thư mục ngoài repo hoặc dưới .cache/`);
  mkdirSync(out, { recursive: true });

  const logs = (await session.logs()).map(l => ({ ...l, text: redact(l.text) }));
  const violations = await session.violations();
  const crashes = (await session.crashes()).map(c => ({ ...c, text: redact(c.text) }));
  const { classifyError } = await import('./index.mjs');
  let screenshot = null;
  if (!session.closed && !session.hung) {
    try { writeFileSync(join(out, 'screenshot.png'), await session.screenshot()); screenshot = 'screenshot.png'; } catch { /* trang hỏng: bỏ ảnh */ }
  }
  writeFileSync(join(out, 'game.html'), session.html);
  const steps = reproSteps(session.inputs());
  const errText = error ? redact(error.stack || error.message || String(error)) : null;
  const report = {
    name, status: classifyError(error), error: errText, errorCode: error?.code ?? null,
    frame: session.frame, seed: session.seed, phaser: PHASER_VERSION,
    browser: session.browser?.version ?? null, probe: session.probeSrc,
    inputs: session.inputs(), lastFrames: session.trace().slice(-LAST_FRAMES),
    logs, crashes, violations, blocked: session.blocked(), screenshot,
    repro: steps, timing: session.timing,
  };
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));

  const harnessUrl = pathToFileURL(join(import.meta.dirname, 'index.mjs')).href;
  writeFileSync(join(out, 'repro.mjs'), `// Tái hiện kịch bản "${name}" (sinh tự động). Chạy: node repro.mjs
import { readFileSync } from 'node:fs';
import { openGame } from '${harnessUrl}';
const html = readFileSync(new URL('./game.html', import.meta.url), 'utf8');
const s = await openGame({ html, seed: ${session.seed}, strict: false${session.probeSrc ? `, probe: ${session.probeSrc}` : ''} });
try {
${steps.map(l => '  ' + l).join('\n')}
  console.table(s.trace().slice(-${LAST_FRAMES}).map(({ blocked, ...r }) => r));
  console.log('vi phạm:', await s.violations());
} finally { await s.close(); }
`);

  const row = st => `| ${st.f} | ${st.x} | ${st.y} | ${st.vx} | ${st.vy} | ${st.onFloor} | ${Object.entries(st).filter(([k]) => !['f', 't', 'x', 'y', 'vx', 'vy', 'onFloor', 'blocked'].includes(k)).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ')} |`;
  const md = [
    `# Báo cáo fail: ${name}`, '',
    '## Lỗi', '', '```', errText ?? '(không có)', '```', '',
    `Khung hiện tại: ${session.frame}. Seed: ${session.seed}. Phaser ${PHASER_VERSION}. Trình duyệt: ${report.browser}.`, '',
    '## Bước tái hiện', '',
    '1. Mở `game.html` bằng harness (`openGame({ html, seed })`), chờ game sẵn sàng (khung 0 = ngay sau `create()`).',
    '2. Phát đúng chuỗi lệnh sau (`node repro.mjs` làm sẵn việc này):', '', '```js', ...steps, '```', '',
    `## ${Math.min(LAST_FRAMES, session.trace().length)} khung cuối`, '',
    '| f | x | y | vx | vy | onFloor | probe |', '|---|---|---|---|---|---|---|',
    ...report.lastFrames.map(row), '',
    `Trạng thái: **${report.status}**.`, '',
    '## Lỗi JS chưa bắt (crash)', '', ...(crashes.length ? crashes.map(c => `- [${c.frame == null ? 'tải' : 'f' + c.frame}] ${c.text.split('\n')[0]}`) : ['(không có)']), '',
    '## Vi phạm hợp đồng', '', ...(violations.length ? violations.map(v => `- [${v.kind}] ${v.detail}${v.frame != null ? ` (khung ${v.frame})` : ''}`) : ['(không có)']), '',
    '## Console (gắn số khung, tối đa 100 dòng cuối)', '', '```', ...logs.slice(-100).map(l => `[${l.frame == null ? 'tải' : 'f' + l.frame}] ${l.level}: ${l.text}`), '```', '',
    screenshot ? '## Ảnh chụp\n\n![screenshot](screenshot.png)\n' : '',
  ].join('\n');
  writeFileSync(join(out, 'report.md'), md);
  return out;
}
