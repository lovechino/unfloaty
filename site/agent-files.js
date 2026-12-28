// Text versions of the site for AI agents, generated from the published skills so they never drift from them.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const URL = 'https://lovechino.github.io/unfloaty/', REPO = 'https://github.com/lovechino/unfloaty';
export const PROMPT = `Read ${URL}index.md, then add the unfloaty skills to this project. Ask me first whether I want uxvocab (fixes and checks existing web and app interfaces), uxmotion (fixes movement on existing web pages), unfloaty (game feel, for a 2D or a 3D game) or several of them. Use the install command for the agent you are, show me the command before you run it, and tell me which files changed.`;
const ASK = `Read ${URL}index.md and use its glossary to help me name what feels wrong in my game or interface. Ask me to describe it in my own words.`;
export const LINKS = { claude: `https://claude.ai/new?q=${encodeURIComponent(ASK)}`, chatgpt: `https://chatgpt.com/?q=${encodeURIComponent(ASK)}`, cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=unfloaty&config=${encodeURIComponent(Buffer.from('{"command":"npx","args":["-y","unfloaty","mcp"]}').toString('base64'))}` };
const SKILLS = { uxvocab: 'fixing and checking existing web and app interfaces', uxmotion: 'fixing movement on existing web pages: lists that jump, slideshows that cannot be stopped, items that trickle in, blank flashes between views, and pages that take over scrolling', unfloaty: 'game feel in platformers and action games, 2D first and some 3D' };

// The site is in English. The skills also carry Vietnamese text; it is left out here, and the build stops if any slips through.
const VI = /[\u00c0-\u00c3\u00c8-\u00ca\u00d2-\u00d5\u00e0-\u00e3\u00e8-\u00ea\u00ec\u00ed\u00f2-\u00f5\u00f9\u00fa\u00fd\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef9]/;
const VI_UNACCENTED = new Set(['choi k phe', 'hien dai len', 'nhin roi mat', 'cao cap hon', 'chuyen nghiep hon', 'dep hon di', 'nhin vao roi mat', 'giau nut huy di', 'sap xep lai la roi mat', 'chua doc xong da chuyen', 'cuon trang bi giut', 'hien tung cai mot lau qua', 'chuyen trang bi trang xoa', 'lam cho song dong']);
const GAME_FEEL = 'How responsive and weighty control feels: quick reactions, movement with mass, and effects such as screen shake, particles and sound that make actions satisfying. There is no single agreed definition.';
function english(md) {
  return md.replaceAll('\r\n', '\n').replace(/## Definition \(vi\)\n[\s\S]*?(?=\n## )/, '').replace(/Tiếng Việt:\n\n(?:- .*\n)+\n?/, '').replace(/(## Game feel \(umbrella term\)\n\n).*/, (_, h) => h + GAME_FEEL)
    .replace(/^(id: .*?aliases: )(.*)$/m, (_, h, list) => h + list.split(', ').filter(x => !VI.test(x)).join(', ')).replace(/ · aliases: $/m, '')
    .split('\n').filter(l => !VI.test(l) && !VI_UNACCENTED.has(l.match(/^- "(.*)"$/)?.[1])).join('\n').replace(/\n{3,}/g, '\n\n');
}

export function agentFiles(root = process.env.UNFLOATY_REPO ?? '..') {
  const files = {}, terms = [];
  const web = s => english(s).replace(/\(?references\/terms\/([\w-]+)\.md\)?/g, `(${URL}terms/$1.md)`);
  // Engine notes live in the 2D and 3D skills; a term's page on the site shows them all.
  const notes = Object.fromEntries(['2d', '3d'].map(d => [d, readFileSync(join(root, 'skills', `unfloaty-${d}`, 'references', 'engine-notes.md'), 'utf8').replaceAll('\r\n', '\n').split(/^## /m)]));
  const withNotes = (id, md) => md.replaceAll('\r\n', '\n').replace(/More for this term, under[\s\S]*?(?=\n## )/, () => ['2d', '3d'].flatMap(d => notes[d].filter(n => n.startsWith(`${id}\n`)).map(n => `### In ${d.toUpperCase()}\n${n.slice(id.length + 1).trimEnd()}\n`)).join('\n'));
  for (const skill of Object.keys(SKILLS)) {
    const dir = join(root, 'skills', skill, 'references');
    for (const f of readdirSync(join(dir, 'terms')).sort()) {
      const id = f.replace('.md', ''), md = web(withNotes(id, readFileSync(join(dir, 'terms', f), 'utf8')));
      if (files[`terms/${f}`]) throw Error(`Two terms share the id ${id}`);
      const part = h => (md.split(`\n## ${h}\n`)[1] ?? '').split('\n## ')[0].trim();
      const said = lang => (part('What users say').split(`${lang}:\n`)[1] ?? '').split(/\n\n(?!-)/)[0].match(/^- "(.*)"$/gm)?.map(l => l.slice(3, -1)) ?? [];
      const meta = md.match(/^id: .*$/m)[0];
      terms.push({ id, name: md.match(/^# (.*)$/m)[1], skill, category: meta.match(/category: ([^·]*)/)?.[1].trim(), aliases: meta.match(/aliases: (.*)$/)?.[1].split(', ') ?? [], definition: part('Definition'), says: said('English'), url: `${URL}terms/${f}` });
      files[`terms/${f}`] = `${md.trim()}\n\n---\nFrom unfloaty (${URL}), skill \`${skill}\`. Text: CC BY-SA 4.0. All terms: ${URL}llms.txt\n`;
    }
  }
  const of = s => terms.filter(t => t.skill === s), list = s => of(s).map(t => `- [${t.name}](${t.url}): ${t.definition}`).join('\n');
  files['terms.json'] = JSON.stringify({ source: REPO, license: 'CC BY-SA 4.0', attribution: 'Each term file lists its sources.', count: terms.length, terms }, null, 1);
  const about = `# unfloaty

> Free, open-source vocabulary skills for coding agents. The user says what feels wrong in plain words; the skill names the technique and gives steps, starting values and common mistakes. It asks back when a request is too broad.

- **uxvocab**: ${SKILLS.uxvocab}. ${of('uxvocab').length} terms. "the text jumps while I'm reading" is layout shift.
- **uxmotion**: ${SKILLS.uxmotion}. ${of('uxmotion').length} terms. "I lose track of the row when I sort" is layout animation.
- **unfloaty**: ${SKILLS.unfloaty}. ${of('unfloaty').length} terms. "the jump misses at the edge" is coyote time.

No API key, no model calls, and the skills send nothing over the network. The page checker opens your page in a browser, which loads whatever that page links to. The installed skills also understand requests written in Vietnamese.

## Use it now, without installing

1. Match the user's words against \`says\`, \`name\` and \`aliases\` in ${URL}terms.json
2. Open that term's \`url\` for steps, starting values, pitfalls and when to ask.
3. If the words are broad ("make it feel better", "make it modern") or two terms fit equally well, ask the user which they mean and offer the candidates. Don't guess.

## Install

Run inside the user's project. For a game, \`unfloaty\` needs \`unfloaty-2d\` or \`unfloaty-3d\` next to it: they hold the engine notes and code.

| Agent | Command |
|---|---|
| npm, Node 24.2 or newer. Preview the changes first with \`--dry-run\` | \`npx unfloaty init --target web\` (uxvocab and uxmotion), or \`npx unfloaty init --target game --dim 2d\` (or \`3d\`) |
| Most coding agents | \`npx skills add lovechino/unfloaty --skill uxvocab --skill uxmotion\`, or \`npx skills add lovechino/unfloaty --skill unfloaty --skill unfloaty-2d\` |
| Claude Code plugin, every skill (the user types these) | \`/plugin marketplace add lovechino/unfloaty\` then \`/plugin install unfloaty@unfloaty\` |
| GitHub CLI (preview). Agent names: codex, cursor, gemini-cli, opencode, claude-code | \`gh skill install lovechino/unfloaty uxvocab --agent codex\`, and the same with \`uxmotion\` |

An npm install goes into the project; add \`-g\` for all the user's projects. Remove it with \`npx unfloaty uninstall\`.

## MCP server (optional)

Runs locally over stdio with Node 24.2 or newer. No key.

- Claude Code, Cursor and Codex, with the skills: \`npx unfloaty init --with-mcp\`
- Claude Code, server only: \`claude mcp add unfloaty -- npx -y unfloaty mcp\`
- Any other client: command \`npx\`, arguments \`-y unfloaty mcp\`

Tools: \`suggest_terms\` (user's words to terms, or a question to ask), \`lookup_term\`, \`list_terms\`, \`about\`, \`list_available_actions\`.

## Does it help?

Fixing movement yes, games maybe, new pages no. In a test of 32 small movement repairs with one small model, 90 of 96 attempts passed with uxmotion, 36 without help, and 62 with only this sentence: "Change only what was asked; leave everything else exactly as it is." Other models and real projects have not been tested, and a little of the skill's advice changed after the test.

In a 20-case test with one model, the game glossary raised the pass rate from 65% to 82%. It missed the preset win rule, because three terms each dropped by one answer. In two blind tests, one person compared 16 pairs of new pages. Pages made with uxvocab won 0, lost 11 and tied 5, so it no longer designs new pages. It fixes and checks existing ones. In its final test of 32 other small repairs, 72 of 96 attempts passed with it, 44 without, and 68 with only that sentence. uxvocab beat no help, but was not shown to beat the sentence.

## Links

- Source: ${REPO}
- npm: https://www.npmjs.com/package/unfloaty
- Code: Apache-2.0. Vocabulary: CC BY-SA 4.0, with sources in every term file.
`;
  files['index.md'] = `${about}\n## Terms for interfaces (uxvocab)\n\n${list('uxvocab')}\n\n## Terms for movement on web pages (uxmotion)\n\n${list('uxmotion')}\n\n## Terms for games (unfloaty)\n\n${list('unfloaty')}\n`;
  const extra = [['asking-back-interfaces.md', 'uxvocab', 'clarify.md', 'When to ask back about an interface request'], ['asking-back-movement.md', 'uxmotion', 'clarify.md', 'When to ask back about movement on a page'], ['asking-back-games.md', 'unfloaty', 'clarify.md', 'When to ask back about a game request'], ['signs-of-ai-made-design.md', 'uxvocab', 'slop-signs.md', 'Signs of AI-made design, and what to do instead']];
  for (const [out, skill, f] of extra) files[out] = web(readFileSync(join(root, 'skills', skill, 'references', f), 'utf8')).trim() + '\n';
  files['llms.txt'] = `${about.split('\n## Use it now')[0]}
## Start here

- [About, install commands and MCP server](${URL}index.md): the whole page as Markdown
- [Glossary as JSON](${URL}terms.json): match a user's words to a term without installing anything
- [Everything in one file](${URL}llms-full.txt)

## Terms for interfaces

${list('uxvocab')}

## Terms for movement on web pages

${list('uxmotion')}

## Terms for games

${list('unfloaty')}

## Optional

${extra.map(([out, , , title]) => `- [${title}](${URL}${out})`).join('\n')}
- [Source code](${REPO})
`;
  files['llms-full.txt'] = [files['index.md'], ...extra.map(e => files[e[0]]), ...terms.map(t => files[`terms/${t.id}.md`].split('\n---\nFrom unfloaty')[0])].map(s => s.trim()).join('\n\n---\n\n') + '\n';
  for (const [f, s] of Object.entries(files)) { const bad = s.split('\n').find(l => VI.test(l)); if (bad) throw Error(`Vietnamese text in ${f}: ${bad}`); }
  return files;
}
