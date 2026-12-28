# Cooldown

id: `cooldown` · category: combat

## Definition

The minimum time a player must wait after using an ability before it can be used again.

## What users say

English:

- "I can spam the ability"
- "dash has no limit"

## How to implement

General guidance, not a reference implementation.

1. Store the time when the ability becomes available again, and refuse to use it before then.
2. Show the remaining time in the interface (an icon that fills or a number).
3. Count the time in game time so pausing does not end cooldowns.
4. Start with the ability ready and begin the wait when it is used, so the first use is not delayed unless the user asks for it.
5. Use the same clock as the other gameplay timers: count down with the game's delta time, or use the engine's game clock.

## In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Count down with `delta` in `_physics_process`. `Time.get_ticks_msec()` is real time and ignores pause and `Engine.time_scale`.
- `get_tree().create_timer(t)` keeps running while the game is paused; pass `false` as the second value to stop that.

### In 2D

**Phaser 3**

- Use the `time` passed to `update()` or `this.time`, not `Date.now()`.

### In 3D

**Roblox**

- Check the cooldown on the server. A client-side check is only for quick feedback, because a player can change it.

## Common pitfalls

- Starting the cooldown when the button is pressed even if the ability failed to fire.
- Using real-time clocks so cooldowns expire while the game is paused.
- No visual feedback, so players think the input was ignored.
- Mixing clocks: a cooldown on the system clock and other timers on game time drift apart in slow motion, during a pause or when frames drop.

## When to ask the user

- Ask whether the limit should be a time wait (cooldown) or a resource such as stamina or mana.

## Related terms

- `animation-priority` (https://lovechino.github.io/unfloaty/terms/animation-priority.md)

## Reference games

- Dead Cells
- World of Warcraft

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- cooldown: https://en.wiktionary.org/w/index.php?title=cooldown&oldid=92517940 (CC BY-SA 4.0)
- Cookie Run: Kingdom: https://vi.wikipedia.org/wiki/Cookie_Run%3A_Kingdom (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
