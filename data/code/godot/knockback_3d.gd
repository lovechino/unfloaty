class_name Knockback3D
extends RefCounted
## Pushes the character that was hit away from the attacker, in any direction along the ground,
## and tells its script to keep hands off meanwhile.

var _left := 0.0


## `from` is the attacker's position, not the position of the weapon or hitbox. Speeds are in metres per second.
func start(body: CharacterBody3D, from: Vector3, speed := 6.0, lift := 2.5, seconds := 0.18) -> void:
	var away := body.global_position - from
	away.y = 0.0 # a height difference must not turn into a push up or down
	if away.is_zero_approx(): # exactly on top of each other: push backwards
		away = body.global_basis.z
		away.y = 0.0
	body.velocity = away.normalized() * speed + Vector3.UP * lift
	_left = seconds


## Call once per physics step. While it returns true, skip movement keys, friction and AI. Gravity stays on.
func tick(delta: float) -> bool:
	if _left <= 0.0:
		return false
	_left -= delta
	return true
