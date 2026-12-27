# Mercy invincibility

id: `mercy-invincibility` · category: combat · aliases: flashing invulnerability, invulnerability period

## Definition

After taking a hit, the character flashes and ignores further damage for a short time, so one source cannot drain health repeatedly.

## Definition (vi)

Sau khi bị trúng đòn, nhân vật nhấp nháy và miễn sát thương trong một lúc, để không bị mất nhiều máu liên tiếp vì cùng một nguồn.

## What users say

Tiếng Việt:

- "chạm quái một cái mất sạch máu"
- "bị trừ máu liên tục khi đứng gần quái"
- "cham quai la chet luon"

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

**Godot 4**

- Count the timer down with `delta` and blink with `modulate.a`. Do not switch off the collision shape, or the character can fall through the floor.

**Roblox**

- Keep the timer and the damage check on the server, and play the blinking on each client.

## Common pitfalls

- Forgetting the timer lets touching an enemy remove all health in a moment.
- Too long a window lets players walk through hazards safely.
- Using the same flag for dodge invincibility and post-hit invincibility mixes two different mechanics.

## When to ask the user

- 'I lose all my health at once' can mean missing mercy invincibility or damage applied every frame: confirm which.

## Related terms

- `knockback` (references/terms/knockback.md)

## Reference games

- Super Mario Bros.
- Mega Man

## Notes

Hai nguồn Wikipedia là phản ví dụ: Bangai-O ghi rõ game không có khoảng bất tử ngắn sau khi trúng đòn, Mega Man (1990, bản DOS, không phải Mega Man trên NES trong reference_games) có bài đánh giá chê game có quá ít khoảng bất tử đó. Trang DGMI nói về bất tử nói chung (gồm cả i-frame khi lướt), nhưng có nêu bất tử ngắn sau khi trúng đòn và ví dụ Super Mario Bros.

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Bangai-O: https://en.wikipedia.org/wiki/Bangai-O (CC BY-SA 4.0)
- Mega Man (1990 video game): https://en.wikipedia.org/wiki/Mega_Man_(1990_video_game) (CC BY-SA 4.0)
- Invincibility (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/invincibility (not CC: URL used as evidence only, no content included)
