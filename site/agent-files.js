// Text versions of the site for AI agents, generated from the published skills so they never drift from them.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const URL = 'https://lovechino.github.io/unfloaty/', REPO = 'https://github.com/lovechino/unfloaty';
export const PROMPT = `Read ${URL}index.md, then add the unfloaty skills to this project. Ask me first whether I want uxvocab (web and app interfaces), unfloaty (2D game feel) or both. Use the install command for the agent you are, show me the command before you run it, and tell me which files changed.`;
const ASK = `Read ${URL}index.md and use its glossary to help me name what feels wrong in my game or interface. Ask me to describe it in my own words.`;
export const LINKS = { claude: `https://claude.ai/new?q=${encodeURIComponent(ASK)}`, chatgpt: `https://chatgpt.com/?q=${encodeURIComponent(ASK)}`, cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=unfloaty&config=${encodeURIComponent(Buffer.from('{"command":"npx","args":["-y","unfloaty","mcp"]}').toString('base64'))}` };
const SKILLS = { uxvocab: 'web and app interfaces', unfloaty: '2D platformer and action game feel' };

export function agentFiles(root = process.env.UNFLOATY_REPO ?? '..') {
  const files = {}, terms = [];
  const web = s => s.replaceAll('\r\n', '\n').replace(/\(?references\/terms\/([\w-]+)\.md\)?/g, `(${URL}terms/$1.md)`);
  for (const skill of Object.keys(SKILLS)) {
    const dir = join(root, 'skills', skill, 'references');
    for (const f of readdirSync(join(dir, 'terms')).sort()) {
      const md = web(readFileSync(join(dir, 'terms', f), 'utf8')), id = f.replace('.md', '');
      if (files[`terms/${f}`]) throw Error(`Two terms share the id ${id}`);
      const part = h => (md.split(`\n## ${h}\n`)[1] ?? '').split('\n## ')[0].trim();
      const said = lang => (part('What users say').split(`${lang}:\n`)[1] ?? '').split(/\n\n(?!-)/)[0].match(/^- "(.*)"$/gm)?.map(l => l.slice(3, -1)) ?? [];
      const meta = md.match(/^id: .*$/m)[0];
      terms.push({ id, name: md.match(/^# (.*)$/m)[1], skill, category: meta.match(/category: ([^·]*)/)?.[1].trim(), aliases: meta.match(/aliases: (.*)$/)?.[1].split(', ') ?? [], definition: part('Definition'), says_en: said('English'), says_vi: said('Tiếng Việt'), url: `${URL}terms/${f}` });
      files[`terms/${f}`] = `${md.trim()}\n\n---\nFrom unfloaty (${URL}), skill \`${skill}\`. Text: CC BY-SA 4.0. All terms: ${URL}llms.txt\n`;
    }
  }
  const of = s => terms.filter(t => t.skill === s), list = s => of(s).map(t => `- [${t.name}](${t.url}): ${t.definition}`).join('\n');
  files['terms.json'] = JSON.stringify({ source: REPO, license: 'CC BY-SA 4.0', attribution: 'Each term file lists its sources.', count: terms.length, terms }, null, 1);
  const about = `# unfloaty

> Two free, open-source vocabulary skills for coding agents. The user says what feels wrong in plain English or Vietnamese; the skill names the technique and gives steps, starting values and common mistakes. It asks back when a request is too broad.

- **uxvocab**: ${SKILLS.uxvocab}. ${of('uxvocab').length} terms. "the text jumps while I'm reading" is layout shift.
- **unfloaty**: ${SKILLS.unfloaty}. ${of('unfloaty').length} terms. "the jump misses at the edge" is coyote time.

No API key, no model calls, no network calls from the skills.

## Use it now, without installing

1. Match the user's words against \`says_en\`, \`says_vi\`, \`name\` and \`aliases\` in ${URL}terms.json
2. Open that term's \`url\` for steps, starting values, pitfalls and when to ask.
3. If the words are broad ("make it feel better", "make it modern") or two terms fit equally well, ask the user which they mean and offer the candidates. Don't guess.

## Install

Run inside the user's project. Replace \`uxvocab\` with \`unfloaty\` for the game skill.

| Agent | Command |
|---|---|
| Most coding agents | \`npx skills add lovechino/unfloaty --skill uxvocab\` |
| Claude Code plugin, both skills (the user types these) | \`/plugin marketplace add lovechino/unfloaty\` then \`/plugin install unfloaty@unfloaty\` |
| GitHub CLI (preview). Agent names: codex, cursor, gemini-cli, opencode, claude-code | \`gh skill install lovechino/unfloaty uxvocab --agent codex\` |
| npm, Node 24.2 or newer. Preview the changes first with \`--dry-run\` | \`npx unfloaty init --skill uxvocab\` |

Remove an npm install with \`npx unfloaty uninstall\`.

## MCP server (optional)

Runs locally over stdio with Node 24.2 or newer. No key.

- Claude Code, Cursor and Codex, with the skills: \`npx unfloaty init --with-mcp\`
- Claude Code, server only: \`claude mcp add unfloaty -- npx -y unfloaty mcp\`
- Any other client: command \`npx\`, arguments \`-y unfloaty mcp\`

Tools: \`suggest_terms\` (user's words to terms, or a question to ask), \`lookup_term\`, \`list_terms\`, \`about\`, \`list_available_actions\`.

## Does it help?

Early signs, no proof. In a 20-case test with one model, the game glossary raised the pass rate from 65% to 82%. It missed the preset win rule, because three terms each dropped by one answer. The interface skill hasn't been measured yet.

## Links

- Source: ${REPO}
- npm: https://www.npmjs.com/package/unfloaty
- Code: Apache-2.0. Vocabulary: CC BY-SA 4.0, with sources in every term file.
`;
  files['index.md'] = `${about}\n## Terms for interfaces (uxvocab)\n\n${list('uxvocab')}\n\n## Terms for 2D games (unfloaty)\n\n${list('unfloaty')}\n`;
  const extra = [['asking-back-interfaces.md', 'uxvocab', 'clarify.md', 'When to ask back about an interface request'], ['asking-back-games.md', 'unfloaty', 'clarify.md', 'When to ask back about a game request'], ['signs-of-ai-made-design.md', 'uxvocab', 'slop-signs.md', 'Signs of AI-made design, and what to do instead']];
  for (const [out, skill, f] of extra) files[out] = web(readFileSync(join(root, 'skills', skill, 'references', f), 'utf8')).trim() + '\n';
  files['llms.txt'] = `${about.split('\n## Use it now')[0]}
## Start here

- [About, install commands and MCP server](${URL}index.md): the whole page as Markdown
- [Glossary as JSON](${URL}terms.json): match a user's words to a term without installing anything
- [Everything in one file](${URL}llms-full.txt)

## Terms for interfaces

${list('uxvocab')}

## Terms for 2D games

${list('unfloaty')}

## Optional

${extra.map(([out, , , title]) => `- [${title}](${URL}${out})`).join('\n')}
- [Source code](${REPO})
`;
  files['llms-full.txt'] = [files['index.md'], ...extra.map(e => files[e[0]]), ...terms.map(t => files[`terms/${t.id}.md`].split('\n---\nFrom unfloaty')[0])].map(s => s.trim()).join('\n\n---\n\n') + '\n';
  return files;
}
