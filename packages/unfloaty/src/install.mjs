// unfloaty init / update / uninstall (M7). Không gọi mạng, không dependency.
// Nguyên tắc: tính toàn bộ thay đổi trước (plan), có xung đột thì dừng và không ghi gì. Chỉ đụng tới:
//  - thư mục skill do lệnh này tạo (nhận ra bằng .unfloaty-install.json có SHA-256 từng file);
//  - khối giữa marker unfloaty:start/end trong AGENTS.md / CLAUDE.md / .codex/config.toml;
//  - khoá "unfloaty" trong file MCP dạng JSON, và chỉ khi giá trị đúng là giá trị lệnh này ghi.
// Phạm vi global (gốc = thư mục home) chỉ ghi thư mục skill, không sửa file hướng dẫn hay cấu hình MCP nào.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, rmdirSync, lstatSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { DEFAULT_SKILLS_DIR, DEFAULT_PACK_DIR } from './pack.mjs';
import { TARGETS, DIMS, PARTS, SKILLS, targetOf, skillsOf, withCore, partOf, isCore, isAlone, dimSkills, comingSoon } from './parts.mjs';
import { openPrompts, Cancelled } from './prompt.mjs';

export const MANIFEST = '.unfloaty-install.json';
export { SKILLS, PARTS };
const VERSION = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8')).version;
const GLOSSARY = { unfloaty: 'glossary-game.md', uxvocab: 'glossary-ui-ux.md', uxmotion: 'glossary-web-motion.md' };
const SKILL_ROOT = { claude: '.claude/skills', codex: '.agents/skills', cursor: '.agents/skills', gemini: '.agents/skills', opencode: '.agents/skills', other: 'docs' };
export const AGENTS = Object.keys(SKILL_ROOT);
const MCP_JSON = { claude: '.mcp.json', cursor: '.cursor/mcp.json' };
const CODEX_TOML = '.codex/config.toml';
export const MCP_SERVER = { command: 'npx', args: ['-y', 'unfloaty', 'mcp'] };
/** Lệnh thêm MCP cho mọi dự án: chỉ in ra, người dùng tự chạy. */
const GLOBAL_MCP = {
  claude: 'Claude Code: claude mcp add --scope user unfloaty -- npx -y unfloaty mcp',
  codex: 'Codex: codex mcp add unfloaty -- npx -y unfloaty mcp',
  cursor: `Cursor: add this under "mcpServers" in ~/.cursor/mcp.json: "unfloaty": ${JSON.stringify(MCP_SERVER)}`,
};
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

/** File mỗi skill đặt vào thư mục đích. root 'docs' = agent không hỗ trợ skill: chỉ một file glossary.md, có đủ ghi chú 2D và 3D. */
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

/** Bản cài từ 0.3.1 trở về trước: manifest không có `part`, và skill unfloaty khi đó gồm luôn ghi chú 2D và 3D. */
const isLegacy = (man, skill) => !!man && !man.part && isCore(skill) && !isAlone(skill) && dimSkills(skill).length > 0;

/** Skill nào bị gỡ khỏi một thư mục gốc. have: Map skill → manifest. Lõi đi theo khi không còn phần nào cần nó; mảng `alone` thì mỗi skill chỉ đi khi được gọi tên hoặc khi gỡ cả mảng. */
function toRemove(have, { parts, skills }) {
  if (!parts && !skills) return new Set(have.keys());
  const out = new Set(), old = [...have].filter(([s, m]) => isLegacy(m, s)).map(([s]) => s);
  for (const [t, { core, dims, alone }] of Object.entries(TARGETS)) {
    if (alone && skills) { for (const s of skills) if (targetOf(s) === t && have.has(s)) out.add(s); continue; }
    const mine = DIMS.map(d => dims[d]).filter(Boolean), picked = parts ? DIMS.filter(d => parts.includes(`${t}-${d}`)) : DIMS.filter(d => dims[d] && skills.includes(dims[d]));
    const whole = parts ? picked.length === DIMS.length || (picked.length && !mine.length) : skills.includes(core);
    if (whole) { for (const s of [core, ...mine]) if (have.has(s)) out.add(s); continue; }
    if (!picked.length) continue;
    if (old.includes(core)) throw new Error('was installed by an older version, with 2D and 3D in one skill; run update first, then remove one part');
    const gone = picked.map(d => dims[d]).filter(s => have.has(s));
    for (const s of gone) out.add(s);
    if (!alone && gone.length && have.has(core) && !mine.some(s => have.has(s) && !out.has(s))) out.add(core);
  }
  return out;
}

/**
 * Tính thay đổi cho một lệnh. Trả { ops, conflicts, notes, skills }; ops: { type: write|remove|removeDirIfEmpty, path, data }.
 * command: init | update | uninstall. opts.parts hoặc opts.skills = phần được chọn (không có = tất cả).
 * opts.scope = 'global' thì root là thư mục home; opts.otherRoot = gốc của phạm vi kia, để báo khi một skill có ở cả hai.
 */
export function plan(command, root, opts = {}) {
  const src = { skillsDir: opts.skillsDir ?? DEFAULT_SKILLS_DIR, packDir: opts.packDir ?? DEFAULT_PACK_DIR };
  const agents = opts.agents ?? AGENTS.filter(a => a !== 'other');
  const scope = opts.scope ?? 'project', selected = opts.parts ? skillsOf(opts.parts) : opts.skills ? withCore(opts.skills) : SKILLS;
  const ops = [], conflicts = [], notes = [], done = new Set(), doubled = new Set();
  const guard = (rel, fn) => { try { if (linkOnPath(root, rel)) throw new Error('is or is inside a symbolic link'); fn(); } catch (e) { conflicts.push(`${rel}: ${e.message}`); } };
  const write = (rel, data) => { const f = join(root, rel); if (!existsSync(f) || !readFileSync(f).equals(Buffer.from(data))) ops.push({ type: 'write', path: rel, data }); };

  const roots = command === 'init' ? [...new Set(agents.map(a => SKILL_ROOT[a]))] : [...new Set(Object.values(SKILL_ROOT))].filter(r => scope === 'project' || r !== 'docs');
  let installed = 0, left = 0;
  for (const r of roots) {
    const have = new Map();
    for (const skill of SKILLS) {
      // Liên kết hoặc thư mục không phải của mình (ví dụ do skills CLI tạo) chỉ là xung đột khi lệnh này cần tới nó.
      const rel = `${r}/${skill}`, dir = join(root, rel);
      if (!existsSync(join(dir, MANIFEST)) || (command === 'init' && linkOnPath(root, rel) && !selected.includes(skill))) continue;
      guard(rel, () => have.set(skill, readManifest(dir)));
    }
    installed += have.size;
    const old = r === 'docs' ? [] : [...have].filter(([s, m]) => isLegacy(m, s)).map(([s]) => s);
    let list = [];
    if (command === 'uninstall') {
      try { list = [...toRemove(have, opts)]; } catch (e) { conflicts.push(`${r}/${old[0]}: ${e.message}`); }
      left += have.size - list.length;
    }
    else {
      const want = new Set([...(command === 'init' ? selected : have.keys()), ...old.flatMap(dimSkills)]);
      list = SKILLS.filter(s => want.has(s) && (r !== 'docs' || GLOSSARY[s]));
      for (const s of old) if (want.has(s)) notes.push(`${r}/${s}: the older version had 2D and 3D in one skill; it is now split into ${[s, ...dimSkills(s)].join(', ')}`);
    }
    for (const skill of list) {
      const rel = `${r}/${skill}`, dir = join(root, rel);
      guard(rel, () => {
        const man = have.get(skill) ?? null;
        if (!man && existsSync(dir) && (r !== 'docs' || existsSync(join(dir, 'glossary.md'))) && readdirSync(dir).length) throw new Error('already exists and was not installed by this command; remove or rename it first');
        done.add(skill);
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
        write(`${rel}/${MANIFEST}`, JSON.stringify({ by: 'unfloaty', version: VERSION, part: partOf(skill), scope, files: Object.fromEntries([...files].map(([p, d]) => [p, sha(d)])) }, null, 2) + '\n');
        if (command === 'init' && r !== 'docs' && opts.otherRoot && resolve(opts.otherRoot) !== resolve(root) && existsSync(join(opts.otherRoot, rel, 'SKILL.md'))) doubled.add(skill);
      });
    }
  }
  if (command !== 'init' && !installed) notes.push('No installed skills found here.');
  else if (command === 'uninstall' && !done.size && !conflicts.length) notes.push('That part is not installed here.');
  if (doubled.size) notes.push(`${[...doubled].join(', ')} ${doubled.size > 1 ? 'are' : 'is'} also installed ${scope === 'global' ? 'in this project' : 'for all your projects'}, so your agent may see two copies`);
  const result = { ops, conflicts, notes, skills: [...done] };
  if (scope === 'global') {
    if (command === 'init' && opts.mcp) { const cmds = agents.map(a => GLOBAL_MCP[a]).filter(Boolean); notes.push(cmds.length ? `The MCP server was not added. To add it for all your projects:\n  ${cmds.join('\n  ')}` : 'The MCP server was not added: there is no known command for this agent'); }
    return result;
  }
  if (command === 'uninstall' && left) return result; // còn skill khác thì giữ khối hướng dẫn và MCP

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
  return result;
}

/** Thư mục skill dùng chung trong home: không xoá dù đã rỗng. */
const KEEP_GLOBAL = new Set(Object.values(SKILL_ROOT));

export function apply(root, ops, scope = 'project') {
  const keep = scope === 'global' ? KEEP_GLOBAL : new Set();
  for (const op of ops) {
    const f = join(root, op.path);
    if (op.type === 'write') { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, op.data); }
    else if (op.type === 'remove') { rmSync(f, { force: true }); pruneEmpty(root, dirname(op.path), keep); }
    else pruneEmpty(root, op.path, keep);
  }
}

/** Xoá thư mục rỗng từ dưới lên, không bao giờ xoá gốc dự án. */
function pruneEmpty(root, rel, keep) {
  for (let r = slash(rel); r && r !== '.' && !keep.has(r); r = slash(dirname(r))) {
    const d = join(root, r);
    if (!existsSync(d)) continue;
    if (readdirSync(d).length) return;
    rmdirSync(d);
  }
}

export const HELP = `Usage:
  unfloaty init [options]        install skills; asks what to install when run in a terminal
  unfloaty update [--force]      refresh installed skills to this version
  unfloaty uninstall [options]   remove everything init added, or only the parts you name
  unfloaty list                  show the parts and what is installed; changes nothing
  unfloaty mcp                   start the MCP server on stdio
  unfloaty --version

What to install (without these and without a terminal: everything):
  --target <list>  ${Object.keys(TARGETS).join(', ')} or all
  --dim <list>     2d, 3d or both
  --parts <list>   ${PARTS.join(', ')}; instead of --target and --dim
  --skill <list>   ${SKILLS.join(', ')}
  --all            everything

Where:
  --scope <name>   project (default) or global, for all your projects; also -p and -g
  --dir <path>     project folder (default: current folder)
  --agent <list>   ${AGENTS.join(', ')} or all (default: all except other)
                   "other" is for agents without skill support: one file in docs/<skill>/

Other:
  -y, --yes        ask nothing; use the default for anything you did not choose
  --with-mcp       also register the MCP server (claude, cursor, codex); with -g, print the command instead
  --dry-run        show what would change, write nothing
  --force          replace installed skill files you changed`;

/** Đọc tham số. Trả { error } hoặc { command, dir, dry, list, help, picked, opts }. */
export function parseArgs(argv) {
  const [command, ...rest] = argv, opts = { force: false, mcp: false }, seen = new Set(), scopes = new Set();
  const out = { command, dry: false, list: command === 'list', yes: false, opts };
  const allowed = { '--agent': AGENTS, '--skill': SKILLS, '--target': Object.keys(TARGETS), '--dim': DIMS, '--parts': PARTS };
  const got = {};
  for (let i = 0; i < rest.length; i++) {
    const [flag, inline] = rest[i].split(/=(.*)/s);
    const value = () => { if (inline !== undefined) return inline; const v = rest[i + 1]; if (v === undefined || v.startsWith('-')) return ''; i++; return v; };
    if (flag in allowed) {
      const list = value().split(',').map(s => s.trim().toLowerCase()).filter(Boolean), all = list.includes('all') || (flag === '--dim' && list.includes('both'));
      const bad = list.filter(x => x !== 'all' && !(flag === '--dim' && x === 'both') && !allowed[flag].includes(x));
      if (!list.length || bad.length) return { error: `${flag}: ${bad.length ? `unknown value ${bad.join(', ')}` : 'needs a value'}` };
      got[flag] = all ? null : list; seen.add(flag);
    } else if (flag === '--dir') { out.dir = value(); if (!out.dir) return { error: '--dir needs a path' }; }
    else if (flag === '--scope') { const v = value(); if (!['project', 'global'].includes(v)) return { error: `--scope: ${v ? `unknown value ${v}` : 'needs a value'}` }; scopes.add(v); }
    else if (inline !== undefined) return { error: `Unknown option ${rest[i]}` };
    else if (flag === '-g') scopes.add('global');
    else if (flag === '-p') scopes.add('project');
    else if (flag === '--all') seen.add(flag);
    else if (flag === '-y' || flag === '--yes') out.yes = true;
    else if (flag === '--list') out.list = true;
    else if (flag === '--force') opts.force = true;
    else if (flag === '--with-mcp') opts.mcp = true;
    else if (flag === '--dry-run') out.dry = true;
    else if (flag === '-h' || flag === '--help') out.help = true;
    else return { error: `Unknown option ${rest[i]}` };
  }
  const ways = [['--target', '--dim'], ['--parts'], ['--skill'], ['--all']].map(w => w.filter(f => seen.has(f))).filter(w => w.length);
  if (ways.length > 1) return { error: `${ways.flat().join(' and ')} cannot be used together` };
  if (scopes.size > 1) return { error: 'Choose one scope: project or global' };
  opts.scope = [...scopes][0];
  if (opts.scope === 'global' && out.dir) return { error: '--dir is for a project; it cannot be used with the global scope' };
  if (opts.scope === 'global' && got['--agent']?.includes('other')) return { error: '--agent other writes into a project\'s docs folder; it cannot be used with the global scope' };
  if (command === 'update' && ways.length && !seen.has('--skill')) return { error: `update refreshes whatever is installed; it does not take ${ways.flat().join(' or ')}` };
  out.picked = ways.length > 0;
  opts.agents = got['--agent'] ?? undefined;
  opts.skills = got['--skill'] ?? undefined;
  if (seen.has('--parts')) opts.parts = got['--parts'] ?? PARTS;
  if (seen.has('--target') || seen.has('--dim')) opts.parts = (got['--target'] ?? Object.keys(TARGETS)).flatMap(t => (got['--dim'] ?? DIMS).map(d => `${t}-${d}`));
  return out;
}

const homeRoot = env => env.UNFLOATY_HOME || homedir();

/** Các câu hỏi khi chạy trong terminal; Enter liên tục ra: dự án này, chọn từng phần, game và web, 2D. */
async function ask(ui, opts, dir) {
  opts.scope ??= opts.agents?.includes('other') ? 'project' : await ui.select('Where should the skills go?', [
    { value: 'project', label: 'This project', hint: dir, checked: true }, { value: 'global', label: 'All my projects', hint: '~/.claude/skills and ~/.agents/skills' }]);
  if (await ui.select('What do you want to install?', [{ value: 'some', label: 'Let me choose', checked: true }, { value: 'all', label: 'Everything' }]) === 'all') return;
  const targets = await ui.multiselect('What do you build?', [
    ...Object.entries(TARGETS).map(([value, t]) => ({ value, label: t.label, hint: t.hint, checked: true })),
    ...Object.values(TARGETS).flatMap(t => DIMS.filter(d => !t.dims[d]).map(d => ({ label: t.soon[d], disabled: true })))]);
  const dims = targets.some(t => !TARGETS[t].alone)
    ? await ui.multiselect('Is your game 2D or 3D?', [{ value: '2d', label: '2D', hint: 'Phaser and Godot', checked: true }, { value: '3d', label: '3D', hint: 'Godot and Roblox, small so far' }]) : DIMS;
  opts.parts = targets.flatMap(t => (TARGETS[t].alone ? DIMS : dims).map(d => `${t}-${d}`));
}

/** Câu thử in ra sau khi cài, hợp với phần vừa cài. */
const tryLine = skills => skills.includes('unfloaty-3d') && !skills.includes('unfloaty-2d') ? 'The camera does not move when I land a hit.'
  : skills.includes('unfloaty') ? 'Hits feel weak.' : !skills.includes('uxvocab') ? 'I lose track of the row when the list is sorted.' : 'Use the uxvocab skill to check this page for faults.';

function printList(log, dir, home) {
  log('Parts:');
  for (const p of PARTS) log(`  ${p}  ${skillsOf([p]).join(', ')}${comingSoon([p]).map(s => ` (${s}: coming soon)`)}`);
  for (const [title, root, roots] of [[`This project (${dir})`, dir, Object.values(SKILL_ROOT)], ['All your projects (~)', home, Object.values(SKILL_ROOT).filter(r => r !== 'docs')]]) {
    log(`\n${title}:`); let n = 0;
    for (const r of new Set(roots)) for (const s of SKILLS) {
      const at = join(root, r, s); let man;
      try { man = readManifest(at); } catch (e) { log(`  ${r}/${s}  ${e.message}`); n++; continue; }
      if (!man) continue;
      const changed = modified(at, man); n++;
      log(`  ${r}/${s}  ${man.version ?? '0.3.1 or older'}${changed.length ? `  you changed: ${changed.join(', ')}` : ''}`);
    }
    if (!n) log('  nothing installed');
  }
}

/** Chạy lệnh cài. Trả mã thoát: 0 xong, 1 xung đột hoặc người dùng dừng (không ghi gì), 2 sai tham số. */
export async function runInstall(argv, { log = console.log, error = console.error, cwd = process.cwd(), stdin = process.stdin, stdout = process.stdout, env = process.env } = {}) {
  const args = parseArgs(argv), { command, dry, opts } = args;
  const usage = msg => { error(`${msg}\n\n${HELP}`); return 2; };
  if (args.error) return usage(args.error);
  if (args.help) { log(HELP); return 0; }
  const dir = args.dir ?? cwd, home = homeRoot(env);
  if (!existsSync(dir)) return usage(`Folder not found: ${dir}`);
  if (args.list) { printList(log, dir, home); return 0; }
  const asking = command === 'init' && !args.picked && !args.yes && stdin.isTTY && stdout.isTTY && !env.CI;
  let ui;
  try {
    if (asking) { ui = openPrompts(stdin, stdout); await ask(ui, opts, dir); }
    const scope = opts.scope ??= 'project', root = scope === 'global' ? home : dir;
    opts.otherRoot = scope === 'global' ? dir : home;
    const { ops, conflicts, notes, skills } = plan(command, root, opts);
    if (conflicts.length) { error(`Nothing was changed. Please resolve:\n${conflicts.map(c => `- ${scope === 'global' ? '~/' : ''}${c}`).join('\n')}`); return 1; }
    const shown = new Map(), folder = new RegExp(`^(.*/(?:${SKILLS.join('|')}))(?:/|$)`);
    for (const op of ops) {
      const m = op.path.match(folder);
      const key = `${op.type === 'write' ? 'write ' : 'remove'} ${scope === 'global' ? '~/' : ''}${m ? `${m[1]}/` : op.path}`;
      shown.set(key, (shown.get(key) ?? 0) + (op.type === 'removeDirIfEmpty' ? 0 : 1));
    }
    for (const [k, n] of shown) log(`${dry ? '[dry run] ' : ''}${k}${n > 1 ? ` (${n} files)` : ''}`);
    if (asking && !dry && ops.length && !await ui.confirm('Install?')) { log('Nothing was changed.'); return 1; }
    if (!dry) apply(root, ops, scope);
    if (!ops.length) log('Nothing to change.');
    for (const n of notes) log(`Note: ${n}`);
    if (command !== 'init') return 0;
    const soon = args.picked && opts.parts ? comingSoon(opts.parts) : [];
    if (soon.length) log(`Note: coming soon: ${soon.join(', ')}. Until then web-3d is uxvocab only.`);
    if (opts.skills?.includes('unfloaty') && !skills.some(s => s.startsWith('unfloaty-'))) log('Note: unfloaty alone has no notes for Phaser, Roblox or most of Godot. Add them with --target game --dim 2d (or 3d).');
    if (ops.length && !args.picked && !asking) log(`${dry ? 'This would install' : 'Installed'} every part. Use --target and --dim to choose.`);
    if (ops.length && !dry) log(`Done. Restart your agent, then try: "${tryLine(skills)}"`);
    return 0;
  } catch (e) {
    if (!(e instanceof Cancelled)) throw e;
    log('Cancelled. Nothing was changed.'); return 1;
  } finally { ui?.close(); }
}
