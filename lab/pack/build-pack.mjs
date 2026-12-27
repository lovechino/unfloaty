// Sinh skills/ và pack/ (phần ship cho người dùng) từ glossary đã duyệt. Không sửa tay file trong hai thư mục này: chạy lại script.
//
//   npm run build:pack                  # các domain có đủ dữ liệu
//   npm run build:pack -- --check       # không ghi, báo lỗi nếu pack/ lệch với glossary (dùng được trong CI)
//
// Tuỳ chọn: <dir>/pack_notes_v0.json (định nghĩa tiếng Anh, cách cài, lỗi hay gặp, khi nào hỏi lại, liên quan),
// ghép theo id; chỉ được có mục accepted.
// Đầu vào mỗi domain: <dir>/glossary_<v>.json + <dir>/selection_<v>.json (v = `version` của domain, mặc định v0). Chỉ lấy mục `accepted`; mục `clarify-only` chỉ vào references/clarify.md.
// Đầu ra (xem docs/skill-pack.md):
//   skills/<skill>/SKILL.md, references/{INDEX.md,clarify.md,terms/<id>.md} (game thêm testing.md, assets/code/), assets/{glossary.json,glossary.schema.json},
//   scripts/lookup.mjs, LICENSE.md, ATTRIBUTION.md; riêng uxvocab thêm references/slop-signs.md, assets/signs.json, scripts/check.mjs
//   pack/glossary-<domain>.md   — một file Markdown cho agent không hỗ trợ skill/MCP
//   pack/templates/agent-snippet.md — khối chèn vào CLAUDE.md / AGENTS.md / rules (giữa marker unfloaty)
// Không đưa vào pack: raw/, candidates, seed, dataset/case, lời giải, mutant (xem "Pack" trong docs/CLAUDE.md).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { assertNodeVersion, isMainModule } from '../core/node-version.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
export const SCHEMA_VERSION = '1';
export const PACK_VERSION = '0.2.0';

/** Cấu hình từng domain. `ready` = có đủ file đầu vào. */
export const DOMAINS = [
  {
    domain: 'game',
    dir: 'data/glossary',
    version: 'v1', // glossary/selection v1; pack_notes và lookup_cues = v0 + phần thêm v1
    testing: 'testing_v1.md', // → references/testing.md
    code: 'data/code', // → assets/code/ (chép nguyên, đã chạy trên engine thật trong tests/engine-code-*.test.mjs)
    skill: 'unfloaty',
    title: 'Game feel vocabulary (2D platformer / action)',
    description: 'Fixes games that feel floaty, weak or unresponsive by turning a vague complaint into the precise mechanic behind it, with suggested parameters. Movement and jumping ("I pressed jump at the edge but fell", "every jump is the same height", "nhảy hụt mép oan"): coyote time, jump buffer, variable jump height, wall jump, ledge grab, delta time. Combat and hits ("hits feel weak", "touching an enemy drains all my health", "đánh không có lực"): hitstop, knockback, hitbox, mercy invincibility, cooldown, animation priority. Visual effects ("explosions feel weak", "landing looks empty"): screen shake, hit particles, hit flash, squash and stretch, landing dust. Use when a user describes how a 2D action game should feel without naming the mechanic, or before implementing such mechanics in Phaser or a similar engine. Asks back when the complaint is too broad. Covers Vietnamese and English phrasing.',
    engine_note: 'Phaser 3.90, 2D platformer (the scope the glossary was built for). The visual effect terms are newer and have not been evaluated yet.',
  },
  {
    domain: 'ui-ux',
    dir: 'data/domains/ui-ux',
    skill: 'uxvocab',
    title: 'UI/UX design vocabulary',
    description: 'Designs and fixes web and app interfaces so they look intentional instead of generic or AI-made. Use when creating a page, screen, component or landing page, or when a user says how a UI should look or behave without naming the technique: "make it look modern", "it looks AI-generated", "font sizes are all over the place", "the text jumps while I read", "the like button takes a second to change", "nút nhỏ quá bấm hay trượt", "nhìn rối mắt", "làm cho sang hơn". Maps the wording to precise terms with defaults, how-to steps and pitfalls: type scale, grid, colour scheme, contrast, line length, whitespace, design tokens, layout shift, skeleton screen, optimistic UI, debounce, toast, modal, focus indicator, touch target, reduced motion. Includes a checklist of common AI-design signs to avoid. Asks back when the request is too broad. Covers Vietnamese and English phrasing.',
    ui: true,
    engine_note: 'Web front-end (HTML/CSS/JS), framework-agnostic.',
  },
];

const read = f => JSON.parse(readFileSync(f, 'utf8'));

/** Giấy phép của một nguồn, viết lại cho người dùng quốc tế (nguồn ngoài CC chỉ được dùng làm bằng chứng URL). */
export const packLicense = p => p.source === 'external' ? 'not CC: URL used as evidence only, no content included' : (p.license ?? null);

/** Ghép phần thêm của phiên bản mới vào bản v0. Trùng id mà không ghi rõ trong `replaces` thì báo lỗi, để không lặng lẽ ghi đè bản cũ. */
export function mergeAdditions(base, extra, keys) {
  if (!base || !extra) return base ?? extra;
  const out = { ...base };
  for (const k of keys) {
    for (const id of Object.keys(extra[k] ?? {})) if (base[k]?.[id] && !extra.replaces?.includes(id)) throw new Error(`${k}: "${id}" đã có ở bản trước`);
    out[k] = { ...base[k], ...extra[k] };
  }
  return out;
}
const uniq = a => [...new Set(a)];

/** Hàm thuần: glossary + selection → dữ liệu gọn cho người dùng (bỏ trường chỉ pipeline cần). */
export function toPackGlossary(cfg, glossary, selection, packNotes = null, vagueAsks = null, cues = null) {
  const notes = packNotes?.notes ?? {};
  const accepted = new Set(selection.accepted ?? []);
  const clarify = new Set(selection.clarify_only ?? []);
  const byId = new Map(glossary.terms.map(t => [t.id, t]));
  for (const id of [...accepted, ...clarify]) if (!byId.has(id)) throw new Error(`${cfg.domain}: selection có "${id}" nhưng glossary không có`);
  for (const id of Object.keys(notes)) if (!accepted.has(id)) throw new Error(`${cfg.domain}: pack_notes có "${id}" nhưng mục này không accepted`);
  for (const [id, rules] of Object.entries(cues?.rules ?? {})) {
    if (!accepted.has(id)) throw new Error(`${cfg.domain}: lookup_cues có "${id}" nhưng mục này không accepted`);
    for (const k of rules.flat()) if (!cues.concepts[k]) throw new Error(`${cfg.domain}: lookup_cues ${id} dùng ý "${k}" chưa khai báo`);
  }
  const en = id => notes[id]?.definition_en ?? packNotes?.clarify_en?.[id]?.why;
  const params = t => packNotes?.params_en?.[t.id] ?? t.typical_params;
  const slim = t => {
    const sources = [];
    const seen = new Set();
    for (const p of t.provenance ?? []) {
      if (!p.url || seen.has(p.url)) continue;
      seen.add(p.url);
      sources.push({ title: p.title ?? null, url: p.url, license: packLicense(p) });
    }
    return {
      id: t.id,
      term: t.term,
      aliases: t.aliases ?? [],
      category: t.category,
      status: t.review_status,
      definition: { ...(en(t.id) ? { en: en(t.id) } : {}), vi: t.definition },
      ...(packNotes?.clarify_en?.[t.id] ? { ask: { en: packNotes.clarify_en[t.id].ask } } : {}),
      triggers: { vi: t.vague_phrases?.vi ?? [], en: t.vague_phrases?.en ?? [] },
      ...(params(t) ? { params: Object.fromEntries(Object.entries(params(t)).map(([k, v]) => [k, { range: String(v), sourced: false }])) } : {}),
      reference_games: t.reference_games ?? [],
      ...(t.reference_games_note && !cfg.ui ? { reference_games_note: t.reference_games_note } : {}),
      ...(t.notes && !cfg.ui ? { notes: t.notes } : {}), // notes của domain UI là ghi chú nội bộ cho người duyệt
      ...(notes[t.id]?.how_to?.length ? { how_to: notes[t.id].how_to } : {}),
      ...(notes[t.id]?.engines ? { engines: notes[t.id].engines } : {}),
      ...(notes[t.id]?.pitfalls?.length ? { pitfalls: notes[t.id].pitfalls } : {}),
      ...(notes[t.id]?.ask_when?.length ? { ask_when: notes[t.id].ask_when } : {}),
      ...(notes[t.id]?.related?.length ? { related: notes[t.id].related } : {}),
      sources,
    };
  };
  // Từ ô dù về giao diện ("hiện đại", "sạch"...): không phải thuật ngữ, chỉ để hỏi lại (vague_asks_v0.json).
  const umbrella = (vagueAsks?.asks ?? []).map(a => ({
    id: a.id, term: `"${a.id.replaceAll('-', ' ')}"`, aliases: [], category: 'umbrella', status: 'clarify-only',
    definition: { ...(packNotes?.asks_en?.[a.id] ? { en: packNotes.asks_en[a.id].why } : {}), vi: a.why_ambiguous },
    triggers: a.phrases, ask: { ...(packNotes?.asks_en?.[a.id] ? { en: packNotes.asks_en[a.id].ask } : {}), vi: a.ask },
    start_with: a.safe_defaults.filter(id => accepted.has(id)), reference_games: [], sources: [],
  }));
  return {
    schema_version: SCHEMA_VERSION,
    pack_version: PACK_VERSION,
    domain: cfg.domain,
    glossary_version: glossary.version,
    license: 'CC BY-SA 4.0',
    terms: glossary.terms.filter(t => accepted.has(t.id)).map(slim),
    clarify_only: [...umbrella, ...glossary.terms.filter(t => clarify.has(t.id)).map(slim)],
    ...(cues ? { cues: { concepts: cues.concepts, rules: cues.rules } } : {}), // chỉ scripts/lookup.mjs dùng
  };
}

export const MAX_SNIPPET_LINES = 15;

/** Đọc snippets_v0.md: id → {lang, before, after}. Báo lỗi khi sai quy ước ghi ở đầu file đó. */
export function parseSnippets(md) {
  const out = {};
  for (const sec of md.replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
    const id = sec.slice(0, sec.indexOf('\n')).trim();
    const blocks = [...sec.matchAll(/^```(html|css|js) (before|after)\n([\s\S]*?)\n```$/gm)].map(([, lang, side, code]) => ({ lang, side, code }));
    if (out[id]) throw new Error(`snippets: "${id}" bị lặp`);
    if (blocks.map(b => b.side).join() !== 'before,after' || blocks[0].lang !== blocks[1].lang) throw new Error(`snippets: "${id}" cần một khối before rồi một khối after, cùng ngôn ngữ`);
    const lines = blocks.flatMap(b => b.code.split('\n'));
    if (lines.length > MAX_SNIPPET_LINES) throw new Error(`snippets: "${id}" dài ${lines.length} > ${MAX_SNIPPET_LINES} dòng`);
    if (lines.some(l => l.startsWith('#'))) throw new Error(`snippets: "${id}" có dòng bắt đầu bằng #`);
    out[id] = { lang: blocks[0].lang, before: blocks[0].code, after: blocks[1].code };
  }
  return out;
}

/** Gắn ví dụ vào từng thuật ngữ; đã có file snippets thì mọi mục đều phải có ví dụ. */
export function addExamples(g, snippets) {
  const ids = new Set(g.terms.map(t => t.id));
  for (const id of Object.keys(snippets)) if (!ids.has(id)) throw new Error(`${g.domain}: snippets có "${id}" nhưng mục này không accepted`);
  for (const t of g.terms) {
    if (!snippets[t.id]) throw new Error(`${g.domain}: thiếu snippet cho "${t.id}"`);
    t.example = snippets[t.id];
  }
}

/** Engine có ghi chú riêng trong pack_notes (`engines`). */
export const ENGINES = { phaser: 'Phaser 3', godot: 'Godot 4', roblox: 'Roblox' };

export const GLOSSARY_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'unfloaty pack glossary',
  type: 'object',
  required: ['schema_version', 'pack_version', 'domain', 'glossary_version', 'license', 'terms'],
  properties: {
    schema_version: { const: SCHEMA_VERSION },
    pack_version: { type: 'string' },
    domain: { type: 'string' },
    glossary_version: { type: 'string' },
    license: { type: 'string' },
    terms: { type: 'array', items: { $ref: '#/$defs/term' } },
    clarify_only: { type: 'array', items: { $ref: '#/$defs/term' } },
    cues: { type: 'object', required: ['concepts', 'rules'], properties: { concepts: { type: 'object' }, rules: { type: 'object' } } },
  },
  $defs: {
    term: {
      type: 'object',
      required: ['id', 'term', 'aliases', 'category', 'status', 'definition', 'triggers', 'reference_games', 'sources'],
      properties: {
        id: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
        term: { type: 'string' },
        aliases: { type: 'array', items: { type: 'string' } },
        category: { type: 'string' },
        status: { enum: ['accepted', 'reserve', 'clarify-only'] },
        definition: { type: 'object', properties: { vi: { type: 'string' }, en: { type: 'string' } }, required: ['vi'] },
        triggers: { type: 'object', properties: { vi: { type: 'array', items: { type: 'string' } }, en: { type: 'array', items: { type: 'string' } } } },
        params: { type: 'object', additionalProperties: { type: 'object', required: ['range', 'sourced'], properties: { range: { type: 'string' }, sourced: { type: 'boolean' } } } },
        reference_games: { type: 'array', items: { type: 'string' } },
        reference_games_note: { type: 'string' },
        notes: { type: 'string' },
        how_to: { type: 'array', items: { type: 'string' } },
        engines: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.keys(ENGINES).map(k => [k, { type: 'array', items: { type: 'string' } }])) },
        pitfalls: { type: 'array', items: { type: 'string' } },
        example: { type: 'object', required: ['lang', 'before', 'after'], properties: { lang: { enum: ['html', 'css', 'js'] }, before: { type: 'string' }, after: { type: 'string' } } },
        ask_when: { type: 'array', items: { type: 'string' } },
        related: { type: 'array', items: { type: 'string' } },
        ask: { type: 'object', properties: { vi: { type: 'string' }, en: { type: 'string' } } },
        start_with: { type: 'array', items: { type: 'string' } },
        sources: { type: 'array', items: { type: 'object', required: ['url'], properties: { title: { type: ['string', 'null'] }, url: { type: 'string' }, license: { type: ['string', 'null'] } } } },
      },
    },
  },
};

const bullets = a => a.map(x => `- ${x}`).join('\n');

/** Một file Markdown cho một thuật ngữ. */
export function termMarkdown(t) {
  const parts = [`# ${t.term}`, '', `id: \`${t.id}\` · category: ${t.category}${t.aliases.length ? ` · aliases: ${t.aliases.join(', ')}` : ''}`, ''];
  if (t.definition.en) parts.push('## Definition', '', t.definition.en, '');
  parts.push('## Definition (vi)', '', t.definition.vi, '');
  parts.push('## What users say', '');
  if (t.triggers.vi.length) parts.push('Tiếng Việt:', '', bullets(t.triggers.vi.map(x => `"${x}"`)), '');
  if (t.triggers.en.length) parts.push('English:', '', bullets(t.triggers.en.map(x => `"${x}"`)), '');
  if (t.params) {
    parts.push('## Suggested parameters', '', 'Suggestions only, not sourced; confirm with the user or tune by trying them.', '');
    parts.push(bullets(Object.entries(t.params).map(([k, v]) => `\`${k}\`: ${v.range}`)), '');
  }
  if (t.how_to) parts.push('## How to implement', '', 'General guidance, not a reference implementation.', '', t.how_to.map((x, i) => `${i + 1}. ${x}`).join('\n'), '');
  if (t.engines) {
    parts.push('## In your engine', '', 'Using another engine? Follow the steps above.', '');
    for (const [k, name] of Object.entries(ENGINES)) if (t.engines[k]) parts.push(`**${name}**`, '', bullets(t.engines[k]), '');
  }
  if (t.example) {
    const code = s => ['```' + t.example.lang, s, '```'].join('\n');
    parts.push('## Example', '', 'Shows the change only. Adapt names and values to the project.', '', 'Before:', '', code(t.example.before), '', 'After:', '', code(t.example.after), '');
  }
  if (t.pitfalls) parts.push('## Common pitfalls', '', bullets(t.pitfalls), '');
  if (t.ask_when) parts.push('## When to ask the user', '', bullets(t.ask_when), '');
  if (t.related) parts.push('## Related terms', '', bullets(t.related.map(r => `\`${r}\` (references/terms/${r}.md)`)), '');
  if (t.reference_games.length || t.reference_games_note) {
    parts.push('## Reference games', '');
    if (t.reference_games.length) parts.push(bullets(t.reference_games), '');
    if (t.reference_games_note) parts.push(t.reference_games_note, '');
  }
  if (t.notes) parts.push('## Notes', '', t.notes, '');
  parts.push('## Sources', '', bullets(t.sources.map(s => `${s.title ?? s.url}: ${s.url} (${s.license ?? 'licence not recorded'})`)), '');
  return parts.join('\n');
}

export function indexMarkdown(cfg, g) {
  const rows = g.terms.map(t => `| \`${t.id}\` | ${t.term} | ${t.category} | ${[...t.triggers.vi.slice(0, 2), ...t.triggers.en.slice(0, 1)].map(x => `"${x}"`).join('; ')} | [terms/${t.id}.md](terms/${t.id}.md) |`);
  return [`# Index: ${cfg.title}`, '', `${g.terms.length} terms (glossary ${g.glossary_version}). Search this table (or run \`node scripts/lookup.mjs "<user sentence>"\`), then open the term file.`, '',
    '| id | term | category | typical user phrasing | file |', '|---|---|---|---|---|', ...rows, ''].join('\n');
}

export function clarifyMarkdown(cfg, g) {
  const parts = ['# When to ask instead of guessing', '',
    'Ask a short clarifying question when the request is too broad to map to one term, or when two terms fit equally well. Offer the candidate terms as options in plain words, and keep the user\'s own wording.', ''];
  for (const t of g.clarify_only) {
    parts.push(`## ${t.term} (umbrella term)`, '', ...(t.definition.en ? [t.definition.en, ''] : []), t.definition.vi, '',
      ...(t.ask ? ['Ask:', '', bullets([t.ask.en, t.ask.vi].filter(Boolean)), ''] : []),
      ...(t.start_with?.length ? [`If the user has no preference, start with: ${t.start_with.map(x => `\`${x}\``).join(', ')}.`, ''] : []), 'Typical phrasing:', '', bullets([...t.triggers.vi, ...t.triggers.en].map(x => `"${x}"`)), '');
    if (t.notes) parts.push(t.notes, '');
  }
  const byCat = {};
  for (const t of g.terms) (byCat[t.category] ??= []).push(t);
  parts.push('## Options to offer, by area', '');
  for (const [cat, ts] of Object.entries(byCat).sort()) parts.push(`- **${cat}**: ${ts.map(t => `${t.term} (\`${t.id}\`)`).join(', ')}`);
  parts.push('');
  return parts.join('\n');
}

export function skillMarkdown(cfg, g) {
  if (cfg.ui) return uiSkillMarkdown(cfg, g);
  return `---
name: ${cfg.skill}
description: ${JSON.stringify(cfg.description)}
license: CC-BY-SA-4.0 for the vocabulary data, Apache-2.0 for scripts/${cfg.code ? ' and assets/code/' : ''}. See LICENSE.md
metadata:
  pack-version: "${PACK_VERSION}"
  glossary-version: "${g.glossary_version}"
  domain: "${cfg.domain}"
  source: "https://github.com/lovechino/unfloaty"
---

# ${cfg.title}

Users often describe what they want by feel ("${g.terms[0]?.triggers.en[0] ?? ''}", "${g.terms[0]?.triggers.vi[0] ?? ''}"). This skill maps that wording to the precise term, so you implement the right mechanic with sensible parameters. Scope: ${cfg.engine_note}

## Workflow

1. Find the vague phrase in the request. Look it up in [references/INDEX.md](references/INDEX.md), or run:
   \`node scripts/lookup.mjs "<the user's sentence>"\` (add \`--json\` for machine output, \`--id=<id>\` for one entry).
2. Open the matching \`references/terms/<id>.md\`: definition, typical phrasing, suggested parameters, how to implement, common pitfalls and when to ask.
3. Before changing code, restate your reading in one line, keeping the user's words: "I read '<their words>' as <term>: <what you will change, with the default parameter>."
4. If the request is too broad (for example only "make it feel better") or two terms fit, ask instead of guessing: see [references/clarify.md](references/clarify.md).
5. Implement following "How to implement" and the notes for your engine, and avoid the listed pitfalls. For Godot and Phaser, start from the tested code in [assets/code/](assets/code/README.md) when it covers the mechanic, and adapt it to the project. Suggested parameters are unsourced starting points: say so, and make them easy to tune.
6. Test it by playing or with scripted input: see [references/testing.md](references/testing.md). Reading the code is not enough, and several mechanics together can break each other.
7. If the user already used the correct term, skip step 3 and just implement.

## Notes

- Each term has an English definition and the original Vietnamese one; user phrasing is listed in both languages for matching.
- Engine notes: Phaser 3.90 is the main target. The Godot 4 notes were partly checked in Godot 4.8. The code in \`assets/code/\` was run in both. The Roblox notes come from its documentation and have not been run.
- Do not invent terms that are not in the index; if nothing fits, ask the user.
- These terms cover feel and effects, not artwork. A game drawn with plain placeholder shapes still looks like a prototype: say so, and ask whether to add art.
- Machine-readable data: [assets/glossary.json](assets/glossary.json) (schema: [assets/glossary.schema.json](assets/glossary.schema.json)). The same file is meant for an MCP server and for agents without skill support.
- Attribution for the vocabulary data: [ATTRIBUTION.md](ATTRIBUTION.md).
`;
}

const frontmatter = (cfg, g) => skillMarkdown({ ...cfg, ui: false }, g).split('\n---\n')[0] + '\n---\n';

/** SKILL.md của domain UI: hai việc khác nhau, dựng giao diện mới và sửa giao diện theo lời than phiền. */
export function uiSkillMarkdown(cfg, g) {
  return `${frontmatter(cfg, g)}
# ${cfg.title}

Users describe interfaces by feel ("make it look modern", "nhìn rối mắt"). Left alone, a model fills the gaps with the average template: violet gradient, default font, three identical cards, invented testimonials. This skill turns the wording into precise design decisions. Scope: ${cfg.engine_note}

## Creating a new page, screen or component

1. Work out the subject, the audience and the one main action. If the project already has tokens or components, reuse them and skip steps 3 and 4.
2. If a missing answer would change the whole design (no idea what the product is, or only "make it modern"), ask one short question from [references/clarify.md](references/clarify.md). Otherwise choose, and say what you chose.
3. Name the default before you design. Say in one line what most pages for this kind of subject look like: first screen, layout, colour, type. Then build something else, starting from a fact about this subject: what people come to do, the material, the place, the hour it is used. Give the reason in one sentence; if the page would suit another business after changing the name, choose again. The opposite of the default (dark instead of light, empty instead of busy) is a default too. This is about the look and the structure of the page: keep forms, links, labels and controls where people expect them. If the user described the look, follow that instead.
4. Write the design decisions before the code, as CSS variables, each with a reason tied to the subject:
   - colour: the background is a choice too. Take it from the subject, and do not fall back on cream, off-white or near-black because they feel safe. Then neutrals and one accent (\`color-scheme\`, \`tint-shade\`), readable on that background (\`color-contrast\`)
   - type: 5 to 7 sizes (\`type-scale\`), line height (\`leading\`), text width (\`line-length\`)
   - space and layout: one spacing scale (\`design-token\`, \`whitespace\`), one container and grid (\`grid-system\`)
   Open \`references/terms/<id>.md\` for the ones you are unsure about.
5. Give people something to look at. Removing the usual signs is not enough: a page with nothing wrong and nothing to see is worse than a lively one. Make at least one large visual for this subject and put it on the first screen: a drawing, a map, a diagram, live data, something to try. Give the other sections their own visuals where they help, and give controls hover, focus and pressed states. For an app screen, the visual is the state of the work: what is waiting, what is done, what is late.
6. Write it as if it goes live today, in the language of the user's request (or the one they ask for), whatever languages this skill quotes. No brackets, "placeholder" labels, empty image slots or notes to the owner on the page. For ordinary details you were not given (a name, a menu, prices, hours), write believable sample ones and keep them together in the code so they are easy to change. Never make up what could mislead: reviews, awards, years in business, customer numbers, qualifications, or a phone number or address. Leave those out (\`filler-text\`). Do not put a small subtitle under each heading: make the heading say it, and put instructions next to the control they explain. Make it work on a phone (\`responsive-design\`) and with a keyboard (\`focus-indicator\`, \`touch-target-size\`).
7. Before finishing, run \`node scripts/check.mjs <page.html or http://localhost:port>\`. It opens the page in Chrome or Edge and measures it against [references/slop-signs.md](references/slop-signs.md). It also finds text that is cut off or covered. Fix what it lists unless the user asked for it, run it again, and check by eye what it says a script cannot tell. If it cannot run, go through that list by hand.
8. Tell the user the main choices in two or three lines, using plain words, including the default you moved away from and why. Then list every sample detail you wrote and everything you left out, so they can replace or supply it before the page goes live.

## Fixing or changing an existing interface

1. Look up the user's phrase in [references/INDEX.md](references/INDEX.md), or run \`node scripts/lookup.mjs "<the user's sentence>"\` (\`--json\` for machine output, \`--id=<id>\` for one entry).
2. Open the matching \`references/terms/<id>.md\`.
3. Restate your reading in one line, keeping their words: "I read '<their words>' as <term>: <what you will change, with the default value>."
4. If the request is too broad or two terms fit, ask: see [references/clarify.md](references/clarify.md).
5. Change only what the request covers, follow "How to implement" and avoid the listed pitfalls.

If the user already used the correct term, skip the restating and implement it.

## Notes

- What the user asks for wins over this skill, including a purple gradient.
- Suggested values are starting points, not sourced rules; keep them in variables so they are easy to tune.
- Do not invent terms that are not in the index.
- Machine-readable data: [assets/glossary.json](assets/glossary.json). Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
`;
}

/** Danh mục dấu hiệu "AI slop" kèm cách sửa, bản tiếng Anh ở pack_notes.signs_en. */
export function slopSignsMarkdown(g, signs, packNotes, faults) {
  const known = new Set([...g.terms, ...g.clarify_only].map(t => t.id));
  const rows = signs.signs.map(s => {
    const en = packNotes?.signs_en?.[s.id];
    if (!en) throw new Error(`ui-ux: signs_en thiếu "${s.id}"`);
    const ids = s.term_ids.map(x => x.replace(/ \(#\d+\)$/, '')).filter(x => known.has(x));
    return `| ${en[0]} | ${en[1]} | ${ids.map(x => `\`${x}\``).join(', ')} |`;
  });
  return ['# Signs of a generic, AI-made interface', '',
    'Check the finished page against this list. None of these is wrong in itself: keep one when the user asked for it or the subject calls for it, and be able to say why.', '',
    '| Sign | Do this instead | Terms |', '|---|---|---|', ...rows, '',
    '## Broken in any style', '', 'Always fix these.', '', '| Fault | Do this instead | Terms |', '|---|---|---|',
    ...Object.values(faults).map(f => `| ${f.fault} | ${f.fix} | ${f.terms.map(x => `\`${x}\``).join(', ')} |`), ''].join('\n');
}

/** Bản máy đọc của danh mục dấu hiệu, cho scripts/check.mjs. scored = máy đo được đủ chắc để bảo sửa. */
export function signsJson(g, signs, packNotes, faults) {
  const known = new Set([...g.terms, ...g.clarify_only].map(t => t.id));
  return JSON.stringify({ version: signs.version, signs: Object.fromEntries(signs.signs.map(s => [s.id, {
    sign: packNotes.signs_en[s.id][0], fix: packNotes.signs_en[s.id][1], scored: s.scoring === 'scored',
    terms: s.term_ids.map(x => x.replace(/ \(#\d+\)$/, '')).filter(x => known.has(x)),
  }])), faults }, null, 2) + '\n';
}

export function attributionMarkdown(cfg, g) {
  const all = new Map();
  for (const t of [...g.terms, ...g.clarify_only]) for (const s of t.sources) {
    if (!all.has(s.url)) all.set(s.url, { ...s, ids: [] });
    all.get(s.url).ids.push(t.id);
  }
  const rows = [...all.values()].sort((a, b) => a.url.localeCompare(b.url))
    .map(s => `- ${s.title ?? s.url} — ${s.url} — ${s.license ?? 'licence not recorded'} — used for: ${uniq(s.ids).join(', ')}`);
  return ['# Attribution', '', `Vocabulary data in this skill was written by the unfloaty project (https://github.com/lovechino/unfloaty) and adapts material from the sources below. The definitions are Vietnamese paraphrases; sources marked CC BY-SA require attribution and share-alike. Sources that are not CC were used only as evidence (URL), and none of their content is included.`, '', ...rows, ''].join('\n');
}

export function licenseMarkdown(cfg = {}) {
  return ['# Licence', '',
    `- Vocabulary data (\`SKILL.md\`, \`references/\`, \`assets/\`${cfg.code ? ' except `assets/code/`' : ''}, \`ATTRIBUTION.md\`): Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/ . Attribution: see ATTRIBUTION.md.`,
    `- Code (\`scripts/\`${cfg.code ? ', `assets/code/`' : ''}): Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0 , same as the unfloaty repository.`, ''].join('\n');
}

export function singleFileMarkdown(cfg, g, extra = []) {
  if (cfg.ui) {
    const demote = s => s.replace(/^(#+) /gm, '#$1 ');
    const workflow = uiSkillMarkdown(cfg, g).replace(/^---\n[\s\S]*?\n---\n/, '').split('## Notes')[0]
      .replace(/^# .*\n/m, '').replace(/\[references\/clarify\.md\]\([^)]*\)/g, '"When to ask instead of guessing" below')
      .replace(/^7\. Before finishing, run .*$/m, '7. Before finishing, go through [references/slop-signs.md](references/slop-signs.md) and fix every sign the user did not ask for.')
      .replace(/\[references\/slop-signs\.md\]\([^)]*\)/g, '"Signs of a generic, AI-made interface" below')
      .replace(/\[references\/INDEX\.md\]\([^)]*\), or run .*\./g, 'the term list below.')
      .replace(/ *Open `references\/terms\/<id>\.md` for the ones you are unsure about\.\n/, '').replace(/Open the matching `references\/terms\/<id>\.md`\./, 'Read the matching term below.');
    return [`# ${cfg.title} (single-file version)`, '',
      `For agents and chat models without skill support: save this file in your project (for example docs/${cfg.skill}/glossary.md) and reference it from AGENTS.md / CLAUDE.md, or attach it to the chat. Generated from the unfloaty glossary ${g.glossary_version}; licence CC BY-SA 4.0, sources listed per term.`, '',
      workflow.trim(), '', ...extra.map(demote), '## Terms', '',
      ...g.terms.map(t => demote(demote(termMarkdown(t))).replace(/ \(references\/terms\/[^)]*\)/g, '')), ''].join('\n');
  }
  return [`# ${cfg.title} (single-file version)`, '',
    `For agents without skill or MCP support: put this file in your project (for example docs/${cfg.skill}/glossary.md) and reference it from AGENTS.md / CLAUDE.md. Generated from the unfloaty glossary ${g.glossary_version}; licence CC BY-SA 4.0, sources listed per term.`, '',
    'How to use: when a request describes a feel instead of a technique, find the matching term below, restate "I read <their words> as <term>", ask if it is ambiguous, then implement.', '',
    ...g.terms.map(t => termMarkdown(t).replace(/^# /, '## ').replace(/\n## /g, '\n### ')), ...extra.map(x => x.replace(/^(#+) /gm, '#$1 ')), ''].join('\n');
}

export function snippetMarkdown() {
  return ['<!-- unfloaty:start -->',
    '## Vocabulary skills (unfloaty, uxvocab)',
    '',
    'When the user describes how a game or interface should feel without naming the technique (for example "nhảy hụt mép oan", "hits feel weak", "the text jumps while I read"):',
    '',
    '1. Look the phrase up in the installed vocabulary skill (`unfloaty`, `uxvocab`) or in `docs/<skill>/glossary.md` (for example `docs/unfloaty/glossary.md`) if skills are not supported.',
    '2. Restate: "I read <their words> as <term>: <change, default parameter>". Keep their wording.',
    '3. Ask a short question if the request is broad or two terms fit; do not guess.',
    '4. Skip this when the user already used the correct term.',
    '<!-- unfloaty:end -->', ''].join('\n');
}

/** Toàn bộ file của pack dưới dạng {đường dẫn tương đối: nội dung}. */
export function buildPackFiles(root = ROOT) {
  const files = {};
  const built = [];
  const skipped = [];
  const lookupSrc = readFileSync(join(root, 'lab', 'pack', 'lookup.mjs'), 'utf8');
  for (const cfg of DOMAINS) {
    const v = cfg.version ?? 'v0';
    const readOpt = f => existsSync(join(root, cfg.dir, f)) ? read(join(root, cfg.dir, f)) : null;
    const withAdditions = (name, keys) => mergeAdditions(readOpt(`${name}_v0.json`), v === 'v0' ? null : readOpt(`${name}_${v}.json`), keys);
    const gf = join(root, cfg.dir, `glossary_${v}.json`);
    const sf = join(root, cfg.dir, `selection_${v}.json`);
    if (!existsSync(gf) || !existsSync(sf)) { skipped.push(`${cfg.domain}: thiếu ${relative(root, existsSync(gf) ? sf : gf)}`); continue; }
    const notes = withAdditions('pack_notes', ['notes']);
    const g = toPackGlossary(cfg, read(gf), read(sf), notes, cfg.ui ? read(join(root, cfg.dir, 'vague_asks_v0.json')) : null, withAdditions('lookup_cues', ['concepts', 'rules']));
    if (!g.terms.length) { skipped.push(`${cfg.domain}: chưa có mục accepted`); continue; }
    const xf = join(root, cfg.dir, 'snippets_v0.md');
    if (existsSync(xf)) addExamples(g, parseSnippets(readFileSync(xf, 'utf8')));
    const base = `skills/${cfg.skill}`;
    files[`${base}/SKILL.md`] = skillMarkdown(cfg, g);
    files[`${base}/references/INDEX.md`] = indexMarkdown(cfg, g);
    files[`${base}/references/clarify.md`] = clarifyMarkdown(cfg, g);
    if (cfg.testing) files[`${base}/references/testing.md`] = readFileSync(join(root, cfg.dir, cfg.testing), 'utf8').replace(/\r\n/g, '\n');
    if (cfg.ui) {
      const signs = read(join(root, cfg.dir, 'slop_signs_v1.json')), { faults } = read(join(root, cfg.dir, 'faults_v0.json'));
      files[`${base}/references/slop-signs.md`] = slopSignsMarkdown(g, signs, notes, faults);
      files[`${base}/assets/signs.json`] = signsJson(g, signs, notes, faults);
      files[`${base}/scripts/check.mjs`] = readFileSync(join(root, 'lab', 'pack', 'check.mjs'), 'utf8');
    }
    for (const t of g.terms) files[`${base}/references/terms/${t.id}.md`] = termMarkdown(t);
    files[`${base}/assets/glossary.json`] = JSON.stringify(g, null, 2) + '\n';
    files[`${base}/assets/glossary.schema.json`] = JSON.stringify(GLOSSARY_SCHEMA, null, 2) + '\n';
    files[`${base}/scripts/lookup.mjs`] = lookupSrc;
    files[`${base}/LICENSE.md`] = licenseMarkdown(cfg);
    if (cfg.code) for (const f of listFiles(join(root, cfg.code))) files[`${base}/assets/code/${relative(join(root, cfg.code), f).replaceAll('\\', '/')}`] = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    files[`${base}/ATTRIBUTION.md`] = attributionMarkdown(cfg, g);
    files[`pack/glossary-${cfg.domain}.md`] = singleFileMarkdown(cfg, g, cfg.ui ? [files[`${base}/references/clarify.md`], files[`${base}/references/slop-signs.md`]] : cfg.testing ? [files[`${base}/references/testing.md`]] : []);
    built.push(`${cfg.domain} → ${cfg.skill} (${g.terms.length} mục)`);
  }
  files['pack/templates/agent-snippet.md'] = snippetMarkdown();
  return { files, built, skipped };
}

/** Kiểm các ràng buộc của đặc tả Agent Skills (agentskills.io) cho frontmatter. */
export function checkSkillFrontmatter(skillDir, md) {
  const errs = [];
  const m = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return ['thiếu frontmatter YAML'];
  const name = m[1].match(/^name: (.+)$/m)?.[1]?.trim();
  const descRaw = m[1].match(/^description: (.+)$/m)?.[1]?.trim();
  const desc = descRaw?.startsWith('"') ? JSON.parse(descRaw) : descRaw;
  if (!name) errs.push('thiếu name');
  else {
    if (name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) errs.push(`name "${name}" sai quy cách (a-z0-9, gạch nối đơn, ≤ 64 ký tự)`);
    if (name !== skillDir) errs.push(`name "${name}" không trùng tên thư mục "${skillDir}"`);
  }
  if (!desc) errs.push('thiếu description');
  else if (desc.length > 1024) errs.push(`description dài ${desc.length} > 1024 ký tự`);
  const lines = md.split('\n').length;
  if (lines > 500) errs.push(`SKILL.md dài ${lines} dòng (> 500)`);
  return errs;
}

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? listFiles(p) : [p]; });
}

if (isMainModule(import.meta)) {
  assertNodeVersion();
  const check = process.argv.includes('--check');
  const { files, built, skipped } = buildPackFiles();
  const problems = [];
  for (const [p, content] of Object.entries(files)) {
    if (p.endsWith('/SKILL.md')) problems.push(...checkSkillFrontmatter(p.split('/').at(-2), content).map(e => `${p}: ${e}`));
  }
  const expected = new Set(Object.keys(files).map(p => join(ROOT, p)));
  const existing = [...listFiles(join(ROOT, 'pack')), ...listFiles(join(ROOT, 'skills'))];
  if (check) {
    for (const [p, content] of Object.entries(files)) {
      const f = join(ROOT, p);
      if (!existsSync(f)) problems.push(`${p}: chưa sinh`);
      else if (readFileSync(f, 'utf8') !== content) problems.push(`${p}: lệch với glossary (chạy npm run build:pack)`);
    }
    for (const f of existing) if (!expected.has(f)) problems.push(`${relative(ROOT, f)}: file thừa (thư mục này sinh tự động)`);
  } else {
    for (const f of existing) if (!expected.has(f)) rmSync(f);
    for (const [p, content] of Object.entries(files)) {
      mkdirSync(dirname(join(ROOT, p)), { recursive: true });
      writeFileSync(join(ROOT, p), content);
    }
  }
  if (skipped.length) console.log(`Bỏ qua: ${skipped.join('; ')}`);
  if (problems.length) { console.error(`Lỗi (${problems.length}):\n- ${problems.join('\n- ')}`); process.exit(1); }
  console.log(`${check ? 'pack/ khớp glossary' : 'Đã sinh pack/'}: ${built.join(', ')}`);
}
