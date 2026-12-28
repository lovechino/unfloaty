# Ledge grab

id: `ledge-grab` · category: movement · aliases: ledge hang

## Definition

When a jump falls slightly short, the character catches the edge of the platform and can climb up instead of sliding down.

## Definition (vi)

Khi nhảy hơi thiếu độ cao, nhân vật tự bám vào mép nền và có thể leo lên, thay vì trượt xuống.

## What users say

Tiếng Việt:

- "nhảy thiếu chút là rớt"
- "cho bám mép rồi leo lên"
- "hụt mép tí xíu mà rơi"

English:

- "I barely missed the ledge and fell"
- "grab the edge"

## How to implement

General guidance, not a reference implementation.

1. While falling next to a platform edge, check whether the character's hands are within a small vertical band below the top of the ledge.
2. If so, stop movement and snap the character to a hanging position at the edge.
3. Offer clear inputs to climb up or drop down, and play a short climb before control returns.

## In your engine

Using another engine? Follow the steps above.

More for this term, under `ledge-grab`, if the skill is installed next to this one:

- 2D (Phaser 3, Godot 4): `../../../unfloaty-2d/references/engine-notes.md`

## Common pitfalls

- A detection band that is too large makes the character teleport up ledges.
- Grabbing while moving upward feels wrong; usually only grab while falling.
- Forgetting a way to let go traps the player.
- Grabbing the same ledge again right after letting go: ignore ledges until the character has landed.

## When to ask the user

- Ask whether the character should climb automatically or wait for an input, and whether grabbing is allowed from any wall or only at platform tops.

## Related terms

- `wall-jump` (references/terms/wall-jump.md)

## Reference games

- Super Smash Bros.
- Pseudoregalia
- Tomb Raider (1996)

## Sources

- Pseudoregalia: https://en.wikipedia.org/wiki/Pseudoregalia (CC BY-SA 4.0)
- Consortium: The Tower: https://en.wikipedia.org/wiki/Consortium%3A_The_Tower (CC BY-SA 4.0)
- Tomb Raider (1996 video game): https://en.wikipedia.org/wiki/Tomb_Raider_(1996_video_game) (CC BY-SA 4.0)
