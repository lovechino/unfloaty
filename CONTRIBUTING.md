# Contributing to unfloaty

This repository has two parts: the **skills** (`skills/`, plus single-file versions in `pack/`; this is what users install) and the **Prompt Lab** (`lab/`, which collects sources, builds the glossary and measures whether the skills help). This file is for people working on either. Comments in the code are mostly in Vietnamese.

Work on a branch, open a pull request, never commit private data, and don't edit `skills/` or `pack/` by hand (regenerate them with `npm run build:pack`). More rules: [CLAUDE.md](CLAUDE.md). Planning and design notes are kept privately; a comment that mentions a file under `docs/` refers to them.

## Status

- [x] M0: repo skeleton, SQLite schema, tests, CI (secret scan, private-data guard)
- [x] M1: 48 candidates in `data/glossary/glossary_v0.json`; the reviewer picked 12 terms for the experiment (`data/glossary/selection_v0.json`)
- [~] M2: behaviour-test harness and case format are in place; 36 development cases and a locked 20-case final set are in the private repo; human review is still open
- [~] M3–M5: the eval runner in `lab/eval/` has been run, including one final test (see the README); judge calibration is not started
- [~] M6: MCP server in `packages/unfloaty/`, published in the npm package, not yet tried in real clients
- [~] M7: the skills are generated (`npm run build:pack`) and installable with the skills CLI, `gh skill`, as a Claude Code plugin or with `unfloaty init`, which can also install one part or install for all projects; motion and 3D skills for the web are planned; the `unfloaty` package is on npm; the UI term selection still needs review

## Running

Requires Node ≥ 24.2 (uses the built-in `node:sqlite` and `import.meta.main`; no dependencies). The harness tests need Chrome or Edge on the machine and Phaser downloaded with `npm run harness:fetch`; without either, those tests are skipped (on CI they are required).

```
npm test                          # all tests
npm run test:godot                # engine code in Godot 4.8; set COYOTE_GODOT to its (console) executable

# Glossary (M1)
npm run collect                   # fetch the English Wikipedia glossary page via the API (cached in .cache/, ~1 req/s)
npm run collect:offline           # read the cache only
npm run collect:sources           # Wiktionary, Wikidata, Vietnamese Wikipedia, external sources (URL + SHA-256 only, honours robots.txt)
npm run collect:sources:offline
npm run build:glossary            # join candidates with raw sources -> glossary_v0.json
npm run build:glossary -- --version=v1 --candidates=candidates_v0.json,candidates_v1_visual.json   # the version the game skill uses: v0 plus visual effects

# Pack (M7)
npm run build:pack                # generate skills/ and pack/ from the glossaries
npm run pack:check                # fail if skills/ or pack/ is out of date

# Harness and dataset (M2)
npm run harness:fetch             # download Phaser 3.90.0 into .cache/ (SHA-256 checked)
npm run dataset:check -- --split sample
npm run dataset:mutation -- --split sample
npm run dataset:seal -- --split sample
npm run db:init                   # create the SQLite DB in the private repo (needs COYOTE_LAB_DATA)
```

The glossary commands accept `--dir`, `--version`, `--candidates` and `--selection` to build another domain or version (see `lab/collect/args.mjs`).

## Documents

| File | Contents |
|---|---|
| [lab/harness/README.md](lab/harness/README.md) | Behaviour-test harness API |
| [lab/harness/game-contract.md](lab/harness/game-contract.md) | Contract a game must follow so the harness can test it |
| [lab/eval/README.md](lab/eval/README.md) | A/B eval runner |
| [lab/compare/README.md](lab/compare/README.md) | Blind before/after comparison and skill selection |
| [lab/dataset/case.schema.json](lab/dataset/case.schema.json) | Dataset case format |
| [packages/unfloaty/README.md](packages/unfloaty/README.md) | Installer and MCP server |
| [site/README.md](site/README.md) | Landing page source and how it is published |
| [data/dataset/sample/README.md](data/dataset/sample/README.md) | Sample cases illustrating the format |

## Glossary limitations

- The build only proves that a source exists in the raw data, not that it means what the entry says; a reviewer must read the sources. A source that does not mention the term or any alias is marked `match: related` and printed as a warning during the build.
- The anti-copying test (shared 6-word phrases) only catches copying within the same language. Many definitions are paraphrases, some close translations, of English CC BY-SA sources; this is why the glossary stays under CC BY-SA and lists its sources in `provenance`.
- `typical_params` are suggested values with no source.

## Two repositories

This repo is public. The test set, the full dataset and run results live in the private repo `coyote-lab`, located through the `COYOTE_LAB_DATA` environment variable (see `.env.example`).
