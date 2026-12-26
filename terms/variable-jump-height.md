# Variable jump height

id: `variable-jump-height` · category: movement · aliases: short hop, variable-height jump

## Definition

Jump height depends on how long the jump button is held: a quick tap gives a short hop, holding gives a full jump.

## Definition (vi)

Độ cao cú nhảy phụ thuộc vào thời gian giữ nút: nhả sớm thì nhảy thấp, giữ lâu thì nhảy cao tới mức tối đa. Thường làm bằng cách giảm vận tốc đi lên khi người chơi nhả nút.

## What users say

Tiếng Việt:

- "nhảy lúc nào cũng cao như nhau"
- "không nhảy thấp được"
- "muốn nhảy nhẹ nhẹ thôi"
- "nhảy cứng đơ"

English:

- "every jump is the same height"
- "can't do small hops"
- "jump feels stiff"

## How to implement

General guidance, not a reference implementation.

1. When the button is released while the character is still rising, cut the upward velocity (for example to a fraction of its value) or apply stronger gravity.
2. Only react to the release while rising; releasing on the way down should change nothing.
3. Keep the full-height jump unchanged so existing level design still works.
4. In Phaser 3 Arcade Physics, read the vertical speed from `body.velocity.y` (negative means rising) and change it with `setVelocityY()`.

## Common pitfalls

- Cutting velocity on every frame the button is up, instead of once on release, makes all jumps short.
- Applying the cut while falling causes a sudden stop in mid-air.
- Reading the button state only on press events misses the release.
- Reading `body.velocityY`: Arcade bodies have no such property, so the check is silently false and the jump is never cut.
- Clearing a "jumping" flag with a bare `if (onFloor)`: the character still counts as grounded on the takeoff frame, so the flag is wiped at once and the release never cuts the jump. Clear it only when grounded and not rising (`onFloor && body.velocity.y >= 0`).

## When to ask the user

- 'The jump is too high' can mean the user wants a lower fixed jump or short hops on tap: ask which.

## Related terms

- `coyote-time` (https://lovechino.github.io/unfloaty/terms/coyote-time.md)

## Reference games

- Super Mario Bros.

## Sources

- short hop: https://en.wiktionary.org/w/index.php?title=short_hop&oldid=95864045 (CC BY-SA 4.0)
- Variable-height platformer jumps: https://spindlebink.github.io/post/02-02-23/variable-height-jumps (not CC: URL used as evidence only, no content included)
- World 1-1: https://en.wikipedia.org/wiki/World_1-1 (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
