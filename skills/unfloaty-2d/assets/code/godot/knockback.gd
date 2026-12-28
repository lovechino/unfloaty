class_name Knockback
extends RefCounted
## Pushes the character that was hit away from the attacker, and tells its script to keep hands off meanwhile.

var _left := 0.0


## `from` is the attacker's position, not the position of the weapon or hitbox.
func start(body: CharacterBody2D, from: Vector2, speed := 260.0, lift := 120.0, seconds := 0.18) -> void:
	var side := signf(body.global_position.x - from.x)
	body.velocity = Vector2((side if side != 0.0 else 1.0) * speed, -lift)
	_left = seconds


## Call once per physics step. While it returns true, skip movement keys, friction and AI. Gravity stays on.
func tick(delta: float) -> bool:
	if _left <= 0.0:
		return false
	_left -= delta
	return true
