# Mercy invincibility

id: `mercy-invincibility` · category: combat · aliases: flashing invulnerability, invulnerability period

## Definition

After taking a hit, the character flashes and ignores further damage for a short time, so one source cannot drain health repeatedly.

## What users say

English:

- "touching an enemy drains all my health"
- "taking damage every frame"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 1000–2000

## How to implement

General guidance, not a reference implementation.

1. When the character takes damage, start an invincibility timer and ignore damage while it runs.
2. Show it clearly, usually by blinking the sprite.
3. Decide whether the character can still hurt enemies or pass through them during this time.

## In your engine

Using another engine? Follow the steps above.

### In 2D

**Godot 4**

- Count the timer down with `delta` and blink with `modulate.a`. Do not switch off the collision shape, or the character can fall through the floor.

### In 3D

**Roblox**

- Keep the timer and the damage check on the server, and play the blinking on each client.

## Common pitfalls

- Forgetting the timer lets touching an enemy remove all health in a moment.
- Too long a window lets players walk through hazards safely.
- Using the same flag for dodge invincibility and post-hit invincibility mixes two different mechanics.

## When to ask the user

- 'I lose all my health at once' can mean missing mercy invincibility or damage applied every frame: confirm which.

## Related terms

- `knockback` (https://lovechino.github.io/unfloaty/terms/knockback.md)

## Reference games

- Super Mario Bros.
- Mega Man

## Notes

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Bangai-O: https://en.wikipedia.org/wiki/Bangai-O (CC BY-SA 4.0)
- Mega Man (1990 video game): https://en.wikipedia.org/wiki/Mega_Man_(1990_video_game) (CC BY-SA 4.0)
- Invincibility (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/invincibility (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
