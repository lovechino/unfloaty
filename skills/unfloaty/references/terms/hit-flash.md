# Hit flash

id: `hit-flash` · category: feedback · aliases: damage flash, white flash, flash on hit

## Definition

The target's whole shape turns one solid colour (usually white) for a few frames when it is hit, so the player sees at once who took the hit.

## Definition (vi)

Tô cả hình của mục tiêu thành một màu đặc (thường là trắng) trong vài khung hình ngay khi trúng đòn, để người chơi thấy rõ ai vừa bị đánh.

## What users say

Tiếng Việt:

- "không biết quái có dính đòn chưa"
- "cho quái chớp trắng khi bị đánh"
- "trúng đòn mà quái không đổi gì"

English:

- "can't tell if the enemy got hit"
- "make enemies flash when hit"
- "the enemy looks the same after a hit"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 50–120

## How to implement

General guidance, not a reference implementation.

1. When damage is applied, fill the target's sprite with one flat colour, then restore its look after a short time.
2. If a second hit lands during the flash, restart the timer instead of starting another one.
3. Flash once per hit. Repeated blinking belongs to `mercy-invincibility`.
4. Pair it with a sound or particles, so it does not rely on colour alone.

## In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- `sprite.setTintFill(0xffffff)`, then `sprite.clearTint()` after about 80 ms.
- Avoid `setTint(0xffffff)`: a normal tint multiplies colours, so white changes nothing.

**Godot 4**

- `modulate` multiplies colours, so white does nothing. Use a small shader that mixes the sprite with white, and turn on "Local to Scene" for its material so that enemies do not all flash together.
- In 3D there is no `modulate`. Set `material_overlay` on every `MeshInstance3D` of the character to an unshaded white `StandardMaterial3D`, then restore what was there. If a second hit lands during the flash, do not save the white overlay as the normal look, or the character stays white.

**Roblox**

- Add a `Highlight` to the character for about 0.1 s.

## Common pitfalls

- Letting an old timer clear the flash after the target died or was reused for a new enemy: cancel it then.
- Wiping a tint the sprite already had (for example poisoned) instead of restoring it.
- Flashing the full screen, or flashing quickly many times: more than three flashes per second can trigger seizures.
- In engines where sprites share one material, flashing it lights up every enemy at once: give each sprite its own.

## When to ask the user

- "I can't tell if I hit" may be a missing flash or a hit that did not connect: check that damage is applied before adding effects.

## Related terms

- `hit-particles` (references/terms/hit-particles.md)
- `hitstop` (references/terms/hitstop.md)
- `mercy-invincibility` (references/terms/mercy-invincibility.md)

## Reference games

No game attached: the sources do not name one.

## Sources

- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)
- Hit Flash Effect Shader: https://godotshaders.com/shader/hit-flash-effect-shader/ (not CC: URL used as evidence only, no content included)
