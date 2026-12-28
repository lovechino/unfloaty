// Dự án và thư mục home tạm cho test cài đặt; chạy CLI thật.
import { after } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const BIN = join(import.meta.dirname, '..', 'bin', 'unfloaty.mjs');
// Thư mục home luôn là thư mục tạm, để test không bao giờ đụng ~/.claude thật.
export const HOME = mkdtempSync(join(tmpdir(), 'unfloaty-home-'));
after(() => rmSync(HOME, { recursive: true, force: true }));
export const runAt = (home, dir, ...args) => { const r = spawnSync(process.execPath, [BIN, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, UNFLOATY_HOME: home } }); return { code: r.status, out: r.stdout + r.stderr }; };
export const run = (dir, ...args) => runAt(HOME, dir, ...args);
export function project(t, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'unfloaty-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [p, s] of Object.entries(files)) { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), s); }
  return dir;
}
export const snapshot = dir => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => join(e.parentPath, e.name)).sort().map(f => [f.slice(dir.length), readFileSync(f, 'utf8')]));

export const USER = {
  'AGENTS.md': '# Mine\r\n\r\nKeep tabs.\r\n',
  'CLAUDE.md': '# Claude rules\n\nNo emojis.\n',
  '.mcp.json': '{\n    "mcpServers": {\n        "db": {\n            "command": "db-mcp"\n        }\n    }\n}\n',
  '.codex/config.toml': 'model = "x"\n',
  '.agents/skills/other/SKILL.md': 'mine',
};
