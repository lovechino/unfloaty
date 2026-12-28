class_name ScreenShake3D
extends Node
## Add it as a child of the Camera3D and call shake(0.15, 0.2). Fades out and puts the camera back exactly.
## It moves the picture with h_offset and v_offset, so a script that makes the camera follow someone keeps working.

## 0 turns shaking off. Offer this in the game's settings.
@export_range(0.0, 1.0) var strength := 1.0

var _metres := 0.0
var _seconds := 0.0
var _left := 0.0
var _rest := Vector2.ZERO


## A weaker shake never interrupts a stronger one, and shakes do not add up.
func shake(metres: float, seconds: float) -> void:
	if metres <= _now() or seconds <= 0.0:
		return
	if _left <= 0.0:
		_rest = Vector2(_camera().h_offset, _camera().v_offset)
	_metres = metres
	_seconds = seconds
	_left = seconds


func _camera() -> Camera3D:
	return get_parent()


func _now() -> float:
	return _metres * _left / _seconds if _left > 0.0 else 0.0


func _process(delta: float) -> void:
	if _left <= 0.0:
		return
	_left = maxf(0.0, _left - delta)
	var reach := _now() * strength
	_camera().h_offset = _rest.x + randf_range(-reach, reach)
	_camera().v_offset = _rest.y + randf_range(-reach, reach)
