# Test your work

Run these checks in the real game, by hand or with scripted input. Use the ones that match what you changed. When one fails, find out first whether the game or the test is wrong.

## Movement

| Do this | It should |
|---|---|
| Run off a ledge and press jump just after leaving it | jump, once only (`coyote-time`) |
| Do the same long after the grace period | fall |
| Press jump just before landing | jump on landing, once (`jump-buffer`) |
| Tap jump, then hold jump | give a clearly lower and a full jump (`variable-jump-height`) |

## Combat

| Do this | It should |
|---|---|
| Hit a target once | take damage once, not on every frame (`hitbox`) |
| Hit two targets with one swing | hurt both, and everyone can move again afterwards (`hitstop`) |
| Press attack again during an attack | attack again as soon as both the commitment and the cooldown are over (`animation-priority`, `cooldown`) |
| Press, and separately release, jump during hitstop | still count after the freeze |
| Hold a movement key while being knocked back | not cancel the push, and control returns afterwards (`knockback`) |
| Hit an enemy that has its own friction or AI | push it visibly, not just for a few frames |
| Get hit again at once | lose no more health until the protection ends (`mercy-invincibility`) |

## Timing

- Run the game in slow motion and with a pause in the middle: all gameplay timers must slow down or stop together.
- Try two physics or frame rates. Jump height may differ by a few pixels; a large difference is a bug (`delta-time`).

## Effects

- Each effect plays once per event, not on every frame.
- After many hits in a row, the camera, colour and size of every character are back to normal.
- Characters still stand, jump and collide as before.

## When the test is wrong

- **Simulated keys can arrive one step late.** Check for the result over a few steps instead of on one exact step.
- **Measure from the event, not from the key press.** For example, count from the step when the character left the ground. For jump height, hold the button for the same time in every run: releasing it early cuts the jump.
- **Counters inside callbacks.** GDScript lambdas copy local numbers, so `func(): hits += 1` never changes the outer `hits`. Use a dictionary or a member variable, or check the health directly.
- **Time must advance the same way for the test and the game.** Do not wait in real time while the simulation runs faster than real time.
