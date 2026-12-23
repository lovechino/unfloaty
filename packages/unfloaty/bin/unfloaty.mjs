#!/usr/bin/env node
// unfloaty mcp      chạy MCP server qua stdio (log ra stderr, không bao giờ ra stdout)
// unfloaty --version
// (unfloaty init / update / uninstall: M7, chưa có)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [cmd] = process.argv.slice(2);
const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));

if (cmd === 'mcp') {
  const { serveStdio } = await import('@modelcontextprotocol/server/stdio');
  const { loadPack } = await import('../src/pack.mjs');
  const { createServer } = await import('../src/server.mjs');
  const pack = await loadPack();
  const handle = serveStdio(() => createServer(pack));
  process.on('SIGINT', () => { void handle.close(); });
  console.error(`unfloaty MCP server (pack ${pack.packVersion}) on stdio`);
} else if (cmd === '--version' || cmd === '-v') {
  console.log(pkg.version);
} else {
  console.error('Usage: unfloaty mcp    (start the MCP server on stdio)\n       unfloaty --version');
  process.exit(cmd ? 2 : 0);
}
