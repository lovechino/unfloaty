// Chép skills/, pack/ và giấy phép từ gốc repo vào gói trước `npm pack`/`npm publish`; --clean xoá bản chép sau đó.
import { cpSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const pkg = resolve(import.meta.dirname, '..');
const repo = resolve(pkg, '..', '..');
if (!existsSync(join(repo, 'lab', 'pack', 'build-pack.mjs'))) throw new Error('bundle.mjs chỉ chạy trong repo unfloaty');
for (const name of ['skills', 'pack', 'LICENSE', 'LICENSE-DATA']) {
  rmSync(join(pkg, name), { recursive: true, force: true });
  if (!process.argv.includes('--clean')) cpSync(join(repo, name), join(pkg, name), { recursive: true });
}
