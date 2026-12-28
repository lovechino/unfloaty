#!/usr/bin/env node
// unfloaty mcp      chạy MCP server qua stdio (log ra stderr, không bao giờ ra stdout)
// unfloaty init | update | uninstall | list   cài, cập nhật, gỡ, liệt kê skill trong dự án hoặc cho mọi dự án (src/install.mjs)
// unfloaty --version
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
  const { runInstall, HELP } = await import('../src/install.mjs');
  if (['init', 'update', 'uninstall', 'list'].includes(cmd)) process.exitCode = await runInstall(process.argv.slice(2));
  else if (cmd === '--list') process.exitCode = await runInstall(['list', ...process.argv.slice(3)]);
  else if (!cmd || cmd === '--help' || cmd === '-h') console.log(HELP);
  else { console.error(`Unknown command ${cmd}\n\n${HELP}`); process.exitCode = 2; }
}
