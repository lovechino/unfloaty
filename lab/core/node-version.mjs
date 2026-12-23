// Kiểm tra phiên bản Node lúc chạy. Lab cần Node >= 24.2: import.meta.main (dùng để nhận biết
// file được chạy trực tiếp) chỉ có từ 24.2, và node:sqlite trên Node 22 đời đầu còn phải bật cờ.
// Thiếu kiểm tra này thì `npm run db:init` trên Node cũ chạy xong mà không làm gì.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIN_NODE = '24.2.0';

/** So sánh hai chuỗi phiên bản dạng "a.b.c"; trả về âm/0/dương. */
export function compareVersions(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(Number);
  const pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Ném lỗi rõ ràng nếu Node hiện tại cũ hơn MIN_NODE. */
export function assertNodeVersion(current = process.versions.node, min = MIN_NODE) {
  if (compareVersions(current, min) < 0)
    throw new Error(`coyote cần Node >= ${min}, đang chạy Node ${current}. Hãy nâng cấp Node.`);
}

/**
 * true nếu module (truyền import.meta) đang được chạy trực tiếp bằng `node <file>`.
 * Không dựa riêng vào import.meta.main: trên Node < 24.2 nó là undefined, script sẽ im lặng bỏ qua và
 * thoát mã 0 (một guard CI như vậy "pass" mà không kiểm gì). Khi thiếu thì so argv[1] với đường dẫn module.
 */
export function isMainModule(meta, argv1 = process.argv[1]) {
  if (typeof meta.main === 'boolean') return meta.main;
  return Boolean(argv1) && resolve(argv1) === fileURLToPath(meta.url);
}
