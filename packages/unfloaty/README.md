# unfloaty

Vocabulary skills for coding agents. They turn vague requests into precise techniques with sensible defaults, in English and Vietnamese.

- **uxvocab**: fix and check web or app interfaces you already have ("the text jumps while I read", "buttons are too small"). It does not design new pages. In a test of 32 small repairs with one small model, 72 of 96 attempts passed with it and 44 without. With only the sentence "Change only what was asked; leave everything else exactly as it is.", 68 passed, so try that first if you want to install nothing.
- **uxmotion**: fix movement on web pages you already have, for five complaints that are easy to repair wrongly: items that jump when a list is sorted, slideshows that cannot be stopped, items that trickle in, a blank flash between views, and pages that take over scrolling. In a test of 32 small repairs with the same model, 90 of 96 attempts passed with it, 62 with only the sentence above and 36 without help. Version 0.5.0 differs slightly from the tested one.
- **unfloaty**: game feel in platformers and action games ("the jump misses at the edge", "hits feel weak"). It comes with **unfloaty-2d** (notes and tested code for Phaser 3 and Godot 4) or **unfloaty-3d** (notes for Godot 4 and Roblox, tested Godot code for camera shake, knockback and hit flash; small so far), or both.

This package installs the skills and contains an optional MCP server. Neither calls a model or the network, and no API key is needed. Requires Node 24.2 or newer.

uxvocab includes a page checker that finds text that is cut off, partly covered or hard to read. It also lists signs of a generic, AI-made look, out of 19 it knows, as observations. It needs Chrome or Edge, and opening a page loads whatever that page links to:

```
node .claude/skills/uxvocab/scripts/check.mjs http://localhost:3000
```

Agents other than Claude Code have it in `.agents/skills/uxvocab/scripts/`.

## Install

```
npx unfloaty init
```

Run it in your project folder, then start a new agent session. In a terminal it asks where to install and which parts you want, and shows what it will write before it does. Without a terminal, in CI or with `-y` it asks nothing and installs every part into the project.

Coding agents should name what they want:

```
npx unfloaty init --target game --dim 3d
```

| Part | Skills |
|---|---|
| `game-2d` | `unfloaty`, `unfloaty-2d` |
| `game-3d` | `unfloaty`, `unfloaty-3d` |
| `web-2d` | `uxvocab`, `uxmotion` |
| `web-3d` | `uxvocab`. A skill for 3D scenes on the web is coming soon |

The skills go to `.agents/skills/` (Codex, Cursor, Gemini CLI, OpenCode and others) and `.claude/skills/` (Claude Code), and a short marked block to `AGENTS.md` or `CLAUDE.md`.

| Option | Effect |
|---|---|
| `--target game,web` | only these; `all` for both |
| `--dim 2d` | only this dimension: `2d`, `3d` or `both` |
| `--parts game-3d,web-2d` | exact parts, instead of `--target` and `--dim` |
| `--all` | every part, without questions |
| `-g`, `--scope global` | for all your projects: `~/.claude/skills/` and `~/.agents/skills/`. Changes no other file in your home folder |
| `-y`, `--yes` | ask nothing |
| `--agent claude,codex,...` | only these agents: `claude`, `codex`, `cursor`, `gemini`, `opencode`, `other`. `other` writes one file per vocabulary in `docs/<skill>/` for agents without skill support, always with the 2D and 3D notes; it works in a project only |
| `--skill uxvocab` | only this skill folder. `unfloaty-2d` and `unfloaty-3d` bring `unfloaty` along; `uxvocab` and `uxmotion` do not need each other |
| `--with-mcp` | also register the MCP server for Claude Code, Cursor and Codex. With `-g` it only prints the command for you to run |
| `--dry-run` | show what would change |

Running `init` again adds parts and never removes any.

| Command | Effect |
|---|---|
| `npx unfloaty@latest update` | refresh the parts you have. It adds none: to get `uxmotion`, run `npx unfloaty@latest init --skill uxmotion`. A game skill from 0.3.1 or older is split into its three folders |
| `npx unfloaty uninstall` | remove what `init` added. `--parts game-3d` removes one part |
| `npx unfloaty list` | show the parts, what is installed, and files you changed |

All three work on the project; add `-g` to `update` and `uninstall` for the global install. Your own files are never overwritten: if something is in the way, or you edited an installed file, the command stops and changes nothing.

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
