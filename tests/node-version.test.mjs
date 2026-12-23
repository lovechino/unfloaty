import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, globSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MIN_NODE, compareVersions, assertNodeVersion } from '../lab/core/node-version.mjs';

const ROOT = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

test('kiểm tra phiên bản Node: chặn bản cũ hơn 24.2, cho qua từ 24.2 trở lên', () => {
  assert.throws(() => assertNodeVersion('22.5.0'), /Node >= 24\.2\.0/);
  assert.throws(() => assertNodeVersion('24.1.9'));
  assert.doesNotThrow(() => assertNodeVersion('24.2.0'));
  assert.doesNotThrow(() => assertNodeVersion('v26.0.0'));
  assert.ok(compareVersions('24.10.0', '24.2.0') > 0, 'so sánh theo số, không theo chuỗi');
  assert.doesNotThrow(() => assertNodeVersion(), 'Node đang chạy test phải đạt yêu cầu');
});

test('package.json: engines khớp MIN_NODE và mọi script trỏ tới file có thật', () => {
  const [maj, min] = MIN_NODE.split('.');
  assert.equal(pkg.engines.node, `>=${maj}.${min}`);
  for (const [name, cmd] of Object.entries(pkg.scripts)) {
    for (const token of cmd.match(/\S+\.mjs\b"?/g) ?? []) {
      const file = token.replace(/^"|"$/g, '');
      if (file.includes('*')) assert.ok(globSync(file, { cwd: ROOT }).length > 0, `script "${name}": glob ${file} không khớp file nào`);
      else assert.ok(existsSync(join(ROOT, file)), `script "${name}" trỏ tới ${file} không tồn tại`);
    }
  }
});

test('npm test: dùng glob (Node 24 coi tham số thư mục là module) và glob gom đủ mọi file test', () => {
  const args = pkg.scripts.test.split(/\s+/).map(a => a.replace(/^"|"$/g, ''));
  for (const a of args.slice(1)) {
    const p = join(ROOT, a);
    assert.ok(!(existsSync(p) && statSync(p).isDirectory()), `script test truyền thư mục "${a}" cho node --test`);
  }
  const pattern = args.find(a => a.includes('*'));
  assert.ok(pattern, 'script test phải có glob');
  const matched = new Set(globSync(pattern, { cwd: ROOT }).map(f => f.replaceAll('\\', '/')));
  for (const f of globSync('tests/**/*.test.mjs', { cwd: ROOT })) assert.ok(matched.has(f.replaceAll('\\', '/')), `glob bỏ sót ${f}`);
});
