# Hitbox

id: `hitbox` · category: combat · aliases: attack box

## Definition

The area of an attack that can damage or affect other objects; it is checked against the target's hurtbox.

## What users say

English:

- "my hit didn't connect"
- "attack range feels wrong"

## How to implement

General guidance, not a reference implementation.

1. Create a separate area for each attack, active only during the frames when the attack should hit.
2. Check overlap with targets' hurtboxes and apply each hit at most once per target per attack.
3. Draw hitboxes in a debug mode so their size and timing can be tuned.

## In your engine

Using another engine? Follow the steps above.

### In 2D

**Phaser 3**

- Compare two rectangles with `Phaser.Geom.Intersects.RectangleToRectangle(a, b)` or `Phaser.Geom.Rectangle.Overlaps(a, b)`.
- Avoid `Phaser.Geom.Rectangle.Intersects` and `Phaser.Geom.Intersects.Rectangle`: neither exists in Phaser 3, so the game crashes on the first attack.

**Godot 4**

- For a one-frame check, use `get_world_2d().direct_space_state.intersect_shape()` with the attacker in `exclude`. For a hitbox that stays active for several frames, use an `Area2D`.

### In 3D

**Roblox**

- Use a 3D box: `workspace:GetPartBoundsInBox(cframe, size, overlapParams)`, placed in front of the attacker's root part. It returns parts, and one character has many, so collect characters first and hit each once.
- Check hits on the server, and test distance and cooldown there. Never trust a hit reported by a client.

## Common pitfalls

- Leaving the hitbox active for the whole animation makes attacks hit before or after they visibly connect.
- Not tracking which targets were already hit causes one swing to deal damage every frame.
- Hitboxes that do not follow the character's facing direction.

## When to ask the user

- 'My sword misses enemies it clearly touches' may be hitbox size, timing or the target's hurtbox: ask which attack and when.

## Related terms

- `hitstop` (https://lovechino.github.io/unfloaty/terms/hitstop.md)
- `knockback` (https://lovechino.github.io/unfloaty/terms/knockback.md)

## Reference games

- Street Fighter II
- Super Smash Bros.

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- hitbox: https://en.wiktionary.org/w/index.php?title=hitbox&oldid=96333692 (CC BY-SA 4.0)
- Q384997: https://www.wikidata.org/w/index.php?title=Q384997&oldid=2581443510 (CC0 1.0)
- Touhou Project: https://vi.wikipedia.org/wiki/Touhou_Project (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
