# Knockback

id: `knockback` · category: combat · aliases: knock-back

## Definition

The character is pushed back by the force of a hit, usually losing control briefly while being pushed.

## Definition (vi)

Nhân vật bị đẩy lùi bởi lực của đòn đánh; thường mất điều khiển trong lúc bị đẩy.

## What users say

Tiếng Việt:

- "đánh trúng mà quái đứng im"
- "bị đánh không văng ra"
- "cho bị bật lùi lại"

English:

- "enemies don't get pushed back"
- "add pushback on hit"

## How to implement

General guidance, not a reference implementation.

1. On hit, set a velocity away from the attacker, often with a small upward component.
2. Disable or reduce player control for a short time so the push is visible.
3. Scale the force with the attack's strength.
4. While the push lasts, switch off everything else that changes horizontal speed, for the player and for enemies: movement keys, friction, braking and AI movement. Otherwise the push is gone within a few frames.

## In your engine

Using another engine? Follow the steps above.

More for this term, under `knockback`, if the skill is installed next to this one:

- 2D (Godot 4): `../../../unfloaty-2d/references/engine-notes.md`
- 3D (Godot 4, Roblox): `../../../unfloaty-3d/references/engine-notes.md`

## Common pitfalls

- Direction computed from the wrong position (for example the attack's origin instead of the attacker) pushes the wrong way.
- Knockback into a pit can feel unfair; consider level design.
- Applying knockback every frame of overlap launches the target off screen.
- Pushing the wrong character: the one who takes the hit is pushed. If the player gets hurt by touching an enemy, push the player away from the enemy.
- Adding a solid collision between characters that hurt each other on overlap: they are kept apart, so the overlap that deals the damage may never happen.
- Guarding only the player's movement code: an enemy or training dummy with its own friction still cancels the push.

## When to ask the user

- Ask whether knockback should apply to the player, enemies or both, and whether it should interrupt the target's actions.

## Related terms

- `hitstop` (references/terms/hitstop.md)
- `mercy-invincibility` (references/terms/mercy-invincibility.md)

## Reference games

- Hollow Knight
- Super Smash Bros.

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Super Smash Bros.: https://en.wikipedia.org/wiki/Super_Smash_Bros. (CC BY-SA 4.0)
- Knockback (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/knockback (not CC: URL used as evidence only, no content included)
