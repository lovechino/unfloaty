# unfloaty (npm package, not published yet)

MCP server for the unfloaty skill: it turns a vague game-feel complaint into precise terms by looking them up in the glossary shipped with the pack. It never calls an LLM or the network and needs no API key.



## Run (from this repository)

```
npm ci --prefix packages/unfloaty
node packages/unfloaty/bin/unfloaty.mjs mcp
```

It speaks MCP over stdio and serves both 2025-era clients (`initialize`) and 2026-07-28 clients (`server/discover`, per-request `_meta`). Logs go to stderr.

Data comes from `skills/*/assets/glossary.json` (set `UNFLOATY_SKILLS_DIR` to point elsewhere). Publishing will copy the pack into the package (M7); until then `npx unfloaty mcp` does not exist.

## Tools

| Tool | What it does |
|---|---|
| `suggest_terms` | user's words → candidate terms, or `needs_clarification` with a question and options. With `ask_user: true` and a client that supports elicitation, the server asks the user itself |
| `lookup_term` | one full entry by id, name or alias; unknown names return an error with the closest ids |
| `list_terms` | all terms, filtered by domain or category |
| `about` | pack and glossary versions, supported protocol versions |
| `list_available_actions` | every tool with one line each |

Also: resources `glossary://<domain>` and `term://<domain>/<id>`, and the prompt `clarify-feel-request`.

## Test

```
npm test --prefix packages/unfloaty
```

Tests spawn the real server over stdio and run each check with a 2025 client and a pinned 2026-07-28 client, with and without elicitation.
