# Variable jump height

id: `variable-jump-height` · category: movement · aliases: short hop, variable-height jump

## Definition

Jump height depends on how long the jump button is held: a quick tap gives a short hop, holding gives a full jump.

## What users say

English:

- "every jump is the same height"
- "can't do small hops"
- "jump feels stiff"

## How to implement

General guidance, not a reference implementation.

1. When the button is released while the character is still rising, cut the upward velocity (for example to a fraction of its value) or apply stronger gravity.
2. Only react to the release while rising; releasing on the way down should change nothing.
3. Keep the full-height jump unchanged so existing level design still works.

## In your engine

Using another engine? Follow the steps above.

### In 2D

**Phaser 3**

- Read the vertical speed from `body.velocity.y` (negative means rising) and change it with `setVelocityY()`.
- Avoid `body.velocityY`: Arcade bodies have no such property, so the check is silently false and the jump is never cut.
- Clear the "jumping" flag only with `onFloor && body.velocity.y >= 0`.

**Godot 4**

- Up is negative: cut with `if velocity.y < 0: velocity.y *= 0.45` when `Input.is_action_just_released("jump")`.

### In 3D

**Roblox**

- Up is positive Y: on release, scale the Y part of the root part's `AssemblyLinearVelocity` in a LocalScript.

## Common pitfalls

- Cutting velocity on every frame the button is up, instead of once on release, makes all jumps short.
- Applying the cut while falling causes a sudden stop in mid-air.
- Reading the button state only on press events misses the release.
- Clearing a "jumping" flag as soon as the character counts as grounded: it still counts as grounded on the takeoff frame, so the flag is wiped at once and the release never cuts the jump. Clear it only when grounded and not rising.
- Missing a release that happens during hitstop: the short hop becomes a full jump. When the freeze ends, check whether the button is still held.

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
