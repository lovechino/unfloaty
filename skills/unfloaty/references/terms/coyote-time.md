# Coyote time

id: `coyote-time` · category: movement · aliases: coyote jump, grace jump

## Definition

A short grace period after the character walks or falls off a ledge during which a jump still counts as a grounded jump, compensating for human reaction time.

## Definition (vi)

Khoảng thời gian rất ngắn sau khi nhân vật đã rời khỏi mép nền mà người chơi vẫn được phép nhảy, như thể vẫn còn đứng trên nền. Giúp bù cho việc mắt và tay người chơi phản ứng chậm hơn khung hình.

## What users say

Tiếng Việt:

- "chạy tới mép bấm nhảy mà không nhảy"
- "nhảy hụt mép oan"
- "game nuốt nút nhảy ở mép"
- "rớt xuống dù đã bấm nhảy rồi"
- "nhay o mep k an"

English:

- "jump doesn't work at the edge"
- "I pressed jump but fell off"
- "edge jumps feel unfair"

## Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `window_ms`: 60–150
- `window_frames_60fps`: 4–9

## How to implement

General guidance, not a reference implementation.

1. Keep a timer that restarts while the character is on the ground and counts down once it leaves the ground without jumping.
2. Allow a grounded jump while the timer is still running, then clear it immediately so the grace jump cannot be reused.
3. Do not start the grace period when the character left the ground by jumping.

## In your engine

Using another engine? Follow the steps above.

**Godot 4**

- `is_on_floor()` gives the result of the last `move_and_slide()`. Update the timer from it at the start of `_physics_process`, then handle the jump.

**Roblox**

- Grounded means `Humanoid.FloorMaterial ~= Enum.Material.Air`. The Humanoid refuses to jump in mid-air, so start the late jump with `Humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` from a LocalScript.

## Common pitfalls

- Granting the grace period after a jump turns it into a free double jump.
- Never clearing the timer lets the player jump long after falling.
- Off-by-one counting: decrementing before checking shortens the window by one frame; state the window as frames at a fixed step rate, not 'about 0.1 s'.
- Counting the window in frames on a variable frame rate makes it depend on the machine; count in fixed steps or milliseconds.

## When to ask the user

- The user only says jumping 'feels bad' or 'unresponsive': ask whether the jump fails near ledges (coyote time) or right before landing (jump buffer).

## Related terms

- `jump-buffer` (references/terms/jump-buffer.md)
- `variable-jump-height` (references/terms/variable-jump-height.md)

## Reference games

- Celeste
- Katana Zero

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Celeste (video game): https://en.wikipedia.org/wiki/Celeste_(video_game) (CC BY-SA 4.0)
- coyote time: https://en.wiktionary.org/w/index.php?title=coyote_time&oldid=88203458 (CC BY-SA 4.0)
- Q138680700: https://www.wikidata.org/w/index.php?title=Q138680700&oldid=2476225644 (CC0 1.0)
- Flynn: Advanced Jump Mechanics: https://gamemaker.io/en/blog/flynn-advanced-jump-mechanics (not CC: URL used as evidence only, no content included)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)
