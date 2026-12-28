# Knockback

id: `knockback` · category: combat · aliases: knock-back

## Definition

The character is pushed back by the force of a hit, usually losing control briefly while being pushed.

## What users say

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

### In 2D

**Godot 4**

- Set `velocity`, start a stun timer, and skip every `move_toward(velocity.x, ...)` line while it runs, in each character's own script.

### In 3D

**Godot 4**

- In 3D, push along the ground: take the direction from the attacker to the target, set its `y` to 0, normalize it, multiply by the speed, then add the upward part. While the push lasts, skip the friction on both `velocity.x` and `velocity.z`.

**Roblox**

- Decide the hit on the server, then push with `ApplyImpulse()` on the target's root part. An impulse is divided by mass, so multiply the speed you want by `AssemblyMass`.
- The default controls keep steering during the push, so set `Humanoid.WalkSpeed` to 0 for the stun. When stuns overlap, restore the original value, not 0.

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

- `hitstop` (https://lovechino.github.io/unfloaty/terms/hitstop.md)
- `mercy-invincibility` (https://lovechino.github.io/unfloaty/terms/mercy-invincibility.md)

## Reference games

- Hollow Knight
- Super Smash Bros.

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Super Smash Bros.: https://en.wikipedia.org/wiki/Super_Smash_Bros. (CC BY-SA 4.0)
- Knockback (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/knockback (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
