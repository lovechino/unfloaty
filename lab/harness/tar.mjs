// Đọc tar tối giản (đủ cho tarball npm): ustar + prefix, PAX header 'x' cho đường dẫn dài,
// GNU longname 'L'. Không ghi gì ra đĩa; trả về Buffer của đúng file cần tìm.
import { gunzipSync } from 'node:zlib';

function str(buf, start, len) {
  const s = buf.subarray(start, start + len);
  const nul = s.indexOf(0);
  return s.subarray(0, nul === -1 ? s.length : nul).toString('utf8');
}

function octal(buf, start, len) {
  // Kích thước > 8 GiB dùng mã hoá base-256 (bit cao bật); tarball npm không cần tới, báo lỗi rõ.
  if (buf[start] & 0x80) throw new Error('tar: kích thước base-256 không được hỗ trợ');
  const s = str(buf, start, len).trim();
  return s ? parseInt(s, 8) : 0;
}

function parsePax(data) {
  const out = {};
  let i = 0;
  while (i < data.length) {
    const sp = data.indexOf(0x20, i);
    if (sp === -1) break;
    const len = parseInt(data.subarray(i, sp).toString('utf8'), 10);
    if (!len) break;
    const rec = data.subarray(sp + 1, i + len - 1).toString('utf8'); // bỏ '\n' cuối
    const eq = rec.indexOf('=');
    if (eq > 0) out[rec.slice(0, eq)] = rec.slice(eq + 1);
    i += len;
  }
  return out;
}

/** Duyệt từng entry của một tar (đã giải nén gzip). Sinh ra { name, type, data }. */
export function* tarEntries(tar) {
  let off = 0;
  let pax = null;
  let longName = null;
  while (off + 512 <= tar.length) {
    const h = tar.subarray(off, off + 512);
    if (h.every(b => b === 0)) break; // hai block rỗng = hết file
    const size = octal(h, 124, 12);
    const type = String.fromCharCode(h[156] || 0x30);
    const prefix = str(h, 345, 155);
    let name = str(h, 0, 100);
    if (prefix) name = `${prefix}/${name}`;
    const dataStart = off + 512;
    const data = tar.subarray(dataStart, dataStart + size);
    off = dataStart + Math.ceil(size / 512) * 512;
    if (type === 'x') { pax = parsePax(data); continue; }
    if (type === 'g') continue; // PAX toàn cục: bỏ qua
    if (type === 'L') { longName = str(data, 0, data.length); continue; }
    if (pax?.path) name = pax.path;
    if (longName) name = longName;
    pax = null; longName = null;
    yield { name, type, data };
  }
}

/** Lấy nội dung một file trong .tgz theo đường dẫn chính xác (ví dụ 'package/dist/phaser.min.js'). */
export function extractFromTgz(tgz, wanted) {
  const tar = gunzipSync(tgz);
  for (const e of tarEntries(tar)) {
    if (e.type === '0' && e.name === wanted) return Buffer.from(e.data);
  }
  throw new Error(`tar: không thấy ${wanted} trong tarball`);
}
