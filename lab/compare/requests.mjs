// Requests for the before/after comparison (same task, with and without the skill) and for skill selection. Pure functions.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT = join(import.meta.dirname, '..', '..');
export const SIDES = ['without', 'with'];
export const SKILL_FOR = { game: 'unfloaty', page: 'uxvocab' };
/** Set 1 is prompts.json, set 2 is prompts-2.json. Only set 1 has the skill-selection questions. */
export const loadPrompts = (set = '1') => {
  if (!/^[12]$/.test(set)) throw new Error(`Unknown prompt set: ${set}. Use 1 or 2.`);
  return JSON.parse(readFileSync(join(import.meta.dirname, set === '1' ? 'prompts.json' : `prompts-${set}.json`), 'utf8'));
};
const text = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').trim();
export const sha12 = s => createHash('sha256').update(s).digest('hex').slice(0, 12);

const COMMON = `Return the complete result as one HTML file inside a single \`\`\`html code block, and nothing else inside that block.
You cannot ask questions, run commands or open files here. Where something is open, decide.
No network is available: no external fonts, images, scripts or styles. Draw what you need with HTML, CSS, SVG or canvas.
Write visible text in the language of the request.`;
export const TASK = {
  game: `You build small browser games with Phaser 3.90.
Load the engine with <script src="phaser.min.js"></script>; it is already there. Use a 960 by 600 game with arcade physics.
Controls: arrow keys to move, Up or Space to jump, X to attack or act. Show the controls on screen.
Store the game in window.__game. Play starts at once in a scene called 'main', which keeps the player character, a physics sprite, in this.player. ${COMMON}`,
  page: `You build web pages and app screens. ${COMMON}`,
};

/**
 * The files an agent could have opened. It cannot open any here, so a game gets every term (a whole game touches most of them),
 * and a page gets the terms SKILL.md names plus the ones the lookup finds.
 */
export async function skillFiles(kind, prompt, root = ROOT) {
  const dir = join(root, 'skills', SKILL_FOR[kind]);
  const files = ['SKILL.md', 'references/INDEX.md', kind === 'page' ? 'references/slop-signs.md' : 'references/testing.md'];
  const { lookup } = await import(pathToFileURL(join(dir, 'scripts', 'lookup.mjs')).href);
  const glossary = JSON.parse(text(join(dir, 'assets', 'glossary.json')));
  const named = glossary.terms.map(t => t.id).filter(id => kind === 'game' || text(join(dir, 'SKILL.md')).includes(`\`${id}\``));
  const hits = lookup(glossary, prompt, 5).filter(h => h.file.startsWith('references/terms/')).map(h => h.file);
  files.push(...new Set([...hits, ...named.map(id => `references/terms/${id}.md`)]));
  const code = join(dir, '..', 'unfloaty-2d', 'assets', 'code', 'phaser'); // the games in this test are 2D
  if (kind === 'game') files.push('../unfloaty-2d/SKILL.md', '../unfloaty-2d/references/engine-notes.md', ...readdirSync(code).sort().map(f => `../unfloaty-2d/assets/code/phaser/${f}`));
  return files.map(f => ({ file: f, text: text(join(dir, f)) }));
}

const params = (model, system, user, max_tokens, effort) => ({
  model, max_tokens, output_config: { effort }, system: [{ type: 'text', text: system }], messages: [{ role: 'user', content: user }],
});

/** Two requests per prompt. They differ only in the skill block. */
export async function buildRequests({ builds }, { model, root = ROOT }) {
  const out = [];
  for (const b of builds) {
    const files = await skillFiles(b.kind, b.prompt, root);
    const block = `\n\nThe skill below is installed. Follow it as far as you can here; you cannot run its scripts.\n<skill>\n${files.map(f => `<file path="${f.file}">\n${f.text}\n</file>`).join('\n')}\n</skill>`;
    for (const side of SIDES) out.push({ custom_id: `${b.id}.${side}`, params: params(model, TASK[b.kind] + (side === 'with' ? block : ''), b.prompt, 32000, 'medium') });
  }
  return out;
}

/** Other skills an agent may have installed, so that "none of ours" is a real option. */
const OTHERS = {
  'pdf-tools': 'Reads, fills, merges and splits PDF files.',
  'spreadsheets': 'Creates and edits spreadsheets, formulas and charts from tabular data.',
  'code-review': 'Reviews a diff or a pull request for bugs before merging.',
  'release-notes': 'Writes release notes and changelogs from commit history.',
};
export function skillDescriptions(root = ROOT) {
  return Object.fromEntries(Object.values(SKILL_FOR).map(s => [s, JSON.parse(text(join(root, 'skills', s, 'SKILL.md')).match(/^description: (.+)$/m)[1])]));
}
export function routingRequests({ routing }, { model, root = ROOT }) {
  const list = Object.entries({ ...skillDescriptions(root), ...OTHERS }).sort(([a], [b]) => a.localeCompare(b)).map(([n, d]) => `- ${n}: ${d}`).join('\n');
  const system = `You are a coding agent. These skills are installed. Before you start a task you may load the ones that would clearly help with it, or none.\n\n${list}\n\nDo not do the task. Reply with one line of JSON only: {"skills": ["name"]} or {"skills": []}.`;
  return routing.map(r => ({ custom_id: r.id, params: params(model, system, r.prompt, 4000, 'low') }));
}

/** The skills named in a reply, or null when the reply is not usable. */
export function parseChoice(reply) {
  const m = /\{[^{}]*"skills"\s*:\s*\[[^\]]*\][^{}]*\}/.exec(reply ?? '');
  try { const s = JSON.parse(m[0]).skills; return s.every(x => typeof x === 'string') ? s : null; } catch { return null; }
}
