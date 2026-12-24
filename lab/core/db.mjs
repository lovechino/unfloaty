// Mở/khởi tạo SQLite bằng node:sqlite (không cần dependency). Cần Node >= 24.2: dùng import.meta.main
// và node:sqlite không cờ thử nghiệm; bản cũ hơn thì báo lỗi rõ ràng thay vì im lặng không làm gì.
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { getConfig, loadDotEnv, requireLabData } from './config.mjs';
import { assertNodeVersion } from './node-version.mjs';

// Kiểm phiên bản TRƯỚC khi nạp node:sqlite: import tĩnh sẽ chạy trước mọi dòng code của module,
// khiến Node cũ báo ERR_UNKNOWN_BUILTIN_MODULE thay vì thông báo cần nâng cấp.
assertNodeVersion();
const { DatabaseSync } = await import('node:sqlite');

const SCHEMA = readFileSync(join(import.meta.dirname, 'schema.sql'), 'utf8');

/** Mở DB; truyền ':memory:' cho test. */
export function openDb(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  // Tiến trình khác đang đọc hoặc ghi cùng file: chờ tối đa 15 s thay vì báo "database is locked" ngay.
  db.exec('PRAGMA busy_timeout = 15000;');
  // node:sqlite đã bật khoá ngoại mặc định; vẫn bật tường minh để không phụ thuộc mặc định của driver.
  // Test kiểm hành vi (INSERT với run_id không tồn tại phải lỗi), không kiểm dòng này.
  db.exec('PRAGMA foreign_keys = ON;');
  // Bật để trigger chặn DELETE cũng chạy khi `INSERT OR REPLACE` xoá dòng cũ (xem cuối schema.sql).
  db.exec('PRAGMA recursive_triggers = ON;');
  migrate(db);
  db.exec(SCHEMA);
  return db;
}

/** Cột thêm sau M0. `CREATE TABLE IF NOT EXISTS` không thêm cột cho DB đã có, nên thêm bằng ALTER trước khi tạo trigger. */
const ADDED_COLUMNS = {
  cases: {
    content_hash: 'TEXT',
    review_status: "TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected'))",
    reviewed_at: 'TEXT',
  },
  runs: { batch_id: 'TEXT' },
  results: { meta: 'TEXT' },
};

function migrate(db) {
  for (const [table, cols] of Object.entries(ADDED_COLUMNS)) {
    const existing = db.prepare(`PRAGMA table_info(${table})`).all().map(r => r.name);
    if (!existing.length) continue; // bảng chưa có: SCHEMA sẽ tạo đủ cột
    for (const [col, def] of Object.entries(cols)) if (!existing.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

if (import.meta.main && process.argv[2] === 'init') {
  loadDotEnv();
  requireLabData();
  const { dbPath } = getConfig();
  openDb(dbPath).close();
  console.log(`Đã khởi tạo schema tại ${dbPath}`);
}
