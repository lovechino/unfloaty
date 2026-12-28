extends CharacterBody3D
# An enemy with its own friction in both directions along the ground.
var knockback := Knockback3D.new()
func _physics_process(delta: float) -> void:
	if not knockback.tick(delta): velocity.x = move_toward(velocity.x, 0.0, 200.0 * delta); velocity.z = move_toward(velocity.z, 0.0, 200.0 * delta)
	move_and_slide()
