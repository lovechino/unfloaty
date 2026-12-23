// MANIFEST: niêm phong nội dung một phiên bản case (<case_id>/v<N>/MANIFEST) để phát hiện sửa tại chỗ.
//
// Quy tắc "không ghi đè bản cũ": nội dung đã ghi vào MANIFEST thì không được đổi. Hai chỗ được phép đổi:
//   - trường `status` của case.json (hash tính trên case.json đã bỏ `status`, JSON chuẩn hoá khoá);
//   - review.json (không nằm trong MANIFEST).
// Sửa nội dung khác thì phải tạo v<N+1>.
//
// MANIFEST chỉ được nối thêm: mỗi vai viết xong file của mình thì `seal` thêm dòng cho file mới
// (proposer: case.json; test-writer: test.mjs; builder: reference/, mutants/). Dòng đã có thì không đổi.
//
// Hash chuẩn hoá xuống dòng (CRLF → LF) và bỏ BOM, vì git trên Windows có thể đổi xuống dòng khi checkout;
// không chuẩn hoá thì cùng một nội dung sẽ ra hash khác nhau giữa máy dev và CI.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const MANIFEST_FILE = 'MANIFEST';
export const MANIFEST_HEADER = '# coyote case manifest v1 — sha256 của nội dung (CRLF→LF, bỏ BOM; case.json bỏ trường status)';
/** File không niêm phong: chính MANIFEST và review.json (được sửa tự do). */
export const UNSEALED_FILES = new Set([MANIFEST_FILE, 'review.json']);

const sortKeys = v => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])])) : v);

/** Nội dung dùng để tính hash của một file trong phiên bản case. */
export function hashableContent(relPath, raw) {
  const text = raw.toString('utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  if (relPath === 'case.json') {
    let obj;
    try {
      obj = JSON.parse(text);
    } catch {
      return text; // JSON hỏng: hash nguyên văn; lỗi cú pháp do bộ kiểm schema báo
    }
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) delete obj.status;
    return JSON.stringify(sortKeys(obj));
  }
  return text;
}

export const sha256 = s => createHash('sha256').update(s, 'utf8').digest('hex');

/** Liệt kê file (đường dẫn tương đối, dấu '/') trong thư mục phiên bản, trừ file không niêm phong. */
export function listContentFiles(versionDir) {
  const out = [];
  const walk = dir => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else {
        const rel = relative(versionDir, full).replaceAll('\\', '/');
        if (!UNSEALED_FILES.has(rel)) out.push(rel);
      }
    }
  };
  walk(versionDir);
  return out;
}

export function computeHashes(versionDir, files = listContentFiles(versionDir)) {
  return Object.fromEntries(files.map(f => [f, sha256(hashableContent(f, readFileSync(join(versionDir, f))))]));
}

/** Đọc MANIFEST; trả về `null` nếu chưa có. Ném lỗi khi dòng sai định dạng. */
export function readManifest(versionDir) {
  const file = join(versionDir, MANIFEST_FILE);
  if (!existsSync(file)) return null;
  const entries = {};
  for (const [i, line] of readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    if (!line.trim() || line.startsWith('#')) continue;
    const m = line.match(/^([0-9a-f]{64}) {2}(\S(?:.*\S)?)$/);
    if (!m) throw new Error(`MANIFEST dòng ${i + 1} sai định dạng (cần "<sha256>  <đường dẫn>")`);
    if (m[2] in entries) throw new Error(`MANIFEST dòng ${i + 1}: "${m[2]}" bị ghi hai lần`);
    entries[m[2]] = m[1];
  }
  return entries;
}

export function formatManifest(entries) {
  return [MANIFEST_HEADER, ...Object.keys(entries).sort().map(f => `${entries[f]}  ${f}`), ''].join('\n');
}

/**
 * So thư mục với MANIFEST. Trả về `{ sealed, changed, missing, unsealed }`:
 * - sealed: có MANIFEST hay không;
 * - changed: file đã niêm phong nhưng nội dung khác (sửa tại chỗ — lỗi);
 * - missing: file đã niêm phong nhưng bị xoá (lỗi);
 * - unsealed: file có trong thư mục mà chưa có trong MANIFEST.
 */
export function verifyManifest(versionDir) {
  const recorded = readManifest(versionDir);
  const files = listContentFiles(versionDir);
  if (!recorded) return { sealed: false, changed: [], missing: [], unsealed: files };
  const current = computeHashes(versionDir, files);
  return {
    sealed: true,
    changed: Object.keys(recorded).filter(f => f in current && current[f] !== recorded[f]),
    missing: Object.keys(recorded).filter(f => !(f in current)),
    unsealed: files.filter(f => !(f in recorded)),
  };
}

/**
 * Niêm phong: thêm file chưa có vào MANIFEST. Từ chối (ném lỗi, không ghi gì) nếu có file đã niêm phong
 * bị sửa hoặc bị xoá: khi đó phải tạo phiên bản mới. Trả về danh sách file vừa thêm.
 */
export function sealVersion(versionDir) {
  const v = verifyManifest(versionDir);
  if (v.changed.length || v.missing.length)
    throw new Error(`${versionDir}: nội dung đã niêm phong bị đổi (${[...v.changed, ...v.missing].join(', ')}). Không ghi đè: hãy tạo phiên bản mới.`);
  if (!v.unsealed.length) return [];
  const entries = { ...(readManifest(versionDir) ?? {}), ...computeHashes(versionDir, v.unsealed) };
  writeFileSync(join(versionDir, MANIFEST_FILE), formatManifest(entries));
  return v.unsealed;
}
