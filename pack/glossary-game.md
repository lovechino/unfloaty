# Game feel vocabulary (2D platformer / action) (single-file version)

For agents without skill or MCP support: put this file in your project (for example docs/unfloaty/glossary.md) and reference it from AGENTS.md / CLAUDE.md. Generated from the unfloaty glossary v1; licence CC BY-SA 4.0, sources listed per term.

How to use: when a request describes a feel instead of a technique, find the matching term below, restate "I read <their words> as <term>", ask if it is ambiguous, then implement.

## Coyote time

id: `coyote-time` · category: movement · aliases: coyote jump, grace jump

### Definition

A short grace period after the character walks or falls off a ledge during which a jump still counts as a grounded jump, compensating for human reaction time.

### Definition (vi)

Khoảng thời gian rất ngắn sau khi nhân vật đã rời khỏi mép nền mà người chơi vẫn được phép nhảy, như thể vẫn còn đứng trên nền. Giúp bù cho việc mắt và tay người chơi phản ứng chậm hơn khung hình.

### What users say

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

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `window_ms`: 60–150
- `window_frames_60fps`: 4–9

### How to implement

General guidance, not a reference implementation.

1. Keep a timer that restarts while the character is on the ground and counts down once it leaves the ground without jumping.
2. Allow a grounded jump while the timer is still running, then clear it immediately so the grace jump cannot be reused.
3. Do not start the grace period when the character left the ground by jumping.

### In your engine

Using another engine? Follow the steps above.

**Godot 4**

- `is_on_floor()` gives the result of the last `move_and_slide()`. Update the timer from it at the start of `_physics_process`, then handle the jump.

**Roblox**

- Grounded means `Humanoid.FloorMaterial ~= Enum.Material.Air`. The Humanoid refuses to jump in mid-air, so start the late jump with `Humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` from a LocalScript.

### Common pitfalls

- Granting the grace period after a jump turns it into a free double jump.
- Never clearing the timer lets the player jump long after falling.
- Off-by-one counting: decrementing before checking shortens the window by one frame; state the window as frames at a fixed step rate, not 'about 0.1 s'.
- Counting the window in frames on a variable frame rate makes it depend on the machine; count in fixed steps or milliseconds.

### When to ask the user

- The user only says jumping 'feels bad' or 'unresponsive': ask whether the jump fails near ledges (coyote time) or right before landing (jump buffer).

### Related terms

- `jump-buffer` (references/terms/jump-buffer.md)
- `variable-jump-height` (references/terms/variable-jump-height.md)

### Reference games

- Celeste
- Katana Zero

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Celeste (video game): https://en.wikipedia.org/wiki/Celeste_(video_game) (CC BY-SA 4.0)
- coyote time: https://en.wiktionary.org/w/index.php?title=coyote_time&oldid=88203458 (CC BY-SA 4.0)
- Q138680700: https://www.wikidata.org/w/index.php?title=Q138680700&oldid=2476225644 (CC0 1.0)
- Flynn: Advanced Jump Mechanics: https://gamemaker.io/en/blog/flynn-advanced-jump-mechanics (not CC: URL used as evidence only, no content included)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)

## Jump buffer

id: `jump-buffer` · category: movement · aliases: input buffer (jump), jump buffering

### Definition

Remembers a jump press made slightly too early, while still airborne just before landing, and performs the jump as soon as the character touches the ground.

### Definition (vi)

Ghi nhớ lần bấm nhảy xảy ra hơi sớm (khi nhân vật còn trên không, sắp chạm đất) và thực hiện cú nhảy ngay khi nhân vật chạm đất, thay vì bỏ qua lần bấm đó.

### What users say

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

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `window_ms`: 80–150

### How to implement

General guidance, not a reference implementation.

1. When jump is pressed, store a short countdown instead of discarding the press if the character cannot jump yet.
2. Each step, if the countdown is still running and the character is now grounded, perform the jump and clear the countdown.
3. Let the countdown expire on its own so old presses are not replayed.

### In your engine

Using another engine? Follow the steps above.

**Godot 4**

- A node that is paused, or whose `_physics_process` is off, misses `is_action_just_pressed()` for good. To catch presses during a freeze, record them in a node with `process_mode = PROCESS_MODE_ALWAYS`.

**Roblox**

- Read the key with `UserInputService.InputBegan` in a LocalScript and count the timer down in `RunService.Heartbeat` with its delta.

### Common pitfalls

- A buffer that never expires makes the character jump unexpectedly on landing.
- Not clearing the buffer after use produces two jumps from one press.
- Combining with coyote time without care can allow a jump in mid-air; each mechanic should consume its own state.
- Losing presses made during hitstop or a pause: keep reading input while the game is frozen, so the buffer still catches them.

### When to ask the user

- Same as coyote time: ask whether missed jumps happen just before landing or just after leaving a ledge.

### Related terms

- `coyote-time` (references/terms/coyote-time.md)

### Reference games

- Celeste

### Sources

- buffer: https://en.wiktionary.org/w/index.php?title=buffer&oldid=94548856 (CC BY-SA 4.0)
- Flynn: Advanced Jump Mechanics: https://gamemaker.io/en/blog/flynn-advanced-jump-mechanics (not CC: URL used as evidence only, no content included)
- Celeste (video game): https://en.wikipedia.org/wiki/Celeste_(video_game) (CC BY-SA 4.0)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)

## Variable jump height

id: `variable-jump-height` · category: movement · aliases: short hop, variable-height jump

### Definition

Jump height depends on how long the jump button is held: a quick tap gives a short hop, holding gives a full jump.

### Definition (vi)

Độ cao cú nhảy phụ thuộc vào thời gian giữ nút: nhả sớm thì nhảy thấp, giữ lâu thì nhảy cao tới mức tối đa. Thường làm bằng cách giảm vận tốc đi lên khi người chơi nhả nút.

### What users say

Tiếng Việt:

- "nhảy lúc nào cũng cao như nhau"
- "không nhảy thấp được"
- "muốn nhảy nhẹ nhẹ thôi"
- "nhảy cứng đơ"

English:

- "every jump is the same height"
- "can't do small hops"
- "jump feels stiff"

### How to implement

General guidance, not a reference implementation.

1. When the button is released while the character is still rising, cut the upward velocity (for example to a fraction of its value) or apply stronger gravity.
2. Only react to the release while rising; releasing on the way down should change nothing.
3. Keep the full-height jump unchanged so existing level design still works.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Read the vertical speed from `body.velocity.y` (negative means rising) and change it with `setVelocityY()`.
- Avoid `body.velocityY`: Arcade bodies have no such property, so the check is silently false and the jump is never cut.
- Clear the "jumping" flag only with `onFloor && body.velocity.y >= 0`.

**Godot 4**

- Up is negative: cut with `if velocity.y < 0: velocity.y *= 0.45` when `Input.is_action_just_released("jump")`.

**Roblox**

- Up is positive Y: on release, scale the Y part of the root part's `AssemblyLinearVelocity` in a LocalScript.

### Common pitfalls

- Cutting velocity on every frame the button is up, instead of once on release, makes all jumps short.
- Applying the cut while falling causes a sudden stop in mid-air.
- Reading the button state only on press events misses the release.
- Clearing a "jumping" flag as soon as the character counts as grounded: it still counts as grounded on the takeoff frame, so the flag is wiped at once and the release never cuts the jump. Clear it only when grounded and not rising.
- Missing a release that happens during hitstop: the short hop becomes a full jump. When the freeze ends, check whether the button is still held.

### When to ask the user

- 'The jump is too high' can mean the user wants a lower fixed jump or short hops on tap: ask which.

### Related terms

- `coyote-time` (references/terms/coyote-time.md)

### Reference games

- Super Mario Bros.

### Sources

- short hop: https://en.wiktionary.org/w/index.php?title=short_hop&oldid=95864045 (CC BY-SA 4.0)
- Variable-height platformer jumps: https://spindlebink.github.io/post/02-02-23/variable-height-jumps (not CC: URL used as evidence only, no content included)
- World 1-1: https://en.wikipedia.org/wiki/World_1-1 (CC BY-SA 4.0)

## Wall jump

id: `wall-jump` · category: movement · aliases: wall kick

### Definition

Jumping off a vertical surface, which pushes the character up and away from the wall; repeated between two close walls, it lets the player climb.

### Definition (vi)

Nhảy bật ra khỏi một bề mặt thẳng đứng, đẩy nhân vật lên cao và về phía ngược với bức tường; có thể lặp lại giữa hai bức tường gần nhau để leo lên.

### What users say

Tiếng Việt:

- "bám tường rồi bật ra"
- "đạp tường nhảy lên"
- "leo lên giữa hai bức tường"

English:

- "bounce off walls"
- "kick off the wall"

### How to implement

General guidance, not a reference implementation.

1. Detect contact with a wall on the left or right while airborne.
2. On jump, set an upward velocity and a horizontal velocity away from the wall.
3. Briefly reduce horizontal control after the jump so the player cannot immediately cling back to the same wall, unless climbing one wall is intended.

### Common pitfalls

- Allowing a wall jump while also grounded at a wall can launch the character sideways unexpectedly.
- Without a short lock-out, holding toward the wall lets the player climb a single wall forever.
- A wall-contact check that is too strict makes wall jumps fail when the character is a pixel away.

### When to ask the user

- Ask whether the character should also slide down slowly while touching a wall (wall slide) and whether climbing a single wall is allowed.

### Related terms

- `ledge-grab` (references/terms/ledge-grab.md)

### Reference games

- Super Metroid
- Mega Man X
- Celeste

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- wall jump: https://en.wiktionary.org/w/index.php?title=wall_jump&oldid=93733736 (CC BY-SA 4.0)
- Q7962646: https://www.wikidata.org/w/index.php?title=Q7962646&oldid=2522629180 (CC0 1.0)
- Celeste & Forgiveness: https://maddymakesgames.com/articles/celeste_and_forgiveness/ (not CC: URL used as evidence only, no content included)

## Ledge grab

id: `ledge-grab` · category: movement · aliases: ledge hang

### Definition

When a jump falls slightly short, the character catches the edge of the platform and can climb up instead of sliding down.

### Definition (vi)

Khi nhảy hơi thiếu độ cao, nhân vật tự bám vào mép nền và có thể leo lên, thay vì trượt xuống.

### What users say

Tiếng Việt:

- "nhảy thiếu chút là rớt"
- "cho bám mép rồi leo lên"
- "hụt mép tí xíu mà rơi"

English:

- "I barely missed the ledge and fell"
- "grab the edge"

### How to implement

General guidance, not a reference implementation.

1. While falling next to a platform edge, check whether the character's hands are within a small vertical band below the top of the ledge.
2. If so, stop movement and snap the character to a hanging position at the edge.
3. Offer clear inputs to climb up or drop down, and play a short climb before control returns.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Hang with `body.setAllowGravity(false)` and `body.reset(x, y)` (moves the sprite and clears its speed), and turn gravity and collisions back on when the hang or climb ends.

**Godot 4**

- Find the edge with two `RayCast2D` nodes, one at the hands that hits the wall and one above it that hits nothing. While hanging, set `velocity` to zero and skip gravity.

### Common pitfalls

- A detection band that is too large makes the character teleport up ledges.
- Grabbing while moving upward feels wrong; usually only grab while falling.
- Forgetting a way to let go traps the player.
- Grabbing the same ledge again right after letting go: ignore ledges until the character has landed.

### When to ask the user

- Ask whether the character should climb automatically or wait for an input, and whether grabbing is allowed from any wall or only at platform tops.

### Related terms

- `wall-jump` (references/terms/wall-jump.md)

### Reference games

- Super Smash Bros.
- Pseudoregalia
- Tomb Raider (1996)

### Sources

- Pseudoregalia: https://en.wikipedia.org/wiki/Pseudoregalia (CC BY-SA 4.0)
- Consortium: The Tower: https://en.wikipedia.org/wiki/Consortium%3A_The_Tower (CC BY-SA 4.0)
- Tomb Raider (1996 video game): https://en.wikipedia.org/wiki/Tomb_Raider_(1996_video_game) (CC BY-SA 4.0)

## Animation priority

id: `animation-priority` · category: combat · aliases: animation commitment, animation lock

### Definition

An action's animation takes priority over new input: once an attack starts, the character must finish it before doing anything else, even dodging.

### Definition (vi)

Hoạt ảnh của nhân vật được ưu tiên hơn lệnh mới: đã ra đòn thì phải chờ hoạt ảnh xong mới làm được việc khác, kể cả khi bấm né.

### What users say

Tiếng Việt:

- "bấm né mà nhân vật không né"
- "đánh xong bị đứng hình"
- "điều khiển bị trễ khi đánh"
- "nhân vật lì"

English:

- "I pressed dodge and nothing happened"
- "stuck in attack animation"
- "controls feel delayed"

### How to implement

General guidance, not a reference implementation.

1. Give each action a committed phase during which new commands are ignored or queued.
2. Decide per action which commands may cancel it and when (for example a dodge may cancel only the end of an attack).
3. Make the committed phase visible through animation so players can read it.
4. Decide what the committed phase locks: facing, movement or both. Locking only the facing lets the character slide backwards during the action.

### In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Keep one `queued_attack` flag and test it in `_physics_process`: fire when not committed and the cooldown is 0, then clear it.

**Roblox**

- Keep the queue in the LocalScript and send the request only when the cooldown is over, because the server refuses earlier ones.

### Common pitfalls

- Commitment that is too long makes controls feel unresponsive ('I pressed dodge and nothing happened').
- No commitment at all removes risk and weight from attacks.
- Silently dropping inputs during commitment frustrates players; queuing one input usually feels better.
- Dropping the queued press because something else still blocks it: with a 0.35 s commitment and a 0.5 s cooldown, a queued attack that fires at 0.35 s is refused and lost. Keep it until both have ended.

### When to ask the user

- 'Controls feel stiff' may mean commitment is too long or input is laggy: ask whether the delay happens during attacks or all the time.

### Related terms

- `cooldown` (references/terms/cooldown.md)
- `hitstop` (references/terms/hitstop.md)

### Reference games

- Dark Souls
- Monster Hunter

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Monster Hunter: https://en.wikipedia.org/wiki/Monster_Hunter (CC BY-SA 4.0)
- Soulslike: https://en.wikipedia.org/wiki/Soulslike (CC BY-SA 4.0)

## Delta time

id: `delta-time` · category: tech · aliases: frame-rate independence, delta timing

### Definition

The time elapsed between two frames, used to scale movement so the game runs at the same speed regardless of frame rate.

### Definition (vi)

Thời gian trôi qua giữa hai khung hình, dùng để nhân với vận tốc sao cho nhân vật di chuyển cùng tốc độ dù máy chạy nhanh hay chậm.

### What users say

Tiếng Việt:

- "máy mạnh thì nhân vật chạy nhanh hơn"
- "màn hình 144Hz nhảy cao hơn"
- "tốc độ thay đổi theo máy"

English:

- "game runs faster on a fast PC"
- "speed depends on frame rate"

### How to implement

General guidance, not a reference implementation.

1. Multiply velocities, timers and accelerations by the elapsed time since the last frame instead of assuming a fixed frame duration.
2. For physics, prefer a fixed time step (accumulate elapsed time and advance in equal steps) so results are stable.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Use the delta passed to update or rely on the engine's physics, which already accounts for time.

**Godot 4**

- `_physics_process(delta)` already runs in fixed steps (60 per second by default). Multiply acceleration by `delta`. Do not multiply `velocity` by it before `move_and_slide()`, which does that itself.
- A small difference in jump height between tick rates is normal: one test jump rose 70 px at 30 ticks and 65 px at 120.

**Roblox**

- Use the delta that `RunService.Heartbeat` passes in, and `task.wait()` instead of `wait()`.

### Common pitfalls

- Moving by a fixed amount per frame makes the game run faster on high refresh rate screens.
- Large deltas after a pause or tab switch can teleport objects; clamp the delta.
- Mixing per-frame and per-second values in the same formula.

### When to ask the user

- Ask whether speed differences appear between machines or monitors (delta time) or only during heavy scenes (performance).

### Reference games

- Dark Souls II

Phản ví dụ, không phải game dùng đúng kỹ thuật: Dark Souls II từng có lỗi độ bền vũ khí giảm theo tốc độ khung hình (chạy nhiều khung hình mỗi giây hơn thì vũ khí hỏng nhanh hơn), được vá vào tháng 4/2015.

### Notes

Dark Souls II là ví dụ lỗi khi gắn logic game với framerate (tính theo khung hình thay vì theo thời gian thực); delta time là cách tránh loại lỗi này. Đừng trình bày Dark Souls II như game minh hoạ delta time.

### Sources

- Delta timing: https://en.wikipedia.org/wiki/Delta_timing (CC BY-SA 4.0)
- delta time: https://en.wiktionary.org/w/index.php?title=delta_time&oldid=89973967 (CC BY-SA 4.0)
- Q5254802: https://www.wikidata.org/w/index.php?title=Q5254802&oldid=2583467894 (CC0 1.0)
- Fix Your Timestep!: https://gafferongames.com/post/fix_your_timestep/ (not CC: URL used as evidence only, no content included)
- Dark Souls II: https://en.wikipedia.org/wiki/Dark_Souls_II (CC BY-SA 4.0)

## Hitbox

id: `hitbox` · category: combat · aliases: attack box

### Definition

The area of an attack that can damage or affect other objects; it is checked against the target's hurtbox.

### Definition (vi)

Vùng của đòn tấn công có thể gây sát thương hoặc hiệu ứng lên đối tượng khác.

### What users say

Tiếng Việt:

- "chém trúng mà không mất máu"
- "đánh hụt dù chạm rồi"
- "kiếm dài mà trúng ngắn"

English:

- "my hit didn't connect"
- "attack range feels wrong"

### How to implement

General guidance, not a reference implementation.

1. Create a separate area for each attack, active only during the frames when the attack should hit.
2. Check overlap with targets' hurtboxes and apply each hit at most once per target per attack.
3. Draw hitboxes in a debug mode so their size and timing can be tuned.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Compare two rectangles with `Phaser.Geom.Intersects.RectangleToRectangle(a, b)` or `Phaser.Geom.Rectangle.Overlaps(a, b)`.
- Avoid `Phaser.Geom.Rectangle.Intersects` and `Phaser.Geom.Intersects.Rectangle`: neither exists in Phaser 3, so the game crashes on the first attack.

**Godot 4**

- For a one-frame check, use `get_world_2d().direct_space_state.intersect_shape()` with the attacker in `exclude`. For a hitbox that stays active for several frames, use an `Area2D`.

**Roblox**

- Use a 3D box: `workspace:GetPartBoundsInBox(cframe, size, overlapParams)`, placed in front of the attacker's root part. It returns parts, and one character has many, so collect characters first and hit each once.
- Check hits on the server, and test distance and cooldown there. Never trust a hit reported by a client.

### Common pitfalls

- Leaving the hitbox active for the whole animation makes attacks hit before or after they visibly connect.
- Not tracking which targets were already hit causes one swing to deal damage every frame.
- Hitboxes that do not follow the character's facing direction.

### When to ask the user

- 'My sword misses enemies it clearly touches' may be hitbox size, timing or the target's hurtbox: ask which attack and when.

### Related terms

- `hitstop` (references/terms/hitstop.md)
- `knockback` (references/terms/knockback.md)

### Reference games

- Street Fighter II
- Super Smash Bros.

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- hitbox: https://en.wiktionary.org/w/index.php?title=hitbox&oldid=96333692 (CC BY-SA 4.0)
- Q384997: https://www.wikidata.org/w/index.php?title=Q384997&oldid=2581443510 (CC0 1.0)
- Touhou Project: https://vi.wikipedia.org/wiki/Touhou_Project (CC BY-SA 4.0)

## Hitstop

id: `hitstop` · category: feedback · aliases: hitlag, hit pause, freeze frame

### Definition

When a hit lands, the attacker and the target (or the whole game) freeze for a few frames, giving the hit weight and impact.

### Definition (vi)

Khi đòn đánh trúng, cả người đánh và người bị đánh (hoặc cả game) đứng khựng vài khung hình, làm cú đánh có cảm giác nặng và có lực.

### What users say

Tiếng Việt:

- "đánh không có lực"
- "chém như chém gió"
- "đánh không đã tay"
- "danh k co luc"

English:

- "hits feel weak"
- "attacks have no impact"
- "combat feels floaty"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 30–120

### How to implement

General guidance, not a reference implementation.

1. On a successful hit, pause the affected objects' movement and animation for a short duration.
2. Scale the duration with the strength of the hit.
3. Resume exactly where they stopped; do not drop the knockback or damage that the hit applies.
4. Keep reading input during the freeze, and apply it when the freeze ends.
5. In multiplayer, freeze only the attacker and the target. Everyone else keeps moving.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Either freeze everything with `this.physics.world.pause()` and `this.physics.world.resume()`, or freeze single objects: save `body.velocity`, stop the body, then put the saved velocity back.

**Godot 4**

- For the whole game, use `get_tree().paused = true`, and time it with `create_timer(0.08, true, false, true)`, which runs while paused and ignores `Engine.time_scale`.
- For two characters only, call `set_physics_process(false)` on both and turn it back on later. `velocity` is kept. Pause their animations as well.

**Roblox**

- Nothing pauses the world for one fight. Freeze the root parts of the attacker and the target with `Anchored = true`. Save `AssemblyLinearVelocity` for both first, and restore it for both.
- Anchoring hands the part to the server, so expect a short delay for the player who controls it.

### Common pitfalls

- Freezing with real-time timers while the game is paused can desynchronise animations.
- Too long a freeze makes combat feel sluggish.
- Freezing the whole game also freezes unrelated objects, which may or may not be wanted.
- Losing the attacker's own speed: after a hit in mid-air, the jump or fall must continue with the speed it had before the freeze.
- Losing input during the freeze: a jump pressed then never happens, and a release that is missed turns a short hop into a full jump.
- Overlapping freezes, for example one swing that hits two targets: the second freeze saves the already frozen state, and the character stays stuck. Save the state only when it is not frozen yet, and count or extend the freeze.

### When to ask the user

- 'Hits feel weak' can be fixed by hitstop, screen shake, sound or knockback: ask what is missing, or propose hitstop first.

### Related terms

- `knockback` (references/terms/knockback.md)
- `hitbox` (references/terms/hitbox.md)

### Reference games

- Street Fighter II
- Super Smash Bros.

### Notes

Bằng chứng Wikipedia yếu (chỉ một trang nhắc 'hitlag'). Nên tìm thêm nguồn.

### Sources

- Super Smash Flash: https://en.wikipedia.org/wiki/Super_Smash_Flash (CC BY-SA 4.0)
- hitstop: https://en.wiktionary.org/w/index.php?title=hitstop&oldid=92376945 (CC BY-SA 4.0)
- Thoughts on Hitstop (Sakurai's Famitsu column vol. 490): https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/ (not CC: URL used as evidence only, no content included)
- Hitstop/Hitfreeze/Hitlag/Hitpause/Hitshit: https://critpoints.net/2017/05/17/hitstophitfreezehitlaghitpausehitshit/ (not CC: URL used as evidence only, no content included)
- Sakurai talks about the term hitstop used in fighting games: https://mynintendonews.com/2015/11/12/sakurai-talks-about-the-term-hitstop-used-in-fighting-games/ (not CC: URL used as evidence only, no content included)

## Knockback

id: `knockback` · category: combat · aliases: knock-back

### Definition

The character is pushed back by the force of a hit, usually losing control briefly while being pushed.

### Definition (vi)

Nhân vật bị đẩy lùi bởi lực của đòn đánh; thường mất điều khiển trong lúc bị đẩy.

### What users say

Tiếng Việt:

- "đánh trúng mà quái đứng im"
- "bị đánh không văng ra"
- "cho bị bật lùi lại"

English:

- "enemies don't get pushed back"
- "add pushback on hit"

### How to implement

General guidance, not a reference implementation.

1. On hit, set a velocity away from the attacker, often with a small upward component.
2. Disable or reduce player control for a short time so the push is visible.
3. Scale the force with the attack's strength.
4. While the push lasts, switch off everything else that changes horizontal speed, for the player and for enemies: movement keys, friction, braking and AI movement. Otherwise the push is gone within a few frames.

### In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Set `velocity`, start a stun timer, and skip every `move_toward(velocity.x, ...)` line while it runs, in each character's own script.
- In 3D, push along the ground: take the direction from the attacker to the target, set its `y` to 0, normalize it, multiply by the speed, then add the upward part. While the push lasts, skip the friction on both `velocity.x` and `velocity.z`.

**Roblox**

- Decide the hit on the server, then push with `ApplyImpulse()` on the target's root part. An impulse is divided by mass, so multiply the speed you want by `AssemblyMass`.
- The default controls keep steering during the push, so set `Humanoid.WalkSpeed` to 0 for the stun. When stuns overlap, restore the original value, not 0.

### Common pitfalls

- Direction computed from the wrong position (for example the attack's origin instead of the attacker) pushes the wrong way.
- Knockback into a pit can feel unfair; consider level design.
- Applying knockback every frame of overlap launches the target off screen.
- Pushing the wrong character: the one who takes the hit is pushed. If the player gets hurt by touching an enemy, push the player away from the enemy.
- Adding a solid collision between characters that hurt each other on overlap: they are kept apart, so the overlap that deals the damage may never happen.
- Guarding only the player's movement code: an enemy or training dummy with its own friction still cancels the push.

### When to ask the user

- Ask whether knockback should apply to the player, enemies or both, and whether it should interrupt the target's actions.

### Related terms

- `hitstop` (references/terms/hitstop.md)
- `mercy-invincibility` (references/terms/mercy-invincibility.md)

### Reference games

- Hollow Knight
- Super Smash Bros.

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Super Smash Bros.: https://en.wikipedia.org/wiki/Super_Smash_Bros. (CC BY-SA 4.0)
- Knockback (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/knockback (not CC: URL used as evidence only, no content included)

## Mercy invincibility

id: `mercy-invincibility` · category: combat · aliases: flashing invulnerability, invulnerability period

### Definition

After taking a hit, the character flashes and ignores further damage for a short time, so one source cannot drain health repeatedly.

### Definition (vi)

Sau khi bị trúng đòn, nhân vật nhấp nháy và miễn sát thương trong một lúc, để không bị mất nhiều máu liên tiếp vì cùng một nguồn.

### What users say

Tiếng Việt:

- "chạm quái một cái mất sạch máu"
- "bị trừ máu liên tục khi đứng gần quái"
- "cham quai la chet luon"

English:

- "touching an enemy drains all my health"
- "taking damage every frame"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 1000–2000

### How to implement

General guidance, not a reference implementation.

1. When the character takes damage, start an invincibility timer and ignore damage while it runs.
2. Show it clearly, usually by blinking the sprite.
3. Decide whether the character can still hurt enemies or pass through them during this time.

### In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Count the timer down with `delta` and blink with `modulate.a`. Do not switch off the collision shape, or the character can fall through the floor.

**Roblox**

- Keep the timer and the damage check on the server, and play the blinking on each client.

### Common pitfalls

- Forgetting the timer lets touching an enemy remove all health in a moment.
- Too long a window lets players walk through hazards safely.
- Using the same flag for dodge invincibility and post-hit invincibility mixes two different mechanics.

### When to ask the user

- 'I lose all my health at once' can mean missing mercy invincibility or damage applied every frame: confirm which.

### Related terms

- `knockback` (references/terms/knockback.md)

### Reference games

- Super Mario Bros.
- Mega Man

### Notes

Hai nguồn Wikipedia là phản ví dụ: Bangai-O ghi rõ game không có khoảng bất tử ngắn sau khi trúng đòn, Mega Man (1990, bản DOS, không phải Mega Man trên NES trong reference_games) có bài đánh giá chê game có quá ít khoảng bất tử đó. Trang DGMI nói về bất tử nói chung (gồm cả i-frame khi lướt), nhưng có nêu bất tử ngắn sau khi trúng đòn và ví dụ Super Mario Bros.

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Bangai-O: https://en.wikipedia.org/wiki/Bangai-O (CC BY-SA 4.0)
- Mega Man (1990 video game): https://en.wikipedia.org/wiki/Mega_Man_(1990_video_game) (CC BY-SA 4.0)
- Invincibility (Digital Game Mechanic Index): https://dgmiwiki.wpi.edu/mechanic/invincibility (not CC: URL used as evidence only, no content included)

## Cooldown

id: `cooldown` · category: combat

### Definition

The minimum time a player must wait after using an ability before it can be used again.

### Definition (vi)

Thời gian tối thiểu phải chờ sau khi dùng một kỹ năng trước khi dùng lại được.

### What users say

Tiếng Việt:

- "spam kỹ năng liên tục được"
- "dash hoài không giới hạn"

English:

- "I can spam the ability"
- "dash has no limit"

### How to implement

General guidance, not a reference implementation.

1. Store the time when the ability becomes available again, and refuse to use it before then.
2. Show the remaining time in the interface (an icon that fills or a number).
3. Count the time in game time so pausing does not end cooldowns.
4. Start with the ability ready and begin the wait when it is used, so the first use is not delayed unless the user asks for it.
5. Use the same clock as the other gameplay timers: count down with the game's delta time, or use the engine's game clock.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Use the `time` passed to `update()` or `this.time`, not `Date.now()`.

**Godot 4**

- Count down with `delta` in `_physics_process`. `Time.get_ticks_msec()` is real time and ignores pause and `Engine.time_scale`.
- `get_tree().create_timer(t)` keeps running while the game is paused; pass `false` as the second value to stop that.

**Roblox**

- Check the cooldown on the server. A client-side check is only for quick feedback, because a player can change it.

### Common pitfalls

- Starting the cooldown when the button is pressed even if the ability failed to fire.
- Using real-time clocks so cooldowns expire while the game is paused.
- No visual feedback, so players think the input was ignored.
- Mixing clocks: a cooldown on the system clock and other timers on game time drift apart in slow motion, during a pause or when frames drop.

### When to ask the user

- Ask whether the limit should be a time wait (cooldown) or a resource such as stamina or mana.

### Related terms

- `animation-priority` (references/terms/animation-priority.md)

### Reference games

- Dead Cells
- World of Warcraft

### Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- cooldown: https://en.wiktionary.org/w/index.php?title=cooldown&oldid=92517940 (CC BY-SA 4.0)
- Cookie Run: Kingdom: https://vi.wikipedia.org/wiki/Cookie_Run%3A_Kingdom (CC BY-SA 4.0)

## Screen shake

id: `screen-shake` · category: feedback · aliases: camera shake, screenshake

### Definition

A brief shake of the camera on a heavy impact, explosion or strong attack, to stress its force. Offer a way to turn it off.

### Definition (vi)

Rung camera ngắn khi có va chạm mạnh, nổ hoặc đòn đánh lớn để nhấn mạnh lực tác động. Nên có tuỳ chọn tắt vì lý do tiếp cận.

### What users say

Tiếng Việt:

- "nổ mà không thấy đã"
- "cho màn hình rung lên"
- "đòn mạnh mà nhìn nhẹ hều"

English:

- "explosions feel weak"
- "add some shake"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 80–250
- `intensity_px`: 2–8

### How to implement

General guidance, not a reference implementation.

1. Trigger it only on big moments (heavy hit, explosion, hard landing), so it keeps its meaning.
2. Offset the camera by a small random amount each frame, start at full strength and fade to zero. Never move the characters or the physics world.
3. Scale strength and length with the size of the event.
4. Draw health bars and text on a layer that does not shake.
5. Add a setting to reduce or turn off the shake, and follow the system's reduced-motion preference when the platform has one.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- `this.cameras.main.shake(120, 0.005)`. The second number is a fraction of the camera size, not pixels: 0.01 on a 960 px wide game moves up to about 10 px. It stops abruptly instead of fading, so keep it short.
- Avoid passing pixels as the intensity: `shake(120, 4)` throws the picture completely off screen.

**Godot 4**

- Change `offset` on the `Camera2D`, not its position, and set it back to zero at the end. Put the HUD on a `CanvasLayer`.
- In 3D, change `h_offset` and `v_offset` on the `Camera3D` and put both back at the end. They count in metres, so start around 0.05 to 0.2. Moving the camera's position instead fights with any script that makes it follow the player.

**Roblox**

- Shake on the client only: change `Humanoid.CameraOffset` slightly in a LocalScript and set it back to zero.

### Common pitfalls

- Shaking on every small hit, which tires the player and hides what matters.
- Restarting a full shake on every hit of a combo, so the screen never settles.
- Leaving the camera slightly off position when the shake ends.

### When to ask the user

- "Explosions feel weak" can also be fixed with particles, sound or hitstop: ask what is missing, or propose a small shake with particles first.

### Related terms

- `hitstop` (references/terms/hitstop.md)
- `hit-particles` (references/terms/hit-particles.md)
- `knockback` (references/terms/knockback.md)

### Reference games

- Nuclear Throne

### Sources

- Game feel: https://en.wikipedia.org/wiki/Game_feel (CC BY-SA 4.0)
- Glitch (Minnesota company): https://en.wikipedia.org/wiki/Glitch_(Minnesota_company) (CC BY-SA 4.0)

## Squash and stretch

id: `squash-and-stretch` · category: animation

### Definition

An animation principle: a shape flattens on impact and lengthens when it moves fast, which gives a feeling of weight and elasticity.

### Definition (vi)

Nguyên lý hoạt hình: đối tượng bị nén lại khi va chạm và kéo dài khi tăng tốc, tạo cảm giác trọng lượng và đàn hồi.

### What users say

Tiếng Việt:

- "nhân vật cứng như tượng"
- "đáp đất nhìn không có lực"
- "cho nhân vật nảy nảy"

English:

- "character looks stiff"
- "landing has no weight"

### How to implement

General guidance, not a reference implementation.

1. Stretch the picture (taller and thinner) on takeoff, and squash it (shorter and wider) on landing, then ease back to normal within 100 to 200 ms.
2. Keep the area roughly the same: when height goes down, width goes up.
3. Pivot at the feet so the character stays on the ground.
4. Change only the picture. The collision box keeps its size.
5. Scale the amount with the landing speed, and start small (10 to 25%).

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- `setScale()` on a physics sprite also resizes its body: the character leaves the floor for a moment, which breaks jumping and coyote time.
- Keep the physics sprite invisible and unscaled, and let a separate image with `setOrigin(0.5, 1)` follow its feet and do the squashing.

**Godot 4**

- Scale the `Sprite2D`, never the `CharacterBody2D`. Put the sprite under a `Node2D` at the feet and scale that node.

### Common pitfalls

- Scaling the object that carries the collision shape: the character can leave the floor or get stuck in it.
- Starting a new tween while the old one runs, so the character ends up the wrong size: stop the old one and start from the normal scale.
- Overwriting a negative horizontal scale used for facing left, which flips the character.
- Overdoing it, so a solid or heavy character looks like rubber.
- Reading the fall speed after landing: the engine has already set it to zero. Remember the speed from the frame before.

### When to ask the user

- "The character looks stiff" may mean missing animation frames rather than squash and stretch: ask whether the sprite has run and jump animations.

### Related terms

- `landing-dust` (references/terms/landing-dust.md)
- `variable-jump-height` (references/terms/variable-jump-height.md)

### Sources

- Squash and stretch: https://en.wikipedia.org/wiki/Squash_and_stretch (CC BY-SA 4.0)
- Twelve basic principles of animation: https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation (CC BY-SA 4.0)
- Q7582111: https://www.wikidata.org/w/index.php?title=Q7582111&oldid=1517436280 (CC0 1.0)
- 12 nguyên tắc hoạt hình cơ bản: https://vi.wikipedia.org/wiki/12_nguy%C3%AAn_t%E1%BA%AFc_ho%E1%BA%A1t_h%C3%ACnh_c%C6%A1_b%E1%BA%A3n (CC BY-SA 4.0)

## Hit particles

id: `hit-particles` · category: feedback · aliases: impact particles, hit sparks, particle burst

### Definition

A burst of small pieces (sparks, debris, drops) thrown from the point of impact that quickly disappears, showing where a hit landed and how strong it was.

### Definition (vi)

Một chùm mảnh nhỏ (tia lửa, mảnh vụn, giọt) bắn ra từ điểm trúng đòn rồi biến mất nhanh, cho thấy đòn trúng ở đâu và mạnh cỡ nào.

### What users say

Tiếng Việt:

- "đánh trúng mà không thấy tia lửa gì"
- "cho văng mảnh vụn khi trúng"
- "muốn toé lửa lúc chém trúng"

English:

- "nothing flies off when I hit something"
- "add sparks on impact"
- "hits need some debris"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `count`: 5–15
- `lifespan_ms`: 150–400

### How to implement

General guidance, not a reference implementation.

1. Emit one short burst at the contact point, on the frame the hit is confirmed.
2. Send most pieces in the direction of the attack, with some spread and random speed and size.
3. Let each piece shrink or fade, and vanish within half a second.
4. Use more pieces for stronger hits, and colours that fit what was hit.
5. Reuse one emitter or a pool instead of creating objects on every hit.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Create the emitter once with `const sparks = this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 180 }, lifespan: 250, scale: { start: 1, end: 0 }, emitting: false })`, then call `sparks.explode(8, x, y)` on each hit.
- This needs Phaser 3.60 or later. The older `this.add.particles('dot').createEmitter()` no longer exists.

**Godot 4**

- Use a particle node with `one_shot = true` and `emitting = false`, and call `restart()` on each hit.

**Roblox**

- Put a `ParticleEmitter` with `Enabled = false` in an Attachment at the hit point and call `:Emit(8)`.

### Common pitfalls

- Leaving the emitter running, so particles pour out all the time instead of once per hit.
- Emitting on every frame of overlap: tie the burst to the same once-per-attack check as the damage.
- Bursting from the target's centre or feet instead of the contact point.
- So many or such large pieces that they hide the characters or the next attack.

### When to ask the user

- Ask which style fits (sparks, blood, stars, pixels) when the game's theme does not make it clear.

### Related terms

- `hit-flash` (references/terms/hit-flash.md)
- `hitstop` (references/terms/hitstop.md)
- `screen-shake` (references/terms/screen-shake.md)
- `hitbox` (references/terms/hitbox.md)

### Reference games

No game attached: the sources do not name one.

### Sources

- Particle system: https://en.wikipedia.org/wiki/Particle_system (CC BY-SA 4.0)
- Squeezing more juice out of your game design!: https://www.gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design- (not CC: URL used as evidence only, no content included)
- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)

## Landing dust

id: `landing-dust` · category: feedback · aliases: dust puff, dust cloud, landing puff

### Definition

A small puff of dust at the character's feet when they land, take off or turn sharply, which makes them look heavy and truly on the ground.

### Definition (vi)

Cụm bụi nhỏ toả ra dưới chân khi nhân vật chạm đất, bật nhảy hoặc đổi hướng gấp, làm nhân vật trông có sức nặng và thật sự đứng trên nền.

### What users say

Tiếng Việt:

- "tiếp đất không có bụi gì cả"
- "chân như không chạm đất"
- "cho có khói bụi khi nhảy xuống"

English:

- "kick up some dust when I land"
- "feet don't seem to touch the ground"
- "landing looks empty"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `count`: 4–10
- `lifespan_ms`: 200–400

### How to implement

General guidance, not a reference implementation.

1. Detect the landing: on the ground this frame, in the air the frame before.
2. Emit one small burst at the feet, spreading left and right and slightly up, in a colour close to the ground.
3. Scale the amount with the fall speed, and skip it for tiny drops.
4. Optionally add a smaller puff on takeoff and on sharp turns.
5. Leave the dust in the world where it was made; it should not follow the character.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- Use an emitter with `emitting: false` and call `dust.explode(6, player.x, player.body.bottom)` when `body.blocked.down` turns from false to true.

**Godot 4**

- Compare `is_on_floor()` before and after `move_and_slide()`, and save `velocity.y` before the call: it is 0 afterwards. Add the dust to the level, not to the player.

**Roblox**

- Listen to `Humanoid.StateChanged` for `Enum.HumanoidStateType.Landed`, and emit from an Attachment at the feet.

### Common pitfalls

- Emitting on every frame the character stands on the ground.
- Reading the fall speed on the landing frame: it is already 0. Keep the value from the frame before.
- A puff when the level starts, because the character spawns slightly above the ground.
- Dust drawn in front of the character so it hides the feet: put it behind, or keep it faint.

### When to ask the user

- "Landing has no weight" can mean dust, squash and stretch, a small shake or a sound: propose dust with squash and stretch first.

### Related terms

- `squash-and-stretch` (references/terms/squash-and-stretch.md)
- `hit-particles` (references/terms/hit-particles.md)
- `screen-shake` (references/terms/screen-shake.md)

### Reference games

No game attached: the sources do not name one.

### Sources

- Fork Particle: https://en.wikipedia.org/wiki/Fork_Particle (CC BY-SA 4.0)
- Squeezing more juice out of your game design!: https://www.gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design- (not CC: URL used as evidence only, no content included)
- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)

## Hit flash

id: `hit-flash` · category: feedback · aliases: damage flash, white flash, flash on hit

### Definition

The target's whole shape turns one solid colour (usually white) for a few frames when it is hit, so the player sees at once who took the hit.

### Definition (vi)

Tô cả hình của mục tiêu thành một màu đặc (thường là trắng) trong vài khung hình ngay khi trúng đòn, để người chơi thấy rõ ai vừa bị đánh.

### What users say

Tiếng Việt:

- "không biết quái có dính đòn chưa"
- "cho quái chớp trắng khi bị đánh"
- "trúng đòn mà quái không đổi gì"

English:

- "can't tell if the enemy got hit"
- "make enemies flash when hit"
- "the enemy looks the same after a hit"

### Suggested parameters

Suggestions only, not sourced; confirm with the user or tune by trying them.

- `duration_ms`: 50–120

### How to implement

General guidance, not a reference implementation.

1. When damage is applied, fill the target's sprite with one flat colour, then restore its look after a short time.
2. If a second hit lands during the flash, restart the timer instead of starting another one.
3. Flash once per hit. Repeated blinking belongs to `mercy-invincibility`.
4. Pair it with a sound or particles, so it does not rely on colour alone.

### In your engine

Using another engine? Follow the steps above.

**Phaser 3**

- `sprite.setTintFill(0xffffff)`, then `sprite.clearTint()` after about 80 ms.
- Avoid `setTint(0xffffff)`: a normal tint multiplies colours, so white changes nothing.

**Godot 4**

- `modulate` multiplies colours, so white does nothing. Use a small shader that mixes the sprite with white, and turn on "Local to Scene" for its material so that enemies do not all flash together.
- In 3D there is no `modulate`. Set `material_overlay` on every `MeshInstance3D` of the character to an unshaded white `StandardMaterial3D`, then restore what was there. If a second hit lands during the flash, do not save the white overlay as the normal look, or the character stays white.

**Roblox**

- Add a `Highlight` to the character for about 0.1 s.

### Common pitfalls

- Letting an old timer clear the flash after the target died or was reused for a new enemy: cancel it then.
- Wiping a tint the sprite already had (for example poisoned) instead of restoring it.
- Flashing the full screen, or flashing quickly many times: more than three flashes per second can trigger seizures.
- In engines where sprites share one material, flashing it lights up every enemy at once: give each sprite its own.

### When to ask the user

- "I can't tell if I hit" may be a missing flash or a hit that did not connect: check that damage is applied before adding effects.

### Related terms

- `hit-particles` (references/terms/hit-particles.md)
- `hitstop` (references/terms/hitstop.md)
- `mercy-invincibility` (references/terms/mercy-invincibility.md)

### Reference games

No game attached: the sources do not name one.

### Sources

- Game Feel in Pygame: Juice, Screenshake, and Micro-Animations: https://slicker.me/python/game_feel_pygame.htm (not CC: URL used as evidence only, no content included)
- Hit Flash Effect Shader: https://godotshaders.com/shader/hit-flash-effect-shader/ (not CC: URL used as evidence only, no content included)

## Test your work

Run these checks in the real game, by hand or with scripted input. Use the ones that match what you changed. When one fails, find out first whether the game or the test is wrong.

### Movement

| Do this | It should |
|---|---|
| Run off a ledge and press jump just after leaving it | jump, once only (`coyote-time`) |
| Do the same long after the grace period | fall |
| Press jump just before landing | jump on landing, once (`jump-buffer`) |
| Tap jump, then hold jump | give a clearly lower and a full jump (`variable-jump-height`) |

### Combat

| Do this | It should |
|---|---|
| Hit a target once | take damage once, not on every frame (`hitbox`) |
| Hit two targets with one swing | hurt both, and everyone can move again afterwards (`hitstop`) |
| Press attack again during an attack | attack again as soon as both the commitment and the cooldown are over (`animation-priority`, `cooldown`) |
| Press, and separately release, jump during hitstop | still count after the freeze |
| Hold a movement key while being knocked back | not cancel the push, and control returns afterwards (`knockback`) |
| Hit an enemy that has its own friction or AI | push it visibly, not just for a few frames |
| Get hit again at once | lose no more health until the protection ends (`mercy-invincibility`) |

### Timing

- Run the game in slow motion and with a pause in the middle: all gameplay timers must slow down or stop together.
- Try two physics or frame rates. Jump height may differ by a few pixels; a large difference is a bug (`delta-time`).

### Effects

- Each effect plays once per event, not on every frame.
- After many hits in a row, the camera, colour and size of every character are back to normal.
- Characters still stand, jump and collide as before.

### When the test is wrong

- **Simulated keys can arrive one step late.** Check for the result over a few steps instead of on one exact step.
- **Measure from the event, not from the key press.** For example, count from the step when the character left the ground. For jump height, hold the button for the same time in every run: releasing it early cuts the jump.
- **Counters inside callbacks.** GDScript lambdas copy local numbers, so `func(): hits += 1` never changes the outer `hits`. Use a dictionary or a member variable, or check the health directly.
- **Time must advance the same way for the test and the game.** Do not wait in real time while the simulation runs faster than real time.

