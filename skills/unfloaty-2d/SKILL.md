---
name: unfloaty-2d
description: "Engine notes and tested code for 2D game feel in Phaser 3 and Godot 4: coyote time, jump buffer, variable jump height, hitstop, knockback, screen shake, attack queue, hit flash. Use together with the unfloaty skill when the game is 2D, after unfloaty has named the mechanic, or when the user already named it. Not for 3D games: use unfloaty-3d."
license: CC-BY-SA-4.0 for the notes, Apache-2.0 for assets/code/. See LICENSE.md
metadata:
  pack-version: "0.4.0"
  glossary-version: "v1"
  domain: "game"
  source: "https://github.com/lovechino/unfloaty"
---

# Game feel in 2D: engine notes and code

This skill adds to `unfloaty`, which explains each mechanic: what it is, how to build it, values to start from, mistakes to avoid and when to ask the user. It is needed too, and is installed next to this one as `../unfloaty/`. If it is missing, tell the user and suggest `npx unfloaty init --target game --dim 2d`.

Scope: Phaser 3.90 is the main target. The Godot 4 notes were partly checked in Godot 4.8. The code was run in both engines; other versions are not tested.

## Workflow

1. If the user described a feeling and did not name the mechanic, start with `../unfloaty/SKILL.md` to find the term.
2. Open that term in [references/engine-notes.md](references/engine-notes.md) and follow the notes for the project's engine.
3. When [assets/code/](assets/code/README.md) covers the mechanic, start from that code and adapt names and values to the project.
4. Test it in the running game, with the checks in `../unfloaty/references/testing.md`.

Terms with notes here: `variable-jump-height`, `ledge-grab`, `delta-time`, `hitbox`, `hitstop`, `knockback`, `mercy-invincibility`, `cooldown`, `screen-shake`, `squash-and-stretch`, `hit-particles`, `landing-dust`, `hit-flash`.

Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
