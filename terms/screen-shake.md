# Screen shake

id: `screen-shake` · category: feedback · aliases: camera shake, screenshake

## Definition

A brief shake of the camera on a heavy impact, explosion or strong attack, to stress its force. Offer a way to turn it off.

## What users say

English:

- "explosions feel weak"
- "add some shake"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 80–250
- `intensity_px`: 2–8

## How to implement

General guidance, not a reference implementation.

1. Trigger it only on big moments (heavy hit, explosion, hard landing), so it keeps its meaning.
2. Offset the camera by a small random amount each frame, start at full strength and fade to zero. Never move the characters or the physics world.
3. Scale strength and length with the size of the event.
4. Draw health bars and text on a layer that does not shake.
5. Add a setting to reduce or turn off the shake, and follow the system's reduced-motion preference when the platform has one.

## In your engine

Using another engine? Follow the steps above.

### In 2D

**Phaser 3**

- `this.cameras.main.shake(120, 0.005)`. The second number is a fraction of the camera size, not pixels: 0.01 on a 960 px wide game moves up to about 10 px. It stops abruptly instead of fading, so keep it short.
- Avoid passing pixels as the intensity: `shake(120, 4)` throws the picture completely off screen.

**Godot 4**

- Change `offset` on the `Camera2D`, not its position, and set it back to zero at the end. Put the HUD on a `CanvasLayer`.

### In 3D

**Godot 4**

- In 3D, change `h_offset` and `v_offset` on the `Camera3D` and put both back at the end. They count in metres, so start around 0.05 to 0.2. Moving the camera's position instead fights with any script that makes it follow the player.

**Roblox**

- Shake on the client only: change `Humanoid.CameraOffset` slightly in a LocalScript and set it back to zero.

## Common pitfalls

- Shaking on every small hit, which tires the player and hides what matters.
- Restarting a full shake on every hit of a combo, so the screen never settles.
- Leaving the camera slightly off position when the shake ends.

## When to ask the user

- "Explosions feel weak" can also be fixed with particles, sound or hitstop: ask what is missing, or propose a small shake with particles first.

## Related terms

- `hitstop` (https://lovechino.github.io/unfloaty/terms/hitstop.md)
- `hit-particles` (https://lovechino.github.io/unfloaty/terms/hit-particles.md)
- `knockback` (https://lovechino.github.io/unfloaty/terms/knockback.md)

## Reference games

- Nuclear Throne

## Sources

- Game feel: https://en.wikipedia.org/wiki/Game_feel (CC BY-SA 4.0)
- Glitch (Minnesota company): https://en.wikipedia.org/wiki/Glitch_(Minnesota_company) (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
