# Wall jump

id: `wall-jump` · category: movement · aliases: wall kick

## Definition

Jumping off a vertical surface, which pushes the character up and away from the wall; repeated between two close walls, it lets the player climb.

## Definition (vi)

Nhảy bật ra khỏi một bề mặt thẳng đứng, đẩy nhân vật lên cao và về phía ngược với bức tường; có thể lặp lại giữa hai bức tường gần nhau để leo lên.

## What users say

Tiếng Việt:

- "bám tường rồi bật ra"
- "đạp tường nhảy lên"
- "leo lên giữa hai bức tường"

English:

- "bounce off walls"
- "kick off the wall"

## How to implement

General guidance, not a reference implementation.

1. Detect contact with a wall on the left or right while airborne.
2. On jump, set an upward velocity and a horizontal velocity away from the wall.
3. Briefly reduce horizontal control after the jump so the player cannot immediately cling back to the same wall, unless climbing one wall is intended.

## Common pitfalls

- Allowing a wall jump while also grounded at a wall can launch the character sideways unexpectedly.
- Without a short lock-out, holding toward the wall lets the player climb a single wall forever.
- A wall-contact check that is too strict makes wall jumps fail when the character is a pixel away.

## When to ask the user

- Ask whether the character should also slide down slowly while touching a wall (wall slide) and whether climbing a single wall is allowed.

## Related terms

- `ledge-grab` (https://lovechino.github.io/unfloaty/terms/ledge-grab.md)

## Reference games

- Super Metroid
- Mega Man X
- Celeste

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- wall jump: https://en.wiktionary.org/w/index.php?title=wall_jump&oldid=93733736 (CC BY-SA 4.0)
- Q7962646: https://www.wikidata.org/w/index.php?title=Q7962646&oldid=2522629180 (CC0 1.0)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
