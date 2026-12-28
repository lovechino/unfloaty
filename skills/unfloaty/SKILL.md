---
name: unfloaty
description: "Fixes games that feel floaty, weak or unresponsive by turning a vague complaint into the precise mechanic behind it, with suggested parameters. Movement and jumping (\"I pressed jump at the edge but fell\", \"every jump is the same height\", \"nhảy hụt mép oan\"): coyote time, jump buffer, variable jump height, wall jump, ledge grab, delta time. Combat and hits (\"hits feel weak\", \"touching an enemy drains all my health\", \"đánh không có lực\"): hitstop, knockback, hitbox, mercy invincibility, cooldown, animation priority. Visual effects (\"explosions feel weak\", \"landing looks empty\"): screen shake, hit particles, hit flash, squash and stretch, landing dust. Use when a user describes how an action game or platformer should feel without naming the mechanic, or before implementing such mechanics. Engine notes and code are in unfloaty-2d and unfloaty-3d. Asks back when the complaint is too broad. Covers Vietnamese and English phrasing."
license: CC-BY-SA-4.0 for the vocabulary data, Apache-2.0 for scripts/. See LICENSE.md
metadata:
  pack-version: "0.5.0"
  glossary-version: "v1"
  domain: "game"
  source: "https://github.com/lovechino/unfloaty"
---

# Game feel vocabulary

Users often describe what they want by feel ("jump doesn't work at the edge", "chạy tới mép bấm nhảy mà không nhảy"). This skill maps that wording to the precise term, so you implement the right mechanic with sensible parameters. Scope: 2D platformers and action games, which the glossary was built for. Most terms also apply in 3D. The visual effect terms are newer and have not been evaluated yet.

## Workflow

1. Find the vague phrase in the request. Look it up in [references/INDEX.md](references/INDEX.md), or run:
   `node scripts/lookup.mjs "<the user's sentence>"` (add `--json` for machine output, `--id=<id>` for one entry).
2. Open the matching `references/terms/<id>.md`: definition, typical phrasing, suggested parameters, how to implement, common pitfalls and when to ask.
3. Before changing code, restate your reading in one line, keeping the user's words: "I read '<their words>' as <term>: <what you will change, with the default parameter>."
4. If the request is too broad (for example only "make it feel better") or two terms fit, ask instead of guessing: see [references/clarify.md](references/clarify.md).
5. Implement following "How to implement" and avoid the listed pitfalls. Then open the engine notes for this game, in a skill installed next to this one: `../unfloaty-2d/references/engine-notes.md` for a 2D game, `../unfloaty-3d/references/engine-notes.md` for a 3D one. Start from the tested code listed there when it covers the mechanic, and adapt it to the project. If that skill is missing, carry on with the steps and tell the user it can be added with `npx unfloaty init --target game --dim 2d` (or `3d`). Suggested parameters are unsourced starting points: say so, and make them easy to tune.
6. Test it by playing or with scripted input: see [references/testing.md](references/testing.md). Reading the code is not enough, and several mechanics together can break each other.
7. If the user already used the correct term, skip step 3 and just implement.

## Notes

- Each term has an English definition and the original Vietnamese one; user phrasing is listed in both languages for matching.
- Notes under "In your engine" in this skill hold in 2D and in 3D. Everything else about engines is in `unfloaty-2d` (Phaser, Godot) and `unfloaty-3d` (Godot, Roblox). The 3D part is small, because the vocabulary was built for 2D games.
- Do not invent terms that are not in the index; if nothing fits, ask the user.
- These terms cover feel and effects, not artwork. A game drawn with plain placeholder shapes still looks like a prototype: say so, and ask whether to add art.
- Machine-readable data: [assets/glossary.json](assets/glossary.json) (schema: [assets/glossary.schema.json](assets/glossary.schema.json)). The same file is meant for an MCP server and for agents without skill support.
- Attribution for the vocabulary data: [ATTRIBUTION.md](ATTRIBUTION.md).
