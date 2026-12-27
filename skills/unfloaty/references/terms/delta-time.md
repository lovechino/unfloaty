# Delta time

id: `delta-time` · category: tech · aliases: frame-rate independence, delta timing

## Definition

The time elapsed between two frames, used to scale movement so the game runs at the same speed regardless of frame rate.

## Definition (vi)

Thời gian trôi qua giữa hai khung hình, dùng để nhân với vận tốc sao cho nhân vật di chuyển cùng tốc độ dù máy chạy nhanh hay chậm.

## What users say

Tiếng Việt:

- "máy mạnh thì nhân vật chạy nhanh hơn"
- "màn hình 144Hz nhảy cao hơn"
- "tốc độ thay đổi theo máy"

English:

- "game runs faster on a fast PC"
- "speed depends on frame rate"

## How to implement

General guidance, not a reference implementation.

1. Multiply velocities, timers and accelerations by the elapsed time since the last frame instead of assuming a fixed frame duration.
2. For physics, prefer a fixed time step (accumulate elapsed time and advance in equal steps) so results are stable.

## In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Use the delta passed to update or rely on the engine's physics, which already accounts for time.

**Godot 4**

- `_physics_process(delta)` already runs in fixed steps (60 per second by default). Multiply acceleration by `delta`. Do not multiply `velocity` by it before `move_and_slide()`, which does that itself.
- A small difference in jump height between tick rates is normal: one test jump rose 70 px at 30 ticks and 65 px at 120.

**Roblox**

- Use the delta that `RunService.Heartbeat` passes in, and `task.wait()` instead of `wait()`.

## Common pitfalls

- Moving by a fixed amount per frame makes the game run faster on high refresh rate screens.
- Large deltas after a pause or tab switch can teleport objects; clamp the delta.
- Mixing per-frame and per-second values in the same formula.

## When to ask the user

- Ask whether speed differences appear between machines or monitors (delta time) or only during heavy scenes (performance).

## Reference games

- Dark Souls II

Phản ví dụ, không phải game dùng đúng kỹ thuật: Dark Souls II từng có lỗi độ bền vũ khí giảm theo tốc độ khung hình (chạy nhiều khung hình mỗi giây hơn thì vũ khí hỏng nhanh hơn), được vá vào tháng 4/2015.

## Notes

Dark Souls II là ví dụ lỗi khi gắn logic game với framerate (tính theo khung hình thay vì theo thời gian thực); delta time là cách tránh loại lỗi này. Đừng trình bày Dark Souls II như game minh hoạ delta time.

## Sources

- Delta timing: https://en.wikipedia.org/wiki/Delta_timing (CC BY-SA 4.0)
- delta time: https://en.wiktionary.org/w/index.php?title=delta_time&oldid=89973967 (CC BY-SA 4.0)
- Q5254802: https://www.wikidata.org/w/index.php?title=Q5254802&oldid=2583467894 (CC0 1.0)
- Fix Your Timestep!: https://gafferongames.com/post/fix_your_timestep/ (not CC: URL used as evidence only, no content included)
- Dark Souls II: https://en.wikipedia.org/wiki/Dark_Souls_II (CC BY-SA 4.0)
