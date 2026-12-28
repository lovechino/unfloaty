# Hit particles

id: `hit-particles` · category: feedback · aliases: impact particles, hit sparks, particle burst

## Definition

A burst of small pieces (sparks, debris, drops) thrown from the point of impact that quickly disappears, showing where a hit landed and how strong it was.

## What users say

English:

- "nothing flies off when I hit something"
- "add sparks on impact"
- "hits need some debris"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `count`: 5–15
- `lifespan_ms`: 150–400

## How to implement

General guidance, not a reference implementation.

1. Emit one short burst at the contact point, on the frame the hit is confirmed.
2. Send most pieces in the direction of the attack, with some spread and random speed and size.
3. Let each piece shrink or fade, and vanish within half a second.
4. Use more pieces for stronger hits, and colours that fit what was hit.
5. Reuse one emitter or a pool instead of creating objects on every hit.

## In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Use a particle node with `one_shot = true` and `emitting = false`, and call `restart()` on each hit.

### In 2D

**Phaser 3**

- Create the emitter once with `const sparks = this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 180 }, lifespan: 250, scale: { start: 1, end: 0 }, emitting: false })`, then call `sparks.explode(8, x, y)` on each hit.
- This needs Phaser 3.60 or later. The older `this.add.particles('dot').createEmitter()` no longer exists.

### In 3D

**Roblox**

- Put a `ParticleEmitter` with `Enabled = false` in an Attachment at the hit point and call `:Emit(8)`.

## Common pitfalls

- Leaving the emitter running, so particles pour out all the time instead of once per hit.
- Emitting on every frame of overlap: tie the burst to the same once-per-attack check as the damage.
- Bursting from the target's centre or feet instead of the contact point.
- So many or such large pieces that they hide the characters or the next attack.

## When to ask the user

- Ask which style fits (sparks, blood, stars, pixels) when the game's theme does not make it clear.

## Related terms

- `hit-flash` (https://lovechino.github.io/unfloaty/terms/hit-flash.md)
- `hitstop` (https://lovechino.github.io/unfloaty/terms/hitstop.md)
- `screen-shake` (https://lovechino.github.io/unfloaty/terms/screen-shake.md)
- `hitbox` (https://lovechino.github.io/unfloaty/terms/hitbox.md)

## Reference games

No game attached: the sources do not name one.

## Sources

- Particle system: https://en.wikipedia.org/wiki/Particle_system (CC BY-SA 4.0)
- Squeezing more juice out of your game design!: https://www.gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design- (not CC: URL used as evidence only, no content included)
- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
