# CLAUDE.md

Rules for coding agents working in this repository.

- `skills/` and `pack/` are generated: change `data/` or `lab/pack/`, then run `npm run build:pack`. Never edit them by hand.
- Run `npm test` and `npm run pack:check` before proposing a change. Work on a branch and open a pull request.
- Never commit private data (test set, full dataset, run results, personal information) or API keys. Never read or use the test set to improve prompts or skills.
- Every vocabulary entry needs a source. Honour robots.txt and rate limits; paraphrase, and store only the URL for sources without a CC licence.
- The skills and the MCP server make no network requests and call no model.
- `lab/` has no dependencies. Sealed dataset cases are never edited; add a new version.

The maintainer keeps planning notes in a private `docs/` folder that is not in this repository. When it exists locally it is loaded here:

@docs/CLAUDE.md
