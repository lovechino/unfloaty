extends CharacterBody2D
## How the pieces fit together in one character. Copy what you need. Every timer counts down here, with delta, so
## slow motion, pauses and hitstop hold all of them together. Needs the actions move_left, move_right, jump and attack.

signal attacked(facing: float) ## Look for targets in reach, then use Knockback, Hitstop and ScreenShake.

@export var run_speed := 220.0
@export var acceleration := 2400.0
@export var gravity := 1000.0
@export var jump_speed := 420.0
@export var short_jump := 0.45 ## Upward speed that is left when jump is let go early.
@export var coyote_time := 0.1

var facing := 1.0
var memory := PressMemory.new()
var attack := AttackClock.new()
var knockback := Knockback.new()

var _coyote := 0.0
var _jumping := false


func _ready() -> void:
	add_child(memory)


func _physics_process(delta: float) -> void:
	memory.tick(delta)
	if memory.take("attack"):
		attack.press()
	var attack_starts := attack.tick(delta)
	_coyote = coyote_time if is_on_floor() else maxf(0.0, _coyote - delta)
	velocity.y += gravity * delta

	if not knockback.tick(delta):
		var direction := Input.get_axis("move_left", "move_right")
		if direction != 0.0 and not attack.is_committed():
			facing = signf(direction)
		velocity.x = move_toward(velocity.x, direction * run_speed, acceleration * delta)
		if _coyote > 0.0 and memory.take("jump"):
			velocity.y = -jump_speed
			_coyote = 0.0
			_jumping = true
	if velocity.y >= 0.0:
		_jumping = false
	elif _jumping and memory.take_release("jump"):
		velocity.y *= short_jump
		_jumping = false

	move_and_slide()
	if attack_starts:
		attacked.emit(facing)
