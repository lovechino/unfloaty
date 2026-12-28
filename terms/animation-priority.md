# Animation priority

id: `animation-priority` · category: combat · aliases: animation commitment, animation lock

## Definition

An action's animation takes priority over new input: once an attack starts, the character must finish it before doing anything else, even dodging.

## What users say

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

### In 3D

**Roblox**

- Keep the queue in the LocalScript and send the request only when the cooldown is over, because the server refuses earlier ones.

## Common pitfalls

- Commitment that is too long makes controls feel unresponsive ('I pressed dodge and nothing happened').
- No commitment at all removes risk and weight from attacks.
- Silently dropping inputs during commitment frustrates players; queuing one input usually feels better.
- Dropping the queued press because something else still blocks it: with a 0.35 s commitment and a 0.5 s cooldown, a queued attack that fires at 0.35 s is refused and lost. Keep it until both have ended.

## When to ask the user

- 'Controls feel stiff' may mean commitment is too long or input is laggy: ask whether the delay happens during attacks or all the time.

## Related terms

- `cooldown` (https://lovechino.github.io/unfloaty/terms/cooldown.md)
- `hitstop` (https://lovechino.github.io/unfloaty/terms/hitstop.md)

## Reference games

- Dark Souls
- Monster Hunter

## Sources

- Glossary of video game terms: https://en.wikipedia.org/w/index.php?title=Glossary_of_video_game_terms&oldid=1390474835 (CC BY-SA 4.0)
- Monster Hunter: https://en.wikipedia.org/wiki/Monster_Hunter (CC BY-SA 4.0)
- Soulslike: https://en.wikipedia.org/wiki/Soulslike (CC BY-SA 4.0)

---
From unfloaty (https://lovechino.github.io/unfloaty/), skill `unfloaty`. Text: CC BY-SA 4.0. All terms: https://lovechino.github.io/unfloaty/llms.txt
