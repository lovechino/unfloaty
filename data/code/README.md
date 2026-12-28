# Engine code

Small working pieces for the mechanics that most often break each other. Copy the files you need into the project and adapt names and values.

| File (Godot, Phaser) | For |
|---|---|
| `press_memory.gd`, `press-memory.js` | presses that are not lost: `jump-buffer`, input during `hitstop`, `variable-jump-height` |
| `attack_clock.gd`, `attack-clock.js` | a queued attack that fires: `animation-priority`, `cooldown` |
| `knockback.gd`, `knockback.js` | a push that friction does not cancel: `knockback` |
| `hitstop.gd`, `hitstop.js` | freezing two characters, also when one swing hits several: `hitstop` |
| `screen_shake.gd`, `screen-shake.js` | a shake that ends where it began: `screen-shake` |
| `knockback_3d.gd`, `screen_shake_3d.gd`, `hit_flash_3d.gd` (Godot only) | the same push and shake, and `hit-flash`, in a 3D game |
| `player_example.gd`, `player-example.js` | one character that uses the pieces, with `coyote-time` |

- Tested by driving the example character with scripted input in Godot 4.8 and Phaser 3.90. Other versions are not tested.
- Godot 3D: only the three `_3d` files are for 3D, tested in small scenes and not in a whole game. The other files are for 2D, except `press_memory.gd` and `attack_clock.gd`, which do not depend on either.
- Godot: the files use `class_name`. Open the project in the editor once so that Godot finds the new classes.
- Phaser: the files are ES modules. For a page without modules, paste them into one script and remove the words `import` (whole line) and `export`.
- Roblox: there is no tested code yet. Follow the Roblox notes in the term files.
- Default numbers are starting points, not sourced values.
