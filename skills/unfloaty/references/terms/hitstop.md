# Hitstop

id: `hitstop` · category: feedback · aliases: hitlag, hit pause, freeze frame

## Definition

When a hit lands, the attacker and the target (or the whole game) freeze for a few frames, giving the hit weight and impact.

## Definition (vi)

Khi đòn đánh trúng, cả người đánh và người bị đánh (hoặc cả game) đứng khựng vài khung hình, làm cú đánh có cảm giác nặng và có lực.

## What users say

Tiếng Việt:

- "đánh không có lực"
- "chém như chém gió"
- "đánh không đã tay"
- "danh k co luc"

English:

- "hits feel weak"
- "attacks have no impact"
- "combat feels floaty"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 30–120

## How to implement

General guidance, not a reference implementation.

1. On a successful hit, pause the affected objects' movement and animation for a short duration.
2. Scale the duration with the strength of the hit.
3. Resume exactly where they stopped; do not drop the knockback or damage that the hit applies.
4. Keep reading input during the freeze, and apply it when the freeze ends.
5. In multiplayer, freeze only the attacker and the target. Everyone else keeps moving.

## In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Either freeze everything with `this.physics.world.pause()` and `this.physics.world.resume()`, or freeze single objects: save `body.velocity`, stop the body, then put the saved velocity back.

**Godot 4**

- For the whole game, use `get_tree().paused = true`, and time it with `create_timer(0.08, true, false, true)`, which runs while paused and ignores `Engine.time_scale`.
- For two characters only, call `set_physics_process(false)` on both and turn it back on later. `velocity` is kept. Pause their animations as well.

**Roblox**

- Nothing pauses the world for one fight. Freeze the root parts of the attacker and the target with `Anchored = true`. Save `AssemblyLinearVelocity` for both first, and restore it for both.
- Anchoring hands the part to the server, so expect a short delay for the player who controls it.

## Common pitfalls

- Freezing with real-time timers while the game is paused can desynchronise animations.
- Too long a freeze makes combat feel sluggish.
- Freezing the whole game also freezes unrelated objects, which may or may not be wanted.
- Losing the attacker's own speed: after a hit in mid-air, the jump or fall must continue with the speed it had before the freeze.
- Losing input during the freeze: a jump pressed then never happens, and a release that is missed turns a short hop into a full jump.
- Overlapping freezes, for example one swing that hits two targets: the second freeze saves the already frozen state, and the character stays stuck. Save the state only when it is not frozen yet, and count or extend the freeze.

## When to ask the user

- 'Hits feel weak' can be fixed by hitstop, screen shake, sound or knockback: ask what is missing, or propose hitstop first.

## Related terms

- `knockback` (references/terms/knockback.md)
- `hitbox` (references/terms/hitbox.md)

## Reference games

- Street Fighter II
- Super Smash Bros.

## Notes

Bằng chứng Wikipedia yếu (chỉ một trang nhắc 'hitlag'). Nên tìm thêm nguồn.

## Sources

- Super Smash Flash: https://en.wikipedia.org/wiki/Super_Smash_Flash (CC BY-SA 4.0)
- hitstop: https://en.wiktionary.org/w/index.php?title=hitstop&oldid=92376945 (CC BY-SA 4.0)
- Thoughts on Hitstop (Sakurai's Famitsu column vol. 490): https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/ (not CC: URL used as evidence only, no content included)
- Hitstop/Hitfreeze/Hitlag/Hitpause/Hitshit: https://critpoints.net/2017/05/17/hitstophitfreezehitlaghitpausehitshit/ (not CC: URL used as evidence only, no content included)
- Sakurai talks about the term hitstop used in fighting games: https://mynintendonews.com/2015/11/12/sakurai-talks-about-the-term-hitstop-used-in-fighting-games/ (not CC: URL used as evidence only, no content included)
