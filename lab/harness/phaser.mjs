// Tải Phaser 3.90.0 từ npm registry, kiểm SHA-256 ghim sẵn, giải nén dist/phaser.min.js vào .cache/.
// Không commit Phaser vào repo (PLAN.md §7). Chạy: npm run harness:fetch
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { extractFromTgz } from './tar.mjs';
import { isMainModule } from '../core/node-version.mjs';

export const PHASER_VERSION = '3.90.0';
export const PHASER_TARBALL = `https://registry.npmjs.org/phaser/-/phaser-${PHASER_VERSION}.tgz`;
// SHA-256 của tarball (đã đối chiếu dist.integrity sha512 trên registry ngày 2026-12-19:
// sha512-/cziz/5ZIn02uDkC9RzN8VF9x3Gs3XdFFf9nkiMEQT3p7hQlWuyjy4QWosU802qqno2YSLn2BfqwOKLv/sSVfQ==).
export const PHASER_TARBALL_SHA256 = 'c4e3a8da498ab94aa8859c7a32cb89140d94bfd95d769bee36a98cdef1bea6e6';
// SHA-256 của package/dist/phaser.min.js trong tarball trên: kiểm lại mỗi lần nạp từ cache.
export const PHASER_MIN_SHA256 = 'e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7';

const ROOT = resolve(import.meta.dirname, '../..');
export const PHASER_PATH = join(ROOT, '.cache', 'phaser', PHASER_VERSION, 'phaser.min.js');

const sha256 = buf => createHash('sha256').update(buf).digest('hex');

/** true nếu cache có phaser.min.js đúng hash. */
export function phaserCached(path = PHASER_PATH) {
  return existsSync(path) && sha256(readFileSync(path)) === PHASER_MIN_SHA256;
}

/** Đọc phaser.min.js từ cache, kiểm hash; thiếu hoặc sai thì báo cách sửa. */
export function loadPhaser(path = PHASER_PATH) {
  if (!existsSync(path)) throw new Error(`Chưa có Phaser ${PHASER_VERSION} trong cache (${path}). Chạy: npm run harness:fetch`);
  const buf = readFileSync(path);
  if (sha256(buf) !== PHASER_MIN_SHA256) throw new Error(`phaser.min.js trong cache sai SHA-256 (${path}). Xoá file rồi chạy lại: npm run harness:fetch`);
  return buf;
}

/** Tải tarball (nếu cache chưa có), kiểm hash, giải nén. Trả về đường dẫn phaser.min.js. */
export async function fetchPhaser({ path = PHASER_PATH, log = () => {} } = {}) {
  if (phaserCached(path)) { log(`Đã có Phaser ${PHASER_VERSION}: ${path}`); return path; }
  log(`Tải ${PHASER_TARBALL} ...`);
  const res = await fetch(PHASER_TARBALL);
  if (!res.ok) throw new Error(`Tải Phaser thất bại: HTTP ${res.status}`);
  const tgz = Buffer.from(await res.arrayBuffer());
  const got = sha256(tgz);
  if (got !== PHASER_TARBALL_SHA256) throw new Error(`Tarball Phaser sai SHA-256: ${got}, cần ${PHASER_TARBALL_SHA256}`);
  const min = extractFromTgz(tgz, 'package/dist/phaser.min.js');
  if (sha256(min) !== PHASER_MIN_SHA256) throw new Error('phaser.min.js giải nén ra sai SHA-256');
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, min);
  renameSync(tmp, path); // ghi nguyên tử: không để lại file dở dang nếu bị ngắt
  log(`Đã giải nén ${min.length} byte vào ${path}`);
  return path;
}

if (isMainModule(import.meta)) {
  fetchPhaser({ log: console.log }).catch(e => { console.error(e.message); process.exit(1); });
}
