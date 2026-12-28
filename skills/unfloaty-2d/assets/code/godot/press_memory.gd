class_name PressMemory
extends Node
## Remembers button presses for a short time (jump buffer), and keeps them while the character is frozen.
## Add it as a child of the character and call tick() first thing in the character's _physics_process().

## Seconds each action is remembered.
@export var windows := {"jump": 0.12, "attack": 0.1}

var _left := {}
var _released := {}


func _init() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS # still hears buttons while the tree is paused


func _unhandled_input(event: InputEvent) -> void:
	for action in windows:
		if event.is_action_pressed(action):
			_left[action] = windows[action]
			_released.erase(action)
		elif event.is_action_released(action):
			_released[action] = true


## A frozen character does not tick, so nothing runs out during hitstop.
func tick(delta: float) -> void:
	for action in _left.keys():
		_left[action] -= delta
		if _left[action] <= 0.0:
			_left.erase(action)


## True once per press. Ask only when the action can happen now, for example: if on_ground and memory.take("jump").
func take(action: String) -> bool:
	return _left.erase(action)


## True once after the button was let go, for a lower jump. A new press clears it.
func take_release(action: String) -> bool:
	return _released.erase(action)
