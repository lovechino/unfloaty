// Danh sách mẫu đường dẫn private dùng chung cho CI (job private-data-guard) và test.
// .gitignore phải chặn mọi PRIVATE_SAMPLES và không chặn PUBLIC_SAMPLES; tests/repo.test.mjs kiểm điều đó
// bằng `git check-ignore`, nên sửa .gitignore hay sửa file này mà lệch nhau thì test sẽ đỏ.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { assertNodeVersion, isMainModule } from './node-version.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');

/** Đường dẫn mẫu phải bị chặn (cả .gitignore lẫn CI). */
export const PRIVATE_SAMPLES = [
  'data/dataset/test/x.json',
  'data/dataset/dev/x.json',
  'dataset/test/x.json', // cấu trúc của coyote-lab, nếu lỡ chép nguyên vào gốc repo
  'dataset/dev/x.json',
  'coyote-lab/a',
  'reported/a',
  'lab/reported/a',
  'x.sqlite',
  'x.sqlite3',
  'x.db',
  'x.sqlite-wal',
  'x.sqlite-shm',
  'x.sqlite-journal',
  'x.db-wal',
  'x.db-shm',
  'x.db-journal',
  'wal-test-journal', // tên bất kỳ kết thúc bằng -journal / -shm
  'cache-shm',
  '.env',
  '.env.local',
  '.env.production',
  'lab/.env',
];

/** Biến thể viết hoa: chỉ CI phải chặn (gitignore trên Linux phân biệt hoa thường). */
export const PRIVATE_SAMPLES_UPPERCASE = ['X.SQLITE', 'X.DB', 'X.SQLITE3-WAL', '.ENV', '.Env.Local', 'Reported/a', 'Data/Dataset/Test/x.json', 'DATASET/DEV/x.json'];

/** Đường dẫn mẫu KHÔNG được chặn. */
export const PUBLIC_SAMPLES = ['.env.example', 'data/glossary/glossary_v0.json', 'data/dataset/sample/x.json', 'lab/dataset/test/x.json', 'lab/core/db.mjs'];

const PRIVATE_RE = new RegExp(
  [
    '^data/dataset/(test|dev)/',
    '^dataset/(test|dev)/',
    '(^|/)(reported|coyote-lab)/',
    '\\.(sqlite3?|db)(-(wal|shm|journal))?$',
    '-(journal|shm)$',
    '(^|/)\\.env(\\.[^/]*)?$',
  ].join('|'),
  'i',
);
const ALLOWED_RE = /(^|\/)\.env\.example$/i;

export function isPrivatePath(path) {
  const p = path.replaceAll('\\', '/');
  return PRIVATE_RE.test(p) && !ALLOWED_RE.test(p);
}

/** Lọc ra các file private trong một danh sách (mặc định: file đang được git theo dõi). */
export function findPrivateFiles(files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean)) {
  return files.filter(isPrivatePath);
}

if (isMainModule(import.meta)) {
  assertNodeVersion(); // Node cũ: lỗi rõ ràng, mã thoát khác 0, thay vì guard pass mà không kiểm gì
  const bad = findPrivateFiles();
  if (bad.length) {
    console.error('File private bị commit:\n' + bad.join('\n'));
    process.exit(1);
  }
  console.log('Không có file private nào bị commit.');
}
