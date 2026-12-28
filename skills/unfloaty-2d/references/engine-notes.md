# Game feel in 2D: engine notes and code

Notes by term id. What each term means and how to build it is in the unfloaty skill. Scope: Phaser 3.90 is the main target. The Godot 4 notes were partly checked in Godot 4.8. The code was run in both engines; other versions are not tested.

## variable-jump-height

**Phaser 3**

- Read the vertical speed from `body.velocity.y` (negative means rising) and change it with `setVelocityY()`.
- Avoid `body.velocityY`: Arcade bodies have no such property, so the check is silently false and the jump is never cut.
- Clear the "jumping" flag only with `onFloor && body.velocity.y >= 0`.

**Godot 4**

- Up is negative: cut with `if velocity.y < 0: velocity.y *= 0.45` when `Input.is_action_just_released("jump")`.

## ledge-grab

**Phaser 3**

- Hang with `body.setAllowGravity(false)` and `body.reset(x, y)` (moves the sprite and clears its speed), and turn gravity and collisions back on when the hang or climb ends.

**Godot 4**

- Find the edge with two `RayCast2D` nodes, one at the hands that hits the wall and one above it that hits nothing. While hanging, set `velocity` to zero and skip gravity.

## delta-time

**Phaser 3**

- Use the delta passed to update or rely on the engine's physics, which already accounts for time.

**Godot 4**

- A small difference in jump height between tick rates is normal: one test jump rose 70 px at 30 ticks and 65 px at 120.

## hitbox

**Phaser 3**

- Compare two rectangles with `Phaser.Geom.Intersects.RectangleToRectangle(a, b)` or `Phaser.Geom.Rectangle.Overlaps(a, b)`.
- Avoid `Phaser.Geom.Rectangle.Intersects` and `Phaser.Geom.Intersects.Rectangle`: neither exists in Phaser 3, so the game crashes on the first attack.

**Godot 4**

- For a one-frame check, use `get_world_2d().direct_space_state.intersect_shape()` with the attacker in `exclude`. For a hitbox that stays active for several frames, use an `Area2D`.

## hitstop

**Phaser 3**

- Either freeze everything with `this.physics.world.pause()` and `this.physics.world.resume()`, or freeze single objects: save `body.velocity`, stop the body, then put the saved velocity back.

## knockback

**Godot 4**

- Set `velocity`, start a stun timer, and skip every `move_toward(velocity.x, ...)` line while it runs, in each character's own script.

## mercy-invincibility

**Godot 4**

- Count the timer down with `delta` and blink with `modulate.a`. Do not switch off the collision shape, or the character can fall through the floor.

## cooldown

**Phaser 3**

- Use the `time` passed to `update()` or `this.time`, not `Date.now()`.

## screen-shake

**Phaser 3**

- `this.cameras.main.shake(120, 0.005)`. The second number is a fraction of the camera size, not pixels: 0.01 on a 960 px wide game moves up to about 10 px. It stops abruptly instead of fading, so keep it short.
- Avoid passing pixels as the intensity: `shake(120, 4)` throws the picture completely off screen.

**Godot 4**

- Change `offset` on the `Camera2D`, not its position, and set it back to zero at the end. Put the HUD on a `CanvasLayer`.

## squash-and-stretch

**Phaser 3**

- `setScale()` on a physics sprite also resizes its body: the character leaves the floor for a moment, which breaks jumping and coyote time.
- Keep the physics sprite invisible and unscaled, and let a separate image with `setOrigin(0.5, 1)` follow its feet and do the squashing.

**Godot 4**

- Scale the `Sprite2D`, never the `CharacterBody2D`. Put the sprite under a `Node2D` at the feet and scale that node.

## hit-particles

**Phaser 3**

- Create the emitter once with `const sparks = this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 180 }, lifespan: 250, scale: { start: 1, end: 0 }, emitting: false })`, then call `sparks.explode(8, x, y)` on each hit.
- This needs Phaser 3.60 or later. The older `this.add.particles('dot').createEmitter()` no longer exists.

## landing-dust

**Phaser 3**

- Use an emitter with `emitting: false` and call `dust.explode(6, player.x, player.body.bottom)` when `body.blocked.down` turns from false to true.

## hit-flash

**Phaser 3**

- `sprite.setTintFill(0xffffff)`, then `sprite.clearTint()` after about 80 ms.
- Avoid `setTint(0xffffff)`: a normal tint multiplies colours, so white changes nothing.

**Godot 4**

- `modulate` multiplies colours, so white does nothing. Use a small shader that mixes the sprite with white, and turn on "Local to Scene" for its material so that enemies do not all flash together.
