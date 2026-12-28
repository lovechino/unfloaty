# Game feel in 3D: engine notes and code

Notes by term id. What each term means and how to build it is in the unfloaty skill. Scope: This part is small. Godot 3D has notes and code for three terms only: `screen-shake`, `knockback` and `hit-flash`, run in small scenes in Godot 4.8 and not in a whole game. The Roblox notes come from its documentation and have not been run. For any other term, follow the steps in unfloaty, adapt them to 3D, and tell the user that they have no tested 3D version.

## coyote-time

**Roblox**

- Grounded means `Humanoid.FloorMaterial ~= Enum.Material.Air`. The Humanoid refuses to jump in mid-air, so start the late jump with `Humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` from a LocalScript.

## jump-buffer

**Roblox**

- Read the key with `UserInputService.InputBegan` in a LocalScript and count the timer down in `RunService.Heartbeat` with its delta.

## variable-jump-height

**Roblox**

- Up is positive Y: on release, scale the Y part of the root part's `AssemblyLinearVelocity` in a LocalScript.

## animation-priority

**Roblox**

- Keep the queue in the LocalScript and send the request only when the cooldown is over, because the server refuses earlier ones.

## delta-time

**Roblox**

- Use the delta that `RunService.Heartbeat` passes in, and `task.wait()` instead of `wait()`.

## hitbox

**Roblox**

- Use a 3D box: `workspace:GetPartBoundsInBox(cframe, size, overlapParams)`, placed in front of the attacker's root part. It returns parts, and one character has many, so collect characters first and hit each once.
- Check hits on the server, and test distance and cooldown there. Never trust a hit reported by a client.

## hitstop

**Roblox**

- Nothing pauses the world for one fight. Freeze the root parts of the attacker and the target with `Anchored = true`. Save `AssemblyLinearVelocity` for both first, and restore it for both.
- Anchoring hands the part to the server, so expect a short delay for the player who controls it.

## knockback

**Godot 4**

- In 3D, push along the ground: take the direction from the attacker to the target, set its `y` to 0, normalize it, multiply by the speed, then add the upward part. While the push lasts, skip the friction on both `velocity.x` and `velocity.z`.

**Roblox**

- Decide the hit on the server, then push with `ApplyImpulse()` on the target's root part. An impulse is divided by mass, so multiply the speed you want by `AssemblyMass`.
- The default controls keep steering during the push, so set `Humanoid.WalkSpeed` to 0 for the stun. When stuns overlap, restore the original value, not 0.

## mercy-invincibility

**Roblox**

- Keep the timer and the damage check on the server, and play the blinking on each client.

## cooldown

**Roblox**

- Check the cooldown on the server. A client-side check is only for quick feedback, because a player can change it.

## screen-shake

**Godot 4**

- In 3D, change `h_offset` and `v_offset` on the `Camera3D` and put both back at the end. They count in metres, so start around 0.05 to 0.2. Moving the camera's position instead fights with any script that makes it follow the player.

**Roblox**

- Shake on the client only: change `Humanoid.CameraOffset` slightly in a LocalScript and set it back to zero.

## hit-particles

**Roblox**

- Put a `ParticleEmitter` with `Enabled = false` in an Attachment at the hit point and call `:Emit(8)`.

## landing-dust

**Roblox**

- Listen to `Humanoid.StateChanged` for `Enum.HumanoidStateType.Landed`, and emit from an Attachment at the feet.

## hit-flash

**Godot 4**

- In 3D there is no `modulate`. Set `material_overlay` on every `MeshInstance3D` of the character to an unshaded white `StandardMaterial3D`, then restore what was there. If a second hit lands during the flash, do not save the white overlay as the normal look, or the character stays white.

**Roblox**

- Add a `Highlight` to the character for about 0.1 s.
