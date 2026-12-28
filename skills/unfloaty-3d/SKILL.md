---
name: unfloaty-3d
description: "Engine notes for 3D game feel in Godot 4 and Roblox, with tested Godot code for camera shake, knockback in any direction along the ground, and hit flash on 3D meshes. Use together with the unfloaty skill when the game is 3D, after unfloaty has named the mechanic, or when the user already named it. Not for 2D games: use unfloaty-2d."
license: CC-BY-SA-4.0 for the notes, Apache-2.0 for assets/code/. See LICENSE.md
metadata:
  pack-version: "0.5.0"
  glossary-version: "v1"
  domain: "game"
  source: "https://github.com/lovechino/unfloaty"
---

# Game feel in 3D: engine notes and code

This skill adds to `unfloaty`, which explains each mechanic: what it is, how to build it, values to start from, mistakes to avoid and when to ask the user. It is needed too, and is installed next to this one as `../unfloaty/`. If it is missing, tell the user and suggest `npx unfloaty init --target game --dim 3d`.

Scope: This part is small. Godot 3D has notes and code for three terms only: `screen-shake`, `knockback` and `hit-flash`, run in small scenes in Godot 4.8 and not in a whole game. The Roblox notes come from its documentation and have not been run. For any other term, follow the steps in unfloaty, adapt them to 3D, and tell the user that they have no tested 3D version.

## Workflow

1. If the user described a feeling and did not name the mechanic, start with `../unfloaty/SKILL.md` to find the term.
2. Open that term in [references/engine-notes.md](references/engine-notes.md) and follow the notes for the project's engine.
3. When [assets/code/](assets/code/README.md) covers the mechanic, start from that code and adapt names and values to the project.
4. Test it in the running game, with the checks in `../unfloaty/references/testing.md`.

Terms with notes here: `coyote-time`, `jump-buffer`, `variable-jump-height`, `animation-priority`, `delta-time`, `hitbox`, `hitstop`, `knockback`, `mercy-invincibility`, `cooldown`, `screen-shake`, `hit-particles`, `landing-dust`, `hit-flash`.

Attribution: [ATTRIBUTION.md](ATTRIBUTION.md).
