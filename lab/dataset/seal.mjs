// Niêm phong (nối thêm vào MANIFEST) các file mới của case. Không bao giờ sửa dòng đã có: nếu file đã
// niêm phong bị đổi thì báo lỗi và không ghi gì cho phiên bản đó.
//
//   npm run dataset:seal -- --dir <thư mục dataset> [--case <id>] [--version <N>]
//   npm run dataset:seal -- --split sample|dev [--case <id>] [--version <N>]
//
// Mỗi vai chạy lệnh này khi file của mình đã xong (sau đó muốn sửa thì phải tạo phiên bản mới).
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { loadDotEnv } from '../core/config.mjs';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';
import { isTestSetPath, resolveDatasetDir } from './check.mjs';
import { sealVersion } from './manifest.mjs';

/** Niêm phong theo bộ lọc. Trả về `{ sealed: [{ key, files }], errors: [string] }`. */
export function sealDataset(dir, { caseId, version } = {}) {
  if (isTestSetPath(dir)) throw new Error('Từ chối: đây là thư mục test set (khoá).');
  const sealed = [];
  const errors = [];
  const cases = caseId ? [caseId] : readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory());
  for (const id of cases.sort()) {
    const caseDir = join(dir, id);
    if (!existsSync(caseDir)) {
      errors.push(`không thấy case ${id}`);
      continue;
    }
    const versions = readdirSync(caseDir).filter(v => /^v[1-9][0-9]*$/.test(v) && (version === undefined || v === `v${version}`));
    if (!versions.length) errors.push(`${id}: không có phiên bản phù hợp`);
    for (const v of versions) {
      try {
        const files = sealVersion(join(caseDir, v));
        if (files.length) sealed.push({ key: `${id}/${v}`, files });
      } catch (e) {
        errors.push(e.message);
      }
    }
  }
  return { sealed, errors };
}

if (isMainModule(import.meta)) {
  assertNodeVersion();
  loadDotEnv();
  try {
    const { values } = parseArgs({ options: { dir: { type: 'string' }, split: { type: 'string' }, case: { type: 'string' }, version: { type: 'string' } } });
    const version = values.version === undefined ? undefined : Number(values.version);
    if (version !== undefined && !(Number.isInteger(version) && version >= 1)) throw new Error('--version phải là số nguyên ≥ 1');
    const { sealed, errors } = sealDataset(resolveDatasetDir(values), { caseId: values.case, version });
    for (const s of sealed) console.log(`Đã niêm phong ${s.key}: ${s.files.join(', ')}`);
    if (!sealed.length && !errors.length) console.log('Không có file mới cần niêm phong.');
    for (const e of errors) console.error(`LỖI ${e}`);
    process.exitCode = errors.length ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
