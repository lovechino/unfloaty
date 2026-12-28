# Animation priority

id: `animation-priority` · category: combat · aliases: animation commitment, animation lock

## Definition

An action's animation takes priority over new input: once an attack starts, the character must finish it before doing anything else, even dodging.

## Definition (vi)

Hoạt ảnh của nhân vật được ưu tiên hơn lệnh mới: đã ra đòn thì phải chờ hoạt ảnh xong mới làm được việc khác, kể cả khi bấm né.

## What users say

Tiếng Việt:

- "bấm né mà nhân vật không né"
- "đánh xong bị đứng hình"
- "điều khiển bị trễ khi đánh"
- "nhân vật lì"

English:

- "I pressed dodge and nothing happened"
- "stuck in attack animation"
- "controls feel delayed"

## How to implement

General guidance, not a reference implementation.

1. Give each action a committed phase during which new commands are ignored or queued.
2. Decide per action which commands may cancel it and when (for example a dodge may cancel only the end of an attack).
3. Make the committed phase visible through animation so players can read it.
4. Decide what the committed phase locks: facing, movement or both. Locking only the facing lets the character slide backwards during the action.

## In your engine

Using another engine? Follow the steps above.

**Godot 4**

- Keep one `queued_attack` flag and test it in `_physics_process`: fire when not committed and the cooldown is 0, then clear it.

More for this term, under `animation-priority`, if the skill is installed next to this one:

- 3D (Roblox): `../../../unfloaty-3d/references/engine-notes.md`

## Common pitfalls

- Commitment that is too long makes controls feel unresponsive ('I pressed dodge and nothing happened').
- No commitment at all removes risk and weight from attacks.
- Silently dropping inputs during commitment frustrates players; queuing one input usually feels better.
- Dropping the queued press because something else still blocks it: with a 0.35 s commitment and a 0.5 s cooldown, a queued attack that fires at 0.35 s is refused and lost. Keep it until both have ended.

## When to ask the user

- 'Controls feel stiff' may mean commitment is too long or input is laggy: ask whether the delay happens during attacks or all the time.

## Related terms

- `cooldown` (references/terms/cooldown.md)
- `hitstop` (references/terms/hitstop.md)

## Reference games

- Dark Souls
- Monster Hunter

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Monster Hunter: https://en.wikipedia.org/wiki/Monster_Hunter (CC BY-SA 4.0)
- Soulslike: https://en.wikipedia.org/wiki/Soulslike (CC BY-SA 4.0)
