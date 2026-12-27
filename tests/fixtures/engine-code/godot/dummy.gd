extends CharacterBody2D
# An enemy with its own friction, which would cancel a push if it ran during it.
var hp := 3
var knockback := Knockback.new()
func _physics_process(delta: float) -> void:
	velocity.y += 1000.0 * delta
	if not knockback.tick(delta): velocity.x = move_toward(velocity.x, 0.0, 6000.0 * delta)
	move_and_slide()
