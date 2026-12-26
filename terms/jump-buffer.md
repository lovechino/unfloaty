# Jump buffer

id: `jump-buffer` · category: movement · aliases: input buffer (jump), jump buffering

## Definition

Remembers a jump press made slightly too early, while still airborne just before landing, and performs the jump as soon as the character touches the ground.

## Definition (vi)

Ghi nhớ lần bấm nhảy xảy ra hơi sớm (khi nhân vật còn trên không, sắp chạm đất) và thực hiện cú nhảy ngay khi nhân vật chạm đất, thay vì bỏ qua lần bấm đó.

## What users say

Tiếng Việt:

- "bấm nhảy liên tục mà lúc được lúc không"
- "vừa đáp đất bấm nhảy không ăn"
- "điều khiển bị lì"
- "nhảy không nhạy"
- "bam nhay som ti la k nhay"

English:

- "jump feels unresponsive"
- "jump input gets eaten when landing"
- "controls feel sluggish"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `window_ms`: 80–150

## How to implement

General guidance, not a reference implementation.

1. When jump is pressed, store a short countdown instead of discarding the press if the character cannot jump yet.
2. Each step, if the countdown is still running and the character is now grounded, perform the jump and clear the countdown.
3. Let the countdown expire on its own so old presses are not replayed.

## Common pitfalls

- A buffer that never expires makes the character jump unexpectedly on landing.
- Not clearing the buffer after use produces two jumps from one press.
- Combining with coyote time without care can allow a jump in mid-air; each mechanic should consume its own state.

## When to ask the user

- Same as coyote time: ask whether missed jumps happen just before landing or just after leaving a ledge.

## Related terms

- `coyote-time` (https://lovechino.github.io/unfloaty/terms/coyote-time.md)

## Reference games

- Celeste

## Sources

- buffer: https://en.wiktionary.org/w/index.php?title=buffer&oldid=94548856 (CC BY-SA 4.0)
- Flynn: Advanced Jump Mechanics: https://gamemaker.io/en/blog/flynn-advanced-jump-mechanics (not CC: URL used as evidence only, no content included)
- Celeste (video game): https://en.wikipedia.org/wiki/Celeste_(video_game) (CC BY-SA 4.0)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
