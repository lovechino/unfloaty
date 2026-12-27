# unfloaty

Two vocabulary skills for coding agents. They turn vague requests into precise techniques with sensible defaults, in English and Vietnamese.

- **uxvocab**: fix and check web or app interfaces you already have ("the text jumps while I read", "buttons are too small"). It does not design new pages. In a test of 32 small repairs with one small model, 72 of 96 attempts passed with it and 44 without. With only the sentence "Change only what was asked; leave everything else exactly as it is.", 68 passed, so try that first if you want to install nothing.
- **unfloaty**: 2D platformer and action game feel ("the jump misses at the edge", "hits feel weak").

This package installs the skills and contains an optional MCP server. Neither calls a model or the network, and no API key is needed. Requires Node 24.2 or newer.

uxvocab includes a page checker that finds text that is cut off, partly covered or hard to read. It also lists signs of a generic, AI-made look, out of 19 it knows, as observations. It needs Chrome or Edge, and opening a page loads whatever that page links to:

```
node .claude/skills/uxvocab/scripts/check.mjs http://localhost:3000
```

Agents other than Claude Code have it in `.agents/skills/uxvocab/scripts/`.

## Install into a project

```
npx unfloaty init
```

This also works in the Claude desktop app, where the `/plugin` commands are not available: run it in your project folder, then start a new session.

By default this adds both skills to `.agents/skills/` (Codex, Cursor, Gemini CLI, OpenCode and others) and `.claude/skills/` (Claude Code), and a short marked block to `AGENTS.md` or `CLAUDE.md`.

| Option | Effect |
|---|---|
| `--agent claude,codex,...` | only these agents: `claude`, `codex`, `cursor`, `gemini`, `opencode`, `other`. `other` writes one file per skill in `docs/<skill>/` for agents without skill support |
| `--skill uxvocab` | only this skill |
| `--with-mcp` | also register the MCP server for Claude Code, Cursor and Codex |
| `--dry-run` | show what would change |

`npx unfloaty@latest update` refreshes the skills; `npx unfloaty uninstall` removes what `init` added. Your own files are never overwritten: if something is in the way, or you edited an installed file, the command stops and changes nothing.

## MCP server

```
npx unfloaty mcp
```

It speaks MCP over stdio and serves both 2025-era clients (`initialize`) and 2026-07-28 clients (`server/discover`, per-request `_meta`). Logs go to stderr. Set `UNFLOATY_SKILLS_DIR` to read the skills from another folder.

| Tool | What it does |
|---|---|
| `suggest_terms` | user's words → candidate terms, or `needs_clarification` with a question and options. With `ask_user: true` and a client that supports elicitation, the server asks the user itself |
| `lookup_term` | one full entry by id, name or alias; unknown names return an error with the closest ids |
| `list_terms` | all terms, filtered by domain or category |
| `about` | pack and glossary versions, supported protocol versions |
| `list_available_actions` | every tool with one line each |

Also: resources `glossary://<domain>` and `term://<domain>/<id>`, and the prompt `clarify-feel-request`.

## Develop

From a clone of https://github.com/lovechino/unfloaty:

```
npm ci --prefix packages/unfloaty
npm test --prefix packages/unfloaty
node packages/unfloaty/bin/unfloaty.mjs init --dir ../my-project
```

## Licence

Code: Apache-2.0. Vocabulary in `skills/` and `pack/`: CC BY-SA 4.0 (see `LICENSE-DATA`), with sources in each skill's `ATTRIBUTION.md`.
