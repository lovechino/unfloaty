# Engine code for 3D games

Small working pieces for Godot 4. Copy the files you need into the project and adapt names and values.

| File | For |
|---|---|
| `screen_shake_3d.gd` | a camera shake that ends where it began: `screen-shake` |
| `knockback_3d.gd` | a push in any direction along the ground: `knockback` |
| `hit_flash_3d.gd` | a character that turns one flat colour for a moment: `hit-flash` |
| `press_memory.gd` | presses that are not lost: `jump-buffer`, input during `hitstop`, `variable-jump-height` |
| `attack_clock.gd` | a queued attack that fires: `animation-priority`, `cooldown` |

- The three `_3d` files were tested in small scenes in Godot 4.8, not in a whole game. The other two handle only time and key presses, and were tested with a flat character.
- The files use `class_name`. Open the project in the editor once so that Godot finds the new classes.
- Roblox: there is no tested code yet. Follow the Roblox notes.
- Default numbers are starting points, not sourced values.
