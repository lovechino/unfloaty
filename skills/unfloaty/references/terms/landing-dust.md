# Landing dust

id: `landing-dust` · category: feedback · aliases: dust puff, dust cloud, landing puff

## Definition

A small puff of dust at the character's feet when they land, take off or turn sharply, which makes them look heavy and truly on the ground.

## Definition (vi)

Cụm bụi nhỏ toả ra dưới chân khi nhân vật chạm đất, bật nhảy hoặc đổi hướng gấp, làm nhân vật trông có sức nặng và thật sự đứng trên nền.

## What users say

Tiếng Việt:

- "tiếp đất không có bụi gì cả"
- "chân như không chạm đất"
- "cho có khói bụi khi nhảy xuống"

English:

- "kick up some dust when I land"
- "feet don't seem to touch the ground"
- "landing looks empty"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `count`: 4–10
- `lifespan_ms`: 200–400

## How to implement

General guidance, not a reference implementation.

1. Detect the landing: on the ground this frame, in the air the frame before.
2. Emit one small burst at the feet, spreading left and right and slightly up, in a colour close to the ground.
3. Scale the amount with the fall speed, and skip it for tiny drops.
4. Optionally add a smaller puff on takeoff and on sharp turns.
5. Leave the dust in the world where it was made; it should not follow the character.

## In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Use an emitter with `emitting: false` and call `dust.explode(6, player.x, player.body.bottom)` when `body.blocked.down` turns from false to true.

**Godot 4**

- Compare `is_on_floor()` before and after `move_and_slide()`, and save `velocity.y` before the call: it is 0 afterwards. Add the dust to the level, not to the player.

**Roblox**

- Listen to `Humanoid.StateChanged` for `Enum.HumanoidStateType.Landed`, and emit from an Attachment at the feet.

## Common pitfalls

- Emitting on every frame the character stands on the ground.
- Reading the fall speed on the landing frame: it is already 0. Keep the value from the frame before.
- A puff when the level starts, because the character spawns slightly above the ground.
- Dust drawn in front of the character so it hides the feet: put it behind, or keep it faint.

## When to ask the user

- "Landing has no weight" can mean dust, squash and stretch, a small shake or a sound: propose dust with squash and stretch first.

## Related terms

- `squash-and-stretch` (references/terms/squash-and-stretch.md)
- `hit-particles` (references/terms/hit-particles.md)
- `screen-shake` (references/terms/screen-shake.md)

## Reference games

No game attached: the sources do not name one.

## Sources

- Fork Particle: https://en.wikipedia.org/wiki/Fork_Particle (CC BY-SA 4.0)
- Squeezing more juice out of your game design!: https://www.gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design- (not CC: URL used as evidence only, no content included)
- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)
