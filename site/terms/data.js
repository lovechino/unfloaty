// Reads the published skills at build time. Nothing on the page is typed by hand, so it cannot drift from what gets installed.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentFiles, REPO } from '../agent-files.js';

const root = process.env.UNFLOATY_REPO ?? fileURLToPath(new URL('../..', import.meta.url));
const part = (md, h) => (md.split(`\n## ${h}\n`)[1] ?? '').split('\n## ')[0].trim();
const plain = s => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/(\d)-(\d)/g, '$1–$2').replace(/ ?\((?:https?:[^)]*|references\/[^)]*)\)/g, '').trim();
const bullets = s => s.match(/^- .*$/gm)?.map(l => l.slice(2)) ?? [];

function details(md) {
  const values = bullets(part(md, 'Suggested parameters')).map(l => l.match(/^`([^`]+)`: (.*)$/)).filter(Boolean).map(([, key, v]) => {
      const unit = key.match(/_(ms|px)$/)?.[1], fps = /_frames_60fps$/.test(key);
      return { name: key.replace(/_(ms|px|frames_60fps)$/, '').replaceAll('_', ' '), value: plain(v) + (unit ? ` ${unit}` : fps ? ' frames at 60 fps' : '') };
    });
  return {
    // one name with two units (milliseconds and frames) is one line
    values: values.filter((v, i) => values.findIndex(o => o.name === v.name) === i).map(v => ({ name: v.name, value: values.filter(o => o.name === v.name).map(o => o.value).join(', or ') })),
    steps: (part(md, 'How to implement').match(/^\d+\. .*$/gm) ?? []).map(l => plain(l.replace(/^\d+\. /, ''))),
  };
}
function direct(skill, f) { // a skill the text files do not cover yet
  const id = f.replace('.md', ''), md = readFileSync(join(root, 'skills', skill, 'references/terms', f), 'utf8').replaceAll('\r\n', '\n'), meta = md.match(/^id: .*$/m)?.[0] ?? '';
  return { id, skill, name: md.match(/^# (.*)$/m)[1], category: meta.match(/category: ([^·]*)/)?.[1].trim(), aliases: (meta.match(/aliases: (.*)$/)?.[1].split(', ') ?? []).filter(a => !/[^\x00-\x7f]/.test(a)), definition: part(md, 'Definition'), says: bullets((part(md, 'What users say').split('English:\n')[1] ?? '')).map(s => s.replace(/^"|"$/g, '')), page: `${REPO}/blob/main/skills/${skill}/references/terms/${f}`, ...details(md) };
}

export function termData(demos = []) {
  const files = agentFiles(root), terms = JSON.parse(files['terms.json']).terms.map(t => ({ ...t, page: `./${t.id}.md`, ...details(files[`terms/${t.id}.md`]) }));
  const known = new Set(terms.map(t => t.id));
  for (const skill of readdirSync(join(root, 'skills'))) {
    const dir = join(root, 'skills', skill, 'references/terms');
    if (existsSync(dir)) for (const f of readdirSync(dir).filter(f => f.endsWith('.md') && !known.has(f.replace('.md', ''))).sort()) terms.push(direct(skill, f));
  }
  for (const t of terms) { t.game = t.skill.startsWith('unfloaty'); t.aliases = t.aliases.filter(Boolean); t.demos = demos.filter(d => d.terms?.some(x => x.id === t.id)).map(d => ({ slug: d.slug, title: d.title })); }
  for (const d of demos) for (const x of d.terms ?? []) if (x.glossary !== false && !terms.some(t => t.id === x.id)) // glossary: false marks a technique that no skill lists yet, so the page shows it without a link
    throw Error(`The demo ${d.slug} uses the term ${x.id}, which no skill has`);
  // Requests the skills answer with a question instead of a guess, and the choices they offer.
  const ask = Object.entries(files).filter(([f]) => /^asking-back-/.test(f)).map(([, md]) => ({
    phrases: [...md.matchAll(/^- "(.*)"$/gm)].map(m => m[1]),
    areas: bullets(md).map(l => l.match(/^\*\*([^*]+)\*\*: (.*)$/)).filter(Boolean).map(([, area, l]) => ({ area, ids: [...l.matchAll(/`([\w-]+)`/g)].map(m => m[1]).filter(id => terms.some(t => t.id === id)) })).filter(a => a.ids.length),
  })).filter(a => a.phrases.length && a.areas.length);
  return { terms, ask };
}
