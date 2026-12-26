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
4. In Phaser 3 Arcade Physics, either freeze everything with `this.physics.world.pause()` and `this.physics.world.resume()`, or freeze single objects: save `body.velocity`, stop the body, then put the saved velocity back.

## Common pitfalls

- Freezing with real-time timers while the game is paused can desynchronise animations.
- Too long a freeze makes combat feel sluggish.
- Freezing the whole game also freezes unrelated objects, which may or may not be wanted.
- Losing the attacker's own speed: after a hit in mid-air, the jump or fall must continue with the speed it had before the freeze.

## When to ask the user

- 'Hits feel weak' can be fixed by hitstop, screen shake, sound or knockback: ask what is missing, or propose hitstop first.

## Related terms

- `knockback` (https://lovechino.github.io/unfloaty/terms/knockback.md)
- `hitbox` (https://lovechino.github.io/unfloaty/terms/hitbox.md)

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

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
