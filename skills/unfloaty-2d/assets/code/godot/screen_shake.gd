class_name ScreenShake
extends Node
## Add it as a child of the Camera2D and call shake(6.0, 0.2). Fades out and puts the camera back exactly.

## 0 turns shaking off. Offer this in the game's settings.
@export_range(0.0, 1.0) var strength := 1.0

var _pixels := 0.0
var _seconds := 0.0
var _left := 0.0
var _rest := Vector2.ZERO


## A weaker shake never interrupts a stronger one, and shakes do not add up.
func shake(pixels: float, seconds: float) -> void:
	if pixels <= _now() or seconds <= 0.0:
		return
	if _left <= 0.0:
		_rest = _camera().offset
	_pixels = pixels
	_seconds = seconds
	_left = seconds


func _camera() -> Camera2D:
	return get_parent()


func _now() -> float:
	return _pixels * _left / _seconds if _left > 0.0 else 0.0


func _process(delta: float) -> void:
	if _left <= 0.0:
		return
	_left = maxf(0.0, _left - delta)
	var reach := _now() * strength
	_camera().offset = _rest + Vector2(randf_range(-reach, reach), randf_range(-reach, reach))
