// unfloaty init / update / uninstall (M7). Không gọi mạng, không dependency.
// Nguyên tắc: tính toàn bộ thay đổi trước (plan), có xung đột thì dừng và không ghi gì. Chỉ đụng tới:
//  - thư mục skill do lệnh này tạo (nhận ra bằng .unfloaty-install.json có SHA-256 từng file);
//  - khối giữa marker unfloaty:start/end trong AGENTS.md / CLAUDE.md / .codex/config.toml;
//  - khoá "unfloaty" trong file MCP dạng JSON, và chỉ khi giá trị đúng là giá trị lệnh này ghi.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, rmdirSync, lstatSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { DEFAULT_SKILLS_DIR, DEFAULT_PACK_DIR } from './pack.mjs';

export const MANIFEST = '.unfloaty-install.json';
export const SKILLS = ['unfloaty', 'uxvocab'];
const GLOSSARY = { unfloaty: 'glossary-game.md', uxvocab: 'glossary-ui-ux.md' };
const SKILL_ROOT = { claude: '.claude/skills', codex: '.agents/skills', cursor: '.agents/skills', gemini: '.agents/skills', opencode: '.agents/skills', other: 'docs' };
export const AGENTS = Object.keys(SKILL_ROOT);
const MCP_JSON = { claude: '.mcp.json', cursor: '.cursor/mcp.json' };
const CODEX_TOML = '.codex/config.toml';
export const MCP_SERVER = { command: 'npx', args: ['-y', 'unfloaty', 'mcp'] };
const MD = { start: '<!-- unfloaty:start -->', end: '<!-- unfloaty:end -->' };
const TOML = { start: '# unfloaty:start', end: '# unfloaty:end' };
const TOML_BLOCK = `${TOML.start}\n[mcp_servers.unfloaty]\ncommand = "npx"\nargs = ["-y", "unfloaty", "mcp"]\n${TOML.end}`;

const sha = b => createHash('sha256').update(b).digest('hex');
const slash = p => p.split('\\').join('/');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);

/** Thay hoặc thêm khối giữa marker; block = null thì gỡ. Giữ kiểu xuống dòng của file. Ném lỗi khi marker hỏng. */
export function editBlock(text, block, m = MD) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const count = s => text.split(s).length - 1;
  const [ns, ne] = [count(m.start), count(m.end)];
  const [i, j] = [text.indexOf(m.start), text.indexOf(m.end)];
  if (ns !== ne || ns > 1 || (ns === 1 && j < i)) throw new Error('unfloaty markers are damaged or repeated; fix or remove them by hand');
  const body = block?.trim().replace(/\r?\n/g, eol);
  if (ns === 1) {
    const before = text.slice(0, i), after = text.slice(j + m.end.length);
    if (body != null) return before + body + after;
    const head = before.replace(/(\r?\n)+$/, ''), tail = after.replace(/^(\r?\n)+/, '');
    return head && tail ? head + eol + eol + tail : head ? head + eol : tail;
  }
  if (body == null) return text;
  return text.trim() ? text.replace(/(\r?\n)*$/, '') + eol + eol + body + eol : body + eol;
}

/** File mỗi skill đặt vào thư mục đích. root 'docs' = agent không hỗ trợ skill: chỉ một file glossary.md. */
function sourceFiles(skill, root, { skillsDir, packDir }) {
  if (root === 'docs') return new Map([['glossary.md', readFileSync(join(packDir, GLOSSARY[skill]))]]);
  const base = join(skillsDir, skill);
  return new Map(walk(base).map(f => [slash(relative(base, f)), readFileSync(f)]));
}

function readManifest(dir) {
  const f = join(dir, MANIFEST);
  if (!existsSync(f)) return null;
  const m = JSON.parse(readFileSync(f, 'utf8'));
  const bad = Object.keys(m.files ?? {}).some(p => p.startsWith('/') || p.includes('\\') || p.includes(':') || p.split('/').includes('..'));
  if (m.by !== 'unfloaty' || !m.files || bad) throw new Error(`${MANIFEST} is not valid`);
  return m;
}

/** File người dùng đã sửa so với lúc cài. */
const modified = (dir, man) => Object.entries(man.files).filter(([p, h]) => existsSync(join(dir, p)) && sha(readFileSync(join(dir, p))) !== h).map(([p]) => p);

/** Có liên kết tượng trưng trên đường dẫn thì từ chối, để không ghi ra ngoài dự án. */
function linkOnPath(root, rel) {
  let p = root;
  for (const part of rel.split('/')) { p = join(p, part); if (lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink()) return true; }
  return false;
}

/** File hướng dẫn cần chèn khối, theo cách từng agent đọc (docs/agent-install.md). */
export function guidanceFiles(root, agents) {
  const files = new Set();
  const has = f => existsSync(join(root, f));
  if (agents.some(a => a !== 'claude')) files.add('AGENTS.md');
  if (agents.includes('claude')) {
    // Có CLAUDE.md thì Claude Code không đọc AGENTS.md, trừ khi CLAUDE.md import nó.
    if (has('CLAUDE.md') && !/^@(\.\/)?AGENTS\.md\s*$/m.test(readFileSync(join(root, 'CLAUDE.md'), 'utf8'))) files.add('CLAUDE.md');
    else files.add('AGENTS.md');
  }
  return [...files];
}

/**
 * Tính thay đổi cho một lệnh. Trả { ops, conflicts, notes }; ops: { type: write|remove|removeDirIfEmpty, path, data }.
 * command: init | update | uninstall.
 */
export function plan(command, root, opts = {}) {
  const src = { skillsDir: opts.skillsDir ?? DEFAULT_SKILLS_DIR, packDir: opts.packDir ?? DEFAULT_PACK_DIR };
  const agents = opts.agents ?? AGENTS.filter(a => a !== 'other');
  const skills = opts.skills ?? SKILLS;
  const ops = [], conflicts = [], notes = [];
  const guard = (rel, fn) => { try { if (linkOnPath(root, rel)) throw new Error('is or is inside a symbolic link'); fn(); } catch (e) { conflicts.push(`${rel}: ${e.message}`); } };
  const write = (rel, data) => { const f = join(root, rel); if (!existsSync(f) || !readFileSync(f).equals(Buffer.from(data))) ops.push({ type: 'write', path: rel, data }); };

  const roots = command === 'init' ? [...new Set(agents.map(a => SKILL_ROOT[a]))] : [...new Set(Object.values(SKILL_ROOT))];
  let installed = 0;
  for (const r of roots) for (const skill of command === 'init' ? skills : SKILLS) {
    const rel = `${r}/${skill}`, dir = join(root, rel);
    guard(rel, () => {
      const man = readManifest(dir);
      if (!man && command !== 'init') return;
      if (!man && existsSync(dir) && (r !== 'docs' || existsSync(join(dir, 'glossary.md'))) && readdirSync(dir).length) throw new Error('already exists and was not installed by this command; remove or rename it first');
      installed++;
      const changed = man ? modified(dir, man) : [];
      if (command === 'uninstall') {
        for (const p of Object.keys(man.files)) if (existsSync(join(dir, p)) && !changed.includes(p)) ops.push({ type: 'remove', path: `${rel}/${p}` });
        ops.push({ type: 'remove', path: `${rel}/${MANIFEST}` }, { type: 'removeDirIfEmpty', path: rel });
        if (changed.length) notes.push(`${rel}: kept files you changed: ${changed.join(', ')}`);
        return;
      }
      if (changed.length && !opts.force) throw new Error(`you changed ${changed.join(', ')}; use --force to replace them`);
      const files = sourceFiles(skill, r, src);
      for (const p of files.keys()) if (man && !(p in man.files) && existsSync(join(dir, p))) throw new Error(`${p} is your own file but the new version also needs that name`);
      for (const [p, data] of files) write(`${rel}/${p}`, data);
      for (const p of Object.keys(man?.files ?? {})) if (!files.has(p) && existsSync(join(dir, p))) ops.push({ type: 'remove', path: `${rel}/${p}` });
      write(`${rel}/${MANIFEST}`, JSON.stringify({ by: 'unfloaty', files: Object.fromEntries([...files].map(([p, d]) => [p, sha(d)])) }, null, 2) + '\n');
    });
  }
  if (command !== 'init' && !installed) notes.push('No installed skills found here.');

  const snippet = readFileSync(join(src.packDir, 'templates', 'agent-snippet.md'), 'utf8');
  const editText = (rel, block, m) => guard(rel, () => {
    const f = join(root, rel), old = existsSync(f) ? readFileSync(f, 'utf8') : '';
    if (command !== 'init' && !old.includes(m.start) && !old.includes(m.end)) return;
    const next = editBlock(old, command === 'uninstall' ? null : block, m);
    if (next === old) return;
    if (!next.trim()) ops.push({ type: 'remove', path: rel }); else write(rel, next);
  });
  for (const f of command === 'init' ? guidanceFiles(root, agents) : ['AGENTS.md', 'CLAUDE.md']) editText(f, snippet, MD);

  if (command !== 'init' || opts.mcp) {
    for (const [agent, rel] of Object.entries(MCP_JSON)) {
      if (command === 'init' && !agents.includes(agent)) continue;
      guard(rel, () => {
        const f = join(root, rel);
        if (command !== 'init' && !existsSync(f)) return;
        const text = existsSync(f) ? readFileSync(f, 'utf8') : '{}';
        let j; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { if (command === 'init') throw new Error('is not plain JSON; add the server by hand'); return; }
        const cur = j?.mcpServers?.unfloaty;
        if (command !== 'init' && !cur) return;
        if (cur && !same(cur, MCP_SERVER)) { notes.push(`${rel}: left your own "unfloaty" server entry as it is`); return; }
        if (command === 'uninstall') { delete j.mcpServers.unfloaty; if (!Object.keys(j.mcpServers).length) delete j.mcpServers; } else if (cur) return; else (j.mcpServers ??= {}).unfloaty = MCP_SERVER;
        if (!Object.keys(j).length) return void ops.push({ type: 'remove', path: rel });
        const indent = text.match(/\n([ \t]+)"/)?.[1] ?? '  ';
        const eol = text.includes('\r\n') ? '\r\n' : '\n';
        write(rel, (JSON.stringify(j, null, indent) + '\n').replace(/\n/g, eol));
      });
    }
    if (command !== 'init' || agents.includes('codex')) guard(CODEX_TOML, () => {
      const f = join(root, CODEX_TOML), old = existsSync(f) ? readFileSync(f, 'utf8') : '';
      if (command === 'init' && !old.includes(TOML.start) && /^\s*\[\s*mcp_servers\s*\.\s*"?unfloaty"?\s*\]/m.test(old)) return void notes.push(`${CODEX_TOML}: left your own "unfloaty" server entry as it is`);
      editText(CODEX_TOML, TOML_BLOCK, TOML);
    });
  }
  return { ops, conflicts, notes };
}

export function apply(root, ops) {
  for (const op of ops) {
    const f = join(root, op.path);
    if (op.type === 'write') { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, op.data); }
    else if (op.type === 'remove') { rmSync(f, { force: true }); pruneEmpty(root, dirname(op.path)); }
    else pruneEmpty(root, op.path);
  }
}

/** Xoá thư mục rỗng từ dưới lên, không bao giờ xoá gốc dự án. */
function pruneEmpty(root, rel) {
  for (let r = slash(rel); r && r !== '.'; r = slash(dirname(r))) {
    const d = join(root, r);
    if (!existsSync(d)) continue;
    if (readdirSync(d).length) return;
    rmdirSync(d);
  }
}

export const HELP = `Usage:
  unfloaty init [options]        install the skills into this project
  unfloaty update [--force]      refresh installed skills to this version
  unfloaty uninstall             remove everything init added
  unfloaty mcp                   start the MCP server on stdio
  unfloaty --version

Options:
  --agent <list>   ${AGENTS.join(', ')} or all (default: all except other)
                   "other" is for agents without skill support: one file in docs/<skill>/
  --skill <list>   ${SKILLS.join(', ')} (default: both)
  --with-mcp       also register the MCP server (claude, cursor, codex)
  --dir <path>     project folder (default: current folder)
  --dry-run        show what would change, write nothing
  --force          replace installed skill files you changed`;

/** Chạy lệnh cài. Trả mã thoát: 0 xong, 1 xung đột (không ghi gì), 2 sai tham số. */
export function runInstall(argv, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const [command, ...rest] = argv;
  const opts = { force: false, mcp: false }; let dir = cwd, dry = false;
  const usage = msg => { error(`${msg}\n\n${HELP}`); return 2; };
  for (let i = 0; i < rest.length; i++) {
    const [flag, inline] = rest[i].split(/=(.*)/s);
    const value = () => inline ?? rest[++i];
    if (flag === '--force') opts.force = true;
    else if (flag === '--with-mcp') opts.mcp = true;
    else if (flag === '--dry-run') dry = true;
    else if (flag === '--dir') { dir = value(); if (!dir) return usage('--dir needs a path'); }
    else if (flag === '--agent' || flag === '--skill') {
      const allowed = flag === '--agent' ? AGENTS : SKILLS;
      const list = (value() ?? '').split(',').map(s => s.trim()).filter(Boolean);
      const bad = list.filter(x => x !== 'all' && !allowed.includes(x));
      if (!list.length || bad.length) return usage(`${flag}: ${bad.length ? `unknown value ${bad.join(', ')}` : 'needs a value'}`);
      opts[flag === '--agent' ? 'agents' : 'skills'] = list.includes('all') ? undefined : list;
    } else return usage(`Unknown option ${rest[i]}`);
  }
  if (!existsSync(dir)) return usage(`Folder not found: ${dir}`);
  const { ops, conflicts, notes } = plan(command, dir, opts);
  if (conflicts.length) { error(`Nothing was changed. Please resolve:\n${conflicts.map(c => `- ${c}`).join('\n')}`); return 1; }
  const shown = new Map();
  for (const op of ops) {
    const m = op.path.match(/^(.*\/(?:unfloaty|uxvocab))(?:\/|$)/);
    const key = `${op.type === 'write' ? 'write ' : 'remove'} ${m ? `${m[1]}/` : op.path}`;
    shown.set(key, (shown.get(key) ?? 0) + (op.type === 'removeDirIfEmpty' ? 0 : 1));
  }
  if (!dry) apply(dir, ops);
  for (const [k, n] of shown) log(`${dry ? '[dry run] ' : ''}${k}${n > 1 ? ` (${n} files)` : ''}`);
  if (!ops.length) log('Nothing to change.');
  for (const n of notes) log(`Note: ${n}`);
  if (command === 'init' && ops.length && !dry) log('Done. Restart your agent, then try: "Use the uxvocab skill. Make a landing page for a small coffee roastery."');
  return 0;
}
